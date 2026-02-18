/**
 * Privacy utilities for data anonymization
 */

export function fuzzLocation(
  latitude: number,
  longitude: number,
  radiusMeters: number
): { latitude: number; longitude: number } {
  // Convert radius from meters to degrees (approximate)
  const radiusDeg = radiusMeters / 111000; // 1 degree ≈ 111km

  // Generate random angle and distance
  const angle = Math.random() * 2 * Math.PI;
  const distance = Math.random() * radiusDeg;

  // Calculate new coordinates
  const deltaLat = distance * Math.cos(angle);
  const deltaLon = distance * Math.sin(angle) / Math.cos((latitude * Math.PI) / 180);

  return {
    latitude: latitude + deltaLat,
    longitude: longitude + deltaLon,
  };
}

export function roundTimestamp(timestamp: number, intervalMs: number): number {
  return Math.floor(timestamp / intervalMs) * intervalMs;
}

export function anonymizeValue(value: string | number, salt: string = ''): string {
  const crypto = require('crypto');
  return crypto
    .createHash('sha256')
    .update(`${value}${salt}`)
    .digest('hex');
}
