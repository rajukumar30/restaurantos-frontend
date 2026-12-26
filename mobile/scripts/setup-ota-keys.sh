#!/usr/bin/env bash
set -euo pipefail
repo=rajukumar30/restaurantos-frontend
environment=android-ota-testing
command -v gh >/dev/null || { echo 'Install GitHub CLI first.'; exit 1; }
command -v openssl >/dev/null || { echo 'Install OpenSSL first.'; exit 1; }
gh auth status --hostname github.com
# Require an existing protected environment; never overwrite its settings.
gh api "repos/$repo/environments/$environment" --silent || { echo 'Create android-ota-testing environment in GitHub Settings first.'; exit 1; }
dir="${1:-$HOME/.orvilo-ota-testing}"
umask 077
mkdir -p "$dir"
chmod 700 "$dir"
key="$dir/private-key.pem"
cert="$dir/certificate.pem"
if [[ -e "$key" || -e "$cert" ]]; then
 [[ -s "$key" && -s "$cert" ]] || { echo 'Incomplete key pair; restore backup before proceeding.'; exit 1; }
 echo 'Using existing local signing pair; not rotating.'
else
 openssl req -x509 -newkey rsa:3072 -sha256 -days 365 -nodes -keyout "$key" -out "$cert" -subj '/CN=Orvilo Testing OTA' -addext 'basicConstraints=critical,CA:FALSE' -addext 'keyUsage=critical,digitalSignature' -addext 'extendedKeyUsage=codeSigning'
fi
openssl x509 -in "$cert" -checkend 86400 -noout
certpub="$(openssl x509 -in "$cert" -pubkey -noout | openssl pkey -pubin -outform DER | openssl dgst -sha256)"
keypub="$(openssl pkey -in "$key" -pubout -outform DER | openssl dgst -sha256)"
test "$certpub" = "$keypub"
gh secret set ORVILO_OTA_PRIVATE_KEY --repo "$repo" --env "$environment" < "$key"
gh variable set ORVILO_OTA_CERT_PEM --repo "$repo" --body "$(cat "$cert")"
echo 'Key securely uploaded; certificate variable set. Back up the local key securely.'
echo 'OTA remains disabled. Set ORVILO_OTA_ENABLED=true only after environment branch/reviewer rules are reviewed.'
