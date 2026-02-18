/**
 * Base Sensor Class - Common functionality for all sensors
 */

import { SondeConfig, SensorType, SensorStatus, SensorReading } from '../types';
import { Logger } from '../utils/Logger';
import { ISensor } from './SensorManager';

export abstract class BaseSensor implements ISensor {
  public type: SensorType;
  public status: SensorStatus = SensorStatus.IDLE;
  
  protected config: SondeConfig;
  protected logger: Logger;
  protected enabled: boolean = true;

  constructor(type: SensorType, config: SondeConfig, logger: Logger) {
    this.type = type;
    this.config = config;
    this.logger = logger;
  }

  abstract initialize(): Promise<void>;
  abstract collect(): Promise<SensorReading>;
  
  async shutdown(): Promise<void> {
    this.status = SensorStatus.DISABLED;
    this.enabled = false;
  }

  async setEnabled(enabled: boolean): Promise<void> {
    this.enabled = enabled;
    this.status = enabled ? SensorStatus.IDLE : SensorStatus.DISABLED;
  }

  protected calculateQuality(value: number, min: number, max: number): number {
    const normalized = (value - min) / (max - min);
    return Math.max(0, Math.min(100, normalized * 100));
  }

  protected getCurrentTimestamp(): number {
    const timestamp = Date.now();
    
    if (this.config.privacy?.roundTimestamps) {
      // Round to nearest 5 minutes
      const fiveMinutes = 5 * 60 * 1000;
      return Math.floor(timestamp / fiveMinutes) * fiveMinutes;
    }
    
    return timestamp;
  }
}
