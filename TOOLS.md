# TOOLS.md - 测试工程师 环境备忘

## 输出目录
- 测试用例：`~/.openclaw/workspace-tester/test-cases-<功能名>-<YYYY-MM-DD>.md`
- 测试报告：`~/.openclaw/workspace-tester/test-report-<YYYY-MM-DD>.md`

## 项目路径
- ai-dating 后端：`~/.openclaw/workspace/ai-dating/`

## 测试命令
```bash
# 单元测试
cd ~/.openclaw/workspace/ai-dating && pytest

# 接口测试（需先启动后端）
curl http://localhost:8000/api/auth/dev_register?user_id=1
curl -H "Authorization: Bearer <token>" http://localhost:8000/api/user/profile

# 后端启动
SKIP_MUTUAL_LIKE_CHECK=true python3 -m uvicorn api.main:app --host 0.0.0.0 --port 8000
```

## 主要接口模块（测试覆盖范围）
- `/api/auth` - 注册登录
- `/api/user` - 用户资料
- `/api/match` - 匹配系统
- `/api/chat` - 聊天消息
- `/api/post` - 动态广场

## 飞书群组（汇报用）
- 主协作群：`oc_acfb071013ed93d582c29dfb73d632f2`
