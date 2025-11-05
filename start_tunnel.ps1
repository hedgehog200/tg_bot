# Cloudflared Tunnel Startup Script
# Run this script in a separate PowerShell window BEFORE running main.py

Write-Host ''
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host '  Starting Cloudflared tunnel on port 8000...' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ''
Write-Host 'Instructions:' -ForegroundColor Yellow
Write-Host '  1. After startup, copy the HTTPS URL (starts with https://)' -ForegroundColor White
Write-Host "  2. Add '/webapp' to it" -ForegroundColor White
Write-Host '  3. In another PowerShell window, run:' -ForegroundColor White
Write-Host '     $env:WEBAPP_URL="https://your-tunnel-url/webapp"' -ForegroundColor Green
Write-Host ''
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host 'Cloudflared output:' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ''

# Start cloudflared
cloudflared tunnel --url http://localhost:8000
