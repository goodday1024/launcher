# Minecraft 启动器快速启动指南

## 🚀 快速开始

### 方法一：使用快速启动脚本（推荐）

1. **确保已安装 Node.js 和 npm**
   ```bash
   node --version
   npm --version
   ```

2. **运行启动脚本**
   ```bash
   ./launcher
   ```

   脚本会自动：
   - 检查并安装前后端依赖
   - 启动后端服务（端口 3001）
   - 启动前端服务（端口 3000）
   - 自动在浏览器中打开启动器

3. **停止服务**
   - 按 `Ctrl+C` 即可停止所有服务

### 方法二：手动启动

如果快速启动脚本无法使用，可以手动启动：

1. **启动后端服务**
   ```bash
   cd server
   npm install
   npm start
   ```

2. **启动前端服务**（新开一个终端）
   ```bash
   cd client
   npm install
   npm start
   ```

## 📋 系统要求

- Node.js 14.0 或更高版本
- npm 6.0 或更高版本
- macOS / Linux / Windows

## 🔧 故障排除

### 端口被占用
如果遇到端口被占用的问题：

```bash
# 查看占用端口的进程
lsof -i :3000
lsof -i :3001

# 杀死占用端口的进程
kill -9 <PID>
```

### 权限问题
如果启动脚本没有执行权限：

```bash
chmod +x launcher
```

### 依赖安装失败
如果依赖安装失败，尝试清理缓存：

```bash
# 清理 npm 缓存
npm cache clean --force

# 删除 node_modules 重新安装
rm -rf client/node_modules server/node_modules
./launcher
```

## 📝 注意事项

- 首次运行可能需要较长时间来安装依赖
- 确保网络连接正常，以便下载依赖包
- 如果遇到问题，请检查终端输出的错误信息

## 🎮 使用启动器

启动成功后，您可以：

1. 选择 Minecraft 版本
2. 配置游戏设置
3. 下载必要的文件
4. 启动游戏

享受游戏！🎉