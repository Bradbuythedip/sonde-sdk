/**
 * GPS Sensor - Collects location data with privacy fuzzing
 */

import { SondeConfig, GpsReading, SensorType, SensorStatus } from '../types';
import { Logger } from '../utils/Logger';
import { BaseSensor } from './BaseSensor';
import { fuzzLocation } from '../utils/privacy';

export class GpsSensor extends BaseSensor {
  constructor(config: SondeConfig, logger: Logger) {
    super(SensorType.GPS, config, logger);
  }

  async initialize(): Promise<void> {
    this.logger.info('Initializing GPS sensor');
    
    if (!this.config.privacy?.enableLocation) {
      this.status = SensorStatus.DISABLED;
      return;
    }

    try {
      if ('geolocation' in navigator) {
        this.status = SensorStatus.IDLE;
      } else {
        this.status = SensorStatus.DISABLED;
      }
    } catch (error) {
      this.status = SensorStatus.ERROR;
      this.logger.error('GPS initialization failed', error);
    }
  }

  async collect(): Promise<GpsReading> {
    if (!this.enabled) {
      throw new Error('GPS sensor is disabled');
    }

    this.status = SensorStatus.ACTIVE;

    try {
      const position = await this.getCurrentPosition();
      const fuzzRadius = this.config.privacy?.gpsFuzzRadius || 100;
      
      const fuzzed = fuzzLocation(
        position.coords.latitude,
        position.coords.longitude,
        fuzzRadius
      );

      const reading: GpsReading = {
        type: SensorType.GPS,
        timestamp: this.getCurrentTimestamp(),
        status: SensorStatus.ACTIVE,
        quality: this.calculateGpsQuality(position.coords.accuracy),
        latitude: fuzzed.latitude,
        longitude: fuzzed.longitude,
        altitude: position.coords.altitude || undefined,
        accuracy: fuzzRadius,
        speed: position.coords.speed || undefined,
        bearing: position.coords.heading || undefined,
        fuzzed: true,
        originalAccuracy: position.coords.accuracy,
      };

      this.status = SensorStatus.IDLE;
      return reading;
    } catch (error) {
      this.status = SensorStatus.ERROR;
      throw error;
    }
  }

  private getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });
    });
  }

  private calculateGpsQuality(accuracy: number): number {
    // Lower accuracy number = better quality
    // Invert scale: 50m = 100%, 500m = 0%
    return this.calculateQuality(500 - accuracy, 0, 450);
  }
}
