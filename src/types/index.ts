/**
 * SONDE SDK Type Definitions
 * Complete type system for sensor data, attestation, and blockchain integration
 */

import { PublicKey, Transaction } from '@solana/web3.js';

// ============================================================================
// CORE TYPES
// ============================================================================

export interface SondeConfig {
  /** Solana RPC endpoint */
  rpcEndpoint: string;
  /** Collection interval in milliseconds (default: 300000 = 5 minutes) */
  collectionInterval?: number;
  /** Enable TEEPIN hardware attestation (Seeker only) */
  enableTeepin?: boolean;
  /** Enable background collection */
  enableBackground?: boolean;
  /** Privacy settings */
  privacy?: PrivacyConfig;
  /** Data quality thresholds */
  quality?: QualityConfig;
  /** Wallet public key for rewards */
  walletPublicKey?: PublicKey | string;
  /** API endpoint for data submission */
  apiEndpoint?: string;
  /** Enable debug logging */
  debug?: boolean;
}

export interface PrivacyConfig {
  /** GPS fuzzing radius in meters (default: 100) */
  gpsFuzzRadius?: number;
  /** Hash WiFi SSIDs before transmission */
  hashWifiSsids?: boolean;
  /** Anonymize Bluetooth data */
  anonymizeBluetooth?: boolean;
  /** Round timestamps to nearest interval */
  roundTimestamps?: boolean;
  /** Enable location collection */
  enableLocation?: boolean;
  /** Enable WiFi scanning */
  enableWifi?: boolean;
  /** Enable Bluetooth scanning */
  enableBluetooth?: boolean;
}

export interface QualityConfig {
  /** Minimum GPS accuracy in meters */
  minGpsAccuracy?: number;
  /** Minimum cell signal strength (RSSI) */
  minCellSignal?: number;
  /** Require TEEPIN attestation */
  requireAttestation?: boolean;
}

// ============================================================================
// SENSOR DATA TYPES
// ============================================================================

export enum SensorType {
  CELL_SIGNAL = 'cell_signal',
  WIFI_DENSITY = 'wifi_density',
  BLUETOOTH = 'bluetooth',
  GPS = 'gps',
  MOTION = 'motion',
  BAROMETER = 'barometer',
  NETWORK_SPEED = 'network_speed',
}

export enum SensorStatus {
  IDLE = 'idle',
  ACTIVE = 'active',
  ERROR = 'error',
  DISABLED = 'disabled',
  PERMISSION_DENIED = 'permission_denied',
}

export interface BaseSensorReading {
  type: SensorType;
  timestamp: number;
  status: SensorStatus;
  quality: number; // 0-100
  attested?: boolean;
  attestation?: TeepinAttestation;
}

export interface CellSignalReading extends BaseSensorReading {
  type: SensorType.CELL_SIGNAL;
  rssi: number;
  rsrp?: number;
  rsrq?: number;
  snr?: number;
  cellId?: string;
  lac?: number;
  mcc?: number;
  mnc?: number;
  networkType: 'LTE' | '5G' | '4G' | '3G' | '2G' | 'unknown';
}

export interface WifiDensityReading extends BaseSensorReading {
  type: SensorType.WIFI_DENSITY;
  networks: Array<{
    ssidHash: string;
    signalStrength: number;
    frequency: number;
    channel?: number;
  }>;
  totalNetworks: number;
  averageSignalStrength: number;
}

export interface BluetoothReading extends BaseSensorReading {
  type: SensorType.BLUETOOTH;
  deviceCount: number;
  devices: Array<{
    deviceHash: string;
    rssi: number;
    deviceType?: 'classic' | 'ble' | 'dual';
  }>;
}

export interface GpsReading extends BaseSensorReading {
  type: SensorType.GPS;
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy: number;
  speed?: number;
  bearing?: number;
  fuzzed: boolean;
  originalAccuracy?: number;
}

export interface MotionReading extends BaseSensorReading {
  type: SensorType.MOTION;
  state: 'stationary' | 'walking' | 'running' | 'cycling' | 'driving' | 'unknown';
  confidence: number;
  stepCount?: number;
  averageSpeed?: number;
}

export interface BarometerReading extends BaseSensorReading {
  type: SensorType.BAROMETER;
  pressure: number;
  altitude?: number;
  temperature?: number;
}

export interface NetworkSpeedReading extends BaseSensorReading {
  type: SensorType.NETWORK_SPEED;
  downloadSpeed: number;
  uploadSpeed: number;
  latency: number;
  jitter?: number;
  packetLoss?: number;
  connectionType: 'wifi' | 'cellular' | 'ethernet' | 'unknown';
}

export type SensorReading =
  | CellSignalReading
  | WifiDensityReading
  | BluetoothReading
  | GpsReading
  | MotionReading
  | BarometerReading
  | NetworkSpeedReading;

export interface SensorBundle {
  bundleId: string;
  timestamp: number;
  deviceId: string;
  readings: SensorReading[];
  attestation?: TeepinAttestation;
  metadata: {
    sdkVersion: string;
    deviceModel: string;
    osVersion: string;
    batteryLevel?: number;
  };
}

// ============================================================================
// TEEPIN ATTESTATION TYPES
// ============================================================================

export interface TeepinAttestation {
  token: string;
  signature: string;
  certificateChain: string[];
  hwTimestamp: number;
  nonce: string;
  version: string;
  integrity: {
    basicIntegrity: boolean;
    ctsProfileMatch: boolean;
    evaluationType: string;
  };
}

export interface TeepinCapabilities {
  available: boolean;
  version?: string;
  features: {
    attestation: boolean;
    secureStorage: boolean;
    biometric: boolean;
    locationAttestation: boolean;
    sensorAttestation: boolean;
  };
}

// ============================================================================
// EARNINGS & REWARDS
// ============================================================================

export interface EarningsData {
  totalEarnings: number;
  todayEarnings: number;
  weekEarnings: number;
  monthEarnings: number;
  allTimeEarnings: number;
  pendingPayout: number;
  lastPayout?: {
    amount: number;
    timestamp: number;
    txSignature: string;
  };
  earningsByType: Record<SensorType, number>;
  streak: {
    current: number;
    longest: number;
    lastActive: number;
  };
}

export interface RewardCalculation {
  baseReward: number;
  qualityMultiplier: number;
  rarityBonus: number;
  streakBonus: number;
  teepinBonus: number;
  totalReward: number;
  breakdown: {
    sensorType: SensorType;
    readingsCount: number;
    reward: number;
  }[];
}

// ============================================================================
// EVENTS
// ============================================================================

export enum SondeEventType {
  INITIALIZED = 'initialized',
  COLLECTION_START = 'collection_start',
  COLLECTION_COMPLETE = 'collection_complete',
  COLLECTION_ERROR = 'collection_error',
  DATA_SUBMITTED = 'data_submitted',
  REWARD_EARNED = 'reward_earned',
  SENSOR_STATUS_CHANGED = 'sensor_status_changed',
  PERMISSION_GRANTED = 'permission_granted',
  PERMISSION_DENIED = 'permission_denied',
}

export interface SondeEvent {
  type: SondeEventType;
  timestamp: number;
  data?: any;
}

export type SondeEventListener = (event: SondeEvent) => void;

// ============================================================================
// ERRORS
// ============================================================================

export enum SondeErrorCode {
  INITIALIZATION_FAILED = 'INITIALIZATION_FAILED',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  SENSOR_UNAVAILABLE = 'SENSOR_UNAVAILABLE',
  ATTESTATION_FAILED = 'ATTESTATION_FAILED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  INVALID_CONFIG = 'INVALID_CONFIG',
}

export class SondeError extends Error {
  code: SondeErrorCode;
  details?: any;

  constructor(code: SondeErrorCode, message: string, details?: any) {
    super(message);
    this.name = 'SondeError';
    this.code = code;
    this.details = details;
  }
}
