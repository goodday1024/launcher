import React from 'react';
import {
  Box,
  LinearProgress,
  Typography,
  Paper,
  Chip,
  Stack
} from '@mui/material';
import {
  CloudDownload as DownloadIcon,
  Speed as SpeedIcon,
  Description as FileIcon,
  LibraryBooks as LibraryIcon,
  Image as AssetIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon
} from '@mui/icons-material';

function DownloadProgress({ 
  progress = {}, 
  status = '' 
}) {
  // 从progress对象中提取数据，兼容旧的参数格式
  const progressValue = typeof progress === 'number' ? progress : (progress.progress || 0);
  const currentFile = progress.currentFile || '';
  const downloadSpeed = progress.downloadSpeed || 0;
  const totalFiles = progress.totalFiles || 0;
  const completedFiles = progress.completedFiles || 0;
  const progressType = progress.type || 'libraries';
  const progressStatus = progress.status || status || 'downloading';
  const formatSpeed = (bytesPerSecond) => {
    if (bytesPerSecond === 0) return '0 B/s';
    const units = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    const i = Math.floor(Math.log(bytesPerSecond) / Math.log(1024));
    return `${(bytesPerSecond / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'libraries':
        return <LibraryIcon />;
      case 'assets':
        return <AssetIcon />;
      default:
        return <DownloadIcon />;
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'libraries':
        return '依赖库';
      case 'assets':
        return '资源文件';
      default:
        return '文件';
    }
  };

  const getStatusIcon = () => {
    switch (progressStatus) {
      case 'completed':
        return <CheckIcon color="success" />;
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return <DownloadIcon color="primary" />;
    }
  };

  const getStatusColor = () => {
    switch (progressStatus) {
      case 'completed': return 'success';
      case 'error': return 'error';
      default: return 'primary';
    }
  };

  const getStatusText = () => {
    switch (progressStatus) {
      case 'completed': return '下载完成';
      case 'error': return '下载失败';
      default: return '正在下载';
    }
  };

  return (
    <Paper 
      elevation={2} 
      sx={{ 
        p: 3, 
        borderRadius: 2,
        background: 'linear-gradient(135deg, rgba(33, 150, 243, 0.1) 0%, rgba(33, 150, 243, 0.05) 100%)'
      }}
    >
      <Box sx={{ mb: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          {getStatusIcon()}
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {progressType ? getTypeLabel(progressType) : '依赖下载'}
          </Typography>
          <Chip 
            label={getStatusText()} 
            color={getStatusColor()} 
            size="small" 
            variant="outlined"
            icon={progressType ? getTypeIcon(progressType) : undefined}
          />
        </Stack>
        
        <Typography variant="body2" color="text.secondary">
          {totalFiles > 0 && (
            `进度: ${completedFiles}/${totalFiles} 个文件`
          )}
        </Typography>
      </Box>

      {/* 主进度条 */}
      <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2" color="text.secondary">
            总体进度
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {Math.round(progressValue)}%
          </Typography>
        </Box>
        <LinearProgress 
          variant="determinate" 
          value={progressValue} 
          sx={{ 
            height: 8, 
            borderRadius: 4,
            backgroundColor: 'rgba(0,0,0,0.1)',
            '& .MuiLinearProgress-bar': {
              borderRadius: 4
            }
          }} 
        />
      </Box>

      {/* 当前处理项目信息 */}
      {currentFile && (
        <Box sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            <FileIcon fontSize="small" color="action" />
            <Typography variant="body2" color="text.secondary">
              当前处理:
            </Typography>
          </Stack>
          <Typography 
            variant="body2" 
            sx={{ 
              fontFamily: 'monospace',
              backgroundColor: 'rgba(0,0,0,0.05)',
              p: 1,
              borderRadius: 1,
              wordBreak: 'break-all'
            }}
          >
            {currentFile}
          </Typography>
        </Box>
      )}
    </Paper>
  );
}

export default DownloadProgress;