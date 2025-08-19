const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');

const CONFIG_DIR = path.join(__dirname, '../data/configs');
const CONFIG_FILE = path.join(CONFIG_DIR, 'launcher.json');

// 默认配置
const defaultConfig = {
  java: {
    path: 'java',
    minMemory: '1G',
    maxMemory: '4G',
    additionalArgs: ['-XX:+UseG1GC']
  },
  game: {
    width: 1280,
    height: 720,
    fullscreen: false,
    username: 'Player',
    uuid: '',
    accessToken: ''
  },
  launcher: {
    theme: 'dark',
    language: 'zh-CN',
    autoUpdate: true,
    closeAfterLaunch: false
  },
  directories: {
    gameDir: path.join(__dirname, '../data/minecraft'),
    modsDir: path.join(__dirname, '../data/mods'),
    versionsDir: path.join(__dirname, '../data/versions')
  }
};

// 获取配置
router.get('/', async (req, res) => {
  try {
    let config = defaultConfig;
    
    if (await fs.pathExists(CONFIG_FILE)) {
      const savedConfig = await fs.readJson(CONFIG_FILE);
      config = { ...defaultConfig, ...savedConfig };
    }
    
    res.json({
      success: true,
      data: config
    });
  } catch (error) {
    console.error('获取配置失败:', error);
    res.status(500).json({
      success: false,
      error: '获取配置失败'
    });
  }
});

// 保存配置
router.post('/', async (req, res) => {
  try {
    const newConfig = req.body;
    
    // 验证配置格式
    if (!newConfig || typeof newConfig !== 'object') {
      return res.status(400).json({
        success: false,
        error: '无效的配置格式'
      });
    }
    
    // 合并配置
    let currentConfig = defaultConfig;
    if (await fs.pathExists(CONFIG_FILE)) {
      currentConfig = await fs.readJson(CONFIG_FILE);
    }
    
    const mergedConfig = { ...currentConfig, ...newConfig };
    
    // 确保配置目录存在
    await fs.ensureDir(CONFIG_DIR);
    
    // 保存配置
    await fs.writeJson(CONFIG_FILE, mergedConfig, { spaces: 2 });
    
    res.json({
      success: true,
      message: '配置保存成功',
      data: mergedConfig
    });
  } catch (error) {
    console.error('保存配置失败:', error);
    res.status(500).json({
      success: false,
      error: '保存配置失败'
    });
  }
});

// 重置配置
router.post('/reset', async (req, res) => {
  try {
    await fs.writeJson(CONFIG_FILE, defaultConfig, { spaces: 2 });
    
    res.json({
      success: true,
      message: '配置已重置为默认值',
      data: defaultConfig
    });
  } catch (error) {
    console.error('重置配置失败:', error);
    res.status(500).json({
      success: false,
      error: '重置配置失败'
    });
  }
});

// 获取Java版本信息
router.get('/java', async (req, res) => {
  try {
    const { spawn } = require('child_process');
    
    const javaProcess = spawn('java', ['-version']);
    let output = '';
    
    javaProcess.stderr.on('data', (data) => {
      output += data.toString();
    });
    
    javaProcess.on('close', (code) => {
      if (code === 0) {
        const versionMatch = output.match(/version "([^"]+)"/);
        const version = versionMatch ? versionMatch[1] : 'Unknown';
        
        res.json({
          success: true,
          data: {
            version: version,
            available: true,
            output: output
          }
        });
      } else {
        res.json({
          success: true,
          data: {
            available: false,
            error: 'Java未安装或不在PATH中'
          }
        });
      }
    });
    
    javaProcess.on('error', (error) => {
      res.json({
        success: true,
        data: {
          available: false,
          error: error.message
        }
      });
    });
  } catch (error) {
    console.error('检查Java版本失败:', error);
    res.status(500).json({
      success: false,
      error: '检查Java版本失败'
    });
  }
});

// 获取系统信息
router.get('/system', async (req, res) => {
  try {
    const os = require('os');
    
    const systemInfo = {
      platform: os.platform(),
      arch: os.arch(),
      totalMemory: Math.round(os.totalmem() / 1024 / 1024 / 1024), // GB
      freeMemory: Math.round(os.freemem() / 1024 / 1024 / 1024), // GB
      cpus: os.cpus().length,
      hostname: os.hostname(),
      version: os.version()
    };
    
    res.json({
      success: true,
      data: systemInfo
    });
  } catch (error) {
    console.error('获取系统信息失败:', error);
    res.status(500).json({
      success: false,
      error: '获取系统信息失败'
    });
  }
});

module.exports = router;