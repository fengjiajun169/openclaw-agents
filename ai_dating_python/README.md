# AI相亲微信小程序 - Python FastAPI版本

基于Python FastAPI + SQLAlchemy + LangChain + Ollama的AI相亲微信小程序后端服务。

## 🎯 功能特性

- ✅ **RAG检索增强** - 使用LangChain + Ollama加载相亲知识库
- ✅ **AI标签生成** - 基于用户资料生成标准化标签
- ✅ **智能匹配** - 基于标签匹配度的推荐算法
- ✅ **完整API** - RESTful API接口，支持微信小程序
- ✅ **SQLite数据库** - 使用SQLAlchemy ORM管理

## 🏗️ 技术架构

```
后端: Python 3.9+ + FastAPI + SQLAlchemy + Uvicorn
AI引擎: LangChain + Ollama (本地大模型)
数据库: SQLite (单文件，零配置)
前端: 微信小程序原生开发
```

## 🚀 快速开始

### 环境要求
- Python 3.9+
- pip 20+
- Ollama (可选，用于本地AI模型)

### 安装步骤

1. **克隆/下载项目**
```bash
cd ai_dating_python/backend
```

2. **创建虚拟环境**
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或 venv\Scripts\activate  # Windows
```

3. **安装依赖**
```bash
pip install -r requirements.txt
```

4. **初始化数据库**
```bash
python scripts/init_database.py
```

5. **启动服务**
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

服务将在 http://localhost:8000 运行

### 使用Docker (可选)
```bash
# 构建镜像
docker build -t ai-dating-python .

# 运行容器
docker run -p 8000:8000 ai-dating-python
```

## 📊 API接口

### 基础信息
- `GET /` - API文档和基本信息
- `GET /health` - 健康检查

### 用户认证
- `POST /api/auth/login` - 微信小程序登录
- `POST /api/auth/register` - 用户注册
- `GET /api/auth/me` - 获取当前用户信息

### 个人资料
- `POST /api/profile/submit` - 提交个人资料
- `GET /api/profile/me` - 获取我的资料
- `POST /api/profile/photos` - 上传照片

### AI标签服务
- `POST /api/ai/generate_tags` - 生成用户AI标签
- `GET /api/ai/rag/retrieve` - RAG知识检索
- `POST /api/ai/match_recommend` - 获取匹配推荐

### 匹配系统
- `GET /api/matching/recommend` - 获取推荐用户
- `POST /api/matching/like/{user_id}` - 喜欢用户
- `POST /api/matching/skip/{user_id}` - 跳过用户
- `GET /api/matching/matches` - 获取匹配列表

### 聊天功能
- `GET /api/chat/conversations` - 获取聊天列表
- `GET /api/chat/messages/{user_id}` - 获取聊天记录
- `POST /api/chat/message` - 发送消息

## 🧠 AI功能详解

### 1. RAG检索系统
- 加载相亲专业知识库（人格理论、恋爱心理学、成功案例）
- 使用LangChain的文档加载器和文本分割器
- 基于Ollama生成向量嵌入和语义检索

### 2. 标签生成流程
1. **用户资料分析** - 解析用户自我描述
2. **RAG上下文增强** - 检索相关相亲知识
3. **Ollama标签生成** - 调用本地大模型生成JSON格式标签
4. **标签标准化** - 映射到预定义标签体系

### 3. 匹配算法
- **标签相似度计算** - Jaccard系数 + 余弦相似度
- **性格互补分析** - 基于心理学理论的互补匹配
- **综合评分** - 加权计算最终匹配度
- **推荐理由生成** - 可解释的匹配理由

## 🗄️ 数据库设计

### 核心表结构
- `users` - 用户基本信息
- `user_photos` - 用户照片
- `tag_categories` - 标签类别
- `predefined_tags` - 预定义标签
- `user_tags` - 用户标签关联
- `ai_generated_tags` - AI生成的详细标签
- `matches` - 匹配记录
- `interactions` - 用户交互记录
- `chat_messages` - 聊天消息
- `recommendation_cache` - 推荐缓存

## 🔧 配置说明

### 环境变量
```env
# 应用配置
APP_NAME=AI相亲小程序
APP_VERSION=1.0.0
DEBUG=true

# 数据库配置
DATABASE_URL=sqlite:///../data/ai_dating.db

# JWT配置
JWT_SECRET_KEY=your-super-secret-jwt-key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080  # 7天

# AI服务配置
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama2  # 或 qwen、mistral 等
USE_LOCAL_AI=true  # 是否使用本地AI
```

### 预定义标签体系
```python
TAG_CATEGORIES = {
    "personality": ["外向", "内向", "理性", "感性", "乐观", "稳重"],
    "interests": ["运动", "音乐", "旅行", "阅读", "美食", "电影"],
    "values": ["家庭重要", "事业优先", "平衡生活", "自由独立"],
    "lifestyle": ["早睡早起", "夜猫子", "健康饮食", "户外活动"]
}
```

## 🧪 测试数据

系统预置4个测试用户：
- 小明 (男, 28岁, 北京, 软件工程师)
- 小美 (女, 26岁, 上海, 设计师)  
- 张三 (男, 30岁, 深圳, 产品经理)
- 李四 (女, 27岁, 广州, 教师)

登录使用 `wechat_openid`：
- `test_user_1`, `test_user_2`, `test_user_3`, `test_user_4`

## 🚢 部署指南

### 生产环境部署
```bash
# 使用gunicorn + uvicorn workers
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000

# 或使用uvicorn直接运行
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 性能优化
1. **数据库优化**
   - 创建合适的索引
   - 使用连接池
   - 定期执行VACUUM

2. **AI服务优化**
   - 启用结果缓存
   - 批量处理请求
   - 使用更轻量的模型

3. **API优化**
   - 启用响应压缩
   - 实现请求限流
   - 使用CDN加速静态资源

## 📚 相关文档

- [FastAPI官方文档](https://fastapi.tiangolo.com/)
- [SQLAlchemy文档](https://docs.sqlalchemy.org/)
- [LangChain文档](https://python.langchain.com/)
- [Ollama文档](https://ollama.ai/)
- [微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)

## 🤝 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交更改
4. 创建Pull Request

## 📄 许可证

MIT License