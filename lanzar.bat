@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 ( py -3 launcher.py %* & goto fin )
where python >nul 2>nul
if %errorlevel%==0 ( python launcher.py %* & goto fin )
echo Necesitas Python 3.9 o superior: https://www.python.org/downloads/  (marca "Add Python to PATH")
:fin
pause
