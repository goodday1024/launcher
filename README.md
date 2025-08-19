# 我的世界网页启动器

一个基于Web技术的我的世界启动器，类似于HCML，但完全运行在浏览器中。

## 功能特性

- 🎮 游戏版本管理和下载
- 📦 模组管理和安装
- ⚙️ 游戏配置和设置
- 🚀 一键启动游戏
- 💾 用户配置保存
- 🌐 完全基于Web的用户界面

## 技术栈

### 前端
- React 18
- Material-UI
- React Router
- Axios
- Styled Components

### 后端
- Node.js
- Express
- Socket.IO
- File System API

## 项目结构

```
minecraft-web-launcher/
├── client/          # React前端应用
│   ├── src/
│   ├── public/
│   └── package.json
├── server/          # Node.js后端服务
│   ├── routes/
│   ├── utils/
│   ├── index.js
│   └── package.json
├── package.json     # 根目录配置
└── README.md
```

## 安装和运行

1. 安装所有依赖：
```bash
npm run install-all
```

2. 启动开发服务器：
```bash
npm run dev
```

3. 访问应用：
- 前端：http://localhost:3000
- 后端API：http://localhost:3001

## 构建生产版本

```bash
npm run build
npm start
```

## 作者

Zhang Zihang

## 许可证

MIT License