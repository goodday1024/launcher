import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Tooltip,
  Alert,
  Chip,
  Avatar,
  Paper,
  Slider,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  Refresh as RefreshIcon,
  Settings as SettingsIcon,
  Memory as MemoryIcon,
  Computer as ComputerIcon,
  Folder as FolderIcon,
  Terminal as TerminalIcon,
  ExpandMore as ExpandMoreIcon,
  Visibility as VisibilityIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { versionsAPI, launchAPI, configAPI, handleApiError, formatDate } from '../services/api';
import socketService from '../services/socket';
import DownloadProgress from '../components/DownloadProgress';

function LaunchPage({ showNotification }) {
  const [versions, setVersions] = useState([]);
  const [runningGames, setRunningGames] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState('');
  const [username, setUsername] = useState('Player');
  const [javaPath, setJavaPath] = useState('');
  const [memory, setMemory] = useState(2048);
  const [gameDir, setGameDir] = useState('');
  const [windowWidth, setWindowWidth] = useState(854);
  const [windowHeight, setWindowHeight] = useState(480);
  const [fullscreen, setFullscreen] = useState(false);
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [selectedGameLogs, setSelectedGameLogs] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [downloadStatus, setDownloadStatus] = useState('');
  // 使用导入的socketService实例

  useEffect(() => {
    loadData();
    const interval = setInterval(loadRunningGames, 5000); // 每5秒刷新运行中的游戏
    
    // 初始化Socket连接
    socketService.connect();
    
    // 监听下载进度
  socketService.onDownloadProgress((data) => {
    console.log('收到下载进度:', data);
    
    // 统一的进度处理
    const progressData = {
      type: data.type,
      progress: data.progress || (data.total > 0 ? Math.round((data.current / data.total) * 100) : 0),
      currentFile: data.name || '',
      totalFiles: data.total || 0,
      completedFiles: data.current || 0,
      status: data.status || 'downloading'
    };
    setDownloadProgress(progressData);
  });
  
  // 监听下载状态
  socketService.onDownloadStatus((data) => {
    setDownloadStatus(data.message);
    if (data.type === 'download-complete') {
      setDownloadProgress(null);
      setDownloadStatus('');
    } else if (data.type === 'libraries-complete') {
      // 库下载完成，准备下载资源文件
      setDownloadStatus(data.message);
    } else if (data.type === 'mods-start') {
      // 模组处理开始
      setDownloadStatus(data.message);
    } else if (data.type === 'mods-complete') {
      // 模组处理完成
      setDownloadStatus(data.message);
    }
  });
    
    return () => {
      clearInterval(interval);
      socketService.disconnect();
    };
  }, [socketService]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadVersions(),
        loadConfig(),
        loadRunningGames()
      ]);
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadVersions = async () => {
    try {
      const response = await versionsAPI.getVersions();
      const installedVersions = response.data.data.versions.filter(v => v.installed);
      setVersions(installedVersions);
      if (installedVersions.length > 0 && !selectedVersion) {
        setSelectedVersion(installedVersions[0].id);
      }
    } catch (error) {
      const errorInfo = handleApiError(error, '加载版本列表失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const loadConfig = async () => {
    try {
      const response = await configAPI.getConfig();
      const cfg = response.data.data;
      setConfig(cfg);
      
      // 使用配置中的默认值
      setUsername(cfg.game.username || 'Player');
      setJavaPath(cfg.java.path || '');
      setMemory(cfg.game.memory || 2048);
      setGameDir(cfg.directories.gameDir || '');
      setWindowWidth(cfg.game.windowWidth || 854);
      setWindowHeight(cfg.game.windowHeight || 480);
      setFullscreen(cfg.game.fullscreen || false);
    } catch (error) {
      const errorInfo = handleApiError(error, '加载配置失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const loadRunningGames = async () => {
    try {
      const response = await launchAPI.getProcesses();
      // 只显示真正运行中的进程
      const runningProcesses = response.data.data.filter(process => process.running);
      setRunningGames(runningProcesses);
    } catch (error) {
      // 静默处理错误，避免频繁显示错误通知
      console.error('加载运行中游戏失败:', error);
    }
  };

  const handleLaunchGame = async () => {
    if (!selectedVersion) {
      showNotification('请选择要启动的游戏版本', 'warning');
      return;
    }

    if (!username.trim()) {
      showNotification('请输入用户名', 'warning');
      return;
    }

    try {
      setLaunching(true);
      const launchOptions = {
        username: username.trim(),
        javaPath: javaPath || undefined,
        memory,
        gameDir: gameDir || undefined,
        windowWidth: fullscreen ? undefined : windowWidth,
        windowHeight: fullscreen ? undefined : windowHeight,
        fullscreen
      };

      await launchAPI.launchGame(selectedVersion, launchOptions);
      showNotification(`正在启动 Minecraft ${selectedVersion}...`, 'success');
      
      // 延迟刷新运行中的游戏列表
      setTimeout(loadRunningGames, 2000);
    } catch (error) {
      const errorInfo = handleApiError(error, '启动游戏失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setLaunching(false);
    }
  };

  const handleStopGame = async (processId) => {
    try {
      await launchAPI.killProcess(processId);
      showNotification('游戏进程已终止', 'success');
      await loadRunningGames();
    } catch (error) {
      const errorInfo = handleApiError(error, '终止游戏失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const handleViewLogs = async (processId) => {
    try {
      const response = await launchAPI.getProcessLogs(processId);
      // 格式化日志显示
      const formattedLogs = response.data.data.logs.map(log => {
        const timestamp = new Date(log.timestamp).toLocaleString();
        const type = log.type === 'stderr' ? '[ERROR]' : '[INFO]';
        return `${timestamp} ${type} ${log.message}`;
      }).join('\n');
      setSelectedGameLogs(formattedLogs);
      setLogDialogOpen(true);
    } catch (error) {
      const errorInfo = handleApiError(error, '获取游戏日志失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const handleCleanupProcesses = async () => {
    try {
      const response = await launchAPI.cleanupProcesses();
      showNotification(response.data.message, 'success');
      await loadRunningGames();
    } catch (error) {
      const errorInfo = handleApiError(error, '清理进程记录失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const getVersionTypeColor = (type) => {
    switch (type) {
      case 'release': return 'success';
      case 'snapshot': return 'warning';
      case 'beta': return 'info';
      case 'alpha': return 'error';
      default: return 'default';
    }
  };

  const getVersionTypeLabel = (type) => {
    switch (type) {
      case 'release': return '正式版';
      case 'snapshot': return '快照版';
      case 'beta': return '测试版';
      case 'alpha': return '内测版';
      default: return '未知';
    }
  };

  if (loading) {
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" gutterBottom>
          启动游戏
        </Typography>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>正在加载游戏数据...</Typography>
      </Box>
    );
  }

  return (
    <Box className="fade-in">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          启动游戏
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={loadData}
          disabled={loading}
        >
          刷新
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* 启动配置 */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PlayIcon color="primary" />
                启动配置
              </Typography>

              <Grid container spacing={3}>
                {/* 基础配置 */}
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth margin="normal">
                    <InputLabel>选择版本</InputLabel>
                    <Select
                      value={selectedVersion}
                      onChange={(e) => setSelectedVersion(e.target.value)}
                      label="选择版本"
                    >
                      {versions.map((version) => (
                        <MenuItem key={version.id} value={version.id}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                            <Typography>{version.id}</Typography>
                            <Chip
                              label={getVersionTypeLabel(version.type)}
                              size="small"
                              color={getVersionTypeColor(version.type)}
                            />
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="用户名"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    margin="normal"
                    helperText="游戏中显示的玩家名称"
                  />
                </Grid>

                {/* 内存配置 */}
                <Grid item xs={12}>
                  <Typography gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <MemoryIcon />
                    内存分配: {memory} MB
                  </Typography>
                  <Slider
                    value={memory}
                    onChange={(e, newValue) => setMemory(newValue)}
                    min={512}
                    max={8192}
                    step={256}
                    marks={[
                      { value: 512, label: '512MB' },
                      { value: 2048, label: '2GB' },
                      { value: 4096, label: '4GB' },
                      { value: 8192, label: '8GB' }
                    ]}
                    valueLabelDisplay="auto"
                  />
                </Grid>

                {/* 窗口设置 */}
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={fullscreen}
                        onChange={(e) => setFullscreen(e.target.checked)}
                      />
                    }
                    label="全屏启动"
                  />
                </Grid>

                {!fullscreen && (
                  <>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="窗口宽度"
                        type="number"
                        value={windowWidth}
                        onChange={(e) => setWindowWidth(parseInt(e.target.value) || 854)}
                        margin="normal"
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="窗口高度"
                        type="number"
                        value={windowHeight}
                        onChange={(e) => setWindowHeight(parseInt(e.target.value) || 480)}
                        margin="normal"
                      />
                    </Grid>
                  </>
                )}
              </Grid>

              {/* 高级设置 */}
              <Accordion expanded={advancedOpen} onChange={() => setAdvancedOpen(!advancedOpen)}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SettingsIcon />
                    高级设置
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Java路径（可选）"
                        value={javaPath}
                        onChange={(e) => setJavaPath(e.target.value)}
                        helperText="留空使用系统默认Java"
                        InputProps={{
                          startAdornment: <ComputerIcon sx={{ mr: 1, color: 'text.secondary' }} />
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="游戏目录（可选）"
                        value={gameDir}
                        onChange={(e) => setGameDir(e.target.value)}
                        helperText="留空使用默认目录"
                        InputProps={{
                          startAdornment: <FolderIcon sx={{ mr: 1, color: 'text.secondary' }} />
                        }}
                      />
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>

              {/* 启动按钮或进度条 */}
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                {downloadProgress ? (
                  <DownloadProgress 
                    progress={downloadProgress}
                    status={downloadStatus}
                  />
                ) : (
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={launching ? <LinearProgress /> : <PlayIcon />}
                    onClick={handleLaunchGame}
                    disabled={launching || versions.length === 0}
                    sx={{ minWidth: 200, py: 1.5 }}
                  >
                    {launching ? '启动中...' : '启动游戏'}
                  </Button>
                )}
              </Box>

              {versions.length === 0 && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  暂无已安装的游戏版本，请先到版本管理页面下载游戏版本。
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* 运行中的游戏 */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TerminalIcon color="primary" />
                  运行中的游戏 ({runningGames.length})
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Tooltip title="刷新列表">
                    <IconButton size="small" onClick={loadRunningGames}>
                      <RefreshIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="清理已结束的进程记录">
                    <IconButton size="small" onClick={handleCleanupProcesses}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>

              {runningGames.length === 0 ? (
                <Alert severity="info">
                  当前没有运行中的游戏
                </Alert>
              ) : (
                <List>
                  {runningGames.map((game) => (
                    <ListItem
                      key={game.id}
                      sx={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 2,
                        mb: 1,
                        '&:hover': {
                          backgroundColor: 'rgba(255,255,255,0.05)'
                        }
                      }}
                    >
                      <Avatar sx={{ bgcolor: '#4caf50', mr: 2 }}>
                        <PlayIcon />
                      </Avatar>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle1">
                              {game.version}
                            </Typography>
                            <Chip
                              label="运行中"
                              size="small"
                              color="success"
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary">
                              用户: {game.username}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              启动时间: {formatDate(game.startTime)}
                            </Typography>
                          </Box>
                        }
                      />
                      <ListItemSecondaryAction>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          <Tooltip title="查看日志">
                            <IconButton
                              size="small"
                              onClick={() => handleViewLogs(game.processId)}
                            >
                              <VisibilityIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="终止游戏">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleStopGame(game.processId)}
                            >
                              <StopIcon />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 游戏日志对话框 */}
      <Dialog
        open={logDialogOpen}
        onClose={() => setLogDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          游戏日志
        </DialogTitle>
        <DialogContent>
          <Paper
            sx={{
              p: 2,
              backgroundColor: '#1e1e1e',
              color: '#ffffff',
              fontFamily: 'monospace',
              fontSize: '0.875rem',
              maxHeight: 400,
              overflow: 'auto'
            }}
          >
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {selectedGameLogs || '暂无日志'}
            </pre>
          </Paper>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogDialogOpen(false)}>
            关闭
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default LaunchPage;