const fs = require('fs-extra');
const path = require('path');
const LibrariesManager = require('./services/libraries');
const AssetsManager = require('./services/assets');

async function buildLaunchArgs({ versionId, versionData, config, username, jarFile, librariesManager, assetsManager }) {
  const gameDir = config.directories?.gameDir || path.join(__dirname, 'data/minecraft');
  const jvmArgs = config.java?.jvmArgs || ['-Xmx2G', '-Xms1G'];
  
  // 构建classpath
  const classpath = librariesManager.buildClasspath(versionData, jarFile);
  
  // 获取资源目录
  const assetsDir = assetsManager.getAssetsDir();
  const assetsIndex = versionData.assetIndex?.id || versionData.assets || versionId;
  
  // 基础JVM参数
  const args = [
    ...jvmArgs,
    '-Djava.library.path=' + path.join(gameDir, 'natives'),
    '-Dminecraft.launcher.brand=custom-launcher',
    '-Dminecraft.launcher.version=1.0.0',
    '-cp',
    classpath.join(path.delimiter),
    versionData.mainClass || 'net.minecraft.client.main.Main'
  ];
  
  // 游戏参数
  const gameArgs = [];
  
  if (versionData.arguments && versionData.arguments.game) {
    // 处理游戏参数
    for (const arg of versionData.arguments.game) {
      if (typeof arg === 'string') {
        gameArgs.push(arg);
      }
    }
  } else if (versionData.minecraftArguments) {
    // 旧版本格式
    gameArgs.push(...versionData.minecraftArguments.split(' '));
  }
  
  // 替换参数占位符
  const replacements = {
    '${auth_player_name}': username,
    '${version_name}': versionId,
    '${game_directory}': gameDir,
    '${assets_root}': assetsDir,
    '${assets_index_name}': assetsIndex,
    '${auth_uuid}': '00000000-0000-0000-0000-000000000000',
    '${auth_access_token}': 'offline',
    '${user_type}': 'offline',
    '${version_type}': versionData.type || 'release'
  };
  
  for (let i = 0; i < gameArgs.length; i++) {
    for (const [placeholder, value] of Object.entries(replacements)) {
      gameArgs[i] = gameArgs[i].replace(placeholder, value);
    }
  }
  
  args.push(...gameArgs);
  
  // 添加基础参数（如果不在gameArgs中）
  if (!gameArgs.includes('--username')) {
    args.push('--username', username);
  }
  if (!gameArgs.includes('--version')) {
    args.push('--version', versionId);
  }
  if (!gameArgs.includes('--gameDir')) {
    args.push('--gameDir', gameDir);
  }
  if (!gameArgs.includes('--assetsDir')) {
    args.push('--assetsDir', assetsDir);
  }
  if (!gameArgs.includes('--assetIndex')) {
    args.push('--assetIndex', assetsIndex);
  }
  
  return args;
}

async function testLaunchArgs() {
  try {
    const versionId = '1.21.8';
    const versionFile = `/Users/zhangzihang/Desktop/启动器/server/data/versions/${versionId}/${versionId}.json`;
    const jarFile = `/Users/zhangzihang/Desktop/启动器/server/data/versions/${versionId}/${versionId}.jar`;
    const gameDir = '/Users/zhangzihang/Desktop/启动器/server/data/minecraft';
    
    console.log('读取版本文件...');
    const versionData = await fs.readJson(versionFile);
    
    console.log('初始化管理器...');
    const librariesManager = new LibrariesManager(gameDir);
    const assetsManager = new AssetsManager(gameDir);
    
    const config = {
      directories: { gameDir },
      java: { jvmArgs: ['-Xmx2G', '-Xms1G'] }
    };
    
    console.log('构建启动参数...');
    const args = await buildLaunchArgs({
      versionId,
      versionData,
      config,
      username: 'TestPlayer',
      jarFile,
      librariesManager,
      assetsManager
    });
    
    console.log('\n完整的Java启动命令:');
    console.log('java', args.join(' '));
    
    // 检查classpath中是否包含DataFixerUpper
    const classpathIndex = args.indexOf('-cp');
    if (classpathIndex !== -1 && classpathIndex + 1 < args.length) {
      const classpath = args[classpathIndex + 1];
      if (classpath.includes('datafixerupper')) {
        console.log('\n✓ DataFixerUpper已包含在classpath中');
      } else {
        console.log('\n✗ DataFixerUpper未包含在classpath中');
      }
      
      // 显示classpath的前几个和后几个条目
      const classpathEntries = classpath.split(path.delimiter);
      console.log(`\nClasspath包含 ${classpathEntries.length} 个条目`);
      console.log('前5个条目:');
      classpathEntries.slice(0, 5).forEach((entry, i) => {
        console.log(`  ${i + 1}. ${entry}`);
      });
      
      if (classpathEntries.length > 10) {
        console.log('  ...');
        console.log('后5个条目:');
        classpathEntries.slice(-5).forEach((entry, i) => {
          console.log(`  ${classpathEntries.length - 4 + i}. ${entry}`);
        });
      }
    }
    
  } catch (error) {
    console.error('测试失败:', error.message);
    console.error(error.stack);
  }
}

testLaunchArgs();