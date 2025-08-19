const fs = require('fs-extra');
const LibrariesManager = require('./services/libraries');

async function testClasspath() {
  try {
    const versionFile = '/Users/zhangzihang/Desktop/启动器/server/data/versions/1.21.8/1.21.8.json';
    const gameDir = '/Users/zhangzihang/Desktop/启动器/server/data/minecraft';
    const jarFile = '/Users/zhangzihang/Desktop/启动器/server/data/versions/1.21.8/1.21.8.jar';
    
    console.log('读取版本文件...');
    const versionData = await fs.readJson(versionFile);
    
    console.log('初始化LibrariesManager...');
    const librariesManager = new LibrariesManager(gameDir);
    
    console.log('构建classpath...');
    const classpath = librariesManager.buildClasspath(versionData, jarFile);
    
    console.log(`\nClasspath包含 ${classpath.length} 个文件:`);
    
    // 检查DataFixerUpper是否在classpath中
    const datafixerPath = classpath.find(path => path.includes('datafixerupper'));
    if (datafixerPath) {
      console.log(`✓ DataFixerUpper已包含在classpath中: ${datafixerPath}`);
    } else {
      console.log('✗ DataFixerUpper未包含在classpath中');
    }
    
    // 显示所有com.mojang库
    console.log('\ncom.mojang库文件:');
    classpath.filter(path => path.includes('com/mojang')).forEach(path => {
      console.log(`  ${path}`);
    });
    
    // 检查缺失的库文件
    console.log('\n检查缺失的库文件:');
    let missingCount = 0;
    for (const path of classpath) {
      if (!fs.existsSync(path)) {
        console.log(`✗ 缺失: ${path}`);
        missingCount++;
      }
    }
    
    if (missingCount === 0) {
      console.log('✓ 所有库文件都存在');
    } else {
      console.log(`✗ 有 ${missingCount} 个库文件缺失`);
    }
    
  } catch (error) {
    console.error('测试失败:', error.message);
    console.error(error.stack);
  }
}

testClasspath();