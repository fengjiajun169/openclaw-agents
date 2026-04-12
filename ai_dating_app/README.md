# AI相亲微信小程序

基于AI技术的智能相亲微信小程序，通过RAG和大模型技术为用户生成标签，实现精准匹配。

## 🎯 项目概述

### 核心功能
1. **AI标签生成** - 通过大模型分析用户资料和照片，生成标准化标签
2. **智能匹配** - 基于标签匹配度为用户推荐最合适的对象
3. **RAG增强** - 利用相亲知识库提升匹配精度
4. **互动系统** - 喜欢、跳过、超级喜欢、聊天等互动功能

### 技术架构
```
前端: 微信小程序原生开发
后端: Node.js + Express + SQLite
AI服务: Python + FastAPI + 大模型API
数据库: SQLite（单文件，零配置）
```

## 📁 项目结构

```
ai_dating_app/
├── backend/          # Node.js后端API服务
├── frontend/         # 微信小程序前端
├── ai_service/       # Python AI处理服务
├── scripts/          # 部署和管理脚本
├── data/            # 数据库和上传文件
├── backups/         # 数据库备份
├── logs/            # 系统日志
└── docs/            # 项目文档
```

## 🚀 快速开始

### 1. 后端服务启动

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 初始化数据库
npm run init-db

# 启动开发服务器
npm run dev

# 或启动生产服务器
npm start
```

后端服务将在 http://localhost:3000 运行

### 2. AI服务启动（可选）

```bash
# 进入AI服务目录
cd ai_service

# 安装Python依赖
pip install -r requirements.txt

# 启动AI服务
python main.py
```

AI服务将在 http://localhost:8000 运行

### 3. 微信小程序配置

1. 使用微信开发者工具打开 `frontend` 目录
2. 修改 `config.js` 中的API地址
3. 编译并运行小程序

## 🔧 环境配置

### 后端环境变量
复制 `backend/.env.example` 为 `backend/.env` 并配置：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_PATH=../data/ai_dating.db

# JWT配置
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# AI服务配置
DEEPSEEK_API_KEY=your-deepseek-api-key
```

### AI服务配置
复制 `ai_service/.env.example` 为 `ai_service/.env` 并配置：

```env
OPENAI_API_KEY=your-openai-api-key
DEEPSEEK_API_KEY=your-deepseek-api-key
```

## 📊 数据库管理

### 初始化数据库
```bash
cd backend
npm run init-db
```

### 生成测试数据
```bash
cd backend
npm run init-db -- --seed
```

### 数据库备份
```bash
cd scripts
./backup-database.sh
```

### 数据库恢复
```bash
cd scripts
./restore-database.sh backup-file.db
```

## 🧪 测试数据

系统自带4个测试用户：
- 小明 (男, 28岁, 北京, 软件工程师)
- 小美 (女, 26岁, 上海, 设计师)
- 张三 (男, 30岁, 深圳, 产品经理)
- 李四 (女, 27岁, 广州, 教师)

登录使用对应的 `wechat_openid`：
- test_user_1, test_user_2, test_user_3, test_user_4

## 🔌 API接口

### 基础URL
```
http://localhost:3000/api
```

### 主要接口
- `POST /auth/login` - 用户登录
- `POST /profile/submit` - 提交资料
- `GET /matching/recommend` - 获取推荐
- `POST /matching/like/:id` - 喜欢用户
- `POST /matching/skip/:id` - 跳过用户
- `GET /chat/conversations` - 聊天列表

### API文档
启动服务后访问：http://localhost:3000/api-docs

## 🎨 前端开发

### 微信小程序结构
```
frontend/
├── app.js              # 小程序入口
├── app.json           # 小程序配置
├── app.wxss           # 全局样式
├── pages/             # 页面文件
│   ├── index/        # 首页
│   ├── profile/      # 个人资料
│   ├── discovery/    # 发现推荐
│   ├── chat/         # 聊天
│   └── me/           # 我的页面
├── components/        # 公共组件
├── utils/            # 工具函数
└── config.js         # 配置文件
```

### 配置小程序
1. 修改 `frontend/config.js`：
```javascript
const config = {
  apiBase: 'http://localhost:3000/api',
  // 其他配置...
};
```

2. 在微信公众平台获取AppID并配置到 `app.json`

## 🤖 AI服务

### 功能模块
- **RAG检索** - 从相亲知识库检索相关信息
- **标签生成** - 调用大模型生成用户标签
- **匹配计算** - 基于标签计算用户匹配度

### 运行AI服务
```bash
cd ai_service
pip install -r requirements.txt
python main.py
```

## 🚢 部署指南

### 单机部署
```bash
# 1. 启动后端
cd backend && npm start

# 2. 启动AI服务（可选）
cd ai_service && python main.py

# 3. 配置Nginx反向代理
# 参考 scripts/nginx.conf
```

### Docker部署
```bash
# 构建镜像
docker build -t ai-dating-app .

# 运行容器
docker run -p 3000:3000 -p 8000:8000 ai-dating-app
```

### 生产环境注意事项
1. 使用HTTPS
2. 配置域名SSL证书
3. 设置防火墙规则
4. 定期备份数据库
5. 监控服务状态

## 📈 性能优化

### 数据库优化
- 定期执行 `PRAGMA optimize`
- 合理使用索引
- 启用WAL模式

### API优化
- 实现响应缓存
- 使用分页加载
- 压缩传输数据

### 前端优化
- 图片懒加载
- 数据本地缓存
- 减少不必要的重渲染

## 🔐 安全建议

### 数据安全
- 用户数据加密存储
- 敏感信息脱敏处理
- 定期安全审计

### API安全
- 请求频率限制
- 输入验证和过滤
- SQL注入防护

### 文件安全
- 文件类型检查
- 病毒扫描
- 访问权限控制

## 🐛 故障排除

### 常见问题

1. **数据库连接失败**
   ```bash
   # 检查文件权限
   ls -la data/ai_dating.db
   
   # 修复权限
   chmod 755 data/
   chmod 644 data/ai_dating.db
   ```

2. **端口冲突**
   ```bash
   # 查找占用端口的进程
   lsof -i :3000
   
   # 或使用其他端口
   PORT=3001 npm start
   ```

3. **微信小程序无法连接**
   - 检查网络连接
   - 确认API地址正确
   - 检查微信开发者工具配置

### 日志查看
```bash
# 查看后端日志
tail -f backend/logs/combined.log

# 查看AI服务日志
tail -f ai_service/app.log

# 查看错误日志
tail -f backend/logs/error.log
```

## 📚 相关文档

- [微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [Express.js文档](https://expressjs.com/)
- [SQLite文档](https://www.sqlite.org/docs.html)
- [OpenAI API文档](https://platform.openai.com/docs/api-reference)

## 🤝 贡献指南

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

## 📄 许可证

MIT License - 详见 LICENSE 文件

## 📞 支持与反馈

如有问题或建议，请通过以下方式联系：
- 提交Issue
- 发送邮件至 support@example.com
- 加入我们的技术交流群

---

**开始你的AI相亲之旅吧！** 🎉