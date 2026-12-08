#!/usr/bin/env bash
set -euo pipefail
# No private signing material is needed to build the APK.
if [[ "${ORVILO_OTA_ENABLED:-false}" != "true" ]]; then
  exit 0
fi
: "${ORVILO_OTA_CERT_PEM:?Set repository variable ORVILO_OTA_CERT_PEM (public certificate only)}"
umask 077
mkdir -p .ota
printf '%s\n' "$ORVILO_OTA_CERT_PEM" > .ota/certificate.pem
openssl x509 -in .ota/certificate.pem -noout -checkend 0
