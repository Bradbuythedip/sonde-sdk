/**
 * SONDE SDK - Main Entry Point
 * Complete SDK for spatial oracle data collection with TEEPIN attestation
 */

import EventEmitter from 'eventemitter3';
import { PublicKey } from '@solana/web3.js';
import {
  SondeConfig,
  SondeEvent,
  SondeEventType,
  SondeEventListener,
  SondeError,
  SondeErrorCode,
  SensorBundle,
  SensorReading,
  SensorType,
  EarningsData,
  TeepinCapabilities,
} from '../types';
import { SensorManager } from '../sensors/SensorManager';
import { TeepinManager } from '../teepin/TeepinManager';
import { BlockchainManager } from '../blockchain/BlockchainManager';
import { ApiClient } from '../api/ApiClient';
import { StorageManager } from '../storage/StorageManager';
import { Logger } from '../utils/Logger';
import { generateDeviceId, generateBundleId } from '../utils/crypto';

const SDK_VERSION = '1.0.0';
const DEFAULT_COLLECTION_INTERVAL = 300000; // 5 minutes
const DEFAULT_API_ENDPOINT = 'https://api.sonde.network/v1';

export class SondeSDK {
  private config: Required<SondeConfig>;
  private eventEmitter: EventEmitter;
  private sensorManager: SensorManager;
  private teepinManager: TeepinManager;
  private blockchainManager: BlockchainManager;
  private apiClient: ApiClient;
  private storageManager: StorageManager;
  private logger: Logger;
  
  private initialized: boolean = false;
  private collecting: boolean = false;
  private collectionInterval?: NodeJS.Timeout;
  private deviceId?: string;

  constructor(config: SondeConfig) {
    this.config = this.validateAndNormalizeConfig(config);
    this.eventEmitter = new EventEmitter();
    this.logger = new Logger(this.config.debug);
    
    // Initialize managers
    this.sensorManager = new SensorManager(this.config, this.logger);
    this.teepinManager = new TeepinManager(this.config, this.logger);
    this.blockchainManager = new BlockchainManager(this.config, this.logger);
    this.apiClient = new ApiClient(this.config, this.logger);
    this.storageManager = new StorageManager(this.logger);
    
    this.logger.info('SONDE SDK initialized', { version: SDK_VERSION });
  }

  /**
   * Initialize the SDK and all subsystems
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      this.logger.warn('SDK already initialized');
      return;
    }

    try {
      this.logger.info('Initializing SONDE SDK...');

      // Generate or load device ID
      this.deviceId = await this.getOrCreateDeviceId();
      
      // Initialize storage
      await this.storageManager.initialize();
      
      // Initialize TEEPIN if enabled
      if (this.config.enableTeepin) {
        await this.teepinManager.initialize();
        const capabilities = await this.teepinManager.getCapabilities();
        this.logger.info('TEEPIN capabilities', capabilities);
      }
      
      // Initialize blockchain connection
      await this.blockchainManager.initialize();
      
      // Initialize sensors
      await this.sensorManager.initialize();
      
      // Request permissions
      await this.requestPermissions();
      
      this.initialized = true;
      this.emit({
        type: SondeEventType.INITIALIZED,
        timestamp: Date.now(),
      });
      
      this.logger.info('SDK initialization complete');
    } catch (error) {
      this.logger.error('SDK initialization failed', error);
      throw new SondeError(
        SondeErrorCode.INITIALIZATION_FAILED,
        'Failed to initialize SONDE SDK',
        error
      );
    }
  }

  /**
   * Start automatic data collection
   */
  async startCollection(): Promise<void> {
    if (!this.initialized) {
      throw new SondeError(
        SondeErrorCode.INITIALIZATION_FAILED,
        'SDK not initialized. Call initialize() first.'
      );
    }

    if (this.collecting) {
      this.logger.warn('Collection already running');
      return;
    }

    this.logger.info('Starting data collection', {
      interval: this.config.collectionInterval,
    });

    this.collecting = true;
    
    // Collect immediately
    await this.collectAndSubmitData();
    
    // Schedule periodic collection
    this.collectionInterval = setInterval(
      () => this.collectAndSubmitData(),
      this.config.collectionInterval
    );
  }

  /**
   * Stop automatic data collection
   */
  stopCollection(): void {
    if (!this.collecting) {
      return;
    }

    this.logger.info('Stopping data collection');
    
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = undefined;
    }
    
    this.collecting = false;
  }

  /**
   * Manually collect data once
   */
  async collectData(): Promise<SensorBundle> {
    if (!this.initialized) {
      throw new SondeError(
        SondeErrorCode.INITIALIZATION_FAILED,
        'SDK not initialized'
      );
    }

    this.emit({
      type: SondeEventType.COLLECTION_START,
      timestamp: Date.now(),
    });

    try {
      // Collect from all sensors
      const readings = await this.sensorManager.collectAll();
      
      // Create bundle
      const bundle: SensorBundle = {
        bundleId: generateBundleId(),
        timestamp: Date.now(),
        deviceId: this.deviceId!,
        readings,
        metadata: {
          sdkVersion: SDK_VERSION,
          deviceModel: await this.getDeviceModel(),
          osVersion: await this.getOSVersion(),
          batteryLevel: await this.getBatteryLevel(),
        },
      };

      // Add TEEPIN attestation if enabled
      if (this.config.enableTeepin) {
        try {
          bundle.attestation = await this.teepinManager.attestBundle(bundle);
        } catch (error) {
          this.logger.error('TEEPIN attestation failed', error);
        }
      }

      this.emit({
        type: SondeEventType.COLLECTION_COMPLETE,
        timestamp: Date.now(),
        data: { bundle },
      });

      // Cache bundle
      await this.storageManager.saveBundle(bundle);

      return bundle;
    } catch (error) {
      this.logger.error('Data collection failed', error);
      this.emit({
        type: SondeEventType.COLLECTION_ERROR,
        timestamp: Date.now(),
        data: { error },
      });
      throw error;
    }
  }

  /**
   * Submit collected data to SONDE network
   */
  async submitData(bundle: SensorBundle): Promise<void> {
    try {
      const response = await this.apiClient.submitBundle(bundle);
      
      if (response.success) {
        this.emit({
          type: SondeEventType.DATA_SUBMITTED,
          timestamp: Date.now(),
          data: { bundle, reward: response.data?.reward },
        });

        if (response.data?.reward) {
          this.emit({
            type: SondeEventType.REWARD_EARNED,
            timestamp: Date.now(),
            data: { reward: response.data.reward },
          });
        }

        // Update local earnings cache
        await this.updateEarnings(response.data?.reward);
      }
    } catch (error) {
      this.logger.error('Data submission failed', error);
      throw error;
    }
  }

  /**
   * Get current earnings data
   */
  async getEarnings(): Promise<EarningsData> {
    return this.storageManager.getEarnings();
  }

  /**
   * Get TEEPIN capabilities
   */
  async getTeepinCapabilities(): Promise<TeepinCapabilities> {
    return this.teepinManager.getCapabilities();
  }

  /**
   * Get sensor status
   */
  getSensorStatus(type: SensorType) {
    return this.sensorManager.getSensorStatus(type);
  }

  /**
   * Get all sensor statuses
   */
  getAllSensorStatuses() {
    return this.sensorManager.getAllStatuses();
  }

  /**
   * Enable/disable specific sensor
   */
  async setSensorEnabled(type: SensorType, enabled: boolean): Promise<void> {
    await this.sensorManager.setSensorEnabled(type, enabled);
  }

  /**
   * Check if collecting
   */
  isCollecting(): boolean {
    return this.collecting;
  }

  /**
   * Check if initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Add event listener
   */
  on(event: SondeEventType, listener: SondeEventListener): void {
    this.eventEmitter.on(event, listener);
  }

  /**
   * Remove event listener
   */
  off(event: SondeEventType, listener: SondeEventListener): void {
    this.eventEmitter.off(event, listener);
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners(): void {
    this.eventEmitter.removeAllListeners();
  }

  /**
   * Shutdown SDK
   */
  async shutdown(): Promise<void> {
    this.logger.info('Shutting down SDK');
    
    this.stopCollection();
    await this.sensorManager.shutdown();
    await this.blockchainManager.shutdown();
    this.removeAllListeners();
    
    this.initialized = false;
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private validateAndNormalizeConfig(config: SondeConfig): Required<SondeConfig> {
    if (!config.rpcEndpoint) {
      throw new SondeError(
        SondeErrorCode.INVALID_CONFIG,
        'rpcEndpoint is required'
      );
    }

    return {
      rpcEndpoint: config.rpcEndpoint,
      collectionInterval: config.collectionInterval || DEFAULT_COLLECTION_INTERVAL,
      enableTeepin: config.enableTeepin ?? true,
      enableBackground: config.enableBackground ?? true,
      privacy: {
        gpsFuzzRadius: config.privacy?.gpsFuzzRadius ?? 100,
        hashWifiSsids: config.privacy?.hashWifiSsids ?? true,
        anonymizeBluetooth: config.privacy?.anonymizeBluetooth ?? true,
        roundTimestamps: config.privacy?.roundTimestamps ?? true,
        enableLocation: config.privacy?.enableLocation ?? true,
        enableWifi: config.privacy?.enableWifi ?? true,
        enableBluetooth: config.privacy?.enableBluetooth ?? true,
      },
      quality: {
        minGpsAccuracy: config.quality?.minGpsAccuracy ?? 50,
        minCellSignal: config.quality?.minCellSignal ?? -110,
        requireAttestation: config.quality?.requireAttestation ?? false,
      },
      walletPublicKey: config.walletPublicKey,
      apiEndpoint: config.apiEndpoint || DEFAULT_API_ENDPOINT,
      debug: config.debug ?? false,
    };
  }

  private async getOrCreateDeviceId(): Promise<string> {
    let deviceId = await this.storageManager.getDeviceId();
    
    if (!deviceId) {
      deviceId = generateDeviceId();
      await this.storageManager.setDeviceId(deviceId);
    }
    
    return deviceId;
  }

  private async requestPermissions(): Promise<void> {
    const permissions = [
      'location',
      'wifi',
      'bluetooth',
      'activity',
    ];

    for (const permission of permissions) {
      try {
        const granted = await this.requestPermission(permission);
        
        this.emit({
          type: granted ? SondeEventType.PERMISSION_GRANTED : SondeEventType.PERMISSION_DENIED,
          timestamp: Date.now(),
          data: { permission },
        });
      } catch (error) {
        this.logger.error(`Permission request failed: ${permission}`, error);
      }
    }
  }

  private async requestPermission(permission: string): Promise<boolean> {
    // Platform-specific permission requests
    // This would use Android/iOS native APIs
    this.logger.info(`Requesting permission: ${permission}`);
    return true; // Placeholder
  }

  private async collectAndSubmitData(): Promise<void> {
    try {
      const bundle = await this.collectData();
      await this.submitData(bundle);
    } catch (error) {
      this.logger.error('Collection and submission failed', error);
    }
  }

  private async updateEarnings(reward?: any): Promise<void> {
    if (!reward) return;
    
    const earnings = await this.getEarnings();
    // Update earnings based on reward
    // Implementation details
    await this.storageManager.saveEarnings(earnings);
  }

  private emit(event: SondeEvent): void {
    this.eventEmitter.emit(event.type, event);
  }

  private async getDeviceModel(): Promise<string> {
    // Platform-specific device model detection
    return 'Solana Seeker';
  }

  private async getOSVersion(): Promise<string> {
    // Platform-specific OS version detection
    return 'Android 13';
  }

  private async getBatteryLevel(): Promise<number | undefined> {
    // Platform-specific battery level detection
    return undefined;
  }
}

export default SondeSDK;
