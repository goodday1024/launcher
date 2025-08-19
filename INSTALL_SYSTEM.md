# 系统级安装指南

## 🎯 概述

通过系统级安装，您可以在任意位置使用 `minecraft-launcher` 命令启动 Minecraft 启动器，无需进入特定目录。

## 📦 安装步骤

### 自动安装（推荐）

如果您已经按照本指南操作，系统级脚本已经安装完成。您可以直接跳到「使用方法」部分。

### 手动安装

如果需要手动安装或重新安装：

1. **复制脚本到系统路径**
   ```bash
   sudo cp minecraft-launcher /usr/local/bin/
   ```

2. **确保脚本有执行权限**
   ```bash
   sudo chmod +x /usr/local/bin/minecraft-launcher
   ```

3. **验证安装**
   ```bash
   which minecraft-launcher
   # 应该输出: /usr/local/bin/minecraft-launcher
   ```

## 🚀 使用方法

### 基本使用

在任意目录下运行：
```bash
minecraft-launcher
```

脚本会自动：
- 搜索启动器安装目录
- 检查并安装依赖
- 启动前后端服务

### 指定启动器路径

如果脚本无法自动找到启动器目录，可以手动指定：
```bash
minecraft-launcher /path/to/launcher
```

例如：
```bash
minecraft-launcher ~/Desktop/启动器
minecraft-launcher ~/Documents/minecraft-launcher
```

## 🔍 自动搜索路径

脚本会按以下顺序搜索启动器目录：

1. `~/Desktop/启动器`
2. `~/Documents/启动器`
3. `~/minecraft-launcher`
4. `/Applications/minecraft-launcher`
5. 当前目录下的 `启动器` 文件夹
6. 脚本所在目录

## 💡 使用示例

```bash
# 从任意位置启动
cd ~/Downloads
minecraft-launcher

# 从桌面启动
cd ~/Desktop
minecraft-launcher

# 指定特定路径
minecraft-launcher ~/my-custom-path/启动器
```

## 🛠️ 故障排除

### 命令未找到

如果提示 `command not found: minecraft-launcher`：

1. **检查安装**
   ```bash
   ls -la /usr/local/bin/minecraft-launcher
   ```

2. **检查 PATH 环境变量**
   ```bash
   echo $PATH | grep "/usr/local/bin"
   ```

3. **重新加载 shell 配置**
   ```bash
   source ~/.zshrc  # 或 source ~/.bashrc
   ```

### 找不到启动器目录

如果提示找不到启动器目录：

1. **确认启动器已正确安装**
   - 检查目录是否存在
   - 确认包含 `server/package.json` 和 `client/package.json`

2. **手动指定路径**
   ```bash
   minecraft-launcher /actual/path/to/launcher
   ```

### 权限问题

如果遇到权限问题：

```bash
# 修复脚本权限
sudo chmod +x /usr/local/bin/minecraft-launcher

# 修复启动器目录权限
chmod -R 755 ~/Desktop/启动器
```

## 🗑️ 卸载

如需卸载系统级脚本：

```bash
sudo rm /usr/local/bin/minecraft-launcher
```

## 🔄 更新

当启动器更新时，系统级脚本通常不需要更新。但如果需要更新脚本本身：

1. 重新复制新版本脚本
   ```bash
   sudo cp minecraft-launcher /usr/local/bin/
   ```

2. 确保权限正确
   ```bash
   sudo chmod +x /usr/local/bin/minecraft-launcher
   ```

## ✨ 优势

- **全局访问**：在任意目录都可以启动
- **自动检测**：智能搜索启动器安装位置
- **简单易用**：只需一个命令即可启动
- **灵活配置**：支持手动指定路径
- **完整功能**：包含所有本地脚本的功能

现在您可以享受更便捷的启动体验！🎉