@echo off
title VendIA - Sistema de Gestion de Ventas Multiplataforma SOA
cd /d "%~dp0"
echo ====================================================================
echo   INICIANDO VENDIA (SOA + NUBE + INTELIGENCIA ARTIFICIAL)
echo ====================================================================
echo Levantando microservicios, API Gateway y Frontend Web...
set NODE_OPTIONS=--dns-result-order=ipv4first
node scripts/start-all.js
pause
