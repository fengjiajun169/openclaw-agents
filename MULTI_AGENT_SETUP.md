# OpenClaw 多 Agent 系统配置指南

## 📋 概述

本配置为你创建了一个包含 6 个专业 Agent 的系统：

1. **主调度器 (main)** - 负责接收消息、任务调度和协调
2. **产品经理 (product-manager)** - 负责需求收集和产品设计
3. **系统架构师 (architect)** - 负责项目架构设计
4. **开发工程师 (developer)** - 负责项目开发
5. **测试工程师 (tester)** - 负责项目测试
6. **代码评审 (reviewer)** - 负责代码审核

## 🛠️ 安装步骤

### 步骤 1：备份当前配置
```bash
cp ~/.openclaw/openclaw.json ~/.openclaw/openclaw.json.backup
```

### 步骤 2：合并配置文件
将 `multi-agent-config.json` 中的 `agents` 部分合并到你的 `~/.openclaw/openclaw.json` 文件中。

你可以手动编辑，或使用 `jq` 工具（如果已安装）：
```bash
# 使用 jq 合并配置
jq '.agents = input.agents' ~/.openclaw/openclaw.json multi-agent-config.json > ~/.openclaw/openclaw.json.new
mv ~/.openclaw/openclaw.json.new ~/.openclaw/openclaw.json
```

### 步骤 3：创建工作空间目录
```bash
# 创建各个 Agent 的工作空间目录
mkdir -p ~/.openclaw/workspace-product-manager
mkdir -p ~/.openclaw/workspace-architect
mkdir -p ~/.openclaw/workspace-developer
mkdir -p ~/.openclaw/workspace-tester
mkdir -p ~/.openclaw/workspace-reviewer

# 复制基础配置文件到每个工作空间
cp ~/.openclaw/workspace/SOUL.md ~/.openclaw/workspace-product-manager/
cp ~/.openclaw/workspace/SOUL.md ~/.openclaw/workspace-architect/
cp ~/.openclaw/workspace/SOUL.md ~/.openclaw/workspace-developer/
cp ~/.openclaw/workspace/SOUL.md ~/.openclaw/workspace-tester/
cp ~/.openclaw/workspace/SOUL.md ~/.openclaw/workspace-reviewer/

# 创建身份文件（可选）
echo '# IDENTITY.md - 产品经理\n\n- **名称**: 产品经理\n- **角色**: 产品设计与需求分析\n- **Emoji**: 📊\n- **专长**: 用户调研、需求分析、产品规划' > ~/.openclaw/workspace-product-manager/IDENTITY.md
```

### 步骤 4：创建头像文件（可选）
```bash
# 创建头像目录
mkdir -p ~/.openclaw/workspace/avatars

# 你可以放置自定义头像文件，或使用默认的
# 例如：product.png, architect.png, developer.png 等
```

### 步骤 5：重启 OpenClaw Gateway
```bash
openclaw gateway restart
```

## 🔌 路由配置

路由绑定需要通过命令行配置，**不是**在 JSON 配置文件中设置。

### 方案 A：所有消息路由到主 Agent（推荐）
将飞书消息路由到 `main` Agent：
```bash
openclaw agents bind --agent main --bind feishu:default
```

配置后，主 Agent 可以：
- 分析消息内容
- 决定哪个专业 Agent 处理
- 使用 `sessions_send` 将任务转发给对应 Agent
- 收集结果并回复用户

### 方案 B：按关键词路由
你可以配置不同的绑定规则，例如：
- `feishu:product` → `product-manager`
- `feishu:dev` → `developer`

但这需要创建多个飞书机器人或使用消息前缀。

### 查看当前绑定
```bash
openclaw agents bindings
```

### 移除绑定
```bash
openclaw agents unbind --agent main --bind feishu:default
```

## 🤖 Agent 技能配置

### 主调度器 (main)
- **核心技能**: healthcheck, node-connect, skill-creator, weather, coding-agent, github
- **职责**: 消息接收、任务分发、协调工作流

### 产品经理 (product-manager)
- **核心技能**: github, gh-issues, canvas
- **职责**: 需求分析、用户故事、产品路线图

### 系统架构师 (architect)
- **核心技能**: github, coding-agent
- **职责**: 系统设计、技术选型、架构评审

### 开发工程师 (developer)
- **核心技能**: coding-agent, github, gh-issues, git
- **职责**: 代码实现、功能开发、代码维护

### 测试工程师 (tester)
- **核心技能**: github, gh-issues
- **职责**: 测试用例、Bug 跟踪、质量保证

### 代码评审 (reviewer)
- **核心技能**: github, coding-agent, gh-issues
- **职责**: 代码审查、规范检查、质量监控

## 🔄 工作流程示例

### 场景：新功能开发请求
1. 用户发送消息到飞书："我们需要一个用户登录功能"
2. 主 Agent 接收消息，识别为产品需求
3. 主 Agent 转发给产品经理 Agent
4. 产品经理分析需求，创建用户故事和原型
5. 主 Agent 将需求转发给架构师 Agent
6. 架构师设计技术方案和系统架构
7. 主 Agent 将设计方案转发给开发 Agent
8. 开发 Agent 实现代码，提交到 GitHub
9. 测试 Agent 编写测试用例并进行测试
10. 评审 Agent 审查代码质量
11. 主 Agent 汇总进度并回复用户

### 实现方式
主 Agent 可以使用以下命令与其他 Agent 通信：
```bash
# 发送消息给产品经理 Agent
sessions_send --session product-manager "请分析这个需求：用户登录功能"

# 或使用编程方式
subagents --action steer --target product-manager --message "请处理这个需求"
```

## ⚙️ 高级配置

### 自定义技能
你可以为每个 Agent 添加更多技能：
```json
"skills": [
  "github",
  "gh-issues",
  "coding-agent",
  "eightctl",  # 项目管理
  "canvas"     # 设计工具
]
```

### 模型配置
每个 Agent 可以使用不同的模型：
```json
"model": {
  "primary": "deepseek/deepseek-reasoner",  // 推理型任务
  "fallback": "deepseek/deepseek-chat"      // 对话型任务
}
```

### 路由绑定
为不同渠道配置不同 Agent：
```json
"bindings": [
  "feishu:default",      // 主 Agent 接收所有飞书消息
  "telegram:product",    // 产品经理接收 Telegram 产品频道
  "discord:dev"          // 开发接收 Discord 开发频道
]
```

## 🔍 验证配置

### 1. 查看所有 Agent
```bash
openclaw agents list
```

### 2. 查看路由绑定
```bash
openclaw agents bindings
```

### 3. 测试 Agent 通信
```bash
# 向产品经理发送测试消息
openclaw agent --agent product-manager "你好，请介绍你的职责"
```

### 4. 检查工作空间
```bash
ls -la ~/.openclaw/workspace-*
```

## 🐛 故障排除

### 问题：Agent 未显示
- 检查配置文件语法：`openclaw config validate`
- 确保工作空间目录存在
- 重启 Gateway：`openclaw gateway restart`

### 问题：技能不可用
- 检查技能名称拼写
- 确认技能已安装：`ls -la /opt/homebrew/lib/node_modules/openclaw/skills/`
- 查看技能配置：`openclaw config get skills`

### 问题：路由不工作
- 检查绑定配置：`openclaw agents bindings --json`
- 确认渠道配置正确
- 查看 Gateway 日志：`openclaw gateway logs`

## 📚 后续优化建议

1. **自定义技能**：为每个 Agent 开发专用技能
2. **工作流自动化**：使用 cron 任务定期同步状态
3. **知识共享**：配置共享记忆系统（如 wiki）
4. **性能监控**：添加健康检查和性能指标
5. **用户界面**：创建控制面板查看各 Agent 状态

## 🤝 协作模式

你可以通过以下方式与多 Agent 系统交互：

### 直接对话
```bash
# 与特定 Agent 直接对话
openclaw agent --agent architect "请设计一个微服务架构"
```

### 任务委派
```bash
# 通过主 Agent 分配任务
sessions_send --session main "请让开发团队实现用户登录功能"
```

### 状态查询
```bash
# 查看所有 Agent 状态
openclaw agents list --json
```

---

**配置完成后**，你的 OpenClaw 就拥有了一个完整的软件开发团队！主 Agent 作为项目经理，其他 Agent 各司其职，可以协同完成复杂的项目任务。