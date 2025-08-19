import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Box,
  Container,
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  IconButton,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Menu as MenuIcon,
  Home as HomeIcon,
  Games as GamesIcon,
  Extension as ExtensionIcon,
  Settings as SettingsIcon,
  PlayArrow as PlayArrowIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';

// 导入页面组件
import HomePage from './pages/HomePage';
import VersionsPage from './pages/VersionsPage';
import ModsPage from './pages/ModsPage';
import SettingsPage from './pages/SettingsPage';
import LaunchPage from './pages/LaunchPage';
import AboutPage from './pages/AboutPage';

// API服务
import * as api from './services/api';

const drawerWidth = 240;

const menuItems = [
  { text: '首页', icon: <HomeIcon />, path: '/' },
  { text: '版本管理', icon: <GamesIcon />, path: '/versions' },
  { text: '模组管理', icon: <ExtensionIcon />, path: '/mods' },
  { text: '启动游戏', icon: <PlayArrowIcon />, path: '/launch' },
  { text: '设置', icon: <SettingsIcon />, path: '/settings' },
  { text: '关于', icon: <InfoIcon />, path: '/about' }
];

function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking');
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });
  const navigate = useNavigate();
  const location = useLocation();

  // 检查服务器状态
  useEffect(() => {
    const checkServerHealth = async () => {
      try {
        await api.checkHealth();
        setServerStatus('connected');
      } catch (error) {
        setServerStatus('disconnected');
        showNotification('无法连接到服务器，请检查后端服务是否启动', 'error');
      }
    };

    checkServerHealth();
    const interval = setInterval(checkServerHealth, 30000); // 每30秒检查一次

    return () => clearInterval(interval);
  }, []);

  const handleDrawerToggle = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleMenuClick = (path) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const showNotification = (message, severity = 'info') => {
    setNotification({ open: true, message, severity });
  };

  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };

  const getPageTitle = () => {
    const currentItem = menuItems.find(item => item.path === location.pathname);
    return currentItem ? currentItem.text : '我的世界启动器';
  };

  const drawer = (
    <Box>
      <Toolbar>
        <Typography variant="h6" noWrap component="div" sx={{ color: '#4caf50', fontWeight: 'bold' }}>
          MC启动器
        </Typography>
      </Toolbar>
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => handleMenuClick(item.path)}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: 'rgba(76, 175, 80, 0.1)',
                  borderRight: '3px solid #4caf50'
                },
                '&:hover': {
                  backgroundColor: 'rgba(76, 175, 80, 0.05)'
                }
              }}
            >
              <ListItemIcon sx={{ color: location.pathname === item.path ? '#4caf50' : 'inherit' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          backgroundColor: '#1e1e1e',
          borderBottom: '1px solid #333'
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {getPageTitle()}
          </Typography>
          <Box
            sx={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              backgroundColor: serverStatus === 'connected' ? '#4caf50' : 
                             serverStatus === 'disconnected' ? '#f44336' : '#ff9800',
              mr: 1
            }}
          />
          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
            {serverStatus === 'connected' ? '已连接' : 
             serverStatus === 'disconnected' ? '未连接' : '检查中'}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={drawerOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth }
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth }
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8
        }}
      >
        <Container maxWidth="lg">
          <Routes>
            <Route path="/" element={<HomePage showNotification={showNotification} />} />
            <Route path="/versions" element={<VersionsPage showNotification={showNotification} />} />
            <Route path="/mods" element={<ModsPage showNotification={showNotification} />} />
            <Route path="/launch" element={<LaunchPage showNotification={showNotification} />} />
            <Route path="/settings" element={<SettingsPage showNotification={showNotification} />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Container>
      </Box>

      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseNotification}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default App;