# AI相亲小程序 - AI处理服务

基于Python FastAPI的AI处理服务，提供RAG检索和用户标签生成功能。

## 🎯 功能特性

- ✅ **RAG检索** - 从相亲知识库检索相关知识
- ✅ **标签生成** - 分析用户资料生成标准化标签
- ✅ **匹配计算** - 计算用户间的兼容性分数
- ✅ **实时API** - 提供RESTful API接口
- ✅ **可扩展架构** - 支持多种AI模型集成

## 🏗️ 技术架构

```
Python 3.8+ + FastAPI    # Web框架
Sentence Transformers    # 文本嵌入
ChromaDB                # 向量数据库（可选）
OpenAI API              # 大模型调用（可选）
```

## 🚀 快速开始

### 环境要求
- Python 3.8+
- pip 20+

### 安装步骤

1. **进入AI服务目录**
```bash
cd ai_service
```

2. **创建虚拟环境（推荐）**
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或
venv\Scripts\activate     # Windows
```

3. **安装依赖**
```bash
pip install -r requirements.txt
```

4. **配置环境变量**
```bash
cp .env.example .env
# 编辑 .env 文件，配置API密钥等
```

5. **启动服务**
```bash
python main.py
# 或使用uvicorn
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

服务将在 http://localhost:8000 运行

## 📊 API接口

### 基础信息
- `GET /` - 服务信息和可用接口
- `GET /health` - 健康检查

### RAG检索
- `POST /rag/retrieve` - 检索相亲相关知识
  ```json
  {
    "query": "用户资料描述",
    "top_k": 3
  }
  ```

### 标签生成
- `POST /tags/generate` - 生成用户标签
  ```json
  {
    "profile": {
      "description": "用户自我描述",
      "age": 28,
      "gender": "male",
      "city": "北京",
      "job": "软件工程师"
    },
    "rag_context": "可选RAG上下文"
  }
  ```

### 匹配计算
- `POST /matching/compatibility` - 计算用户兼容性
  ```json
  {
    "user1_tags": {"personality": {"tags": ["外向", "理性"]}},
    "user2_tags": {"personality": {"tags": ["内向", "感性"]}}
  }
  ```

## 🧠 核心功能详解

### RAG检索系统
1. **知识库构建** - 加载相亲相关专业知识
2. **向量化存储** - 将知识转换为向量表示
3. **语义检索** - 基于用户资料检索相关知识
4. **上下文增强** - 将检索结果用于标签生成

### 标签生成流程
1. **资料分析** - 解析用户自我描述
2. **RAG增强** - 结合相亲知识理解用户
3. **标签映射** - 映射到标准化标签体系
4. **置信度评估** - 评估标签生成的可靠性

### 匹配算法
1. **标签相似度** - 计算共同标签比例
2. **互补性分析** - 分析性格互补性
3. **综合评分** - 加权计算最终匹配度
4. **理由生成** - 生成可解释的匹配理由

## 🔧 配置说明

### 环境变量
```env
# OpenAI配置（可选）
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_MODEL=gpt-3.5-turbo

# DeepSeek配置（可选）
DEEPSEEK_API_KEY=sk-your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com

# 向量数据库配置
CHROMA_PERSIST_DIRECTORY=./chroma_db
EMBEDDING_MODEL=all-MiniLM-L6-v2

# 服务配置
HOST=0.0.0.0
PORT=8000
LOG_LEVEL=info
```

### 标签体系配置
可在代码中修改 `tag_categories` 定义：
```python
tag_categories = {
    "personality": ["外向", "内向", "理性", "感性"],
    "interests": ["运动", "音乐", "旅行"],
    # ... 其他类别
}
```

## 🧪 测试与验证

### API测试
```bash
# 健康检查
curl http://localhost:8000/health

# 标签生成测试
curl -X POST http://localhost:8000/tags/generate \
  -H "Content-Type: application/json" \
  -d '{"profile": {"description": "喜欢运动、旅行和音乐的软件工程师", "age": 28, "gender": "male"}}'
```

### 性能测试
```bash
# 使用locust进行压力测试
locust -f load_test.py
```

## 🚢 部署指南

### 生产环境部署
```bash
# 使用gunicorn（Linux）
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000

# 使用Docker
docker build -t ai-dating-ai-service .
docker run -p 8000:8000 ai-dating-ai-service
```

### 性能优化
1. **启用缓存** - 缓存频繁查询的结果
2. **批量处理** - 支持批量标签生成
3. **异步处理** - 耗时操作使用异步
4. **连接池** - 数据库和API连接池

## 🔌 与后端集成

### API调用示例
```python
import requests

# 生成标签
response = requests.post(
    "http://localhost:8000/tags/generate",
    json={
        "profile": {
            "description": user_description,
            "age": user_age,
            "gender": user_gender
        }
    }
)

tags = response.json()["tags"]
```

### 错误处理
- 网络超时设置
- 重试机制
- 降级策略（当AI服务不可用时使用简化算法）

## 📈 扩展与定制

### 集成其他AI模型
1. **更换嵌入模型** - 修改 `EMBEDDING_MODEL`
2. **使用本地模型** - 集成ChatGLM、Qwen等本地模型
3. **多模型路由** - 根据场景选择不同模型

### 增加新功能
1. **照片分析** - 集成图像识别分析用户照片
2. **对话分析** - 分析聊天记录优化匹配
3. **趋势分析** - 分析用户行为趋势

## 🐛 故障排除

### 常见问题

1. **依赖安装失败**
   ```bash
   # 升级pip
   pip install --upgrade pip
   
   # 使用国内镜像
   pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
   ```

2. **内存不足**
   ```bash
   # 减少worker数量
   gunicorn main:app -w 2 -k uvicorn.workers.UvicornWorker
   
   # 使用轻量级模型
   EMBEDDING_MODEL=paraphrase-MiniLM-L3-v2
   ```

3. **API响应慢**
   - 检查网络连接
   - 启用结果缓存
   - 优化向量检索

### 日志查看
```bash
# 查看应用日志
tail -f app.log

# 查看错误日志
grep ERROR app.log

# 查看性能日志
grep "generated_at" app.log | tail -10
```

## 📚 相关文档

- [FastAPI文档](https://fastapi.tiangolo.com/)
- [OpenAI API文档](https://platform.openai.com/docs/api-reference)
- [Sentence Transformers文档](https://www.sbert.net/)
- [ChromaDB文档](https://docs.trychroma.com/)

## 🤝 贡献指南

1. 遵循PEP8代码规范
2. 添加必要的单元测试
3. 更新相关文档
4. 提交Pull Request

## 📄 许可证

MIT License