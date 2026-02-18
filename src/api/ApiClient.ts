/**
 * API Client - Communication with SONDE backend
 */

import { SondeConfig, SensorBundle } from '../types';
import { Logger } from '../utils/Logger';

export class ApiClient {
  private config: SondeConfig;
  private logger: Logger;
  private baseUrl: string;

  constructor(config: SondeConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
    this.baseUrl = config.apiEndpoint || 'https://api.sonde.network/v1';
  }

  async submitBundle(bundle: SensorBundle): Promise<any> {
    this.logger.info('Submitting bundle', bundle.bundleId);

    try {
      const response = await fetch(`${this.baseUrl}/bundles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bundle),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      this.logger.error('Bundle submission failed', error);
      return { success: false, error };
    }
  }

  async getEarnings(deviceId: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/earnings/${deviceId}`);
    return response.json();
  }

  async getStats(deviceId: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/stats/${deviceId}`);
    return response.json();
  }
}
