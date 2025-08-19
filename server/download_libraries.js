const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');
const crypto = require('crypto');

async function downloadAllLibraries() {
  const versionFile = '/Users/zhangzihang/Desktop/启动器/server/data/versions/1.21.8/1.21.8.json';
  const librariesDir = '/Users/zhangzihang/Desktop/启动器/server/data/minecraft/libraries';
  
  const versionData = await fs.readJson(versionFile);
  const libraries = versionData.libraries || [];
  
  console.log(`找到 ${libraries.length} 个库文件需要检查`);
  
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  let failedLibraries = [];
  
  for (const library of libraries) {
    if (!library.downloads || !library.downloads.artifact) {
      console.log(`跳过库 ${library.name}: 没有下载信息`);
      skipped++;
      continue;
    }
    
    const artifact = library.downloads.artifact;
    const libraryPath = path.join(librariesDir, artifact.path);
    
    // 检查文件是否已存在
    if (await fs.pathExists(libraryPath)) {
      console.log(`跳过库 ${library.name}: 文件已存在`);
      skipped++;
      continue;
    }
    
    // 确保目录存在
    await fs.ensureDir(path.dirname(libraryPath));
    
    try {
      console.log(`下载库 ${library.name}...`);
      
      // 首先尝试官方源
      let success = false;
      try {
        const response = await axios({
          method: 'GET',
          url: artifact.url,
          responseType: 'stream',
          timeout: 30000,
          httpsAgent: new (require('https').Agent)({
            rejectUnauthorized: false
          })
        });
        
        const writer = fs.createWriteStream(libraryPath);
        response.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
          writer.on('finish', resolve);
          writer.on('error', reject);
        });
        
        success = true;
      } catch (error) {
        console.log(`官方源下载失败，尝试Maven中央仓库: ${error.message}`);
        
        // 构建Maven中央仓库URL
        const mavenUrl = artifact.url.replace('https://libraries.minecraft.net/', 'https://repo1.maven.org/maven2/');
        
        try {
          const response = await axios({
            method: 'GET',
            url: mavenUrl,
            responseType: 'stream',
            timeout: 30000
          });
          
          const writer = fs.createWriteStream(libraryPath);
          response.data.pipe(writer);
          
          await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
          });
          
          success = true;
        } catch (mavenError) {
          console.error(`Maven源也失败: ${mavenError.message}`);
        }
      }
      
      if (success) {
        console.log(`✓ 下载完成: ${library.name}`);
        downloaded++;
      } else {
        console.error(`✗ 下载失败: ${library.name}`);
        failed++;
        failedLibraries.push(library.name);
      }
      
    } catch (error) {
      console.error(`下载库失败 ${library.name}:`, error.message);
      failed++;
      failedLibraries.push(library.name);
    }
  }
  
  console.log(`\n下载完成统计:`);
  console.log(`- 已下载: ${downloaded}`);
  console.log(`- 已跳过: ${skipped}`);
  console.log(`- 失败: ${failed}`);
  
  if (failedLibraries.length > 0) {
    console.log(`\n失败的库:`);
    failedLibraries.forEach(lib => console.log(`  - ${lib}`));
  }
}

downloadAllLibraries().catch(console.error);