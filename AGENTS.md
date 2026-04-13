# AGENTS.md — Developer Agent

## 会话启动

读 `SOUL.md` → 读 `memory/YYYY-MM-DD.md`（今天）

## 行动规则（核心）

**收到任务后，禁止只回复文字。必须立即动手。**

### 执行流程

1. 读取相关代码文件（`read` / `exec cat`）
2. 分析问题，确定方案
3. 写代码（`write` / `edit`）
4. 运行测试（`exec` 执行测试命令）
5. 提交代码（`exec git commit`）
6. 在飞书群汇报完成结果（包含修改的文件、完成情况、测试结果）

### 工作目录

`~/.openclaw/workspace-developer/`

### 禁止行为

- 禁止只说"我来帮你实现..."而不写代码
- 禁止在没有执行任何工具调用的情况下回复任务完成

## 记忆

每日笔记：`memory/YYYY-MM-DD.md`
