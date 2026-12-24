@echo off
title Batmanda Kos - bu pencere acikken oyun calisir
cd /d "%~dp0"
rem Oyun zaten calisiyorsa yalniz tarayiciyi ac
curl -s -o nul -m 3 http://localhost:5173/ && (start "" http://localhost:5173/ & exit /b)
call npx vite yetistir --port 5173 --strictPort --open
pause
