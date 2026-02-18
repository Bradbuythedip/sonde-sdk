import { SondeConfig, BarometerReading, SensorType, SensorStatus } from '../types';
import { Logger } from '../utils/Logger';
import { BaseSensor } from './BaseSensor';

export class BarometerSensor extends BaseSensor {
  constructor(config: SondeConfig, logger: Logger) {
    super(SensorType.BAROMETER, config, logger);
  }

  async initialize(): Promise<void> {
    this.status = SensorStatus.IDLE;
  }

  async collect(): Promise<BarometerReading> {
    const data = await this.readBarometer();
    return {
      type: SensorType.BAROMETER,
      timestamp: this.getCurrentTimestamp(),
      status: SensorStatus.ACTIVE,
      quality: 95,
      pressure: data.pressure,
      altitude: data.altitude,
      temperature: data.temperature,
    };
  }

  private async readBarometer() {
    return {
      pressure: 1013.25, // hPa
      altitude: undefined,
      temperature: undefined,
    };
  }
}
