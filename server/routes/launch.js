const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');
const LibrariesManager = require('../services/libraries');
const AssetsManager = require('../services/assets');

const CONFIG_DIR = path.join(__dirname, '../data/configs');
const CONFIG_FILE = path.join(CONFIG_DIR, 'launcher.json');
const VERSIONS_DIR = path.join(__dirname, '../data/versions');
const MODS_DIR = path.join(__dirname, '../data/mods');

// 全局变量存储运行中的进程
const runningProcesses = new Map();
const PROCESSES_DIR = path.join(__dirname, '../data/processes');

// 确保进程目录存在
fs.ensureDir(PROCESSES_DIR).catch(console.error);

// 定期清理旧的进程文件（保留最近30天的记录）
setInterval(async () => {
  try {
    const processFiles = await fs.readdir(PROCESSES_DIR).catch(() => []);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    for (const fileName of processFiles) {
      if (fileName.endsWith('.json')) {
        try {
          const processFile = path.join(PROCESSES_DIR, fileName);
          const processData = await fs.readJson(processFile);
          
          // 如果进程已结束且超过30天，删除文件
          if (!processData.running && processData.endTime) {
            const endTime = new Date(processData.endTime);
            if (endTime < thirtyDaysAgo) {
              await fs.remove(processFile);
              console.log(`清理旧进程文件: ${fileName}`);
            }
          }
        } catch (error) {
          console.error(`清理进程文件 ${fileName} 失败:`, error);
        }
      }
    }
  } catch (error) {
    console.error('清理旧进程文件失败:', error);
  }
}, 24 * 60 * 60 * 1000); // 每24小时执行一次

// 启动游戏
router.post('/:versionId', async (req, res) => {
  try {
    const { versionId } = req.params;
    const { username = 'Player' } = req.body;
    
    // 获取Socket.IO实例
    const io = req.app.get('io');
    
    // 检查版本是否存在
    const versionDir = path.join(VERSIONS_DIR, versionId);
    const versionFile = path.join(versionDir, `${versionId}.json`);
    const jarFile = path.join(versionDir, `${versionId}.jar`);
    
    if (!await fs.pathExists(versionFile)) {
      return res.status(404).json({
        success: false,
        error: '游戏版本不存在，请先下载版本'
      });
    }
    
    if (!await fs.pathExists(jarFile)) {
      return res.status(404).json({
        success: false,
        error: '游戏客户端文件缺失，请重新下载版本'
      });
    }
    
    // 读取配置
    let config = {};
    if (await fs.pathExists(CONFIG_FILE)) {
      config = await fs.readJson(CONFIG_FILE);
    }
    
    // 读取版本信息
    const versionData = await fs.readJson(versionFile);
    
    // 游戏目录
    const gameDir = config.directories?.gameDir || path.join(__dirname, '../data/minecraft');
    await fs.ensureDir(gameDir);
    
    // 初始化管理器
    const librariesManager = new LibrariesManager(gameDir);
    const assetsManager = new AssetsManager(gameDir);
    
    // 下载依赖库和资源文件
    console.log(`开始为版本 ${versionId} 下载依赖库和资源文件`);
    
    // 发送下载开始事件
    if (io) {
      io.emit('download-status', {
        type: 'download-start',
        versionId,
        message: '开始下载游戏依赖...'
      });
    }
    
    try {
      // 下载依赖库
      await librariesManager.downloadLibraries(versionData, (progress) => {
        console.log(`依赖库下载进度: ${progress.current}/${progress.total} (${progress.progress.toFixed(1)}%) - ${progress.name || '未知库'}`);
        
        // 发送统一的进度更新
        if (io) {
          io.emit('download-progress', {
            type: 'libraries',
            versionId,
            ...progress
          });
        }
      });
      
      // 发送库下载完成事件
      if (io) {
        io.emit('download-status', {
          type: 'libraries-complete',
          versionId,
          message: '依赖库下载完成，开始下载资源文件...'
        });
      }
      
      // 下载资源文件
      await assetsManager.downloadAssets(versionData, (progress) => {
        console.log(`资源文件下载进度: ${progress.current}/${progress.total} (${progress.progress.toFixed(1)}%) - ${progress.name}`);
        
        // 发送进度更新
        if (io) {
          io.emit('download-progress', {
            type: 'assets',
            versionId,
            ...progress
          });
        }
      });
      
      // 发送下载完成事件
      if (io) {
        io.emit('download-status', {
          type: 'download-complete',
          versionId,
          message: '所有依赖下载完成，正在启动游戏...'
        });
      }
      
      console.log(`版本 ${versionId} 的依赖库和资源文件下载完成`);
    } catch (downloadError) {
      console.error('下载依赖库或资源文件失败:', downloadError);
      return res.status(500).json({
        success: false,
        error: '下载游戏依赖失败: ' + downloadError.message
      });
    }

    // 处理模组
    try {
      console.log('开始处理模组...');
      
      // 发送模组处理开始事件
      if (io) {
        io.emit('download-status', {
          type: 'mods-start',
          versionId,
          message: '正在准备模组...'
        });
      }
      
      await setupMods(gameDir, config.directories?.modsDir || MODS_DIR);
      
      // 发送模组处理完成事件
      if (io) {
        io.emit('download-status', {
          type: 'mods-complete',
          versionId,
          message: '模组准备完成，正在启动游戏...'
        });
      }
      
      console.log('模组处理完成');
    } catch (modsError) {
      console.error('处理模组失败:', modsError);
      // 模组处理失败不阻止游戏启动，只记录警告
      console.warn('模组处理失败，将在没有模组的情况下启动游戏');
      
      if (io) {
        io.emit('download-status', {
          type: 'mods-warning',
          versionId,
          message: '模组处理失败，将在没有模组的情况下启动游戏'
        });
      }
    }

    // 构建启动参数
    const launchArgs = await buildLaunchArgs({
      versionId,
      versionData,
      config,
      username,
      jarFile,
      librariesManager,
      assetsManager
    });
    
    // 生成进程ID
    const processId = uuidv4();
    
    // 启动游戏进程
    const gameProcess = spawn(config.java?.path || 'java', launchArgs, {
      cwd: config.directories?.gameDir || path.join(__dirname, '../data/minecraft'),
      stdio: ['pipe', 'pipe', 'pipe']
    });
    
    // 创建进程信息
    const processInfo = {
      processId,
      versionId,
      username,
      startTime: new Date(),
      logs: [],
      running: true
    };
    
    // 存储进程信息到内存和文件
    runningProcesses.set(processId, {
      process: gameProcess,
      ...processInfo
    });
    
    // 保存进程信息到文件
    const processFile = path.join(PROCESSES_DIR, `${processId}.json`);
    await fs.writeJson(processFile, processInfo);
    
    // 处理进程输出
    gameProcess.stdout.on('data', async (data) => {
      const log = data.toString();
      const logEntry = { type: 'stdout', message: log, timestamp: new Date() };
      
      const processInfo = runningProcesses.get(processId);
      if (processInfo) {
        processInfo.logs.push(logEntry);
        // 限制内存中的日志数量
        if (processInfo.logs.length > 1000) {
          processInfo.logs = processInfo.logs.slice(-500);
        }
        
        // 更新文件中的进程信息
        try {
          const processFile = path.join(PROCESSES_DIR, `${processId}.json`);
          const fileData = await fs.readJson(processFile).catch(() => processInfo);
          fileData.logs.push(logEntry);
          await fs.writeJson(processFile, fileData);
        } catch (error) {
          console.error('保存日志失败:', error);
        }
      }
    });
    
    gameProcess.stderr.on('data', async (data) => {
      const log = data.toString();
      const logEntry = { type: 'stderr', message: log, timestamp: new Date() };
      
      const processInfo = runningProcesses.get(processId);
      if (processInfo) {
        processInfo.logs.push(logEntry);
        
        // 更新文件中的进程信息
        try {
          const processFile = path.join(PROCESSES_DIR, `${processId}.json`);
          const fileData = await fs.readJson(processFile).catch(() => processInfo);
          fileData.logs.push(logEntry);
          await fs.writeJson(processFile, fileData);
        } catch (error) {
          console.error('保存日志失败:', error);
        }
      }
    });
    
    gameProcess.on('close', async (code) => {
      const processInfo = runningProcesses.get(processId);
      if (processInfo) {
        processInfo.exitCode = code;
        processInfo.endTime = new Date();
        processInfo.running = false;
        
        // 更新文件中的进程信息
        try {
          const processFile = path.join(PROCESSES_DIR, `${processId}.json`);
          const fileData = await fs.readJson(processFile).catch(() => processInfo);
          fileData.exitCode = code;
          fileData.endTime = new Date();
          fileData.running = false;
          await fs.writeJson(processFile, fileData);
        } catch (error) {
          console.error('保存进程状态失败:', error);
        }
        
        // 从内存中移除进程信息（但保留文件）
        setTimeout(() => {
          runningProcesses.delete(processId);
        }, 60000); // 1分钟后从内存清理
      }
    });
    
    gameProcess.on('error', async (error) => {
      console.error('游戏启动失败:', error);
      
      // 更新文件中的进程信息
      try {
        const processFile = path.join(PROCESSES_DIR, `${processId}.json`);
        const fileData = await fs.readJson(processFile).catch(() => ({}));
        fileData.error = error.message;
        fileData.running = false;
        fileData.endTime = new Date();
        await fs.writeJson(processFile, fileData);
      } catch (saveError) {
        console.error('保存错误信息失败:', saveError);
      }
      
      runningProcesses.delete(processId);
    });
    
    res.json({
      success: true,
      message: '游戏启动成功',
      data: {
        processId,
        versionId,
        username
      }
    });
    
  } catch (error) {
    console.error('启动游戏失败:', error);
    res.status(500).json({
      success: false,
      error: '启动游戏失败: ' + error.message
    });
  }
});

// 获取所有进程
router.get('/processes', async (req, res) => {
  try {
    const processes = [];
    
    // 从文件中读取所有进程信息
    const processFiles = await fs.readdir(PROCESSES_DIR).catch(() => []);
    
    for (const fileName of processFiles) {
      if (fileName.endsWith('.json')) {
        try {
          const processFile = path.join(PROCESSES_DIR, fileName);
          const processData = await fs.readJson(processFile);
          
          // 检查内存中是否还有运行中的进程
          const memoryProcess = runningProcesses.get(processData.processId);
          let isRunning = false;
          
          if (memoryProcess && memoryProcess.process && !memoryProcess.process.killed) {
            isRunning = true;
          } else if (processData.running && !processData.exitCode && !processData.endTime) {
            // 如果文件中标记为运行中但内存中没有，可能是服务器重启导致的
            // 这种情况下标记为已结束
            processData.running = false;
            processData.endTime = new Date();
            processData.exitCode = -1;
            
            // 更新文件状态
            try {
              await fs.writeJson(processFile, processData);
            } catch (updateError) {
              console.error('更新进程状态失败:', updateError);
            }
          }
          
          processes.push({
            processId: processData.processId,
            versionId: processData.versionId,
            username: processData.username,
            startTime: processData.startTime,
            endTime: processData.endTime,
            exitCode: processData.exitCode,
            running: isRunning,
            error: processData.error
          });
        } catch (error) {
          console.error(`读取进程文件 ${fileName} 失败:`, error);
        }
      }
    }
    
    // 按开始时间倒序排列
    processes.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
    
    res.json({
      success: true,
      data: processes
    });
  } catch (error) {
    console.error('获取进程列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取进程列表失败: ' + error.message
    });
  }
});

// 获取进程日志
router.get('/processes/:processId/logs', async (req, res) => {
  try {
    const { processId } = req.params;
    const { start = 0, limit = 100 } = req.query;
    
    // 首先尝试从内存中获取
    let processInfo = runningProcesses.get(processId);
    
    // 如果内存中没有，尝试从文件中读取
    if (!processInfo) {
      try {
        const processFile = path.join(PROCESSES_DIR, `${processId}.json`);
        processInfo = await fs.readJson(processFile);
      } catch (error) {
        return res.status(404).json({
          success: false,
          error: '进程不存在'
        });
      }
    }
    
    const logs = (processInfo.logs || []).slice(parseInt(start), parseInt(start) + parseInt(limit));
    
    res.json({
      success: true,
      data: {
        logs,
        total: (processInfo.logs || []).length,
        processInfo: {
          processId: processInfo.processId,
          versionId: processInfo.versionId,
          username: processInfo.username,
          startTime: processInfo.startTime,
          endTime: processInfo.endTime,
          exitCode: processInfo.exitCode,
          running: processInfo.running,
          error: processInfo.error
        }
      }
    });
  } catch (error) {
    console.error('获取进程日志失败:', error);
    res.status(500).json({
      success: false,
      error: '获取进程日志失败: ' + error.message
    });
  }
});

// 终止游戏进程
router.post('/processes/:processId/kill', (req, res) => {
  try {
    const { processId } = req.params;
    
    const processInfo = runningProcesses.get(processId);
    if (!processInfo) {
      return res.status(404).json({
        success: false,
        error: '进程不存在'
      });
    }
    
    if (processInfo.process && !processInfo.process.killed) {
      processInfo.process.kill('SIGTERM');
      
      // 如果5秒后还没结束，强制杀死
      setTimeout(() => {
        if (processInfo.process && !processInfo.process.killed) {
          processInfo.process.kill('SIGKILL');
        }
      }, 5000);
      
      res.json({
        success: true,
        message: '游戏进程已终止'
      });
    } else {
      res.json({
        success: true,
        message: '进程已经结束'
      });
    }
  } catch (error) {
    console.error('终止进程失败:', error);
    res.status(500).json({
      success: false,
      error: '终止进程失败'
    });
  }
});

// 清理已结束的进程记录
router.delete('/processes/cleanup', async (req, res) => {
  try {
    const processFiles = await fs.readdir(PROCESSES_DIR).catch(() => []);
    let cleanedCount = 0;
    
    for (const fileName of processFiles) {
      if (fileName.endsWith('.json')) {
        try {
          const processFile = path.join(PROCESSES_DIR, fileName);
          const processData = await fs.readJson(processFile);
          
          // 检查是否为已结束的进程
          const memoryProcess = runningProcesses.get(processData.processId);
          const isRunning = memoryProcess && memoryProcess.process && !memoryProcess.process.killed;
          
          if (!isRunning && (processData.exitCode !== undefined || processData.endTime)) {
            await fs.remove(processFile);
            cleanedCount++;
          }
        } catch (error) {
          console.error(`清理进程文件 ${fileName} 失败:`, error);
        }
      }
    }
    
    res.json({
      success: true,
      message: `已清理 ${cleanedCount} 个已结束的进程记录`,
      data: { cleanedCount }
    });
  } catch (error) {
    console.error('清理进程记录失败:', error);
    res.status(500).json({
      success: false,
      error: '清理进程记录失败: ' + error.message
    });
  }
});

// 构建启动参数
async function buildLaunchArgs({ versionId, versionData, config, username, jarFile, librariesManager, assetsManager }) {
  const gameDir = config.directories?.gameDir || path.join(__dirname, '../data/minecraft');
  let jvmArgs = config.java?.jvmArgs || ['-Xmx2G', '-Xms1G'];
  
  // macOS特殊要求：添加-XstartOnFirstThread参数
  if (process.platform === 'darwin') {
    jvmArgs = ['-XstartOnFirstThread', ...jvmArgs];
  }
  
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
    '${clientid}': '00000000-0000-0000-0000-000000000000',
    '${auth_xuid}': '0',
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

// 设置模组
async function setupMods(gameDir, modsSourceDir) {
  const gameModsDir = path.join(gameDir, 'mods');
  
  // 确保游戏模组目录存在
  await fs.ensureDir(gameModsDir);
  
  // 清空游戏模组目录
  await fs.emptyDir(gameModsDir);
  
  // 检查模组源目录是否存在
  if (!await fs.pathExists(modsSourceDir)) {
    console.log('模组目录不存在，跳过模组处理');
    return;
  }
  
  // 读取模组目录中的所有文件
  const modFiles = await fs.readdir(modsSourceDir);
  
  // 过滤出启用的模组文件（没有.disabled后缀的.jar文件）
  const enabledMods = modFiles.filter(file => {
    return file.endsWith('.jar') && !file.endsWith('.disabled');
  });
  
  console.log(`找到 ${enabledMods.length} 个启用的模组`);
  
  // 复制启用的模组到游戏目录
  for (const modFile of enabledMods) {
    const sourcePath = path.join(modsSourceDir, modFile);
    const targetPath = path.join(gameModsDir, modFile);
    
    try {
      await fs.copy(sourcePath, targetPath);
      console.log(`已复制模组: ${modFile}`);
    } catch (error) {
      console.error(`复制模组 ${modFile} 失败:`, error);
      throw error;
    }
  }
  
  console.log(`成功设置 ${enabledMods.length} 个模组`);
}

module.exports = router;