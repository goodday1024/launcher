const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');
const crypto = require('crypto');
const os = require('os');

class LibrariesManager {
  constructor(gameDir) {
    this.gameDir = gameDir;
    this.librariesDir = path.join(gameDir, 'libraries');
  }

  /**
   * 解析版本JSON中的libraries并下载缺失的库文件
   * @param {Object} versionData - 版本JSON数据
   * @param {Function} progressCallback - 进度回调函数
   */
  async downloadLibraries(versionData, progressCallback = () => {}) {
    if (!versionData.libraries || !Array.isArray(versionData.libraries)) {
      throw new Error('版本数据中没有找到libraries信息');
    }

    // 确保libraries目录存在
    await fs.ensureDir(this.librariesDir);

    // 过滤适用于当前操作系统的库
    const applicableLibraries = this.filterLibrariesByRules(versionData.libraries);
    
    console.log(`找到 ${applicableLibraries.length} 个适用的依赖库`);
    
    // 计算总的文件数量（包括artifacts和natives）
    let totalFiles = 0;
    for (const library of applicableLibraries) {
      if (library.downloads && library.downloads.artifact) {
        totalFiles++;
      }
      if (library.downloads && library.downloads.classifiers) {
        const nativeKey = this.getNativeKey(library);
        if (nativeKey && library.downloads.classifiers[nativeKey]) {
          totalFiles++;
        }
      }
    }
    
    let downloadedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const failedLibraries = [];
    let processedLibraries = 0;

    for (const library of applicableLibraries) {
      try {
        // 处理主要的artifact
        if (library.downloads && library.downloads.artifact) {
          const result = await this.downloadArtifact(library, library.downloads.artifact, 'library', progressCallback);
          if (result === 'downloaded') downloadedCount++;
          else if (result === 'skipped') skippedCount++;
          else {
            failedCount++;
            failedLibraries.push(library.name);
          }
          
          // 发送进度更新
          const processedCount = downloadedCount + skippedCount + failedCount;
          const overallProgress = totalFiles > 0 ? (processedCount / totalFiles) * 100 : 0;
          progressCallback({
            type: 'library',
            current: processedCount,
            total: totalFiles,
            name: library.name,
            progress: overallProgress,
            downloaded: downloadedCount,
            skipped: skippedCount,
            failed: failedCount
          });
        }

        // 处理natives（原生库）
        if (library.downloads && library.downloads.classifiers) {
          const nativeKey = this.getNativeKey(library);
          if (nativeKey && library.downloads.classifiers[nativeKey]) {
            const result = await this.downloadArtifact(library, library.downloads.classifiers[nativeKey], 'native', () => {});
            if (result === 'downloaded') downloadedCount++;
            else if (result === 'skipped') skippedCount++;
            else {
              failedCount++;
              failedLibraries.push(`${library.name} (native)`);
            }
            
            // 发送进度更新
            const processedCount = downloadedCount + skippedCount + failedCount;
            const overallProgress = totalFiles > 0 ? (processedCount / totalFiles) * 100 : 0;
            progressCallback({
              type: 'library',
              current: processedCount,
              total: totalFiles,
              name: `${library.name} (native)`,
              progress: overallProgress,
              downloaded: downloadedCount,
              skipped: skippedCount,
              failed: failedCount
            });
          }
        }

        processedLibraries++;

      } catch (error) {
        console.error(`处理库文件失败: ${library.name}`, error.message);
        failedCount++;
        failedLibraries.push(library.name);
        processedLibraries++;
      }
    }

    // 输出下载统计
    console.log(`\n下载完成统计:`);
    console.log(`- 已下载: ${downloadedCount}`);
    console.log(`- 已跳过: ${skippedCount}`);
    console.log(`- 失败: ${failedCount}`);
    
    if (failedLibraries.length > 0) {
      console.log(`\n失败的库:`);
      failedLibraries.forEach(lib => console.log(`  - ${lib}`));
      throw new Error(`有 ${failedCount} 个库文件下载失败`);
    }
    
    console.log('所有依赖库下载完成');
  }

  /**
   * 下载单个artifact（支持镜像源回退和SHA1校验）
   * @param {Object} library - 库信息
   * @param {Object} artifact - artifact信息
   * @param {string} type - 类型（library或native）
   * @param {Function} progressCallback - 进度回调函数
   * @returns {string} 下载结果：'downloaded', 'skipped', 'failed'
   */
  async downloadArtifact(library, artifact, type = 'library', progressCallback = () => {}) {
    const libraryPath = path.join(this.librariesDir, artifact.path);
    
    // 检查文件是否已存在且校验和正确
    if (await this.isLibraryValid(libraryPath, artifact.sha1, artifact.size)) {
      console.log(`跳过${type === 'native' ? '原生库' : '库'}: ${library.name} (已存在且校验通过)`);
      return 'skipped';
    }

    // 确保目录存在
    await fs.ensureDir(path.dirname(libraryPath));

    // 定义下载源（官方源 + 镜像源）
    const downloadUrls = [
      artifact.url, // 官方源
      artifact.url.replace('https://libraries.minecraft.net/', 'https://repo1.maven.org/maven2/'), // Maven中央仓库
      artifact.url.replace('https://libraries.minecraft.net/', 'https://bmclapi2.bangbang93.com/maven/') // BMCLAPI镜像
    ];

    for (let i = 0; i < downloadUrls.length; i++) {
      const url = downloadUrls[i];
      const sourceName = i === 0 ? '官方源' : i === 1 ? 'Maven中央仓库' : 'BMCLAPI镜像';
      
      try {
        console.log(`下载${type === 'native' ? '原生库' : '库'}: ${library.name} (${sourceName})`);
        
        const response = await axios({
          method: 'GET',
          url: url,
          responseType: 'stream',
          timeout: 30000,
          httpsAgent: new (require('https').Agent)({
            rejectUnauthorized: false
          })
        });
        
        const totalSize = parseInt(response.headers['content-length'], 10) || artifact.size || 0;
        let downloadedSize = 0;
        const startTime = Date.now();
        
        const writer = fs.createWriteStream(libraryPath);
        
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
        if (await this.isLibraryValid(libraryPath, artifact.sha1, artifact.size)) {
          console.log(`✓ ${type === 'native' ? '原生库' : '库'}下载完成: ${library.name}`);
          return 'downloaded';
        } else {
          console.error(`✗ 文件校验失败: ${library.name} (${sourceName})`);
          await fs.remove(libraryPath); // 删除损坏的文件
          if (i === downloadUrls.length - 1) {
            return 'failed';
          }
          continue; // 尝试下一个源
        }
        
      } catch (error) {
        console.error(`${sourceName}下载失败: ${library.name} - ${error.message}`);
        if (i === downloadUrls.length - 1) {
          return 'failed';
        }
        continue; // 尝试下一个源
      }
    }
    
    return 'failed';
  }

  /**
   * 根据规则过滤适用的库
   * @param {Array} libraries - 库列表
   * @returns {Array} 过滤后的库列表
   */
  /**
   * 根据rules规则过滤适用于当前平台的库
   * @param {Array} libraries - 库列表
   * @returns {Array} 过滤后的库列表
   */
  filterLibrariesByRules(libraries) {
    const currentOS = this.getCurrentOS();
    const currentArch = this.getCurrentArch();
    
    return libraries.filter(library => {
      if (!library.rules || library.rules.length === 0) {
        return true; // 没有规则的库默认适用
      }

      // 默认情况下，如果有rules但没有明确的allow规则，则不允许
      let allowed = false;
      
      // 按顺序处理规则，后面的规则会覆盖前面的
      for (const rule of library.rules) {
        if (this.matchesRule(rule, currentOS, currentArch)) {
          allowed = rule.action === 'allow';
        }
      }
      
      return allowed;
    });
  }

  /**
   * 检查规则是否匹配当前平台
   * @param {Object} rule - 规则对象
   * @param {string} currentOS - 当前操作系统
   * @param {string} currentArch - 当前架构
   * @returns {boolean} 是否匹配
   */
  matchesRule(rule, currentOS, currentArch) {
    // 如果规则没有os限制，则匹配所有平台
    if (!rule.os) {
      return true;
    }

    // 检查操作系统是否匹配
    if (rule.os.name && rule.os.name !== currentOS) {
      return false;
    }

    // 检查架构是否匹配（如果指定了架构）
    if (rule.os.arch && rule.os.arch !== currentArch) {
      return false;
    }

    // 检查版本是否匹配（如果指定了版本）
    if (rule.os.version) {
      // 这里可以添加版本匹配逻辑，目前简化处理
      // 实际应用中可能需要正则表达式匹配
    }

    return true;
  }

  /**
   * 下载单个库文件
   * @param {Object} library - 库信息
   * @param {Object} artifact - 文件信息
   * @param {string} filePath - 本地文件路径
   * @param {Function} onComplete - 完成回调
   */
  async downloadLibrary(library, artifact, filePath, onComplete) {
    try {
      console.log(`下载依赖库: ${library.name}`);
      
      // 确保目录存在
      await fs.ensureDir(path.dirname(filePath));
      
      const response = await axios({
        method: 'GET',
        url: artifact.url,
        responseType: 'stream',
        timeout: 30000,
        httpsAgent: new (require('https').Agent)({
          rejectUnauthorized: false
        })
      });
      
      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);
      
      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });
      
      // 验证下载的文件
      if (await this.isLibraryValid(filePath, artifact.sha1, artifact.size)) {
        console.log(`依赖库下载完成: ${library.name}`);
        onComplete();
      } else {
        throw new Error(`文件校验失败: ${library.name}`);
      }
    } catch (error) {
      console.error(`下载依赖库失败: ${library.name}`, error.message);
      throw error;
    }
  }

  /**
   * 验证库文件的完整性
   * @param {string} filePath - 文件路径
   * @param {string} expectedSha1 - 期望的SHA1值
   * @param {number} expectedSize - 期望的文件大小
   * @returns {boolean} 是否有效
   */
  async isLibraryValid(filePath, expectedSha1, expectedSize) {
    try {
      if (!await fs.pathExists(filePath)) {
        return false;
      }
      
      const stats = await fs.stat(filePath);
      if (stats.size !== expectedSize) {
        return false;
      }
      
      if (expectedSha1) {
        const fileBuffer = await fs.readFile(filePath);
        const hash = crypto.createHash('sha1');
        hash.update(fileBuffer);
        const fileSha1 = hash.digest('hex');
        
        return fileSha1 === expectedSha1;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * 获取当前操作系统
   * @returns {string} 操作系统名称
   */
  getCurrentOS() {
    const platform = os.platform();
    switch (platform) {
      case 'win32': return 'windows';
      case 'darwin': return 'osx';
      case 'linux': return 'linux';
      default: return 'linux';
    }
  }

  /**
   * 获取当前架构
   * @returns {string} 架构名称
   */
  getCurrentArch() {
    const arch = os.arch();
    switch (arch) {
      case 'x64': return 'x86_64';
      case 'ia32': return 'x86';
      case 'arm64': return 'arm64';
      default: return 'x86_64';
    }
  }

  /**
   * 获取本地库的键名（支持架构占位符）
   * @param {Object} library - 库对象，用于检查可用的classifiers
   * @returns {string|null} 本地库键名，如果没有找到合适的则返回null
   */
  getNativeKey(library = null) {
    const os = this.getCurrentOS();
    const arch = this.getCurrentArch();
    
    // 可能的native键名列表（按优先级排序）
    const possibleKeys = [];
    
    if (os === 'windows') {
      if (arch === 'x86') {
        possibleKeys.push('natives-windows-x86', 'natives-windows');
      } else {
        possibleKeys.push('natives-windows', 'natives-windows-x86_64');
      }
    } else if (os === 'osx') {
      if (arch === 'arm64') {
        possibleKeys.push('natives-macos-arm64', 'natives-osx-arm64', 'natives-macos', 'natives-osx');
      } else {
        possibleKeys.push('natives-macos', 'natives-osx', 'natives-macos-x86_64', 'natives-osx-x86_64');
      }
    } else { // linux
      if (arch === 'arm64') {
        possibleKeys.push('natives-linux-arm64', 'natives-linux');
      } else {
        possibleKeys.push('natives-linux', 'natives-linux-x86_64');
      }
    }
    
    // 如果提供了library对象，检查哪个键实际存在
    if (library && library.downloads && library.downloads.classifiers) {
      for (const key of possibleKeys) {
        if (library.downloads.classifiers[key]) {
          return key;
        }
      }
      return null; // 没有找到匹配的native库
    }
    
    // 如果没有提供library对象，返回第一个可能的键
    return possibleKeys[0] || null;
  }

  /**
   * 构建classpath字符串
   * @param {Object} versionData - 版本数据
   * @param {string} jarFile - 主jar文件路径
   * @param {Array} modFiles - 模组文件列表
   * @returns {string} classpath字符串
   */
  buildClasspath(versionData, jarFile, modFiles = []) {
    const classpath = [];
    
    // 添加依赖库
    if (versionData.libraries) {
      const applicableLibraries = this.filterLibrariesByRules(versionData.libraries);
      
      for (const library of applicableLibraries) {
        if (library.downloads && library.downloads.artifact) {
          const libraryPath = path.join(this.librariesDir, library.downloads.artifact.path);
          // 只添加存在的库文件
          if (fs.existsSync(libraryPath)) {
            classpath.push(libraryPath);
          } else {
            console.warn(`库文件不存在: ${libraryPath}`);
          }
        }
      }
    }
    
    // 添加主jar文件
    if (jarFile) {
      classpath.push(jarFile);
    }
    
    // 添加模组文件
    classpath.push(...modFiles);
    
    return classpath;
  }

  /**
   * 获取所有已下载的库文件路径
   * @param {Object} versionData - 版本数据
   * @returns {Array} 库文件路径列表
   */
  getLibraryPaths(versionData) {
    const libraryPaths = [];
    
    if (versionData.libraries) {
      const applicableLibraries = this.filterLibrariesByRules(versionData.libraries);
      
      for (const library of applicableLibraries) {
        if (library.downloads && library.downloads.artifact) {
          const libraryPath = path.join(this.librariesDir, library.downloads.artifact.path);
          libraryPaths.push(libraryPath);
        }
      }
    }
    
    return libraryPaths;
  }
}

module.exports = LibrariesManager;