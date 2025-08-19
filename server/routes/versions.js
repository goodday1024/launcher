const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');

const VERSIONS_DIR = path.join(__dirname, '../data/versions');
const MOJANG_API = 'https://launchermeta.mojang.com/mc/game/version_manifest.json';

// 获取所有可用版本
router.get('/', async (req, res) => {
  try {
    // 获取本地已安装版本
    const localVersions = await fs.readdir(VERSIONS_DIR).catch(() => []);
    
    // 获取Mojang官方版本列表
    const response = await axios.get(MOJANG_API);
    const officialVersions = response.data.versions;
    
    // 合并本地和官方版本信息
    const versions = officialVersions.map(version => ({
      id: version.id,
      type: version.type,
      releaseTime: version.releaseTime,
      url: version.url,
      installed: localVersions.includes(version.id)
    }));
    
    res.json({
      success: true,
      data: {
        latest: response.data.latest,
        versions: versions
      }
    });
  } catch (error) {
    console.error('获取版本列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取版本列表失败'
    });
  }
});

// 获取特定版本详情
router.get('/:versionId', async (req, res) => {
  try {
    const { versionId } = req.params;
    const versionDir = path.join(VERSIONS_DIR, versionId);
    const versionFile = path.join(versionDir, `${versionId}.json`);
    
    if (await fs.pathExists(versionFile)) {
      const versionData = await fs.readJson(versionFile);
      res.json({
        success: true,
        data: versionData
      });
    } else {
      res.status(404).json({
        success: false,
        error: '版本未找到'
      });
    }
  } catch (error) {
    console.error('获取版本详情失败:', error);
    res.status(500).json({
      success: false,
      error: '获取版本详情失败'
    });
  }
});

// 下载版本
router.post('/:versionId/download', async (req, res) => {
  try {
    console.log(`开始下载版本: ${req.params.versionId}`);
    const { versionId } = req.params;
    const versionDir = path.join(VERSIONS_DIR, versionId);
    
    // 确保版本目录存在
    await fs.ensureDir(versionDir);
    console.log(`版本目录已创建: ${versionDir}`);
    
    // 获取版本信息
    console.log('正在获取版本清单...');
    const manifestResponse = await axios.get(MOJANG_API, {
      timeout: 10000,
      headers: {
        'User-Agent': 'MinecraftLauncher/1.0'
      }
    });
    
    const version = manifestResponse.data.versions.find(v => v.id === versionId);
    
    if (!version) {
      console.log(`版本不存在: ${versionId}`);
      return res.status(404).json({
        success: false,
        error: '版本不存在'
      });
    }
    
    console.log(`找到版本信息: ${version.url}`);
    
    // 下载版本JSON文件
    console.log('正在下载版本JSON文件...');
    const versionResponse = await axios.get(version.url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'MinecraftLauncher/1.0'
      }
    });
    const versionData = versionResponse.data;
    
    // 保存版本JSON
    const versionFile = path.join(versionDir, `${versionId}.json`);
    await fs.writeJson(versionFile, versionData, { spaces: 2 });
    console.log(`版本JSON已保存: ${versionFile}`);
    
    // 下载客户端JAR文件
    if (versionData.downloads && versionData.downloads.client) {
      console.log('正在下载客户端JAR文件...');
      const clientUrl = versionData.downloads.client.url;
      const clientPath = path.join(versionDir, `${versionId}.jar`);
      
      const clientResponse = await axios({
        method: 'GET',
        url: clientUrl,
        responseType: 'stream',
        timeout: 60000,
        headers: {
          'User-Agent': 'MinecraftLauncher/1.0'
        }
      });
      
      const writer = fs.createWriteStream(clientPath);
      clientResponse.data.pipe(writer);
      
      await new Promise((resolve, reject) => {
        writer.on('finish', () => {
          console.log(`客户端JAR已下载: ${clientPath}`);
          resolve();
        });
        writer.on('error', (err) => {
          console.error('写入JAR文件失败:', err);
          reject(err);
        });
      });
    }
    
    console.log(`版本 ${versionId} 下载完成`);
    res.json({
      success: true,
      message: `版本 ${versionId} 下载完成`
    });
    
  } catch (error) {
    console.error('下载版本失败:', error.message);
    console.error('错误详情:', error.response?.data || error.stack);
    res.status(500).json({
      success: false,
      error: `下载版本失败: ${error.message}`
    });
  }
});

// 删除版本
router.delete('/:versionId', async (req, res) => {
  try {
    const { versionId } = req.params;
    const versionDir = path.join(VERSIONS_DIR, versionId);
    
    if (await fs.pathExists(versionDir)) {
      await fs.remove(versionDir);
      res.json({
        success: true,
        message: `版本 ${versionId} 已删除`
      });
    } else {
      res.status(404).json({
        success: false,
        error: '版本不存在'
      });
    }
  } catch (error) {
    console.error('删除版本失败:', error);
    res.status(500).json({
      success: false,
      error: '删除版本失败'
    });
  }
});

module.exports = router;