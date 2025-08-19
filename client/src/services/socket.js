import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.listeners = new Map();
  }

  connect() {
    if (this.socket && this.isConnected) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      try {
        this.socket = io(process.env.REACT_APP_API_URL || 'http://localhost:3001', {
          transports: ['websocket', 'polling'],
          timeout: 5000,
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000
        });

        this.socket.on('connect', () => {
          console.log('WebSocket连接已建立:', this.socket.id);
          this.isConnected = true;
          resolve();
        });

        this.socket.on('disconnect', (reason) => {
          console.log('WebSocket连接已断开:', reason);
          this.isConnected = false;
        });

        this.socket.on('connect_error', (error) => {
          console.error('WebSocket连接错误:', error);
          this.isConnected = false;
          reject(error);
        });

        this.socket.on('reconnect', (attemptNumber) => {
          console.log('WebSocket重新连接成功，尝试次数:', attemptNumber);
          this.isConnected = true;
        });

        this.socket.on('reconnect_error', (error) => {
          console.error('WebSocket重连失败:', error);
        });

      } catch (error) {
        console.error('创建WebSocket连接失败:', error);
        reject(error);
      }
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.listeners.clear();
    }
  }

  // 监听事件
  on(event, callback) {
    if (!this.socket) {
      console.warn('WebSocket未连接，无法监听事件:', event);
      return;
    }

    // 存储监听器以便后续移除
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    this.socket.on(event, callback);
  }

  // 移除事件监听
  off(event, callback) {
    if (!this.socket) {
      return;
    }

    this.socket.off(event, callback);

    // 从监听器集合中移除
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
      if (this.listeners.get(event).size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  // 发送事件
  emit(event, data) {
    if (!this.socket || !this.isConnected) {
      console.warn('WebSocket未连接，无法发送事件:', event);
      return;
    }

    this.socket.emit(event, data);
  }

  // 监听下载进度
  onDownloadProgress(callback) {
    this.on('download-progress', callback);
  }

  // 监听下载状态
  onDownloadStatus(callback) {
    this.on('download-status', callback);
  }

  // 监听启动状态
  onLaunchStatus(callback) {
    this.on('launch-status', callback);
  }

  // 监听日志
  onLogs(callback) {
    this.on('logs', callback);
  }

  // 移除下载进度监听
  offDownloadProgress(callback) {
    this.off('download-progress', callback);
  }

  // 移除下载状态监听
  offDownloadStatus(callback) {
    this.off('download-status', callback);
  }

  // 移除启动状态监听
  offLaunchStatus(callback) {
    this.off('launch-status', callback);
  }

  // 移除日志监听
  offLogs(callback) {
    this.off('logs', callback);
  }

  // 获取连接状态
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      socketId: this.socket?.id || null
    };
  }
}

// 创建单例实例
const socketService = new SocketService();

export default socketService;