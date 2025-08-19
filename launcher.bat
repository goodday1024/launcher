@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo    Minecraft 启动器 - Windows 版本
echo ========================================
echo.

REM 检查 Node.js 是否安装
echo [1/6] 检查 Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: 未找到 Node.js
    echo 请从 https://nodejs.org/ 下载并安装 Node.js
    pause
    exit /b 1
)
echo ✅ Node.js 已安装

REM 检查 npm 是否安装
echo [2/6] 检查 npm...
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: 未找到 npm
    echo npm 通常与 Node.js 一起安装，请重新安装 Node.js
    pause
    exit /b 1
)
echo ✅ npm 已安装
echo.

REM 检查并清理端口占用
echo [3/6] 检查端口占用...

REM 检查端口 3000
netstat -ano | findstr :3000 >nul 2>&1
if not errorlevel 1 (
    echo ⚠️  端口 3000 被占用，正在清理...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
        taskkill /PID %%a /F >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
    echo ✅ 端口 3000 已清理
) else (
    echo ✅ 端口 3000 可用
)

REM 检查端口 3001
netstat -ano | findstr :3001 >nul 2>&1
if not errorlevel 1 (
    echo ⚠️  端口 3001 被占用，正在清理...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
        taskkill /PID %%a /F >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
    echo ✅ 端口 3001 已清理
) else (
    echo ✅ 端口 3001 可用
)
echo.

REM 安装后端依赖
echo [4/6] 检查后端依赖...
cd /d "%~dp0server"
if not exist "node_modules" (
    echo 📦 安装后端依赖...
    npm install
    if errorlevel 1 (
        echo ❌ 后端依赖安装失败
        pause
        exit /b 1
    )
    echo ✅ 后端依赖安装完成
) else (
    echo ✅ 后端依赖已存在
)

REM 安装前端依赖
echo [5/6] 检查前端依赖...
cd /d "%~dp0client"
if not exist "node_modules" (
    echo 📦 安装前端依赖...
    npm install
    if errorlevel 1 (
        echo ❌ 前端依赖安装失败
        pause
        exit /b 1
    )
    echo ✅ 前端依赖安装完成
) else (
    echo ✅ 前端依赖已存在
)
echo.

REM 启动服务
echo [6/6] 启动服务...
echo.
echo 🚀 正在启动 Minecraft 启动器...
echo.
echo 后端服务: http://localhost:3001
echo 前端服务: http://localhost:3000
echo.
echo 按 Ctrl+C 停止所有服务
echo ========================================
echo.

REM 启动后端服务（后台）
cd /d "%~dp0server"
start /b "Backend" cmd /c "npm start"

REM 等待后端启动
timeout /t 3 /nobreak >nul

REM 启动前端服务并打开浏览器
cd /d "%~dp0client"
start /b "Frontend" cmd /c "npm start"

REM 等待前端启动并打开浏览器
timeout /t 5 /nobreak >nul
start http://localhost:3000

REM 等待用户按键退出
echo 启动器正在运行...
echo 按任意键停止所有服务并退出
pause >nul

REM 停止所有相关进程
echo.
echo 🛑 正在停止服务...
taskkill /F /FI "WINDOWTITLE eq Backend*" >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq Frontend*" >nul 2>&1

REM 清理端口
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo ✅ 所有服务已停止
echo 感谢使用 Minecraft 启动器！
timeout /t 2 /nobreak >nul
exit /b 0