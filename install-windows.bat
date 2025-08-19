@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

REM Minecraft 启动器 - Windows 系统级安装脚本

echo ========================================
echo   Minecraft 启动器 - Windows 安装程序
echo ========================================
echo.

REM 检查管理员权限
net session >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: 需要管理员权限
    echo.
    echo 请右键点击此脚本，选择 "以管理员身份运行"
    echo 或者在管理员命令提示符中运行此脚本
    echo.
    pause
    exit /b 1
)

echo ✅ 管理员权限确认
echo.

REM 获取当前脚本目录
set "SCRIPT_DIR=%~dp0"
set "LAUNCHER_SCRIPT=%SCRIPT_DIR%minecraft-launcher.bat"

REM 检查启动器脚本是否存在
if not exist "%LAUNCHER_SCRIPT%" (
    echo ❌ 错误: 未找到启动器脚本
    echo 路径: %LAUNCHER_SCRIPT%
    echo.
    echo 请确保 minecraft-launcher.bat 文件存在于当前目录
    pause
    exit /b 1
)

echo 📂 启动器脚本: %LAUNCHER_SCRIPT%
echo.

REM 设置安装目标路径
set "INSTALL_DIR=C:\Program Files\minecraft-launcher"
set "SYSTEM_SCRIPT=%INSTALL_DIR%\minecraft-launcher.bat"

echo 🎯 安装目标: %INSTALL_DIR%
echo.

REM 创建安装目录
echo [1/4] 创建安装目录...
if not exist "%INSTALL_DIR%" (
    mkdir "%INSTALL_DIR%"
    if errorlevel 1 (
        echo ❌ 创建目录失败: %INSTALL_DIR%
        pause
        exit /b 1
    )
    echo ✅ 目录创建成功
) else (
    echo ✅ 目录已存在
)

REM 复制启动器脚本
echo [2/4] 复制启动器脚本...
copy "%LAUNCHER_SCRIPT%" "%SYSTEM_SCRIPT%" >nul
if errorlevel 1 (
    echo ❌ 复制脚本失败
    pause
    exit /b 1
)
echo ✅ 脚本复制成功

REM 添加到系统 PATH
echo [3/4] 添加到系统 PATH...

REM 检查 PATH 中是否已包含安装目录
echo %PATH% | findstr /i "%INSTALL_DIR%" >nul
if not errorlevel 1 (
    echo ✅ PATH 已包含安装目录
) else (
    REM 添加到系统 PATH
    for /f "tokens=2*" %%a in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v PATH 2^>nul') do set "SYSTEM_PATH=%%b"
    
    REM 检查是否已经在系统 PATH 中
    echo !SYSTEM_PATH! | findstr /i "%INSTALL_DIR%" >nul
    if not errorlevel 1 (
        echo ✅ 系统 PATH 已包含安装目录
    ) else (
        REM 添加到系统 PATH
        reg add "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v PATH /t REG_EXPAND_SZ /d "!SYSTEM_PATH!;%INSTALL_DIR%" /f >nul
        if errorlevel 1 (
            echo ❌ 添加到系统 PATH 失败
            pause
            exit /b 1
        )
        echo ✅ 已添加到系统 PATH
        echo ⚠️  注意: 需要重新打开命令提示符才能生效
    )
)

REM 创建桌面快捷方式（可选）
echo [4/4] 创建桌面快捷方式...
set "DESKTOP=%USERPROFILE%\Desktop"
set "SHORTCUT=%DESKTOP%\Minecraft 启动器.lnk"

REM 使用 PowerShell 创建快捷方式
powershell -Command "$WshShell = New-Object -comObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut('%SHORTCUT%'); $Shortcut.TargetPath = '%SYSTEM_SCRIPT%'; $Shortcut.WorkingDirectory = '%INSTALL_DIR%'; $Shortcut.Description = 'Minecraft 启动器'; $Shortcut.Save()" >nul 2>&1

if exist "%SHORTCUT%" (
    echo ✅ 桌面快捷方式创建成功
) else (
    echo ⚠️  桌面快捷方式创建失败（可选功能）
)

echo.
echo ========================================
echo           🎉 安装完成！
echo ========================================
echo.
echo 📍 安装位置: %INSTALL_DIR%
echo 🖥️  桌面快捷方式: %SHORTCUT%
echo.
echo 📋 使用方法:
echo   1. 打开新的命令提示符窗口
echo   2. 在任意位置输入: minecraft-launcher
echo   3. 或者双击桌面快捷方式
echo.
echo 🔧 高级用法:
echo   minecraft-launcher "C:\path\to\launcher"  # 指定启动器路径
echo.
echo ⚠️  重要提示:
echo   - 请重新打开命令提示符以使 PATH 生效
echo   - 确保启动器文件夹包含 server 和 client 目录
echo.
echo 📚 更多信息请查看 INSTALL_WINDOWS.md 文档
echo.
pause