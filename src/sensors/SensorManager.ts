/**
 * Sensor Manager - Coordinates all sensor data collection
 */

import {
  SondeConfig,
  SensorType,
  SensorReading,
  SensorStatus,
  CellSignalReading,
  WifiDensityReading,
  BluetoothReading,
  GpsReading,
  MotionReading,
  BarometerReading,
  NetworkSpeedReading,
} from '../types';
import { Logger } from '../utils/Logger';
import { CellSignalSensor } from './CellSignalSensor';
import { WifiSensor } from './WifiSensor';
import { BluetoothSensor } from './BluetoothSensor';
import { GpsSensor } from './GpsSensor';
import { MotionSensor } from './MotionSensor';
import { BarometerSensor } from './BarometerSensor';
import { NetworkSpeedSensor } from './NetworkSpeedSensor';

export interface ISensor {
  type: SensorType;
  status: SensorStatus;
  initialize(): Promise<void>;
  collect(): Promise<SensorReading>;
  shutdown(): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
}

export class SensorManager {
  private sensors: Map<SensorType, ISensor>;
  private config: SondeConfig;
  private logger: Logger;

  constructor(config: SondeConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
    this.sensors = new Map();
  }

  async initialize(): Promise<void> {
    this.logger.info('Initializing sensors...');

    // Initialize all sensors
    this.sensors.set(
      SensorType.CELL_SIGNAL,
      new CellSignalSensor(this.config, this.logger)
    );
    this.sensors.set(
      SensorType.WIFI_DENSITY,
      new WifiSensor(this.config, this.logger)
    );
    this.sensors.set(
      SensorType.BLUETOOTH,
      new BluetoothSensor(this.config, this.logger)
    );
    this.sensors.set(
      SensorType.GPS,
      new GpsSensor(this.config, this.logger)
    );
    this.sensors.set(
      SensorType.MOTION,
      new MotionSensor(this.config, this.logger)
    );
    this.sensors.set(
      SensorType.BAROMETER,
      new BarometerSensor(this.config, this.logger)
    );
    this.sensors.set(
      SensorType.NETWORK_SPEED,
      new NetworkSpeedSensor(this.config, this.logger)
    );

    // Initialize each sensor
    const initPromises = Array.from(this.sensors.values()).map((sensor) =>
      sensor.initialize().catch((error) => {
        this.logger.error(`Failed to initialize ${sensor.type}`, error);
      })
    );

    await Promise.all(initPromises);
    this.logger.info('Sensor initialization complete');
  }

  async collectAll(): Promise<SensorReading[]> {
    const readings: SensorReading[] = [];
    
    const collectPromises = Array.from(this.sensors.values()).map(
      async (sensor) => {
        try {
          const reading = await sensor.collect();
          readings.push(reading);
        } catch (error) {
          this.logger.error(`Failed to collect from ${sensor.type}`, error);
        }
      }
    );

    await Promise.all(collectPromises);
    return readings;
  }

  async collect(type: SensorType): Promise<SensorReading | null> {
    const sensor = this.sensors.get(type);
    
    if (!sensor) {
      this.logger.error(`Sensor not found: ${type}`);
      return null;
    }

    try {
      return await sensor.collect();
    } catch (error) {
      this.logger.error(`Failed to collect from ${type}`, error);
      return null;
    }
  }

  getSensorStatus(type: SensorType): SensorStatus {
    const sensor = this.sensors.get(type);
    return sensor?.status || SensorStatus.DISABLED;
  }

  getAllStatuses(): Record<SensorType, SensorStatus> {
    const statuses: Record<string, SensorStatus> = {};
    
    this.sensors.forEach((sensor, type) => {
      statuses[type] = sensor.status;
    });
    
    return statuses as Record<SensorType, SensorStatus>;
  }

  async setSensorEnabled(type: SensorType, enabled: boolean): Promise<void> {
    const sensor = this.sensors.get(type);
    
    if (!sensor) {
      throw new Error(`Sensor not found: ${type}`);
    }

    await sensor.setEnabled(enabled);
  }

  async shutdown(): Promise<void> {
    this.logger.info('Shutting down sensors...');
    
    const shutdownPromises = Array.from(this.sensors.values()).map((sensor) =>
      sensor.shutdown().catch((error) => {
        this.logger.error(`Failed to shutdown ${sensor.type}`, error);
      })
    );

    await Promise.all(shutdownPromises);
  }
}
