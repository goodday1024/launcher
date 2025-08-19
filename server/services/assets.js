const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');
const crypto = require('crypto');

class AssetsManager {
  constructor(gameDir) {
    this.gameDir = gameDir;
    this.assetsDir = path.join(gameDir, 'assets');
    this.indexesDir = path.join(this.assetsDir, 'indexes');
    this.objectsDir = path.join(this.assetsDir, 'objects');
  }

  /**
   * 下载并管理游戏资源文件
   * @param {Object} versionData - 版本JSON数据
   * @param {Function} progressCallback - 进度回调函数
   */
  async downloadAssets(versionData, progressCallback = () => {}) {
    if (!versionData.assetIndex) {
      console.log('该版本没有资源索引信息，跳过资源下载');
      return;
    }

    const assetIndex = versionData.assetIndex;
    console.log(`开始下载资源文件，索引: ${assetIndex.id}`);

    // 确保目录存在
    await fs.ensureDir(this.assetsDir);
    await fs.ensureDir(this.indexesDir);
    await fs.ensureDir(this.objectsDir);

    // 下载资源索引文件
    const indexFile = path.join(this.indexesDir, `${assetIndex.id}.json`);
    await this.downloadAssetIndex(assetIndex, indexFile);

    // 读取资源索引
    const indexData = await fs.readJson(indexFile);
    
    if (!indexData.objects) {
      console.log('资源索引中没有找到objects信息');
      return;
    }

    // 下载资源对象
    await this.downloadAssetObjects(indexData.objects, progressCallback);
    
    console.log('资源文件下载完成');
  }

  /**
   * 下载资源索引文件
   * @param {Object} assetIndex - 资源索引信息
   * @param {string} indexFile - 本地索引文件路径
   */
  async downloadAssetIndex(assetIndex, indexFile) {
    // 检查索引文件是否已存在且有效
    if (await this.isAssetValid(indexFile, assetIndex.sha1, assetIndex.size)) {
      console.log(`资源索引已存在: ${assetIndex.id}`);
      return;
    }

    console.log(`下载资源索引: ${assetIndex.id}`);
    
    try {
      const response = await axios({
        method: 'GET',
        url: assetIndex.url,
        responseType: 'stream',
        timeout: 30000
      });
      
      const writer = fs.createWriteStream(indexFile);
      response.data.pipe(writer);
      
      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });
      
      // 验证下载的文件
      if (await this.isAssetValid(indexFile, assetIndex.sha1, assetIndex.size)) {
        console.log(`资源索引下载完成: ${assetIndex.id}`);
      } else {
        throw new Error(`资源索引校验失败: ${assetIndex.id}`);
      }
    } catch (error) {
      console.error(`下载资源索引失败: ${assetIndex.id}`, error.message);
      throw error;
    }
  }

  /**
   * 下载资源对象文件
   * @param {Object} objects - 资源对象列表
   * @param {Function} progressCallback - 进度回调函数
   */
  async downloadAssetObjects(objects, progressCallback) {
    const objectEntries = Object.entries(objects);
    const totalObjects = objectEntries.length;
    let completedObjects = 0;
    let skippedObjects = 0;
    let failedObjects = 0;
    
    console.log(`需要检查 ${totalObjects} 个资源文件`);
    
    // 创建统一的进度回调函数
    const unifiedProgressCallback = (current, total, currentFile, status = 'downloading') => {
      const overallProgress = total > 0 ? (current / total) * 100 : 0;
      progressCallback({
        type: 'asset',
        current: current,
        total: total,
        name: currentFile,
        progress: overallProgress,
        status: status,
        downloaded: completedObjects,
        skipped: skippedObjects,
        failed: failedObjects
      });
    };
    
    const downloadTasks = [];
    
    for (const [assetName, assetInfo] of objectEntries) {
      const hash = assetInfo.hash;
      const hashPrefix = hash.substring(0, 2);
      const objectPath = path.join(this.objectsDir, hashPrefix, hash);
      
      // 检查文件是否已存在且有效
      if (await this.isAssetValid(objectPath, hash, assetInfo.size)) {
        skippedObjects++;
        const processedCount = completedObjects + skippedObjects + failedObjects;
        unifiedProgressCallback(processedCount, totalObjects, assetName, 'skipped');
        continue;
      }
      
      downloadTasks.push(async () => {
        try {
          await this.downloadAssetObject(assetName, assetInfo, objectPath, () => {
            completedObjects++;
            const processedCount = completedObjects + skippedObjects + failedObjects;
            unifiedProgressCallback(processedCount, totalObjects, assetName, 'completed');
          });
        } catch (error) {
          console.error(`资源文件下载失败，将跳过: ${assetName}`, error.message);
          failedObjects++;
          const processedCount = completedObjects + skippedObjects + failedObjects;
          unifiedProgressCallback(processedCount, totalObjects, assetName, 'failed');
        }
      });
    }
    
    if (downloadTasks.length === 0) {
      console.log('所有资源文件已存在，无需下载');
      return;
    }
    
    console.log(`需要下载 ${downloadTasks.length} 个资源文件`);
    
    // 并发下载，但限制并发数
    const concurrency = 10;
    for (let i = 0; i < downloadTasks.length; i += concurrency) {
      const batch = downloadTasks.slice(i, i + concurrency);
      await Promise.all(batch.map(task => task()));
    }
  }

  /**
   * 下载单个资源对象
   * @param {string} assetName - 资源名称
   * @param {Object} assetInfo - 资源信息
   * @param {string} objectPath - 本地对象路径
   * @param {Function} onComplete - 完成回调
   * @param {Function} progressCallback - 进度回调函数
   */
  async downloadAssetObject(assetName, assetInfo, objectPath, onComplete, progressCallback = () => {}) {
    try {
      const hash = assetInfo.hash;
      const url = `https://resources.download.minecraft.net/${hash.substring(0, 2)}/${hash}`;
      
      // 确保目录存在
      await fs.ensureDir(path.dirname(objectPath));
      
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        timeout: 30000
      });
      
      const totalSize = parseInt(response.headers['content-length'], 10) || assetInfo.size || 0;
      let downloadedSize = 0;
      const startTime = Date.now();
      
      const writer = fs.createWriteStream(objectPath);
      
      // 监听下载进度（仅用于计算下载大小，不发送进度更新）
      response.data.on('data', (chunk) => {
        downloadedSize += chunk.length;
      });
      
      response.data.pipe(writer);
      
      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });
      
      // 验证下载的文件
      if (await this.isAssetValid(objectPath, hash, assetInfo.size)) {
        onComplete();
      } else {
        throw new Error(`资源文件校验失败: ${assetName}`);
      }
    } catch (error) {
      console.error(`下载资源文件失败: ${assetName}`, error.message);
      // 删除可能存在的不完整文件
      try {
        if (await fs.pathExists(objectPath)) {
          await fs.remove(objectPath);
        }
      } catch (removeError) {
        console.error(`删除不完整文件失败: ${objectPath}`, removeError.message);
      }
      // 重新抛出错误，让上层处理
      throw error;
    }
  }

  /**
   * 验证资源文件的完整性
   * @param {string} filePath - 文件路径
   * @param {string} expectedHash - 期望的哈希值
   * @param {number} expectedSize - 期望的文件大小
   * @returns {boolean} 是否有效
   */
  async isAssetValid(filePath, expectedHash, expectedSize) {
    try {
      if (!await fs.pathExists(filePath)) {
        return false;
      }
      
      const stats = await fs.stat(filePath);
      if (expectedSize && stats.size !== expectedSize) {
        return false;
      }
      
      if (expectedHash) {
        const fileBuffer = await fs.readFile(filePath);
        const hash = crypto.createHash('sha1');
        hash.update(fileBuffer);
        const fileHash = hash.digest('hex');
        
        return fileHash === expectedHash;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * 获取资源目录路径
   * @returns {string} 资源目录路径
   */
  getAssetsDir() {
    return this.assetsDir;
  }

  /**
   * 获取资源索引路径
   * @param {string} assetIndexId - 资源索引ID
   * @returns {string} 资源索引路径
   */
  getAssetIndexPath(assetIndexId) {
    return path.join(this.indexesDir, `${assetIndexId}.json`);
  }

  /**
   * 检查资源是否已下载完成
   * @param {Object} versionData - 版本数据
   * @returns {boolean} 是否已下载完成
   */
  async isAssetsDownloaded(versionData) {
    if (!versionData.assetIndex) {
      return true; // 没有资源索引的版本认为已完成
    }

    const assetIndex = versionData.assetIndex;
    const indexFile = path.join(this.indexesDir, `${assetIndex.id}.json`);
    
    // 检查索引文件是否存在
    if (!await this.isAssetValid(indexFile, assetIndex.sha1, assetIndex.size)) {
      return false;
    }

    try {
      // 读取索引文件并检查部分资源对象
      const indexData = await fs.readJson(indexFile);
      if (!indexData.objects) {
        return true;
      }

      // 随机检查一些资源文件是否存在（不检查全部以提高性能）
      const objectEntries = Object.entries(indexData.objects);
      const sampleSize = Math.min(10, objectEntries.length);
      const samples = objectEntries.slice(0, sampleSize);

      for (const [, assetInfo] of samples) {
        const hash = assetInfo.hash;
        const hashPrefix = hash.substring(0, 2);
        const objectPath = path.join(this.objectsDir, hashPrefix, hash);
        
        if (!await this.isAssetValid(objectPath, hash, assetInfo.size)) {
          return false;
        }
      }

      return true;
    } catch (error) {
      return false;
    }
  }
}

module.exports = AssetsManager;