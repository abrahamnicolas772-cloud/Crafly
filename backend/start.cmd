@echo off
cd /d "%~dp0"
echo Migrating...
call npm.cmd run migrate
if errorlevel 1 exit /b 1
echo Seeding...
call npm.cmd run seed
if errorlevel 1 exit /b 1
echo Starting API on http://localhost:4000
call npm.cmd run dev
