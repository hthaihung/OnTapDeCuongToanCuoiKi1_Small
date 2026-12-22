@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
cd /d "%~dp0"
title Deploy Toan 11 - Cloudflare Pages (Wrangler)

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js. Vui long cai dat Node.js truoc khi trien khai.
  pause
  exit /b 1
)

if not exist ".local-bank\bank-data\manifest.json" (
  echo [LOI] Khong tim thay .local-bank\bank-data\manifest.json.
  echo Du lieu da kiem chung 422 cau can ton tai cuc bo truoc khi dong goi.
  pause
  exit /b 1
)

set "PROJECT=%CF_PAGES_PROJECT%"
set "BRANCH=private-preview"
set "IS_PROD=0"

if not "%~1"=="" (
  if /i "%~1"=="--production" (
    set "IS_PROD=1"
  ) else (
    set "PROJECT=%~1"
  )
)

if /i "%~2"=="--production" (
  set "IS_PROD=1"
) else if not "%~2"=="" (
  set "BRANCH=%~2"
)

if "!PROJECT!"=="" (
  set /p "PROJECT=Nhap ten Cloudflare Pages project hien co (vi du: on-tap-toan-11): "
)
if "!PROJECT!"=="" (
  echo [HUY] Ten Cloudflare Pages project khong duoc de trong.
  pause
  exit /b 1
)

if "!IS_PROD!"=="1" (
  set "BRANCH=master"
  echo.
  echo [CANH BAO BAO MAT] Ban dang chon trien khai vao nhanh PRODUCTION ^(master^).
  echo Goi dist-cloudflare/ chua 422 cau de goc va anh bank-media/.
  echo CHI tiep tuc neu ban DA BAT Cloudflare Access cho ten mien chinh hoac chap nhan cong khai.
  set /p "CONFIRM=Go chinh xac PUBLIC-PRODUCTION de xac nhan: "
  if not "!CONFIRM!"=="PUBLIC-PRODUCTION" (
    echo [HUY] Da huy trien khai production de bao ve tai lieu goc.
    pause
    exit /b 1
  )
) else (
  echo.
  echo [CHE DO MAC DINH AN TOAN] Trien khai PREVIEW tren nhanh "!BRANCH!" ^(khong ghi de production^).
  echo Luu y: Vao Cloudflare Zero Trust ^> Access de khoa preview URL ^(*.!PROJECT!.pages.dev^) truoc khi chia se.
)

set "WRANGLER=npx.cmd --yes wrangler"
where wrangler >nul 2>nul
if not errorlevel 1 (
  set "WRANGLER=wrangler"
)

echo.
echo [1/4] Kiem tra dang nhap Cloudflare Wrangler...
call !WRANGLER! whoami >nul 2>nul
if errorlevel 1 (
  echo Ban chua dang nhap Wrangler. Dang mo trinh duyet de dang nhap Cloudflare...
  call !WRANGLER! login
  if errorlevel 1 (
    echo [LOI] Dang nhap Wrangler that bai.
    pause
    exit /b 1
  )
)

echo.
echo [2/4] Dong goi dist-cloudflare/ tu du lieu da kiem chung (.local-bank)...
call npm.cmd run build:cloudflare
if errorlevel 1 (
  echo [LOI] build:cloudflare that bai.
  pause
  exit /b 1
)

echo.
echo [3/4] Trien khai dist-cloudflare/ len Cloudflare Pages (project: !PROJECT!, branch: !BRANCH!)...
call !WRANGLER! pages deploy "dist-cloudflare" --project-name="!PROJECT!" --branch="!BRANCH!"
if errorlevel 1 (
  echo [LOI] Trien khai Wrangler that bai. Kiem tra lai ten project va quyen tai khoan.
  pause
  exit /b 1
)

echo.
echo [4/4] Xac minh manifest.json, shards JSON va hinh anh sau trien khai...
set /p "DEPLOY_URL=Dan URL deployment vua duoc Wrangler in ra (hoac Enter de bo qua): "
if not "!DEPLOY_URL!"=="" (
  call npm.cmd run verify:deploy -- "!DEPLOY_URL!"
) else (
  echo Da bo qua buoc xac minh tu dong. Ban co the chay sau:
  echo   npm.cmd run verify:deploy -- https://!BRANCH!.!PROJECT!.pages.dev
)

echo.
echo [HOAN TAT] Luu y kiem tra Cloudflare Access (Zero Trust) de dam bao tai lieu goc khong bi mo cong khai.
pause
