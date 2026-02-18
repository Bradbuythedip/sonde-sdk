/**
 * SONDE SDK - Basic Usage Example
 */

import SondeSDK, { SondeEventType, SensorType } from '@sonde/sdk';

async function main() {
  console.log('🚀 Initializing SONDE SDK...\n');

  // Create SDK instance
  const sdk = new SondeSDK({
    rpcEndpoint: 'https://api.mainnet-beta.solana.com',
    collectionInterval: 300000, // 5 minutes
    enableTeepin: true,
    enableBackground: true,
    privacy: {
      gpsFuzzRadius: 100,
      hashWifiSsids: true,
      anonymizeBluetooth: true,
    },
    debug: true,
  });

  // Set up event listeners
  sdk.on(SondeEventType.INITIALIZED, (event) => {
    console.log('✅ SDK Initialized');
  });

  sdk.on(SondeEventType.COLLECTION_COMPLETE, (event) => {
    console.log('📊 Data Collection Complete:', event.data);
  });

  sdk.on(SondeEventType.DATA_SUBMITTED, (event) => {
    console.log('📤 Data Submitted:', event.data.bundle.bundleId);
  });

  sdk.on(SondeEventType.REWARD_EARNED, (event) => {
    console.log('💰 Reward Earned:', event.data.reward);
  });

  // Initialize SDK
  await sdk.initialize();

  // Check TEEPIN capabilities
  const capabilities = await sdk.getTeepinCapabilities();
  console.log('\n🔐 TEEPIN Capabilities:', capabilities);

  if (capabilities.available) {
    console.log('✨ TEEPIN is available! You will earn premium rates.');
  } else {
    console.log('⚠️  TEEPIN not available. Standard rates apply.');
  }

  // Check sensor statuses
  console.log('\n📡 Sensor Status:');
  const statuses = sdk.getAllSensorStatuses();
  Object.entries(statuses).forEach(([type, status]) => {
    const icon = status === 'active' ? '🟢' : status === 'idle' ? '🟡' : '🔴';
    console.log(`${icon} ${type}: ${status}`);
  });

  // Collect data once manually
  console.log('\n📊 Collecting data manually...');
  const bundle = await sdk.collectData();
  console.log('Bundle ID:', bundle.bundleId);
  console.log('Readings:', bundle.readings.length);
  console.log('Attested:', bundle.attestation !== undefined);

  // Display individual sensor readings
  console.log('\n📈 Sensor Readings:');
  bundle.readings.forEach((reading) => {
    console.log(`\n${reading.type}:`);
    console.log(`  Quality: ${reading.quality}%`);
    console.log(`  Status: ${reading.status}`);
    console.log(`  Data:`, JSON.stringify(reading, null, 2));
  });

  // Submit data
  console.log('\n📤 Submitting data...');
  await sdk.submitData(bundle);

  // Get earnings
  const earnings = await sdk.getEarnings();
  console.log('\n💰 Earnings Summary:');
  console.log(`  Today: $${earnings.todayEarnings.toFixed(2)}`);
  console.log(`  This Week: $${earnings.weekEarnings.toFixed(2)}`);
  console.log(`  This Month: $${earnings.monthEarnings.toFixed(2)}`);
  console.log(`  All Time: $${earnings.allTimeEarnings.toFixed(2)}`);
  console.log(`  Current Streak: ${earnings.streak.current} days`);

  console.log('\n📊 Earnings by Sensor Type:');
  Object.entries(earnings.earningsByType).forEach(([type, amount]) => {
    console.log(`  ${type}: $${amount.toFixed(2)}`);
  });

  // Start automatic collection
  console.log('\n🔄 Starting automatic collection...');
  await sdk.startCollection();
  console.log('✅ Automatic collection started (every 5 minutes)');

  // Keep running for demo (in production, this runs indefinitely)
  console.log('\n⏳ Running... Press Ctrl+C to stop');

  // Graceful shutdown on Ctrl+C
  process.on('SIGINT', async () => {
    console.log('\n\n🛑 Stopping...');
    sdk.stopCollection();
    await sdk.shutdown();
    console.log('✅ SDK shutdown complete');
    process.exit(0);
  });
}

// Run example
main().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
