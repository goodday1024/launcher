# Minecraft 启动器 - Windows 安装指南

## 📋 目录

- [系统要求](#系统要求)
- [快速开始](#快速开始)
- [安装方式](#安装方式)
  - [方式一：系统级安装（推荐）](#方式一系统级安装推荐)
  - [方式二：本地使用](#方式二本地使用)
- [使用方法](#使用方法)
- [高级功能](#高级功能)
- [故障排除](#故障排除)
- [卸载](#卸载)
- [更新](#更新)

## 🔧 系统要求

- **操作系统**: Windows 7/8/10/11 (64位)
- **Node.js**: 版本 14.0 或更高
- **npm**: 通常与 Node.js 一起安装
- **内存**: 至少 4GB RAM
- **存储**: 至少 2GB 可用空间
- **网络**: 稳定的互联网连接

## 🚀 快速开始

### 1. 安装 Node.js

如果您还没有安装 Node.js：

1. 访问 [Node.js 官网](https://nodejs.org/)
2. 下载 LTS 版本（推荐）
3. 运行安装程序，按默认设置安装
4. 重启命令提示符

### 2. 验证安装

打开命令提示符（`cmd`）或 PowerShell，运行：

```cmd
node --version
npm --version
```

如果显示版本号，说明安装成功。

## 📦 安装方式

### 方式一：系统级安装（推荐）

系统级安装后，您可以在任意位置使用 `minecraft-launcher` 命令启动。

#### 自动安装

1. **以管理员身份运行**命令提示符或 PowerShell
2. 导航到启动器目录：
   ```cmd
   cd "C:\path\to\启动器"
   ```
3. 运行安装脚本：
   ```cmd
   install-windows.bat
   ```
4. 按照提示完成安装
5. **重新打开**命令提示符以使 PATH 生效

#### 手动安装

如果自动安装失败，可以手动安装：

1. 创建安装目录：
   ```cmd
   mkdir "C:\Program Files\minecraft-launcher"
   ```

2. 复制启动器脚本：
   ```cmd
   copy "minecraft-launcher.bat" "C:\Program Files\minecraft-launcher\"
   ```

3. 添加到系统 PATH：
   - 打开 "系统属性" → "高级" → "环境变量"
   - 在 "系统变量" 中找到 "Path"
   - 点击 "编辑" → "新建"
   - 添加：`C:\Program Files\minecraft-launcher`
   - 点击 "确定" 保存

### 方式二：本地使用

如果您不想进行系统级安装，可以直接使用本地脚本：

```cmd
cd "C:\path\to\启动器"
launcher.bat
```

## 🎮 使用方法

### 基本使用

#### 系统级安装后

```cmd
# 在任意位置启动
minecraft-launcher

# 或使用桌面快捷方式
# 双击 "Minecraft 启动器" 快捷方式
```

#### 本地使用

```cmd
# 在启动器目录中
launcher.bat
```

### 指定启动器路径

```cmd
# 指定自定义路径
minecraft-launcher "D:\Games\minecraft-launcher"

# 使用相对路径
minecraft-launcher ".\启动器"
```

### 自动搜索路径

启动器会自动搜索以下位置：

1. `%USERPROFILE%\Desktop\启动器`
2. `%USERPROFILE%\Documents\启动器`
3. `%USERPROFILE%\minecraft-launcher`
4. `C:\Program Files\minecraft-launcher`
5. `C:\minecraft-launcher`
6. `当前目录\启动器`
7. `当前目录`

## 🔧 高级功能

### 端口配置

默认端口：
- **后端服务**: http://localhost:3001
- **前端服务**: http://localhost:3000

### 自动端口清理

启动器会自动检测并清理端口占用：

```cmd
# 手动清理端口（如果需要）
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### 服务管理

```cmd
# 启动后，按任意键停止所有服务
# 或使用 Ctrl+C 强制停止
```

## 🛠️ 故障排除

### 常见问题

#### 1. 命令未找到

**错误**: `'minecraft-launcher' 不是内部或外部命令`

**解决方案**:
- 确保已正确安装到系统 PATH
- 重新打开命令提示符
- 检查安装路径是否正确

#### 2. 找不到启动器目录

**错误**: `未找到启动器目录`

**解决方案**:
```cmd
# 使用完整路径
minecraft-launcher "C:\完整\路径\到\启动器"

# 或将启动器放在默认搜索路径中
```

#### 3. 权限问题

**错误**: `访问被拒绝` 或 `权限不足`

**解决方案**:
- 以管理员身份运行命令提示符
- 检查文件夹权限
- 确保防病毒软件没有阻止

#### 4. 端口被占用

**错误**: `EADDRINUSE` 或端口占用

**解决方案**:
```cmd
# 查找占用端口的进程
netstat -ano | findstr :3000
netstat -ano | findstr :3001

# 终止进程
taskkill /PID <PID> /F
```

#### 5. Node.js 相关问题

**错误**: Node.js 或 npm 命令不可用

**解决方案**:
- 重新安装 Node.js
- 检查环境变量 PATH
- 重启命令提示符

#### 6. 依赖安装失败

**错误**: `npm install` 失败

**解决方案**:
```cmd
# 清理 npm 缓存
npm cache clean --force

# 删除 node_modules 并重新安装
rmdir /s node_modules
npm install

# 使用国内镜像
npm config set registry https://registry.npmmirror.com
```

### 日志和调试

```cmd
# 查看详细错误信息
minecraft-launcher > launcher.log 2>&1

# 查看日志文件
type launcher.log
```

## 🗑️ 卸载

### 系统级卸载

1. **删除安装文件**:
   ```cmd
   rmdir /s "C:\Program Files\minecraft-launcher"
   ```

2. **从 PATH 中移除**:
   - 打开 "系统属性" → "高级" → "环境变量"
   - 在 "系统变量" 中找到 "Path"
   - 删除 `C:\Program Files\minecraft-launcher` 条目

3. **删除桌面快捷方式**:
   ```cmd
   del "%USERPROFILE%\Desktop\Minecraft 启动器.lnk"
   ```

### 清理用户数据

```cmd
# 删除下载的游戏文件（可选）
rmdir /s "启动器\server\data"
```

## 🔄 更新

### 更新启动器

1. 下载新版本的启动器文件
2. 重新运行安装脚本：
   ```cmd
   install-windows.bat
   ```

### 更新依赖

```cmd
# 在启动器目录中
cd server
npm update

cd ../client
npm update
```

## 📝 使用示例

### 示例 1：首次安装和使用

```cmd
# 1. 以管理员身份打开命令提示符
# 2. 导航到启动器目录
cd "C:\Users\用户名\Desktop\启动器"

# 3. 运行安装脚本
install-windows.bat

# 4. 重新打开命令提示符
# 5. 在任意位置启动
minecraft-launcher
```

### 示例 2：指定自定义路径

```cmd
# 启动位于 D 盘的启动器
minecraft-launcher "D:\Games\minecraft-launcher"
```

### 示例 3：从桌面启动

```cmd
# 双击桌面上的 "Minecraft 启动器" 快捷方式
# 或在桌面目录中运行
cd Desktop
minecraft-launcher
```

## 🎯 系统级安装的优势

- ✅ **全局访问**: 在任意位置都能启动
- ✅ **桌面快捷方式**: 双击即可启动
- ✅ **自动路径检测**: 智能查找启动器位置
- ✅ **统一管理**: 集中的安装和更新
- ✅ **用户友好**: 简化的使用体验

## 📞 技术支持

如果您遇到问题：

1. 查看本文档的故障排除部分
2. 检查 Node.js 和 npm 是否正确安装
3. 确保以管理员权限运行安装脚本
4. 查看启动器日志文件

---

**享受您的 Minecraft 启动器体验！** 🎮✨