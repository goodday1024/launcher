import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Switch,
  FormControlLabel,
  LinearProgress,
  Alert,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Slider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Paper
} from '@mui/material';
import {
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Restore as RestoreIcon,
  Computer as ComputerIcon,
  Folder as FolderIcon,
  Memory as MemoryIcon,
  Settings as SettingsIcon,
  Palette as PaletteIcon,
  Language as LanguageIcon,
  Security as SecurityIcon,
  ExpandMore as ExpandMoreIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { configAPI, handleApiError } from '../services/api';

function SettingsPage({ showNotification }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [systemInfo, setSystemInfo] = useState(null);
  const [javaVersion, setJavaVersion] = useState(null);
  const [expandedPanels, setExpandedPanels] = useState({
    java: true,
    game: false,
    launcher: false,
    directories: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadConfig(),
        loadSystemInfo(),
        checkJavaVersion()
      ]);
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConfig = async () => {
    try {
      const response = await configAPI.getConfig();
      setConfig(response.data.data);
    } catch (error) {
      const errorInfo = handleApiError(error, '加载配置失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const loadSystemInfo = async () => {
    try {
      const response = await configAPI.getSystemInfo();
      setSystemInfo(response.data.data);
    } catch (error) {
      console.error('获取系统信息失败:', error);
    }
  };

  const checkJavaVersion = async () => {
    try {
      const response = await configAPI.checkJavaVersion();
      setJavaVersion(response.data.data);
    } catch (error) {
      console.error('检查Java版本失败:', error);
    }
  };

  const handleConfigChange = (section, key, value) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const handleSaveConfig = async () => {
    try {
      setSaving(true);
      await configAPI.saveConfig(config);
      showNotification('配置保存成功', 'success');
    } catch (error) {
      const errorInfo = handleApiError(error, '保存配置失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfig = async () => {
    try {
      await configAPI.resetConfig();
      await loadConfig();
      showNotification('配置已重置为默认值', 'success');
    } catch (error) {
      const errorInfo = handleApiError(error, '重置配置失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const handlePanelChange = (panel) => {
    setExpandedPanels(prev => ({
      ...prev,
      [panel]: !prev[panel]
    }));
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" gutterBottom>
          设置
        </Typography>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>正在加载配置...</Typography>
      </Box>
    );
  }

  if (!config) {
    return (
      <Alert severity="error">
        无法加载配置文件
      </Alert>
    );
  }

  return (
    <Box className="fade-in">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          设置
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadData}
            disabled={loading}
          >
            刷新
          </Button>
          <Button
            variant="outlined"
            color="warning"
            startIcon={<RestoreIcon />}
            onClick={handleResetConfig}
          >
            重置
          </Button>
          <Button
            variant="contained"
            startIcon={saving ? <LinearProgress /> : <SaveIcon />}
            onClick={handleSaveConfig}
            disabled={saving}
          >
            {saving ? '保存中...' : '保存配置'}
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* 配置设置 */}
        <Grid item xs={12} md={8}>
          {/* Java 设置 */}
          <Accordion 
            expanded={expandedPanels.java} 
            onChange={() => handlePanelChange('java')}
            sx={{ mb: 2 }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ComputerIcon color="primary" />
                <Typography variant="h6">Java 设置</Typography>
                {javaVersion && (
                  <Chip 
                    label={`Java ${javaVersion.version}`} 
                    size="small" 
                    color={javaVersion.valid ? 'success' : 'error'}
                  />
                )}
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Java 路径"
                    value={config.java.path}
                    onChange={(e) => handleConfigChange('java', 'path', e.target.value)}
                    helperText="留空使用系统默认Java"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="最小内存 (MB)"
                    type="number"
                    value={config.java.minMemory}
                    onChange={(e) => handleConfigChange('java', 'minMemory', parseInt(e.target.value) || 512)}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="最大内存 (MB)"
                    type="number"
                    value={config.java.maxMemory}
                    onChange={(e) => handleConfigChange('java', 'maxMemory', parseInt(e.target.value) || 2048)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="JVM 参数"
                    value={config.java.jvmArgs}
                    onChange={(e) => handleConfigChange('java', 'jvmArgs', e.target.value)}
                    helperText="额外的JVM启动参数"
                    multiline
                    rows={2}
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          {/* 游戏设置 */}
          <Accordion 
            expanded={expandedPanels.game} 
            onChange={() => handlePanelChange('game')}
            sx={{ mb: 2 }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <MemoryIcon color="primary" />
                <Typography variant="h6">游戏设置</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="默认用户名"
                    value={config.game.username}
                    onChange={(e) => handleConfigChange('game', 'username', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="默认内存 (MB)"
                    type="number"
                    value={config.game.memory}
                    onChange={(e) => handleConfigChange('game', 'memory', parseInt(e.target.value) || 2048)}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="窗口宽度"
                    type="number"
                    value={config.game.windowWidth}
                    onChange={(e) => handleConfigChange('game', 'windowWidth', parseInt(e.target.value) || 854)}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="窗口高度"
                    type="number"
                    value={config.game.windowHeight}
                    onChange={(e) => handleConfigChange('game', 'windowHeight', parseInt(e.target.value) || 480)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={config.game.fullscreen}
                        onChange={(e) => handleConfigChange('game', 'fullscreen', e.target.checked)}
                      />
                    }
                    label="默认全屏启动"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={config.game.autoCloseConsole}
                        onChange={(e) => handleConfigChange('game', 'autoCloseConsole', e.target.checked)}
                      />
                    }
                    label="游戏启动后自动关闭控制台"
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          {/* 启动器设置 */}
          <Accordion 
            expanded={expandedPanels.launcher} 
            onChange={() => handlePanelChange('launcher')}
            sx={{ mb: 2 }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <SettingsIcon color="primary" />
                <Typography variant="h6">启动器设置</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={config.launcher.autoUpdate}
                        onChange={(e) => handleConfigChange('launcher', 'autoUpdate', e.target.checked)}
                      />
                    }
                    label="自动检查更新"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={config.launcher.keepLauncherOpen}
                        onChange={(e) => handleConfigChange('launcher', 'keepLauncherOpen', e.target.checked)}
                      />
                    }
                    label="游戏启动后保持启动器打开"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={config.launcher.showSnapshots}
                        onChange={(e) => handleConfigChange('launcher', 'showSnapshots', e.target.checked)}
                      />
                    }
                    label="显示快照版本"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={config.launcher.enableLogging}
                        onChange={(e) => handleConfigChange('launcher', 'enableLogging', e.target.checked)}
                      />
                    }
                    label="启用详细日志记录"
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          {/* 目录设置 */}
          <Accordion 
            expanded={expandedPanels.directories} 
            onChange={() => handlePanelChange('directories')}
            sx={{ mb: 2 }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <FolderIcon color="primary" />
                <Typography variant="h6">目录设置</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="游戏目录"
                    value={config.directories.gameDir}
                    onChange={(e) => handleConfigChange('directories', 'gameDir', e.target.value)}
                    helperText="Minecraft游戏文件存储目录"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="版本目录"
                    value={config.directories.versionsDir}
                    onChange={(e) => handleConfigChange('directories', 'versionsDir', e.target.value)}
                    helperText="游戏版本文件存储目录"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="模组目录"
                    value={config.directories.modsDir}
                    onChange={(e) => handleConfigChange('directories', 'modsDir', e.target.value)}
                    helperText="模组文件存储目录"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="资源包目录"
                    value={config.directories.resourcePacksDir}
                    onChange={(e) => handleConfigChange('directories', 'resourcePacksDir', e.target.value)}
                    helperText="资源包文件存储目录"
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        </Grid>

        {/* 系统信息 */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <InfoIcon color="primary" />
                系统信息
              </Typography>

              {systemInfo && (
                <List>
                  <ListItem>
                    <ListItemText
                      primary="操作系统"
                      secondary={`${systemInfo.platform} ${systemInfo.arch}`}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="CPU"
                      secondary={`${systemInfo.cpus[0]?.model || '未知'} (${systemInfo.cpus.length} 核心)`}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="总内存"
                      secondary={formatBytes(systemInfo.totalMemory)}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="可用内存"
                      secondary={formatBytes(systemInfo.freeMemory)}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Node.js 版本"
                      secondary={systemInfo.nodeVersion}
                    />
                  </ListItem>
                </List>
              )}

              <Divider sx={{ my: 2 }} />

              {javaVersion && (
                <Box>
                  <Typography variant="subtitle1" gutterBottom>
                    Java 信息
                  </Typography>
                  <List>
                    <ListItem>
                      <ListItemText
                        primary="Java 版本"
                        secondary={javaVersion.version}
                      />
                      <ListItemSecondaryAction>
                        <Chip
                          label={javaVersion.valid ? '可用' : '不可用'}
                          size="small"
                          color={javaVersion.valid ? 'success' : 'error'}
                        />
                      </ListItemSecondaryAction>
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Java 路径"
                        secondary={javaVersion.path || '系统默认'}
                      />
                    </ListItem>
                  </List>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* 快速操作 */}
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                快速操作
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                  variant="outlined"
                  onClick={() => checkJavaVersion()}
                  startIcon={<ComputerIcon />}
                >
                  检查 Java 版本
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => loadSystemInfo()}
                  startIcon={<InfoIcon />}
                >
                  刷新系统信息
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default SettingsPage;