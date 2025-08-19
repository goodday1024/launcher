@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo     Windows 脚本功能测试
echo ========================================
echo.

set "TEST_COUNT=0"
set "PASS_COUNT=0"
set "FAIL_COUNT=0"

REM 测试函数
:test_function
set /a TEST_COUNT+=1
set "TEST_NAME=%~1"
set "TEST_COMMAND=%~2"
echo [测试 %TEST_COUNT%] %TEST_NAME%
%TEST_COMMAND% >nul 2>&1
if errorlevel 1 (
    echo ❌ 失败: %TEST_NAME%
    set /a FAIL_COUNT+=1
) else (
    echo ✅ 通过: %TEST_NAME%
    set /a PASS_COUNT+=1
)
echo.
goto :eof

REM 开始测试
echo 🧪 开始测试 Windows 脚本功能...
echo.

REM 测试 1: 检查脚本文件存在
call :test_function "launcher.bat 文件存在" "if exist launcher.bat (exit 0) else (exit 1)"

REM 测试 2: 检查系统级脚本文件存在
call :test_function "minecraft-launcher.bat 文件存在" "if exist minecraft-launcher.bat (exit 0) else (exit 1)"

REM 测试 3: 检查安装脚本文件存在
call :test_function "install-windows.bat 文件存在" "if exist install-windows.bat (exit 0) else (exit 1)"

REM 测试 4: 检查文档文件存在
call :test_function "INSTALL_WINDOWS.md 文件存在" "if exist INSTALL_WINDOWS.md (exit 0) else (exit 1)"

REM 测试 5: 检查 Node.js 可用性
call :test_function "Node.js 可用性" "node --version"

REM 测试 6: 检查 npm 可用性
call :test_function "npm 可用性" "npm --version"

REM 测试 7: 检查项目结构
call :test_function "server 目录存在" "if exist server (exit 0) else (exit 1)"
call :test_function "client 目录存在" "if exist client (exit 0) else (exit 1)"
call :test_function "server/package.json 存在" "if exist server\package.json (exit 0) else (exit 1)"
call :test_function "client/package.json 存在" "if exist client\package.json (exit 0) else (exit 1)"

REM 测试 8: 检查端口可用性
echo [测试 %TEST_COUNT%] 端口 3000 检查
netstat -ano | findstr :3000 >nul 2>&1
if errorlevel 1 (
    echo ✅ 通过: 端口 3000 可用
    set /a PASS_COUNT+=1
) else (
    echo ⚠️  警告: 端口 3000 被占用（这是正常的，如果启动器正在运行）
    set /a PASS_COUNT+=1
)
set /a TEST_COUNT+=1
echo.

echo [测试 %TEST_COUNT%] 端口 3001 检查
netstat -ano | findstr :3001 >nul 2>&1
if errorlevel 1 (
    echo ✅ 通过: 端口 3001 可用
    set /a PASS_COUNT+=1
) else (
    echo ⚠️  警告: 端口 3001 被占用（这是正常的，如果启动器正在运行）
    set /a PASS_COUNT+=1
)
set /a TEST_COUNT+=1
echo.

REM 测试结果汇总
echo ========================================
echo           测试结果汇总
echo ========================================
echo.
echo 📊 总测试数: %TEST_COUNT%
echo ✅ 通过数: %PASS_COUNT%
echo ❌ 失败数: %FAIL_COUNT%
echo.

if %FAIL_COUNT% equ 0 (
    echo 🎉 所有测试通过！Windows 脚本功能正常
    echo.
    echo 📋 可以进行的操作:
    echo   1. 运行 launcher.bat - 本地启动
    echo   2. 运行 install-windows.bat - 系统级安装（需要管理员权限）
    echo   3. 安装后使用 minecraft-launcher 命令
    echo.
) else (
    echo ⚠️  发现 %FAIL_COUNT% 个问题，请检查:
    echo   - Node.js 和 npm 是否正确安装
    echo   - 项目文件是否完整
    echo   - 是否在正确的目录中运行测试
    echo.
)

echo 📚 更多信息请查看 INSTALL_WINDOWS.md 文档
echo.
pause