# Programador de tareas de Windows (dos tareas):
#   diaria:  powershell.exe -ExecutionPolicy Bypass -File "C:\ruta\oposiciones-cadiz\scripts\semanal.ps1" --diario
#   semanal: powershell.exe -ExecutionPolicy Bypass -File "C:\ruta\oposiciones-cadiz\scripts\semanal.ps1"
Set-Location (Join-Path $PSScriptRoot "..")
python scripts\semanal.py @args *>> informes\semanal.log
