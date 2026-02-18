# SONDE SDK

> **Complete SDK for Spatial Oracle Network for Decentralized Environments**

Turn your Solana Seeker device into a passive income generator by collecting anonymized sensor data with hardware attestation.

## 🚀 Features

- ✅ **7 Sensor Data Streams**: Cell Signal, WiFi, Bluetooth, GPS, Motion, Barometer, Network Speed
- ✅ **TEEPIN Hardware Attestation**: Seeker-exclusive cryptographic signing
- ✅ **Privacy-First**: Location fuzzing, SSID hashing, data anonymization
- ✅ **Solana Integration**: Native blockchain rewards
- ✅ **TypeScript + Kotlin**: Cross-platform support
- ✅ **Production-Ready**: Full error handling, logging, storage

## 📦 Installation

### NPM/Yarn
```bash
npm install @sonde/sdk
# or
yarn add @sonde/sdk
```

### From Source
```bash
git clone https://github.com/Bradbuythedip/sonde-sdk.git
cd sonde-sdk
npm install
npm run build
```

## 🎯 Quick Start

### JavaScript/TypeScript

```typescript
import SondeSDK from '@sonde/sdk';

// Initialize SDK
const sdk = new SondeSDK({
  rpcEndpoint: 'https://api.mainnet-beta.solana.com',
  enableTeepin: true,
  collectionInterval: 300000, // 5 minutes
  privacy: {
    gpsFuzzRadius: 100, // meters
    hashWifiSsids: true,
    anonymizeBluetooth: true,
  },
});

// Initialize and start
await sdk.initialize();
await sdk.startCollection();

// Listen for events
sdk.on('reward_earned', (event) => {
  console.log('Earned:', event.data.reward);
});

// Get earnings
const earnings = await sdk.getEarnings();
console.log('Total:', earnings.totalEarnings);
```

### Android (Kotlin)

```kotlin
import network.sonde.sdk.SondeSensorCollector
import network.sonde.sdk.TeepinAttestor

// Initialize sensor collector
val collector = SondeSensorCollector(context)

// Collect cell signal data
val cellData = collector.collectCellSignal()
println("RSSI: ${cellData.rssi}, Type: ${cellData.networkType}")

// Collect GPS with fuzzing
val gpsData = collector.collectGps(fuzzRadiusMeters = 100.0)
println("Location: ${gpsData.latitude}, ${gpsData.longitude} (fuzzed)")

// Initialize TEEPIN
val attestor = TeepinAttestor(context)
if (attestor.isTeepinAvailable()) {
    attestor.initialize()
    
    val bundleData = mapOf(
        "bundleId" to "abc123",
        "deviceId" to "xyz789",
        "readingsCount" to 7
    )
    
    val attestation = attestor.attestBundle(bundleData)
    println("Attestation: ${attestation.signature}")
}
```

## 📚 API Reference

### SondeSDK

#### Constructor

```typescript
new SondeSDK(config: SondeConfig)
```

#### Configuration Options

```typescript
interface SondeConfig {
  rpcEndpoint: string;                    // Solana RPC endpoint
  collectionInterval?: number;            // Collection interval (ms)
  enableTeepin?: boolean;                 // Enable TEEPIN attestation
  enableBackground?: boolean;             // Background collection
  privacy?: PrivacyConfig;                // Privacy settings
  quality?: QualityConfig;                // Quality thresholds
  walletPublicKey?: PublicKey | string;   // Reward wallet
  apiEndpoint?: string;                   // API endpoint
  debug?: boolean;                        // Debug logging
}
```

#### Methods

##### initialize()
```typescript
await sdk.initialize(): Promise<void>
```
Initialize SDK and all subsystems.

##### startCollection()
```typescript
await sdk.startCollection(): Promise<void>
```
Start automatic periodic data collection.

##### stopCollection()
```typescript
sdk.stopCollection(): void
```
Stop automatic data collection.

##### collectData()
```typescript
await sdk.collectData(): Promise<SensorBundle>
```
Manually collect data once from all sensors.

##### submitData()
```typescript
await sdk.submitData(bundle: SensorBundle): Promise<void>
```
Submit collected data to SONDE network.

##### getEarnings()
```typescript
await sdk.getEarnings(): Promise<EarningsData>
```
Get current earnings statistics.

##### getTeepinCapabilities()
```typescript
await sdk.getTeepinCapabilities(): Promise<TeepinCapabilities>
```
Check TEEPIN hardware capabilities.

##### getSensorStatus()
```typescript
sdk.getSensorStatus(type: SensorType): SensorStatus
```
Get status of specific sensor.

##### setSensorEnabled()
```typescript
await sdk.setSensorEnabled(type: SensorType, enabled: boolean): Promise<void>
```
Enable or disable specific sensor.

#### Events

```typescript
sdk.on('initialized', (event) => {});
sdk.on('collection_start', (event) => {});
sdk.on('collection_complete', (event) => {});
sdk.on('data_submitted', (event) => {});
sdk.on('reward_earned', (event) => {});
sdk.on('sensor_status_changed', (event) => {});
sdk.on('permission_granted', (event) => {});
sdk.on('permission_denied', (event) => {});
```

### Sensor Types

```typescript
enum SensorType {
  CELL_SIGNAL = 'cell_signal',
  WIFI_DENSITY = 'wifi_density',
  BLUETOOTH = 'bluetooth',
  GPS = 'gps',
  MOTION = 'motion',
  BAROMETER = 'barometer',
  NETWORK_SPEED = 'network_speed',
}
```

### Sensor Data Structures

#### CellSignalReading
```typescript
interface CellSignalReading {
  type: 'cell_signal';
  rssi: number;                // Signal strength (dBm)
  rsrp?: number;               // Reference Signal Received Power
  rsrq?: number;               // Reference Signal Received Quality
  snr?: number;                // Signal to Noise Ratio
  networkType: '5G' | 'LTE' | '4G' | '3G' | '2G' | 'unknown';
  quality: number;             // 0-100
  timestamp: number;
}
```

#### WifiDensityReading
```typescript
interface WifiDensityReading {
  type: 'wifi_density';
  networks: Array<{
    ssidHash: string;          // SHA-256 of SSID
    signalStrength: number;    // dBm
    frequency: number;         // MHz
    channel?: number;
  }>;
  totalNetworks: number;
  averageSignalStrength: number;
  quality: number;
  timestamp: number;
}
```

#### GpsReading
```typescript
interface GpsReading {
  type: 'gps';
  latitude: number;            // Fuzzed
  longitude: number;           // Fuzzed
  altitude?: number;
  accuracy: number;            // Fuzz radius
  speed?: number;
  bearing?: number;
  fuzzed: boolean;             // Always true
  originalAccuracy?: number;
  quality: number;
  timestamp: number;
}
```

## 🔐 Privacy

### What is NOT Collected
- ❌ Personal information (name, email, contacts)
- ❌ Browsing history
- ❌ Photos or files
- ❌ WiFi passwords
- ❌ Bluetooth MAC addresses (hashed)
- ❌ Precise GPS (fuzzed to ~100m)

### What IS Collected
- ✅ Anonymized sensor readings
- ✅ Fuzzed location (~100m radius)
- ✅ Hashed WiFi SSIDs
- ✅ Bluetooth device counts only
- ✅ Cell signal quality metrics
- ✅ Network performance data

### Privacy Settings

```typescript
privacy: {
  gpsFuzzRadius: 100,           // GPS fuzzing radius (meters)
  hashWifiSsids: true,           // Hash WiFi SSIDs
  anonymizeBluetooth: true,      // Anonymize Bluetooth data
  roundTimestamps: true,         // Round to 5-minute intervals
  enableLocation: true,          // Enable GPS collection
  enableWifi: true,              // Enable WiFi scanning
  enableBluetooth: true,         // Enable Bluetooth scanning
}
```

## 🛡️ TEEPIN Attestation

TEEPIN (Trusted Execution Environment with Proof-of-Integrity) is available exclusively on Solana Seeker devices.

### Features
- **Hardware-backed signing**: All data cryptographically signed by secure enclave
- **Unfakeable**: Cannot be spoofed or emulated
- **Certificate chain**: Full attestation certificate verification
- **Premium pricing**: Enterprise buyers pay 3-10x more for attested data

### Usage

```typescript
// Check TEEPIN availability
const capabilities = await sdk.getTeepinCapabilities();

if (capabilities.available) {
  console.log('TEEPIN available!');
  console.log('Version:', capabilities.version);
  console.log('Features:', capabilities.features);
}

// Data automatically attested when enableTeepin: true
const bundle = await sdk.collectData();
console.log('Attested:', bundle.attestation !== undefined);
```

### Android Native

```kotlin
val attestor = TeepinAttestor(context)

// Check availability
val isAvailable = attestor.isTeepinAvailable()

// Initialize
attestor.initialize()

// Attest data
val attestation = attestor.attestBundle(bundleData)
println("Signature: ${attestation.signature}")
println("Hardware timestamp: ${attestation.hwTimestamp}")
```

## 📊 Earnings

### Earning Potential

| Sensor Type | Value/Month | Frequency |
|-------------|-------------|-----------|
| Cell Signal | $2-4 | Every 5 min |
| WiFi Density | $1-3 | Every 5 min |
| Bluetooth | $0.50-2 | Every 5 min |
| GPS | $1-3 | Every 5 min |
| Motion | $0.50-2 | Every 5 min |
| Barometer | $0.50-2 | Every 5 min |
| Network Speed | $1-3 | Every 5 min |
| **TOTAL** | **$5-25/mo** | |

### Bonus Multipliers
- **TEEPIN Attestation**: 3-10x premium
- **Data Quality**: Up to 2x
- **Geographic Rarity**: Up to 3x
- **Streak Bonus**: +10% per 7 days
- **Uptime**: +20% for 95%+ uptime

### Get Earnings

```typescript
const earnings = await sdk.getEarnings();

console.log('Today:', earnings.todayEarnings);
console.log('Week:', earnings.weekEarnings);
console.log('Month:', earnings.monthEarnings);
console.log('All Time:', earnings.allTimeEarnings);
console.log('Streak:', earnings.streak.current, 'days');

// Breakdown by sensor type
Object.entries(earnings.earningsByType).forEach(([type, amount]) => {
  console.log(`${type}: $${amount}`);
});
```

## 🔧 Android Integration

### Permissions

Add to `AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
<uses-permission android:name="android.permission.CHANGE_WIFI_STATE" />
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.READ_PHONE_STATE" />
```

### Gradle

```gradle
dependencies {
    implementation 'network.sonde:sdk:1.0.0'
    implementation 'com.solanamobile:mobile-wallet-adapter-clientlib-ktx:2.0.0'
}
```

### Background Service

```kotlin
class SondeBackgroundService : Service() {
    private val collector by lazy { SondeSensorCollector(this) }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Collect data every 5 minutes
        return START_STICKY
    }
}
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

## 📱 Example Apps

### React Native

```typescript
import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import SondeSDK from '@sonde/sdk';

function App() {
  const [earnings, setEarnings] = useState(0);
  const [sdk] = useState(() => new SondeSDK({
    rpcEndpoint: 'https://api.mainnet-beta.solana.com',
    enableTeepin: true,
  }));

  useEffect(() => {
    sdk.initialize().then(() => {
      sdk.startCollection();
    });

    sdk.on('reward_earned', async () => {
      const data = await sdk.getEarnings();
      setEarnings(data.totalEarnings);
    });

    return () => {
      sdk.stopCollection();
      sdk.shutdown();
    };
  }, []);

  return (
    <View>
      <Text>Total Earnings: ${earnings}</Text>
    </View>
  );
}
```

### Web PWA

```typescript
import SondeSDK from '@sonde/sdk';

const sdk = new SondeSDK({
  rpcEndpoint: 'https://api.mainnet-beta.solana.com',
  enableTeepin: false, // TEEPIN only on Seeker
});

await sdk.initialize();
await sdk.startCollection();

// Update UI
sdk.on('data_submitted', async () => {
  const earnings = await sdk.getEarnings();
  document.getElementById('earnings').textContent = `$${earnings.todayEarnings}`;
});
```

## 📖 Documentation

- [API Reference](./docs/API.md)
- [Android Native Module](./docs/ANDROID.md)
- [TEEPIN Integration](./docs/TEEPIN.md)
- [Privacy & Security](./docs/PRIVACY.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)

## 🤝 Contributing

We welcome contributions! See [CONTRIBUTING.md](./CONTRIBUTING.md).

## 📄 License

MIT License - see [LICENSE](./LICENSE)

## 📞 Support

- **Email**: dev@sonde.network
- **Discord**: [discord.gg/sonde](https://discord.gg/sonde)
- **GitHub Issues**: [github.com/Bradbuythedip/sonde-sdk/issues](https://github.com/Bradbuythedip/sonde-sdk/issues)

## 🙏 Acknowledgments

- Solana Mobile team for TEEPIN technology
- Seeker device community
- Open source contributors

---

**Built with ❤️ for the decentralized future**

[![NPM Version](https://img.shields.io/npm/v/@sonde/sdk)](https://www.npmjs.com/package/@sonde/sdk)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Documentation](https://img.shields.io/badge/docs-available-brightgreen)](./docs)
