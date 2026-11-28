#!/usr/bin/env bash
# Saves your sending Gmail details to .env.local. The password is typed hidden and never printed.
set -e
cd "$(dirname "$0")/.."
read -r -p "Sending Gmail address (e.g. jobping.alerts@gmail.com): " USER_EMAIL
read -r -s -p "Gmail APP PASSWORD (16 letters, spaces are fine; hidden): " APP_PASS; echo
APP_PASS="${APP_PASS// /}"
if [ -z "$USER_EMAIL" ] || [ ${#APP_PASS} -lt 12 ]; then echo "That doesn't look right. Nothing saved."; exit 1; fi
touch .env.local; chmod 600 .env.local
grep -v -E '^(SMTP_USER|SMTP_PASS|SMTP_HOST|SMTP_PORT|EMAIL_FROM)=' .env.local > .env.local.tmp || true
{
  cat .env.local.tmp
  echo "SMTP_USER=$USER_EMAIL"
  echo "SMTP_PASS=$APP_PASS"
  echo "EMAIL_FROM=\"JobPing <$USER_EMAIL>\""
} > .env.local
rm -f .env.local.tmp; chmod 600 .env.local
echo "Saved to .env.local. To test now:  npx tsx scripts/digest.mts --all"
