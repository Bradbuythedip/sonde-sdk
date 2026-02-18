package network.sonde.sdk

import android.content.Context
import android.location.Location
import android.location.LocationManager
import android.net.wifi.WifiManager
import android.telephony.TelephonyManager
import android.telephony.SignalStrength
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/**
 * SONDE Sensor Collector - Native Android sensor data collection
 */
class SondeSensorCollector(private val context: Context) {
    
    private val telephonyManager = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
    private val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    private val bluetoothManager = context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
    private val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    private val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager

    /**
     * Collect cell signal data
     */
    suspend fun collectCellSignal(): CellSignalData {
        return try {
            val signalStrength = telephonyManager.signalStrength
            
            CellSignalData(
                rssi = signalStrength?.level ?: -1,
                rsrp = extractRsrp(signalStrength),
                rsrq = extractRsrq(signalStrength),
                networkType = getNetworkType(),
                cellId = getCellId()
            )
        } catch (e: SecurityException) {
            CellSignalData.empty()
        }
    }

    /**
     * Collect WiFi density data
     */
    suspend fun collectWifiDensity(): WifiDensityData {
        return try {
            if (!wifiManager.isWifiEnabled) {
                return WifiDensityData.empty()
            }
            
            val scanResults = wifiManager.scanResults
            val networks = scanResults.map { result ->
                WifiNetwork(
                    ssidHash = hashSsid(result.SSID),
                    signalStrength = result.level,
                    frequency = result.frequency,
                    channel = frequencyToChannel(result.frequency)
                )
            }
            
            WifiDensityData(
                networks = networks,
                totalNetworks = networks.size,
                averageSignalStrength = networks.map { it.signalStrength }.average()
            )
        } catch (e: SecurityException) {
            WifiDensityData.empty()
        }
    }

    /**
     * Collect Bluetooth proximity data
     */
    suspend fun collectBluetooth(): BluetoothData = suspendCancellableCoroutine { continuation ->
        try {
            val bluetoothAdapter = bluetoothManager.adapter
            if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled) {
                continuation.resume(BluetoothData.empty())
                return@suspendCancellableCoroutine
            }

            val scanner = bluetoothAdapter.bluetoothLeScanner
            val devices = mutableListOf<BluetoothDevice>()
            
            val callback = object : ScanCallback() {
                override fun onScanResult(callbackType: Int, result: ScanResult) {
                    devices.add(
                        BluetoothDevice(
                            deviceHash = hashMacAddress(result.device.address),
                            rssi = result.rssi,
                            deviceType = "ble"
                        )
                    )
                }

                override fun onScanFailed(errorCode: Int) {
                    continuation.resume(BluetoothData.empty())
                }
            }

            scanner?.startScan(callback)
            
            // Scan for 5 seconds
            android.os.Handler().postDelayed({
                scanner?.stopScan(callback)
                continuation.resume(
                    BluetoothData(
                        devices = devices,
                        deviceCount = devices.size
                    )
                )
            }, 5000)

            continuation.invokeOnCancellation {
                scanner?.stopScan(callback)
            }
        } catch (e: SecurityException) {
            continuation.resume(BluetoothData.empty())
        }
    }

    /**
     * Collect GPS data with fuzzing
     */
    suspend fun collectGps(fuzzRadiusMeters: Double = 100.0): GpsData {
        return try {
            val location = getLastKnownLocation() ?: return GpsData.empty()
            
            val fuzzed = fuzzLocation(
                location.latitude,
                location.longitude,
                fuzzRadiusMeters
            )
            
            GpsData(
                latitude = fuzzed.first,
                longitude = fuzzed.second,
                altitude = location.altitude,
                accuracy = fuzzRadiusMeters,
                speed = location.speed.toDouble(),
                bearing = location.bearing.toDouble(),
                fuzzed = true,
                originalAccuracy = location.accuracy.toDouble()
            )
        } catch (e: SecurityException) {
            GpsData.empty()
        }
    }

    /**
     * Collect barometer data
     */
    suspend fun collectBarometer(): BarometerData = suspendCancellableCoroutine { continuation ->
        val pressureSensor = sensorManager.getDefaultSensor(Sensor.TYPE_PRESSURE)
        
        if (pressureSensor == null) {
            continuation.resume(BarometerData.empty())
            return@suspendCancellableCoroutine
        }

        val listener = object : SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                if (event.sensor.type == Sensor.TYPE_PRESSURE) {
                    sensorManager.unregisterListener(this)
                    continuation.resume(
                        BarometerData(
                            pressure = event.values[0].toDouble(),
                            altitude = null,
                            temperature = null
                        )
                    )
                }
            }

            override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {}
        }

        sensorManager.registerListener(listener, pressureSensor, SensorManager.SENSOR_DELAY_NORMAL)
        
        continuation.invokeOnCancellation {
            sensorManager.unregisterListener(listener)
        }
    }

    // ============================================================================
    // HELPER FUNCTIONS
    // ============================================================================

    private fun getNetworkType(): String {
        return when (telephonyManager.dataNetworkType) {
            TelephonyManager.NETWORK_TYPE_NR -> "5G"
            TelephonyManager.NETWORK_TYPE_LTE -> "LTE"
            TelephonyManager.NETWORK_TYPE_HSPAP -> "4G"
            TelephonyManager.NETWORK_TYPE_UMTS -> "3G"
            TelephonyManager.NETWORK_TYPE_EDGE -> "2G"
            else -> "unknown"
        }
    }

    private fun getCellId(): String? {
        return try {
            telephonyManager.cellLocation?.toString()
        } catch (e: Exception) {
            null
        }
    }

    private fun extractRsrp(signalStrength: SignalStrength?): Int? {
        // Extract RSRP from signal strength (requires reflection or API 29+)
        return null
    }

    private fun extractRsrq(signalStrength: SignalStrength?): Int? {
        // Extract RSRQ from signal strength (requires reflection or API 29+)
        return null
    }

    private fun getLastKnownLocation(): Location? {
        return try {
            locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER)
                ?: locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER)
        } catch (e: SecurityException) {
            null
        }
    }

    private fun fuzzLocation(lat: Double, lon: Double, radiusMeters: Double): Pair<Double, Double> {
        val radiusDeg = radiusMeters / 111000.0
        val angle = Math.random() * 2 * Math.PI
        val distance = Math.random() * radiusDeg
        
        val deltaLat = distance * Math.cos(angle)
        val deltaLon = distance * Math.sin(angle) / Math.cos(Math.toRadians(lat))
        
        return Pair(lat + deltaLat, lon + deltaLon)
    }

    private fun hashSsid(ssid: String): String {
        return android.util.Base64.encodeToString(
            java.security.MessageDigest.getInstance("SHA-256").digest(ssid.toByteArray()),
            android.util.Base64.NO_WRAP
        )
    }

    private fun hashMacAddress(mac: String): String {
        return android.util.Base64.encodeToString(
            java.security.MessageDigest.getInstance("SHA-256").digest(mac.toByteArray()),
            android.util.Base64.NO_WRAP
        )
    }

    private fun frequencyToChannel(frequency: Int): Int {
        return when {
            frequency in 2412..2484 -> (frequency - 2412) / 5 + 1
            frequency in 5170..5825 -> (frequency - 5170) / 5 + 34
            else -> 0
        }
    }
}

// ============================================================================
// DATA CLASSES
// ============================================================================

data class CellSignalData(
    val rssi: Int,
    val rsrp: Int?,
    val rsrq: Int?,
    val networkType: String,
    val cellId: String?
) {
    companion object {
        fun empty() = CellSignalData(-1, null, null, "unknown", null)
    }
}

data class WifiDensityData(
    val networks: List<WifiNetwork>,
    val totalNetworks: Int,
    val averageSignalStrength: Double
) {
    companion object {
        fun empty() = WifiDensityData(emptyList(), 0, 0.0)
    }
}

data class WifiNetwork(
    val ssidHash: String,
    val signalStrength: Int,
    val frequency: Int,
    val channel: Int
)

data class BluetoothData(
    val devices: List<BluetoothDevice>,
    val deviceCount: Int
) {
    companion object {
        fun empty() = BluetoothData(emptyList(), 0)
    }
}

data class BluetoothDevice(
    val deviceHash: String,
    val rssi: Int,
    val deviceType: String
)

data class GpsData(
    val latitude: Double,
    val longitude: Double,
    val altitude: Double?,
    val accuracy: Double,
    val speed: Double,
    val bearing: Double,
    val fuzzed: Boolean,
    val originalAccuracy: Double
) {
    companion object {
        fun empty() = GpsData(0.0, 0.0, null, 0.0, 0.0, 0.0, false, 0.0)
    }
}

data class BarometerData(
    val pressure: Double,
    val altitude: Double?,
    val temperature: Double?
) {
    companion object {
        fun empty() = BarometerData(0.0, null, null)
    }
}
