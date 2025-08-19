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
  Chip,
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
  CircularProgress
} from '@mui/material';
import {
  Download as DownloadIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { versionsAPI, handleApiError, formatDate, getVersionTypeColor, getVersionTypeLabel } from '../services/api';

function VersionsPage({ showNotification }) {
  const [versions, setVersions] = useState([]);
  const [filteredVersions, setFilteredVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [versionToDelete, setVersionToDelete] = useState(null);

  useEffect(() => {
    loadVersions();
  }, []);

  useEffect(() => {
    filterVersions();
  }, [versions, searchTerm, typeFilter, statusFilter]);

  const loadVersions = async () => {
    try {
      setLoading(true);
      const response = await versionsAPI.getVersions();
      setVersions(response.data.data.versions);
    } catch (error) {
      const errorInfo = handleApiError(error, '加载版本列表失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const filterVersions = () => {
    let filtered = versions;

    // 搜索过滤
    if (searchTerm) {
      filtered = filtered.filter(version => 
        version.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // 类型过滤
    if (typeFilter !== 'all') {
      filtered = filtered.filter(version => version.type === typeFilter);
    }

    // 状态过滤
    if (statusFilter === 'installed') {
      filtered = filtered.filter(version => version.installed);
    } else if (statusFilter === 'not-installed') {
      filtered = filtered.filter(version => !version.installed);
    }

    setFilteredVersions(filtered);
  };

  const handleDownload = async (versionId) => {
    try {
      setDownloading(prev => new Set([...prev, versionId]));
      await versionsAPI.downloadVersion(versionId);
      showNotification(`版本 ${versionId} 下载完成`, 'success');
      await loadVersions(); // 重新加载版本列表
    } catch (error) {
      const errorInfo = handleApiError(error, '下载版本失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setDownloading(prev => {
        const newSet = new Set(prev);
        newSet.delete(versionId);
        return newSet;
      });
    }
  };

  const handleDelete = async () => {
    if (!versionToDelete) return;

    try {
      await versionsAPI.deleteVersion(versionToDelete.id);
      showNotification(`版本 ${versionToDelete.id} 已删除`, 'success');
      await loadVersions();
    } catch (error) {
      const errorInfo = handleApiError(error, '删除版本失败');
      showNotification(errorInfo.message, 'error');
    } finally {
      setDeleteConfirmOpen(false);
      setVersionToDelete(null);
    }
  };

  const handleShowDetails = async (version) => {
    if (version.installed) {
      try {
        const response = await versionsAPI.getVersion(version.id);
        setSelectedVersion(response.data.data);
        setDetailsOpen(true);
      } catch (error) {
        const errorInfo = handleApiError(error, '获取版本详情失败');
        showNotification(errorInfo.message, 'error');
      }
    } else {
      setSelectedVersion(version);
      setDetailsOpen(true);
    }
  };

  const confirmDelete = (version) => {
    setVersionToDelete(version);
    setDeleteConfirmOpen(true);
  };

  if (loading) {
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" gutterBottom>
          版本管理
        </Typography>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>正在加载版本列表...</Typography>
      </Box>
    );
  }

  return (
    <Box className="fade-in">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          版本管理
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={loadVersions}
          disabled={loading}
        >
          刷新
        </Button>
      </Box>

      {/* 过滤器 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="搜索版本"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>版本类型</InputLabel>
                <Select
                  value={typeFilter}
                  label="版本类型"
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <MenuItem value="all">全部类型</MenuItem>
                  <MenuItem value="release">正式版</MenuItem>
                  <MenuItem value="snapshot">快照版</MenuItem>
                  <MenuItem value="beta">测试版</MenuItem>
                  <MenuItem value="alpha">内测版</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>安装状态</InputLabel>
                <Select
                  value={statusFilter}
                  label="安装状态"
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <MenuItem value="all">全部状态</MenuItem>
                  <MenuItem value="installed">已安装</MenuItem>
                  <MenuItem value="not-installed">未安装</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Typography variant="body2" color="text.secondary">
                共 {filteredVersions.length} 个版本
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* 版本列表 */}
      <Card>
        <CardContent>
          {filteredVersions.length === 0 ? (
            <Alert severity="info">
              没有找到符合条件的版本
            </Alert>
          ) : (
            <List>
              {filteredVersions.map((version, index) => (
                <React.Fragment key={version.id}>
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
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">
                            {version.id}
                          </Typography>
                          <Chip
                            label={getVersionTypeLabel(version.type)}
                            size="small"
                            sx={{
                              backgroundColor: getVersionTypeColor(version.type),
                              color: 'white'
                            }}
                          />
                          {version.installed && (
                            <CheckCircleIcon sx={{ color: '#4caf50', fontSize: 20 }} />
                          )}
                        </Box>
                      }
                      secondary={
                        <Typography variant="body2" color="text.secondary">
                          发布时间: {formatDate(version.releaseTime)}
                        </Typography>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="查看详情">
                          <IconButton
                            onClick={() => handleShowDetails(version)}
                            size="small"
                          >
                            <InfoIcon />
                          </IconButton>
                        </Tooltip>
                        
                        {version.installed ? (
                          <Tooltip title="删除版本">
                            <IconButton
                              onClick={() => confirmDelete(version)}
                              size="small"
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={
                              downloading.has(version.id) ? 
                                <CircularProgress size={16} color="inherit" /> : 
                                <DownloadIcon />
                            }
                            onClick={() => handleDownload(version.id)}
                            disabled={downloading.has(version.id)}
                          >
                            {downloading.has(version.id) ? '下载中...' : '下载'}
                          </Button>
                        )}
                      </Box>
                    </ListItemSecondaryAction>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      {/* 版本详情对话框 */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          版本详情 - {selectedVersion?.id}
        </DialogTitle>
        <DialogContent>
          {selectedVersion && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    版本ID
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {selectedVersion.id}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    版本类型
                  </Typography>
                  <Chip
                    label={getVersionTypeLabel(selectedVersion.type)}
                    sx={{
                      backgroundColor: getVersionTypeColor(selectedVersion.type),
                      color: 'white',
                      mb: 2
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    发布时间
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {formatDate(selectedVersion.releaseTime)}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    安装状态
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {selectedVersion.installed ? '已安装' : '未安装'}
                  </Typography>
                </Grid>
                {selectedVersion.mainClass && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      主类
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 2, fontFamily: 'monospace' }}>
                      {selectedVersion.mainClass}
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>
            关闭
          </Button>
        </DialogActions>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
      >
        <DialogTitle>
          确认删除版本
        </DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除版本 <strong>{versionToDelete?.id}</strong> 吗？
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            此操作将删除所有相关文件，无法撤销。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>
            取消
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            删除
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default VersionsPage;