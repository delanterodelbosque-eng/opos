#!/usr/bin/env bash
# Programar con cron (crontab -e):
#   30 8 * * *  cd /ruta/oposiciones-cadiz && ./scripts/semanal.sh --diario >> informes/semanal.log 2>&1
#   0 7 * * 1   cd /ruta/oposiciones-cadiz && ./scripts/semanal.sh          >> informes/semanal.log 2>&1
cd "$(dirname "$0")/.."
exec "$(command -v python3 || command -v python)" scripts/semanal.py "$@"
