# AI相亲小程序 - 后端API服务

基于Node.js + Express + SQLite的后端API服务，为AI相亲微信小程序提供数据接口。

## 📋 功能特性

- ✅ 用户认证与授权（JWT）
- ✅ 个人资料管理
- ✅ AI标签生成系统
- ✅ 智能匹配推荐算法
- ✅ 用户交互记录（喜欢、跳过、超级喜欢）
- ✅ 聊天消息系统
- ✅ 数据库备份与恢复

## 🏗️ 技术架构

```
后端架构:
Node.js + Express        # Web框架
SQLite + better-sqlite3  # 数据库
JWT                      # 用户认证
Winston                  # 日志系统
```

## 🚀 快速开始

### 环境要求
- Node.js 16+
- npm 8+

### 安装步骤

1. **克隆项目并进入后端目录**
```bash
cd backend
```

2. **安装依赖**
```bash
npm install
```

3. **配置环境变量**
```bash
cp .env.example .env
# 编辑 .env 文件，配置你的设置
```

4. **初始化数据库**
```bash
npm run init-db
# 或生成测试数据
npm run init-db -- --seed
```

5. **启动开发服务器**
```bash
npm run dev
# 或生产模式
npm start
```

6. **验证服务运行**
访问 http://localhost:3000/health

## 📊 API接口

### 认证相关
- `POST /api/auth/login` - 微信小程序登录
- `POST /api/auth/register` - 用户注册
- `GET /api/auth/me` - 获取当前用户信息

### 个人资料
- `POST /api/profile/submit` - 提交个人资料
- `GET /api/profile/me` - 获取我的资料
- `POST /api/profile/photos` - 上传照片
- `PUT /api/profile/avatar` - 设置头像

### 匹配推荐
- `GET /api/matching/recommend` - 获取推荐用户
- `POST /api/matching/like/:userId` - 喜欢用户
- `POST /api/matching/skip/:userId` - 跳过用户
- `GET /api/matching/matches` - 获取匹配列表

### 标签管理
- `GET /api/tags/categories` - 获取标签类别
- `GET /api/tags/predefined` - 获取预定义标签
- `POST /api/tags/generate` - 生成AI标签

### 聊天功能
- `GET /api/chat/conversations` - 获取聊天列表
- `GET /api/chat/messages/:userId` - 获取聊天记录
- `POST /api/chat/message` - 发送消息

## 🗄️ 数据库设计

### 核心表
- `users` - 用户基本信息
- `user_photos` - 用户照片
- `tag_categories` - 标签类别
- `predefined_tags` - 预定义标签
- `user_tags` - 用户标签关联
- `matches` - 匹配记录
- `interactions` - 用户交互
- `chat_messages` - 聊天消息

### 数据库初始化
数据库会在首次启动时自动初始化，包含：
- 表结构创建
- 默认标签类别
- 预定义标签数据

## 🔧 开发说明

### 项目结构
```
backend/
├── server.js              # 主入口文件
├── config/               # 配置文件
│   └── database.js      # 数据库配置
├── models/              # 数据模型
│   ├── User.js         # 用户模型
│   ├── Tag.js          # 标签模型
│   └── Match.js        # 匹配模型
├── controllers/         # 控制器
│   ├── authController.js
│   ├── profileController.js
│   └── matchingController.js
├── routes/             # 路由定义
├── middleware/         # 中间件
├── scripts/           # 脚本文件
│   └── init-database.js
├── uploads/           # 上传文件目录
└── logs/              # 日志目录
```

### 添加新API
1. 在 `models/` 创建数据模型
2. 在 `controllers/` 创建控制器
3. 在 `routes/` 添加路由定义
4. 在 `server.js` 注册路由

### 数据库操作
```javascript
// 使用数据库单例
const db = require('./config/database').getDB();

// 查询示例
const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
const user = stmt.get(userId);

// 插入示例
const stmt = db.prepare('INSERT INTO users (nickname, age) VALUES (?, ?)');
const info = stmt.run('小明', 25);
const newId = info.lastInsertRowid;

// 事务示例
const transaction = db.transaction(() => {
  // 多个操作...
});
transaction();
```

## 🧪 测试

### 运行测试
```bash
npm test
```

### 测试数据
```bash
# 生成测试数据
npm run seed-data

# 查看测试用户
curl http://localhost:3000/api/users
```

## 🚢 部署

### 生产环境配置
1. 更新 `.env` 文件中的生产配置
2. 设置合适的JWT_SECRET
3. 配置正确的数据库路径
4. 设置日志级别为 `warn` 或 `error`

### Docker部署
```bash
# 构建镜像
docker build -t ai-dating-backend .

# 运行容器
docker run -p 3000:3000 -v ./data:/app/data ai-dating-backend
```

### PM2部署
```bash
# 安装PM2
npm install -g pm2

# 启动应用
pm2 start server.js --name "ai-dating-backend"

# 设置开机自启
pm2 startup
pm2 save
```

## 📈 性能优化

### SQLite优化
- 启用WAL模式提高并发
- 合理使用索引
- 批量操作使用事务
- 定期执行 `PRAGMA optimize`

### API优化
- 使用分页加载
- 实现数据缓存
- 压缩响应数据
- 启用Gzip压缩

## 🔐 安全考虑

### 数据安全
- 用户密码加盐哈希存储
- JWT token过期机制
- SQL注入防护
- XSS攻击防护

### 文件上传
- 文件类型验证
- 文件大小限制
- 病毒扫描（生产环境）

## 🐛 故障排除

### 常见问题

1. **数据库连接失败**
   - 检查数据库文件权限
   - 确保数据目录存在

2. **端口被占用**
   ```bash
   # 查找占用端口的进程
   lsof -i :3000
   # 或
   netstat -tulpn | grep :3000
   ```

3. **JWT验证失败**
   - 检查JWT_SECRET配置
   - 确认token格式正确

### 日志查看
```bash
# 查看错误日志
tail -f logs/error.log

# 查看所有日志
tail -f logs/combined.log
```

## 📚 相关文档

- [Express文档](https://expressjs.com/)
- [SQLite文档](https://www.sqlite.org/docs.html)
- [better-sqlite3文档](https://github.com/JoshuaWise/better-sqlite3)
- [JWT介绍](https://jwt.io/introduction)

## 🤝 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交更改
4. 创建Pull Request

## 📄 许可证

MIT License