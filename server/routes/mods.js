const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const multer = require('multer');
const axios = require('axios');

const MODS_DIR = path.join(__dirname, '../data/mods');

// 配置multer用于文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, MODS_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/java-archive' || file.originalname.endsWith('.jar')) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传JAR文件'), false);
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB限制
  }
});

// 获取所有模组
router.get('/', async (req, res) => {
  try {
    const modFiles = await fs.readdir(MODS_DIR).catch(() => []);
    const mods = [];
    
    for (const file of modFiles) {
      if (file.endsWith('.jar')) {
        const filePath = path.join(MODS_DIR, file);
        const stats = await fs.stat(filePath);
        
        mods.push({
          id: path.parse(file).name,
          name: file,
          size: stats.size,
          dateAdded: stats.birthtime,
          enabled: true // 默认启用
        });
      }
    }
    
    res.json({
      success: true,
      data: mods
    });
  } catch (error) {
    console.error('获取模组列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取模组列表失败'
    });
  }
});

// 上传模组
router.post('/upload', upload.single('mod'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: '没有上传文件'
      });
    }
    
    const modInfo = {
      id: path.parse(req.file.filename).name,
      name: req.file.filename,
      size: req.file.size,
      dateAdded: new Date(),
      enabled: true
    };
    
    res.json({
      success: true,
      message: '模组上传成功',
      data: modInfo
    });
  } catch (error) {
    console.error('上传模组失败:', error);
    res.status(500).json({
      success: false,
      error: '上传模组失败'
    });
  }
});

// 删除模组
router.delete('/:modId', async (req, res) => {
  try {
    const { modId } = req.params;
    const modFiles = await fs.readdir(MODS_DIR);
    const modFile = modFiles.find(file => path.parse(file).name === modId);
    
    if (!modFile) {
      return res.status(404).json({
        success: false,
        error: '模组不存在'
      });
    }
    
    const modPath = path.join(MODS_DIR, modFile);
    await fs.remove(modPath);
    
    res.json({
      success: true,
      message: '模组删除成功'
    });
  } catch (error) {
    console.error('删除模组失败:', error);
    res.status(500).json({
      success: false,
      error: '删除模组失败'
    });
  }
});

// 启用/禁用模组
router.patch('/:modId/toggle', async (req, res) => {
  try {
    const { modId } = req.params;
    const { enabled } = req.body;
    
    const modFiles = await fs.readdir(MODS_DIR);
    const modFile = modFiles.find(file => path.parse(file).name === modId);
    
    if (!modFile) {
      return res.status(404).json({
        success: false,
        error: '模组不存在'
      });
    }
    
    const currentPath = path.join(MODS_DIR, modFile);
    let newPath;
    
    if (enabled) {
      // 启用模组 - 移除.disabled后缀
      newPath = currentPath.replace('.disabled', '');
    } else {
      // 禁用模组 - 添加.disabled后缀
      newPath = currentPath + '.disabled';
    }
    
    if (currentPath !== newPath) {
      await fs.rename(currentPath, newPath);
    }
    
    res.json({
      success: true,
      message: enabled ? '模组已启用' : '模组已禁用'
    });
  } catch (error) {
    console.error('切换模组状态失败:', error);
    res.status(500).json({
      success: false,
      error: '切换模组状态失败'
    });
  }
});

// 搜索CurseForge模组
router.get('/search', async (req, res) => {
  try {
    const { query, gameVersion } = req.query;
    
    if (!query || query.trim() === '') {
      return res.json({
        success: true,
        data: []
      });
    }
    
    // 使用Modrinth API搜索模组（无需API密钥，更容易使用）
    const searchUrl = 'https://api.modrinth.com/v2/search';
    
    const params = {
      query: query,
      facets: JSON.stringify([['project_type:mod'], ['categories:fabric'], ['categories:forge']]),
      limit: 20,
      index: 'downloads' // 按下载量排序
    };
    
    if (gameVersion) {
      params.facets = JSON.stringify([
        ['project_type:mod'],
        ['categories:fabric'],
        ['categories:forge'],
        [`versions:${gameVersion}`]
      ]);
    }
    
    try {
      console.log('正在调用Modrinth API搜索模组:', query);
      const response = await axios.get(searchUrl, {
        params: params,
        timeout: 10000,
        headers: {
          'User-Agent': 'MinecraftLauncher/1.0.0'
        }
      });
      
      const mods = response.data.hits.map(mod => ({
        id: mod.project_id,
        name: mod.title,
        description: mod.description || '暂无描述',
        author: mod.author || '未知作者',
        downloadCount: mod.downloads || 0,
        gameVersions: mod.versions || [],
        iconUrl: mod.icon_url || mod.gallery?.[0] || 'https://via.placeholder.com/64x64?text=MOD',
        websiteUrl: `https://modrinth.com/mod/${mod.slug}`,
        dateModified: mod.date_modified,
        categories: mod.categories || []
      }));
      
      console.log(`Modrinth API返回 ${mods.length} 个模组结果`);
      
      res.json({
        success: true,
        data: mods,
        source: 'modrinth'
      });
    } catch (apiError) {
      console.error('Modrinth API调用失败:', apiError.message);
      console.error('API错误详情:', apiError.response?.data || apiError.response?.status || 'Unknown error');
      
      // 如果API调用失败，返回模拟数据作为备选
      const mockMods = [
        {
          id: 'jei',
          name: 'Just Enough Items (JEI)',
          description: '物品管理和合成配方查看模组',
          author: 'mezz',
          downloadCount: 50000000,
          gameVersions: ['1.21.8', '1.20.1', '1.19.2', '1.18.2'],
          iconUrl: 'https://via.placeholder.com/64x64?text=JEI',
          websiteUrl: 'https://www.curseforge.com/minecraft/mc-mods/jei',
          categories: ['Technology', 'Utility']
        },
        {
          id: 'optifine',
          name: 'OptiFine',
          description: '优化游戏性能和添加高级图形选项',
          author: 'sp614x',
          downloadCount: 100000000,
          gameVersions: ['1.21.8', '1.20.1', '1.19.2', '1.18.2'],
          iconUrl: 'https://via.placeholder.com/64x64?text=OF',
          websiteUrl: 'https://optifine.net/',
          categories: ['Technology', 'Optimization']
        },
        {
          id: 'iron-chests',
          name: 'Iron Chests',
          description: '添加各种材质的箱子，提供更大的存储空间',
          author: 'ProgWML6',
          downloadCount: 25000000,
          gameVersions: ['1.21.8', '1.20.1', '1.19.2'],
          iconUrl: 'https://via.placeholder.com/64x64?text=IC',
          websiteUrl: 'https://www.curseforge.com/minecraft/mc-mods/iron-chests',
          categories: ['Storage', 'Utility']
        },
        {
          id: 'waystones',
          name: 'Waystones',
          description: '添加传送石，方便快速传送',
          author: 'BlayTheNinth',
          downloadCount: 30000000,
          gameVersions: ['1.21.8', '1.20.1', '1.19.2'],
          iconUrl: 'https://via.placeholder.com/64x64?text=WS',
          websiteUrl: 'https://www.curseforge.com/minecraft/mc-mods/waystones',
          categories: ['Adventure', 'Utility']
        }
      ];
      
      const filteredMods = mockMods.filter(mod => 
        mod.name.toLowerCase().includes(query.toLowerCase()) &&
        (!gameVersion || mod.gameVersions.includes(gameVersion))
      );
      
      res.json({
        success: true,
        data: filteredMods,
        fallback: true,
        message: 'API暂时不可用，显示模拟数据'
      });
    }
  } catch (error) {
    console.error('搜索模组失败:', error);
    res.status(500).json({
      success: false,
      error: '搜索模组失败'
    });
  }
});

module.exports = router;