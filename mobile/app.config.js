const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  if (process.env.ORVILO_OTA_ENABLED !== 'true') {
    return { ...config, updates: { enabled: false } };
  }
  const projectId = process.env.ORVILO_EXPO_PROJECT_ID || '';
  const owner = process.env.ORVILO_EXPO_OWNER || '';
  const certPath = path.join(__dirname, '.ota', 'certificate.pem');
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(projectId) ||
      !/^[a-zA-Z0-9_-]+$/.test(owner) || !fs.existsSync(certPath)) {
    throw new Error('Signed OTA configuration is incomplete: project ID, owner and public certificate required.');
  }
  const { X509Certificate } = require('node:crypto');
  const cert = new X509Certificate(fs.readFileSync(certPath));
  if (cert.publicKey.asymmetricKeyType !== 'rsa' || cert.publicKey.asymmetricKeyDetails.modulusLength < 2048 ||
      Date.parse(cert.validFrom) > Date.now() || Date.parse(cert.validTo) <= Date.now()) {
    throw new Error('OTA certificate must be a currently valid RSA certificate of at least 2048 bits.');
  }
  return {
    ...config, owner,
    extra: { ...config.extra, eas: { projectId } },
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      enabled: true,
      url: 'https://u.expo.dev/' + projectId,
      requestHeaders: { 'expo-channel-name': 'orvilo-testing' },
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      codeSigningCertificate: './.ota/certificate.pem',
      codeSigningMetadata: { keyid: 'main', alg: 'rsa-v1_5-sha256' },
    },
  };
};
