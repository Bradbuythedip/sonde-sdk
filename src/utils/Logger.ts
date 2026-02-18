export class Logger {
  constructor(private debug: boolean = false) {}

  info(message: string, data?: any) {
    if (this.debug) console.log(`[SONDE] ${message}`, data || '');
  }

  warn(message: string, data?: any) {
    console.warn(`[SONDE] ${message}`, data || '');
  }

  error(message: string, data?: any) {
    console.error(`[SONDE] ${message}`, data || '');
  }
}
