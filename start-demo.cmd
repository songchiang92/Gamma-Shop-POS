@echo off
rem Starts Gamma Shop with fresh demo data. Your own shop data is not touched.
cd /d "%~dp0"
node demo\start.js %*
pause
