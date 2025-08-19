import React, { useState, useEffect, useRef } from 'react';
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
  Divider,
  Tab,
  Tabs,
  Paper
} from '@mui/material';
import {
  Upload as UploadIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  Extension as ExtensionIcon,
  Download as DownloadIcon,
  Info as InfoIcon,
  CloudUpload as CloudUploadIcon
} from '@mui/icons-material';
import { modsAPI, handleApiError, formatFileSize, formatDate } from '../services/api';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function ModsPage({ showNotification }) {
  const [mods, setMods] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [gameVersion, setGameVersion] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [modToDelete, setModToDelete] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadMods();
  }, []);

  const loadMods = async () => {
    try {
      setLoading(true);
      const response = await modsAPI.getMods();
      setMods(response.data.data);
    } catch (error) {
      const errorInfo = handleApiError(error, '加载模组列表失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.jar')) {
      showNotification('只能上传JAR文件', 'error');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('mod', file);
      
      await modsAPI.uploadMod(formData);
      showNotification(`模组 ${file.name} 上传成功`, 'success');
      await loadMods();
    } catch (error) {
      const errorInfo = handleApiError(error, '上传模组失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleToggleMod = async (modId, enabled) => {
    try {
      await modsAPI.toggleMod(modId, enabled);
      showNotification(`模组已${enabled ? '启用' : '禁用'}`, 'success');
      await loadMods();
    } catch (error) {
      const errorInfo = handleApiError(error, '切换模组状态失败');
      showNotification(errorInfo.message, 'error');
    }
  };

  const handleDeleteMod = async () => {
    if (!modToDelete) return;

    try {
      await modsAPI.deleteMod(modToDelete.id);
      showNotification(`模组 ${modToDelete.name} 已删除`, 'success');
      await loadMods();
    } catch (error) {
      const errorInfo = handleApiError(error, '删除模组失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setDeleteConfirmOpen(false);
      setModToDelete(null);
    }
  };

  const handleSearchMods = async () => {
    if (!searchTerm.trim()) {
      showNotification('请输入搜索关键词', 'warning');
      return;
    }

    try {
      setSearching(true);
      const response = await modsAPI.searchMods(searchTerm, gameVersion);
      setSearchResults(response.data.data);
      
      // 如果是fallback数据，显示提示
      if (response.data.fallback) {
        showNotification(response.data.message || 'API暂时不可用，显示模拟数据', 'warning');
      } else if (response.data.data.length === 0) {
        showNotification('未找到相关模组', 'info');
      } else {
        showNotification(`找到 ${response.data.data.length} 个模组`, 'success');
      }
    } catch (error) {
      const errorInfo = handleApiError(error, '搜索模组失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setSearching(false);
    }
  };

  const confirmDelete = (mod) => {
    setModToDelete(mod);
    setDeleteConfirmOpen(true);
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  if (loading) {
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" gutterBottom>
          模组管理
        </Typography>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>正在加载模组列表...</Typography>
      </Box>
    );
  }

  return (
    <Box className="fade-in">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          模组管理
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={loadMods}
          disabled={loading}
        >
          刷新
        </Button>
      </Box>

      <Paper sx={{ width: '100%', mb: 3 }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="模组管理标签">
          <Tab label={`已安装模组 (${mods.length})`} />
          <Tab label="在线搜索" />
        </Tabs>
      </Paper>

      {/* 已安装模组 */}
      <TabPanel value={tabValue} index={0}>
        {/* 上传区域 */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <input
                type="file"
                accept=".jar"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
                ref={fileInputRef}
              />
              <Button
                variant="contained"
                startIcon={uploading ? <LinearProgress /> : <CloudUploadIcon />}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                sx={{ minWidth: 120 }}
              >
                {uploading ? '上传中...' : '上传模组'}
              </Button>
              <Typography variant="body2" color="text.secondary">
                支持JAR格式的模组文件，最大100MB
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* 模组列表 */}
        <Card>
          <CardContent>
            {mods.length === 0 ? (
              <Alert severity="info" sx={{ textAlign: 'center' }}>
                <Typography variant="h6" gutterBottom>
                  暂无已安装模组
                </Typography>
                <Typography variant="body2">
                  点击上方的"上传模组"按钮来添加您的第一个模组
                </Typography>
              </Alert>
            ) : (
              <List>
                {mods.map((mod, index) => (
                  <React.Fragment key={mod.id}>
                    <ListItem
                      sx={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 2,
                        mb: 1,
                        '&:hover': {
                          backgroundColor: 'rgba(255,255,255,0.05)'
                        }
                      }}
                    >
                      <Avatar sx={{ bgcolor: '#ff9800', mr: 2 }}>
                        <ExtensionIcon />
                      </Avatar>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="h6">
                              {mod.name}
                            </Typography>
                            <Chip
                              label={mod.enabled ? '已启用' : '已禁用'}
                              size="small"
                              color={mod.enabled ? 'success' : 'default'}
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary">
                              大小: {formatFileSize(mod.size)}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              添加时间: {formatDate(mod.dateAdded)}
                            </Typography>
                          </Box>
                        }
                      />
                      <ListItemSecondaryAction>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={mod.enabled}
                                onChange={(e) => handleToggleMod(mod.id, e.target.checked)}
                                color="primary"
                              />
                            }
                            label="启用"
                          />
                          <Tooltip title="删除模组">
                            <IconButton
                              onClick={() => confirmDelete(mod)}
                              size="small"
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </ListItemSecondaryAction>
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>
            )}
          </CardContent>
        </Card>
      </TabPanel>

      {/* 在线搜索 */}
      <TabPanel value={tabValue} index={1}>
        {/* 搜索区域 */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="搜索模组"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearchMods()}
                  InputProps={{
                    startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="游戏版本（可选）"
                  value={gameVersion}
                  onChange={(e) => setGameVersion(e.target.value)}
                  placeholder="如: 1.19.2"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleSearchMods}
                  disabled={searching}
                  startIcon={searching ? <LinearProgress /> : <SearchIcon />}
                >
                  {searching ? '搜索中...' : '搜索'}
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* 搜索结果 */}
        <Card>
          <CardContent>
            {searchResults.length === 0 ? (
              <Alert severity="info" sx={{ textAlign: 'center' }}>
                <Typography variant="h6" gutterBottom>
                  暂无搜索结果
                </Typography>
                <Typography variant="body2">
                  请输入关键词搜索在线模组库
                </Typography>
              </Alert>
            ) : (
              <List>
                {searchResults.map((mod, index) => (
                  <React.Fragment key={mod.id}>
                    <ListItem
                      sx={{
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 2,
                        mb: 1,
                        '&:hover': {
                          backgroundColor: 'rgba(255,255,255,0.05)'
                        }
                      }}
                    >
                      <Avatar 
                        src={mod.iconUrl} 
                        sx={{ bgcolor: '#2196f3', mr: 2 }}
                      >
                        <ExtensionIcon />
                      </Avatar>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="h6">
                              {mod.name}
                            </Typography>
                            <Chip
                              label={`${mod.downloadCount.toLocaleString()} 下载`}
                              size="small"
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              {mod.description}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              作者: {mod.author} | 支持版本: {mod.gameVersions?.slice(0, 3).join(', ')}{mod.gameVersions?.length > 3 ? '...' : ''}
                            </Typography>
                            {mod.categories && mod.categories.length > 0 && (
                              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
                                {mod.categories.slice(0, 3).map((category, idx) => (
                                  <Chip
                                    key={idx}
                                    label={category}
                                    size="small"
                                    variant="outlined"
                                    sx={{ fontSize: '0.7rem', height: '20px' }}
                                  />
                                ))}
                              </Box>
                            )}
                          </Box>
                        }
                      />
                      <ListItemSecondaryAction>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {mod.websiteUrl && (
                            <Tooltip title="访问官网">
                              <IconButton 
                                size="small"
                                onClick={() => window.open(mod.websiteUrl, '_blank')}
                              >
                                <InfoIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<DownloadIcon />}
                            onClick={() => showNotification('在线下载功能开发中...', 'info')}
                          >
                            下载
                          </Button>
                        </Box>
                      </ListItemSecondaryAction>
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>
            )}
          </CardContent>
        </Card>
      </TabPanel>

      {/* 删除确认对话框 */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
      >
        <DialogTitle>
          确认删除模组
        </DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除模组 <strong>{modToDelete?.name}</strong> 吗？
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            此操作将永久删除模组文件，无法撤销。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>
            取消
          </Button>
          <Button onClick={handleDeleteMod} color="error" variant="contained">
            删除
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ModsPage;