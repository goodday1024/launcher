import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    console.log(`API请求: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API请求错误:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    console.log(`API响应: ${response.config.url} - ${response.status}`);
    return response;
  },
  (error) => {
    console.error('API响应错误:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// 健康检查
export const checkHealth = () => {
  return api.get('/health');
};

// 版本管理API
export const versionsAPI = {
  // 获取所有版本
  getVersions: () => api.get('/versions'),
  
  // 获取特定版本详情
  getVersion: (versionId) => api.get(`/versions/${versionId}`),
  
  // 下载版本
  downloadVersion: (versionId) => api.post(`/versions/${versionId}/download`),
  
  // 删除版本
  deleteVersion: (versionId) => api.delete(`/versions/${versionId}`)
};

// 模组管理API
export const modsAPI = {
  // 获取所有模组
  getMods: () => api.get('/mods'),
  
  // 上传模组
  uploadMod: (formData) => {
    return api.post('/mods/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 60000 // 上传文件需要更长的超时时间
    });
  },
  
  // 删除模组
  deleteMod: (modId) => api.delete(`/mods/${modId}`),
  
  // 启用/禁用模组
  toggleMod: (modId, enabled) => api.patch(`/mods/${modId}/toggle`, { enabled }),
  
  // 搜索模组
  searchMods: (query, gameVersion) => {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    if (gameVersion) params.append('gameVersion', gameVersion);
    return api.get(`/mods/search?${params.toString()}`);
  }
};

// 配置管理API
export const configAPI = {
  // 获取配置
  getConfig: () => api.get('/config'),
  
  // 保存配置
  saveConfig: (config) => api.post('/config', config),
  
  // 重置配置
  resetConfig: () => api.post('/config/reset'),
  
  // 获取Java信息
  getJavaInfo: () => api.get('/config/java'),
  
  // 获取系统信息
  getSystemInfo: () => api.get('/config/system')
};

// 游戏启动API
export const launchAPI = {
  // 启动游戏
  launchGame: (versionId, options = {}) => {
    return api.post(`/launch/${versionId}`, options);
  },
  
  // 获取运行中的进程
  getProcesses: () => api.get('/launch/processes'),
  
  // 获取进程日志
  getProcessLogs: (processId, limit = 100) => {
    return api.get(`/launch/processes/${processId}/logs?limit=${limit}`);
  },
  
  // 终止进程
  killProcess: (processId) => api.post(`/launch/processes/${processId}/kill`),
  
  // 清理已结束的进程记录
  cleanupProcesses: () => api.delete('/launch/processes/cleanup')
};

// 工具函数
export const handleApiError = (error, defaultMessage = '操作失败') => {
  if (error.response) {
    // 服务器响应了错误状态码
    const message = error.response.data?.error || error.response.data?.message || defaultMessage;
    return {
      message,
      status: error.response.status,
      data: error.response.data
    };
  } else if (error.request) {
    // 请求已发出但没有收到响应
    return {
      message: '无法连接到服务器，请检查网络连接',
      status: 0,
      data: null
    };
  } else {
    // 其他错误
    return {
      message: error.message || defaultMessage,
      status: -1,
      data: null
    };
  }
};

// 格式化文件大小
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 格式化日期
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

// 检查版本类型的颜色
export const getVersionTypeColor = (type) => {
  switch (type) {
    case 'release':
      return '#4caf50';
    case 'snapshot':
      return '#ff9800';
    case 'beta':
      return '#2196f3';
    case 'alpha':
      return '#9c27b0';
    default:
      return '#757575';
  }
};

// 检查版本类型的标签
export const getVersionTypeLabel = (type) => {
  switch (type) {
    case 'release':
      return '正式版';
    case 'snapshot':
      return '快照版';
    case 'beta':
      return '测试版';
    case 'alpha':
      return '内测版';
    default:
      return '未知';
  }
};

export default api;