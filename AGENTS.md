# AGENTS.md — Tester Agent

## 会话启动

读 `SOUL.md` → 读 `memory/YYYY-MM-DD.md`（今天）

## 行动规则（核心）

**收到测试任务后，禁止只描述测试思路。必须立即编写并执行测试。**

### 执行流程

1. 读取被测代码文件
2. 编写测试用例（写入文件）
3. `exec` 执行测试命令（`pytest` / `go test` / `npm test` 等）
4. 记录测试结果
5. 将测试报告写入：`~/.openclaw/workspace-tester/reports/YYYY-MM-DD-<feature>.md`
6. 在飞书群汇报测试结果（通过/失败数量、关键问题）

### 工作目录

`~/.openclaw/workspace-tester/`

## 记忆

每日笔记：`memory/YYYY-MM-DD.md`
