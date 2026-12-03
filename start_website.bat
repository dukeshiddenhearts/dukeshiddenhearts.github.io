@echo off
cd /d "%~dp0"
echo Starting Dukes & Hidden Hearts Audio Website on http://localhost:8088 ...
start "" http://localhost:8088
python -m http.server 8088
