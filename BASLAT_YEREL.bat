@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
    echo Yerel onizleme icin Python Launcher bulunamadi.
    echo GitHub Pages adresinden kullanmak icin Python gerekmez.
    echo Node kuruluysa npm start komutunu da kullanabilirsiniz.
    pause
    exit /b 1
)
echo Tarayicinizda http://localhost:8080 adresini acin.
echo Kapatmak icin bu pencerede Ctrl+C kullanin.
py -3 -m http.server 8080 --bind 127.0.0.1
if errorlevel 1 pause
