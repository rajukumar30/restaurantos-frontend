const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  if (process.env.ORVILO_OTA_ENABLED !== 'true') {
    return { ...config, updates: { enabled: false } };
  }
  const certPath = path.join(__dirname, '.ota', 'certificate.pem');
  if (!fs.existsSync(certPath)) throw new Error('Signed OTA configuration is incomplete: public certificate required.');
  const { X509Certificate } = require('node:crypto');
  const cert = new X509Certificate(fs.readFileSync(certPath));
  if (cert.publicKey.asymmetricKeyType !== 'rsa' || cert.publicKey.asymmetricKeyDetails.modulusLength < 2048 ||
      Date.parse(cert.validFrom) > Date.now() || Date.parse(cert.validTo) <= Date.now()) {
    throw new Error('OTA certificate must be a currently valid RSA certificate of at least 2048 bits.');
  }
  return {
    ...config,
    runtimeVersion: require('./scripts/ota-runtime.cjs')(),
    updates: {
      enabled: true,
      url: 'https://orvilo-business-updates.vercel.app/api/manifest',
      requestHeaders: { 'expo-channel-name': 'orvilo-testing' },
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      codeSigningCertificate: './.ota/certificate.pem',
      codeSigningMetadata: { keyid: 'main', alg: 'rsa-v1_5-sha256' },
    },
  };
};
