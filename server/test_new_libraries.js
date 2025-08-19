const fs = require('fs-extra');
const path = require('path');
const LibrariesManager = require('./services/libraries');

async function testNewLibrariesDownload() {
  try {
    const versionFile = '/Users/zhangzihang/Desktop/启动器/server/data/versions/1.21.8/1.21.8.json';
    const gameDir = '/Users/zhangzihang/Desktop/启动器/server/data/minecraft';
    
    console.log('读取版本文件...');
    const versionData = await fs.readJson(versionFile);
    
    console.log('初始化LibrariesManager...');
    const librariesManager = new LibrariesManager(gameDir);
    
    console.log('开始下载依赖库...');
    await librariesManager.downloadLibraries(versionData, (progress) => {
      console.log(`进度: ${progress.current}/${progress.total} - ${progress.name}`);
      if (progress.downloaded !== undefined) {
        console.log(`  已下载: ${progress.downloaded}, 已跳过: ${progress.skipped}, 失败: ${progress.failed}`);
      }
    });
    
    console.log('\n依赖库下载测试完成!');
    
  } catch (error) {
    console.error('测试失败:', error.message);
    console.error(error.stack);
  }
}

testNewLibrariesDownload();