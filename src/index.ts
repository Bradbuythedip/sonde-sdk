/**
 * SONDE SDK - Main Export
 * @packageDocumentation
 */

// Main SDK
export { SondeSDK } from './core/SondeSDK';
export { default } from './core/SondeSDK';

// Types
export * from './types';

// Managers
export { SensorManager } from './sensors/SensorManager';
export { TeepinManager } from './teepin/TeepinManager';
export { BlockchainManager } from './blockchain/BlockchainManager';
export { ApiClient } from './api/ApiClient';
export { StorageManager } from './storage/StorageManager';

// Utilities
export { Logger } from './utils/Logger';
export * from './utils/crypto';
export * from './utils/privacy';

// Version
export const VERSION = '1.0.0';
