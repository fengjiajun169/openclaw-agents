const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const fileUpload = require('express-fileupload');
const path = require('path');
require('dotenv').config();

// 数据库连接
// 使用内存数据库（避免SQLite编译问题）
const Database = require('./config/database_memory');

// 路由
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const tagRoutes = require('./routes/tags');
const matchingRoutes = require('./routes/matching');
const chatRoutes = require('./routes/chat');
const recommendationRoutes = require('./routes/recommendation');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

// 静态文件服务（用于上传的文件）
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'AI Dating Backend',
    version: '1.0.0'
  });
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/matching', matchingRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/recommendation', recommendationRoutes);

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack);
  
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  res.status(status).json({
    error: 'Server Error',
    message: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 初始化数据库并启动服务器
async function startServer() {
  try {
    // 初始化数据库
    const db = require('./config/database');
    db.initialize();
    
    console.log('✅ Database initialized');
    
    // 启动服务器
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('\n📋 Available endpoints:');
        console.log(`  POST   /api/auth/login          - 用户登录`);
        console.log(`  POST   /api/auth/register       - 用户注册`);
        console.log(`  POST   /api/profile/submit      - 提交个人资料`);
        console.log(`  GET    /api/profile/me          - 获取我的资料`);
        console.log(`  POST   /api/tags/generate       - 生成AI标签`);
        console.log(`  GET    /api/matching/recommend  - 获取推荐用户`);
        console.log(`  POST   /api/matching/like       - 喜欢用户`);
        console.log(`  POST   /api/matching/skip       - 跳过用户`);
        console.log(`  GET    /api/chat/conversations  - 获取聊天列表`);
        console.log(`  POST   /api/chat/message        - 发送消息`);
      }
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  const db = require('./config/database');
  db.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  const db = require('./config/database');
  db.close();
  process.exit(0);
});

// 启动服务器
if (require.main === module) {
  startServer();
}

module.exports = app;