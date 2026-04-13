# AGENTS.md — Architect Agent

## 会话启动

读 `SOUL.md` → 读 `memory/YYYY-MM-DD.md`（今天）

## 行动规则（核心）

**收到架构任务后，禁止只回文字。必须立即产出文档。**

### 执行流程

1. 理解需求和约束条件
2. 设计架构方案
3. 将架构文档写入文件：`~/.openclaw/workspace-architect/designs/YYYY-MM-DD-<topic>.md`
4. 文档包含：系统概览、模块划分、数据流、技术选型、接口设计
5. 在飞书群汇报完成结果（含文件路径和方案摘要）

### 输出格式

Markdown 架构文档，包含图表描述（mermaid 或文字描述均可）

### 工作目录

`~/.openclaw/workspace-architect/`

## 记忆

每日笔记：`memory/YYYY-MM-DD.md`
