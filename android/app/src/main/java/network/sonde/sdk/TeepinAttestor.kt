package network.sonde.sdk

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.google.gson.Gson
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.Signature
import javax.crypto.KeyGenerator

/**
 * TEEPIN Attestor - Hardware attestation for Seeker devices
 */
class TeepinAttestor(private val context: Context) {
    
    private val keyStore: KeyStore = KeyStore.getInstance("AndroidKeyStore").apply {
        load(null)
    }
    
    private val gson = Gson()
    
    companion object {
        private const val KEY_ALIAS = "sonde_teepin_key"
        private const val KEYSTORE_PROVIDER = "AndroidKeyStore"
    }

    /**
     * Check if TEEPIN is available on this device
     */
    fun isTeepinAvailable(): Boolean {
        return try {
            // Check if this is a Seeker device
            val isSeeker = android.os.Build.MODEL.contains("Seeker", ignoreCase = true) ||
                          android.os.Build.MANUFACTURER.contains("Solana", ignoreCase = true)
            
            // Check if hardware-backed keystore is available
            val hasHardwareKeystore = context.packageManager.hasSystemFeature("android.hardware.keystore")
            
            isSeeker && hasHardwareKeystore
        } catch (e: Exception) {
            false
        }
    }

    /**
     * Initialize TEEPIN and generate attestation keys
     */
    fun initialize() {
        if (!keyStore.containsAlias(KEY_ALIAS)) {
            generateAttestationKey()
        }
    }

    /**
     * Attest a data bundle
     */
    fun attestBundle(bundleData: Map<String, Any>): AttestationResult {
        if (!isTeepinAvailable()) {
            throw IllegalStateException("TEEPIN not available on this device")
        }

        val nonce = generateNonce()
        val timestamp = System.currentTimeMillis()
        
        val payload = mapOf(
            "bundleId" to bundleData["bundleId"],
            "timestamp" to timestamp,
            "deviceId" to bundleData["deviceId"],
            "readingsCount" to bundleData["readingsCount"],
            "nonce" to nonce
        )

        val payloadJson = gson.toJson(payload)
        val signature = signData(payloadJson.toByteArray())
        val token = Base64.encodeToString(payloadJson.toByteArray(), Base64.NO_WRAP)

        return AttestationResult(
            token = token,
            signature = signature,
            certificateChain = getCertificateChain(),
            hwTimestamp = timestamp,
            nonce = nonce,
            version = "1.0",
            integrity = getIntegrityVerdict()
        )
    }

    /**
     * Get TEEPIN capabilities
     */
    fun getCapabilities(): TeepinCapabilities {
        val available = isTeepinAvailable()
        
        return TeepinCapabilities(
            available = available,
            version = if (available) "1.0" else null,
            features = TeepinFeatures(
                attestation = available,
                secureStorage = available,
                biometric = context.packageManager.hasSystemFeature("android.hardware.fingerprint"),
                locationAttestation = available,
                sensorAttestation = available
            )
        )
    }

    // ============================================================================
    // PRIVATE METHODS
    // ============================================================================

    private fun generateAttestationKey() {
        val keyPairGenerator = KeyPairGenerator.getInstance(
            KeyProperties.KEY_ALGORITHM_EC,
            KEYSTORE_PROVIDER
        )

        val parameterSpec = KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        ).apply {
            setDigests(KeyProperties.DIGEST_SHA256)
            setUserAuthenticationRequired(false)
            setInvalidatedByBiometricEnrollment(false)
            
            // Request hardware attestation (Seeker-specific)
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) {
                setAttestationChallenge("sonde-attest".toByteArray())
            }
        }.build()

        keyPairGenerator.initialize(parameterSpec)
        keyPairGenerator.generateKeyPair()
    }

    private fun signData(data: ByteArray): String {
        val privateKey = keyStore.getKey(KEY_ALIAS, null) as? java.security.PrivateKey
            ?: throw IllegalStateException("Attestation key not found")

        val signature = Signature.getInstance("SHA256withECDSA").apply {
            initSign(privateKey)
            update(data)
        }

        val signatureBytes = signature.sign()
        return Base64.encodeToString(signatureBytes, Base64.NO_WRAP)
    }

    private fun getCertificateChain(): List<String> {
        val certificates = keyStore.getCertificateChain(KEY_ALIAS) ?: return emptyList()
        
        return certificates.map { cert ->
            Base64.encodeToString(cert.encoded, Base64.NO_WRAP)
        }
    }

    private fun getIntegrityVerdict(): IntegrityVerdict {
        // In production, this would query Play Integrity API or Seeker-specific API
        return IntegrityVerdict(
            basicIntegrity = true,
            ctsProfileMatch = true,
            evaluationType = "HARDWARE_BACKED"
        )
    }

    private fun generateNonce(): String {
        val random = java.security.SecureRandom()
        val bytes = ByteArray(16)
        random.nextBytes(bytes)
        return Base64.encodeToString(bytes, Base64.NO_WRAP)
    }
}

// ============================================================================
// DATA CLASSES
// ============================================================================

data class AttestationResult(
    val token: String,
    val signature: String,
    val certificateChain: List<String>,
    val hwTimestamp: Long,
    val nonce: String,
    val version: String,
    val integrity: IntegrityVerdict
)

data class TeepinCapabilities(
    val available: Boolean,
    val version: String?,
    val features: TeepinFeatures
)

data class TeepinFeatures(
    val attestation: Boolean,
    val secureStorage: Boolean,
    val biometric: Boolean,
    val locationAttestation: Boolean,
    val sensorAttestation: Boolean
)

data class IntegrityVerdict(
    val basicIntegrity: Boolean,
    val ctsProfileMatch: Boolean,
    val evaluationType: String
)
