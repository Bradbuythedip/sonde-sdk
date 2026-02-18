/**
 * Storage Manager - Local data persistence
 */

import { SensorBundle, EarningsData, SensorType } from '../types';
import { Logger } from '../utils/Logger';

export class StorageManager {
  private logger: Logger;
  private storage: Map<string, any>;

  constructor(logger: Logger) {
    this.logger = logger;
    this.storage = new Map();
  }

  async initialize(): Promise<void> {
    this.logger.info('Initializing storage...');
    // Load from localStorage or AsyncStorage
  }

  async getDeviceId(): Promise<string | null> {
    return this.storage.get('deviceId') || null;
  }

  async setDeviceId(deviceId: string): Promise<void> {
    this.storage.set('deviceId', deviceId);
  }

  async saveBundle(bundle: SensorBundle): Promise<void> {
    const bundles = this.storage.get('bundles') || [];
    bundles.push(bundle);
    this.storage.set('bundles', bundles);
  }

  async getEarnings(): Promise<EarningsData> {
    return this.storage.get('earnings') || {
      totalEarnings: 0,
      todayEarnings: 0,
      weekEarnings: 0,
      monthEarnings: 0,
      allTimeEarnings: 0,
      pendingPayout: 0,
      earningsByType: {} as Record<SensorType, number>,
      streak: {
        current: 0,
        longest: 0,
        lastActive: 0,
      },
    };
  }

  async saveEarnings(earnings: EarningsData): Promise<void> {
    this.storage.set('earnings', earnings);
  }
}
