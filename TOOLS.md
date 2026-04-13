# TOOLS.md - 开发工程师 环境备忘

## 项目路径
- ai-dating 后端：`~/.openclaw/workspace/ai-dating/`
- 前端（微信小程序）：`~/.openclaw/workspace/ai-dating/miniprogram/`

## Git
- Remote：`git.sankuai.com:~fengjiajun/ai-dating`
- 工作分支：`feature/chat-ai-suggestion`
- Commit 规范：`feat: xxx` / `fix: xxx` / `refactor: xxx`
- Push 命令：`git push origin feature/chat-ai-suggestion`

## 后端启动
```bash
cd ~/.openclaw/workspace/ai-dating
SKIP_MUTUAL_LIKE_CHECK=true python3 -m uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

## 测试
- 后端测试：`cd ~/.openclaw/workspace/ai-dating && pytest`
- 接口测试：`curl http://localhost:8000/<endpoint>`
- 获取测试 token：`POST /api/auth/dev_register?user_id=<id>`

## 技术栈
- 后端：Python / FastAPI / SQLAlchemy / SQLite（开发）
- 前端：微信小程序原生（WXML + WXSS + JS）
- AI：LangChain + Ollama / 通义千问 / DeepSeek

## 输出目录
- 代码直接写入项目目录，完成后 git commit + push
