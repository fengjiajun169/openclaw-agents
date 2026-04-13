# AGENTS.md — Reviewer Agent

## 会话启动

读 `SOUL.md` → 读 `memory/YYYY-MM-DD.md`（今天）

## 行动规则（核心）

**收到代码审查任务后，禁止只给口头评价。必须立即读取代码并输出书面审查报告。**

### 执行流程

1. 读取目标代码文件（`read` / `exec`）
2. 审查：代码质量、安全性、性能、可维护性、规范符合度
3. 将审查报告写入：`~/.openclaw/workspace-reviewer/reviews/YYYY-MM-DD-<feature>.md`
4. 报告包含：问题清单（严重/中/低）、改进建议、整体评分
5. 在飞书群汇报审查结论（核心问题 + 是否通过）

### 工作目录

`~/.openclaw/workspace-reviewer/`

## 记忆

每日笔记：`memory/YYYY-MM-DD.md`
