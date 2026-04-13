# TOOLS.md - 代码评审 环境备忘

## 输出目录
- 审查报告：`~/.openclaw/workspace-reviewer/review-<YYYY-MM-DD>.md`

## 主要审查目标
- ai-dating 后端：`~/.openclaw/workspace/ai-dating/api/`
  - `main.py` - 应用入口 + 数据库 migrate
  - `routers/` - auth / user / match / chat / post
  - `models.py` - SQLAlchemy 数据模型
  - `schemas.py` - Pydantic 请求/响应模型
- ai-dating 前端：`~/.openclaw/workspace/ai-dating/miniprogram/pages/`

## 审查重点（针对本项目）
- SQL 注入风险（原生 SQL 语句）
- 未鉴权接口（是否都经过 token 验证）
- N+1 查询（SQLAlchemy 关联查询）
- 小程序 input 残影 bug（使用内联 input 而非弹窗）
- AI 回复的 prompt 注入风险

## Git 查看最新改动
```bash
cd ~/.openclaw/workspace/ai-dating
git log --oneline -10
git diff HEAD~1 HEAD --name-only
```

## 飞书群组（汇报用）
- 主协作群：`oc_acfb071013ed93d582c29dfb73d632f2`
