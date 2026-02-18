import { SondeConfig, MotionReading, SensorType, SensorStatus } from '../types';
import { Logger } from '../utils/Logger';
import { BaseSensor } from './BaseSensor';

export class MotionSensor extends BaseSensor {
  constructor(config: SondeConfig, logger: Logger) {
    super(SensorType.MOTION, config, logger);
  }

  async initialize(): Promise<void> {
    this.status = SensorStatus.IDLE;
  }

  async collect(): Promise<MotionReading> {
    const motion = await this.getMotionState();
    return {
      type: SensorType.MOTION,
      timestamp: this.getCurrentTimestamp(),
      status: SensorStatus.ACTIVE,
      quality: motion.confidence,
      state: motion.state,
      confidence: motion.confidence,
      stepCount: motion.stepCount,
      averageSpeed: motion.averageSpeed,
    };
  }

  private async getMotionState() {
    return {
      state: 'stationary' as const,
      confidence: 95,
      stepCount: 0,
      averageSpeed: 0,
    };
  }
}
