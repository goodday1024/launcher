const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 将Socket.IO实例设置到app中，供路由使用
app.set('io', io);

// 静态文件服务
app.use('/static', express.static(path.join(__dirname, 'public')));

// 创建必要的目录
const createDirectories = async () => {
  const dirs = [
    path.join(__dirname, 'data'),
    path.join(__dirname, 'data/versions'),
    path.join(__dirname, 'data/mods'),
    path.join(__dirname, 'data/configs'),
    path.join(__dirname, 'public')
  ];
  
  for (const dir of dirs) {
    await fs.ensureDir(dir);
  }
};

// 路由
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '我的世界启动器服务运行正常' });
});

// 游戏版本相关路由
app.use('/api/versions', require('./routes/versions'));

// 模组管理路由
app.use('/api/mods', require('./routes/mods'));

// 配置管理路由
app.use('/api/config', require('./routes/config'));

// 游戏启动路由
app.use('/api/launch', require('./routes/launch'));

// Socket.IO连接处理
io.on('connection', (socket) => {
  console.log('客户端已连接:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('客户端已断开连接:', socket.id);
  });
  
  // 游戏启动状态更新
  socket.on('launch-status', (data) => {
    socket.broadcast.emit('launch-status-update', data);
  });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// 启动服务器
const startServer = async () => {
  try {
    await createDirectories();
    server.listen(PORT, () => {
      console.log(`🚀 我的世界启动器服务器运行在端口 ${PORT}`);
      console.log(`📱 前端地址: http://localhost:3000`);
      console.log(`🔧 API地址: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
};

startServer();

// 导出io实例供其他模块使用
module.exports = { app, io };