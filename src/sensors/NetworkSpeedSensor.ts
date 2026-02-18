import { SondeConfig, NetworkSpeedReading, SensorType, SensorStatus } from '../types';
import { Logger } from '../utils/Logger';
import { BaseSensor } from './BaseSensor';

export class NetworkSpeedSensor extends BaseSensor {
  constructor(config: SondeConfig, logger: Logger) {
    super(SensorType.NETWORK_SPEED, config, logger);
  }

  async initialize(): Promise<void> {
    this.status = SensorStatus.IDLE;
  }

  async collect(): Promise<NetworkSpeedReading> {
    const speed = await this.measureNetworkSpeed();
    return {
      type: SensorType.NETWORK_SPEED,
      timestamp: this.getCurrentTimestamp(),
      status: SensorStatus.ACTIVE,
      quality: this.calculateSpeedQuality(speed.downloadSpeed),
      downloadSpeed: speed.downloadSpeed,
      uploadSpeed: speed.uploadSpeed,
      latency: speed.latency,
      jitter: speed.jitter,
      packetLoss: speed.packetLoss,
      connectionType: speed.connectionType,
    };
  }

  private async measureNetworkSpeed() {
    return {
      downloadSpeed: 50, // Mbps
      uploadSpeed: 10,
      latency: 30, // ms
      jitter: 5,
      packetLoss: 0.1,
      connectionType: 'wifi' as const,
    };
  }

  private calculateSpeedQuality(speed: number): number {
    return Math.min(100, (speed / 100) * 100);
  }
}
