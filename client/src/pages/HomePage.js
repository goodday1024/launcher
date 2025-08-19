import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  Chip,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider
} from '@mui/material';
import {
  PlayArrow as PlayArrowIcon,
  Download as DownloadIcon,
  Extension as ExtensionIcon,
  Settings as SettingsIcon,
  Computer as ComputerIcon,
  Memory as MemoryIcon,
  Storage as StorageIcon,
  Speed as SpeedIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { versionsAPI, modsAPI, configAPI, launchAPI, handleApiError } from '../services/api';

function HomePage({ showNotification }) {
  const [stats, setStats] = useState({
    totalVersions: 0,
    installedVersions: 0,
    totalMods: 0,
    enabledMods: 0,
    runningProcesses: 0
  });
  const [systemInfo, setSystemInfo] = useState(null);
  const [recentVersions, setRecentVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // 并行加载所有数据
      const [versionsRes, modsRes, systemRes, processesRes] = await Promise.allSettled([
        versionsAPI.getVersions(),
        modsAPI.getMods(),
        configAPI.getSystemInfo(),
        launchAPI.getProcesses()
      ]);

      // 处理版本数据
      if (versionsRes.status === 'fulfilled') {
        const versions = versionsRes.value.data.data.versions;
        const installedVersions = versions.filter(v => v.installed);
        setStats(prev => ({
          ...prev,
          totalVersions: versions.length,
          installedVersions: installedVersions.length
        }));
        
        // 获取最近的已安装版本
        setRecentVersions(installedVersions.slice(0, 5));
      }

      // 处理模组数据
      if (modsRes.status === 'fulfilled') {
        const mods = modsRes.value.data.data;
        const enabledMods = mods.filter(m => m.enabled);
        setStats(prev => ({
          ...prev,
          totalMods: mods.length,
          enabledMods: enabledMods.length
        }));
      }

      // 处理系统信息
      if (systemRes.status === 'fulfilled') {
        setSystemInfo(systemRes.value.data.data);
      }

      // 处理进程信息
      if (processesRes.status === 'fulfilled') {
        const processes = processesRes.value.data.data;
        const runningProcesses = processes.filter(p => p.running);
        setStats(prev => ({
          ...prev,
          runningProcesses: runningProcesses.length
        }));
      }

    } catch (error) {
      const errorInfo = handleApiError(error, '加载仪表板数据失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: '启动游戏',
      description: '快速启动已安装的游戏版本',
      icon: <PlayArrowIcon />,
      color: '#4caf50',
      action: () => navigate('/launch')
    },
    {
      title: '下载版本',
      description: '浏览和下载新的游戏版本',
      icon: <DownloadIcon />,
      color: '#2196f3',
      action: () => navigate('/versions')
    },
    {
      title: '管理模组',
      description: '添加、删除和配置游戏模组',
      icon: <ExtensionIcon />,
      color: '#ff9800',
      action: () => navigate('/mods')
    },
    {
      title: '启动器设置',
      description: '配置Java、内存和其他选项',
      icon: <SettingsIcon />,
      color: '#9c27b0',
      action: () => navigate('/settings')
    }
  ];

  if (loading) {
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" gutterBottom>
          加载中...
        </Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box className="fade-in">
      <Typography variant="h4" gutterBottom sx={{ mb: 3, fontWeight: 'bold' }}>
        欢迎使用我的世界启动器
      </Typography>

      {/* 统计卡片 */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #4caf50 0%, #45a049 100%)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold' }}>
                    {stats.installedVersions}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                    已安装版本
                  </Typography>
                </Box>
                <DownloadIcon sx={{ fontSize: 40, color: 'rgba(255,255,255,0.8)' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #ff9800 0%, #f57c00 100%)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold' }}>
                    {stats.enabledMods}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                    启用模组
                  </Typography>
                </Box>
                <ExtensionIcon sx={{ fontSize: 40, color: 'rgba(255,255,255,0.8)' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #2196f3 0%, #1976d2 100%)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold' }}>
                    {stats.runningProcesses}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                    运行中游戏
                  </Typography>
                </Box>
                <PlayArrowIcon sx={{ fontSize: 40, color: 'rgba(255,255,255,0.8)' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold' }}>
                    {systemInfo ? `${systemInfo.totalMemory}GB` : 'N/A'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                    系统内存
                  </Typography>
                </Box>
                <MemoryIcon sx={{ fontSize: 40, color: 'rgba(255,255,255,0.8)' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* 快速操作 */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
                快速操作
              </Typography>
              <Grid container spacing={2}>
                {quickActions.map((action, index) => (
                  <Grid item xs={12} sm={6} key={index}>
                    <Card 
                      sx={{ 
                        cursor: 'pointer',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: '0 8px 25px rgba(0,0,0,0.3)'
                        }
                      }}
                      onClick={action.action}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <Avatar sx={{ bgcolor: action.color, mr: 2 }}>
                            {action.icon}
                          </Avatar>
                          <Typography variant="h6">
                            {action.title}
                          </Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          {action.description}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* 系统信息和最近版本 */}
        <Grid item xs={12} md={4}>
          <Grid container spacing={3}>
            {/* 系统信息 */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    系统信息
                  </Typography>
                  {systemInfo ? (
                    <List dense>
                      <ListItem>
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: '#2196f3' }}>
                            <ComputerIcon />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText 
                          primary="操作系统" 
                          secondary={`${systemInfo.platform} ${systemInfo.arch}`}
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: '#4caf50' }}>
                            <SpeedIcon />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText 
                          primary="CPU核心" 
                          secondary={`${systemInfo.cpus} 核心`}
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: '#ff9800' }}>
                            <MemoryIcon />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText 
                          primary="内存" 
                          secondary={`${systemInfo.freeMemory}GB / ${systemInfo.totalMemory}GB 可用`}
                        />
                      </ListItem>
                    </List>
                  ) : (
                    <Typography color="text.secondary">
                      无法获取系统信息
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* 最近版本 */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    已安装版本
                  </Typography>
                  {recentVersions.length > 0 ? (
                    <List dense>
                      {recentVersions.map((version, index) => (
                        <React.Fragment key={version.id}>
                          <ListItem>
                            <ListItemText 
                              primary={version.id}
                              secondary={
                                <Chip 
                                  label={version.type === 'release' ? '正式版' : '快照版'}
                                  size="small"
                                  color={version.type === 'release' ? 'success' : 'warning'}
                                />
                              }
                            />
                          </ListItem>
                          {index < recentVersions.length - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                    </List>
                  ) : (
                    <Typography color="text.secondary">
                      暂无已安装版本
                    </Typography>
                  )}
                  <Button 
                    fullWidth 
                    variant="outlined" 
                    sx={{ mt: 2 }}
                    onClick={() => navigate('/versions')}
                  >
                    管理版本
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
}

export default HomePage;