import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Link,
  Paper
} from '@mui/material';
import {
  Info as InfoIcon,
  Code as CodeIcon,
  GitHub as GitHubIcon,
  Web as WebIcon,
  Email as EmailIcon,
  Star as StarIcon,
  Build as BuildIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon,
  Extension as ExtensionIcon,
  CloudDownload as CloudDownloadIcon,
  Games as GamesIcon
} from '@mui/icons-material';

function AboutPage() {
  const features = [
    {
      icon: <WebIcon color="primary" />,
      title: '网页端运行',
      description: '完全基于网页技术，无需安装客户端，随时随地启动游戏'
    },
    {
      icon: <CloudDownloadIcon color="primary" />,
      title: '版本管理',
      description: '支持下载和管理多个Minecraft版本，包括正式版和快照版'
    },
    {
      icon: <ExtensionIcon color="primary" />,
      title: '模组支持',
      description: '轻松管理和安装模组，支持本地上传和在线搜索'
    },
    {
      icon: <BuildIcon color="primary" />,
      title: '自定义配置',
      description: '丰富的启动参数配置，满足不同用户的个性化需求'
    },
    {
      icon: <SpeedIcon color="primary" />,
      title: '高性能',
      description: '优化的启动流程，快速启动游戏，流畅的用户体验'
    },
    {
      icon: <SecurityIcon color="primary" />,
      title: '安全可靠',
      description: '安全的文件管理和进程控制，保护您的游戏数据'
    }
  ];

  const techStack = {
    frontend: [
      { name: 'React', version: '18.x', description: '用户界面框架' },
      { name: 'Material-UI', version: '5.x', description: 'UI组件库' },
      { name: 'Axios', version: '1.x', description: 'HTTP客户端' },
      { name: 'React Router', version: '6.x', description: '路由管理' }
    ],
    backend: [
      { name: 'Node.js', version: '18.x', description: '服务器运行时' },
      { name: 'Express', version: '4.x', description: 'Web框架' },
      { name: 'Socket.IO', version: '4.x', description: '实时通信' },
      { name: 'Multer', version: '1.x', description: '文件上传' }
    ]
  };

  const projectInfo = {
    name: '我的世界网页启动器',
    version: '1.0.0',
    description: '一个现代化的Minecraft启动器，完全运行在网页端',
    author: 'Zhang Zihang',
    license: 'MIT',
    repository: 'https://github.com/example/minecraft-web-launcher'
  };

  return (
    <Box className="fade-in">
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 3 }}>
        关于
      </Typography>

      <Grid container spacing={3}>
        {/* 项目信息 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar
                  sx={{
                    width: 64,
                    height: 64,
                    bgcolor: '#4caf50',
                    mr: 2
                  }}
                >
                  <GamesIcon sx={{ fontSize: 32 }} />
                </Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                    {projectInfo.name}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    版本 {projectInfo.version}
                  </Typography>
                </Box>
              </Box>

              <Typography variant="body1" paragraph>
                {projectInfo.description}
              </Typography>

              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Chip label={`许可证: ${projectInfo.license}`} variant="outlined" />
                <Chip label="开源项目" color="success" variant="outlined" />
              </Box>

              <List>
                <ListItem>
                  <ListItemIcon>
                    <CodeIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="开发者"
                    secondary={projectInfo.author}
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <GitHubIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="源代码"
                    secondary={
                      <Link href={projectInfo.repository} target="_blank" rel="noopener">
                        {projectInfo.repository}
                      </Link>
                    }
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* 功能特性 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <StarIcon color="primary" />
                功能特性
              </Typography>

              <List>
                {features.map((feature, index) => (
                  <ListItem key={index} sx={{ px: 0 }}>
                    <ListItemIcon>
                      {feature.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={feature.title}
                      secondary={feature.description}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* 技术栈 */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BuildIcon color="primary" />
                技术栈
              </Typography>

              <Grid container spacing={3}>
                {/* 前端技术 */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 2, bgcolor: 'rgba(33, 150, 243, 0.1)' }}>
                    <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                      前端技术
                    </Typography>
                    <List dense>
                      {techStack.frontend.map((tech, index) => (
                        <ListItem key={index} sx={{ px: 0 }}>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                  {tech.name}
                                </Typography>
                                <Chip label={tech.version} size="small" variant="outlined" />
                              </Box>
                            }
                            secondary={tech.description}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                </Grid>

                {/* 后端技术 */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 2, bgcolor: 'rgba(76, 175, 80, 0.1)' }}>
                    <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                      后端技术
                    </Typography>
                    <List dense>
                      {techStack.backend.map((tech, index) => (
                        <ListItem key={index} sx={{ px: 0 }}>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                  {tech.name}
                                </Typography>
                                <Chip label={tech.version} size="small" variant="outlined" />
                              </Box>
                            }
                            secondary={tech.description}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* 使用说明 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <InfoIcon color="primary" />
                使用说明
              </Typography>

              <Typography variant="body2" paragraph>
                <strong>1. 版本管理：</strong>在版本管理页面下载您需要的Minecraft版本。
              </Typography>

              <Typography variant="body2" paragraph>
                <strong>2. 模组管理：</strong>上传和管理您的模组文件，支持启用/禁用功能。
              </Typography>

              <Typography variant="body2" paragraph>
                <strong>3. 启动游戏：</strong>配置启动参数后，点击启动按钮开始游戏。
              </Typography>

              <Typography variant="body2" paragraph>
                <strong>4. 设置配置：</strong>在设置页面自定义Java路径、内存分配等参数。
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Typography variant="body2" color="text.secondary">
                如果您在使用过程中遇到问题，请检查Java环境是否正确安装，
                并确保有足够的系统内存来运行游戏。
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* 系统要求 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <SecurityIcon color="primary" />
                系统要求
              </Typography>

              <List>
                <ListItem sx={{ px: 0 }}>
                  <ListItemText
                    primary="操作系统"
                    secondary="Windows 10+, macOS 10.14+, Linux (Ubuntu 18.04+)"
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemText
                    primary="Java 版本"
                    secondary="Java 8+ (推荐 Java 17 或更高版本)"
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemText
                    primary="内存要求"
                    secondary="最少 4GB RAM (推荐 8GB 或更多)"
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemText
                    primary="存储空间"
                    secondary="至少 2GB 可用空间"
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemText
                    primary="网络连接"
                    secondary="下载游戏版本和模组时需要互联网连接"
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* 版权信息 */}
        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" paragraph>
                本启动器是一个开源项目，遵循 MIT 许可证。
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Minecraft 是 Mojang Studios 的商标。本项目与 Mojang Studios 或 Microsoft 无关。
              </Typography>
              <Typography variant="body2" color="text.secondary">
                © 2024 我的世界网页启动器. 保留所有权利。
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default AboutPage;