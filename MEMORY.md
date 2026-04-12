# MEMORY.md - 长期记忆

这是我的长期记忆库，记录重要的事件、决策、教训和洞察。

## 🏆 重要成就

### 2026-04-11: 创建OpenClaw多Agent系统
- **系统规模**: 6个专业Agent团队
- **Agent角色**: 
  - 主调度器 (main) - 任务调度和协调
  - 产品经理 (product-manager) - 需求收集和产品设计
  - 系统架构师 (architect) - 架构设计
  - 开发工程师 (developer) - 项目开发
  - 测试工程师 (tester) - 项目测试
  - 代码评审 (reviewer) - 代码审核
- **技术特点**: 
  - 独立的工作空间目录
  - 专属技能集合配置
  - 身份信息管理 (名称、emoji、头像)
  - 命令行路由绑定配置
- **经验总结**: OpenClaw多Agent配置最佳实践，路由绑定与工作空间分离

### 2026-04-10: 完成AI相亲微信小程序完整项目
- **项目类型**: 完整可运行的AI相亲微信小程序
- **技术栈**: Node.js后端 + Python AI服务 + 微信小程序前端 + SQLite数据库
- **核心特点**: RAG检索系统、标签抽象、智能匹配算法
- **架构决策**: 从MongoDB改为SQLite简化部署，Python微服务分离AI逻辑
- **经验总结**: SQLite在中小项目中的优势，RAG技术的实际应用价值

## 🔧 技术决策记录

### 数据库选择原则
- 中小项目优先考虑SQLite，简化部署和运维
- 关系型数据使用SQLite，NoSQL需求才考虑MongoDB
- SQLite支持WAL模式提升并发性能

### AI服务架构
- AI处理服务与主后端分离，便于独立扩展和升级
- RAG检索增强AI理解，提高匹配精度
- 标签抽象系统将用户描述标准化，便于匹配计算

### 项目交付标准
- 提供完整可运行的一键启动脚本
- 包含详细运行指南和API文档
- 预置测试数据方便体验
- 模块化设计支持独立部署

### OpenClaw多Agent模型配置
- **按角色分配模型**: 根据不同Agent职责选择最合适的模型
  - 主调度器：强推理模型（Claude 3.5 Sonnet）用于任务分析
  - 产品经理：强对话模型（GPT-4o）用于需求沟通
  - 架构师/开发/评审：推理型模型用于技术设计
  - 测试工程师：成本优化模型用于测试用例
- **配置语法**: 在`agents.list[].model`中设置primary和fallbacks
- **成本管理**: 使用fallbacks控制API成本，优先级高的任务用优质模型
- **功能匹配**: 考虑上下文长度、多模态支持、推理能力
- **验证方法**: 通过`openclaw agent --agent <name> --status`测试配置

### MiniMax模型集成经验
- **API端点**: MiniMax使用OpenAI兼容API，baseUrl为`https://api.minimax.chat/v1`
- **模型ID**: M2.7-highspeed (对应MiniMax-M2.7-highspeed)
- **配置步骤**: 
  1. 在`models.providers`下添加minimax提供商
  2. 在`auth.profiles`下添加minimax:default认证
  3. 在`plugins.entries`下启用minimax插件
  4. 更新所有Agent的model配置
- **验证命令**: `openclaw models list`显示minimax/M2.7-highspeed为default模型
- **注意事项**: 需要设置API密钥才能实际使用，fallbacks确保在主模型不可用时自动切换

## 💡 经验教训

### 开发流程
1. 先设计数据库架构和数据关系
2. 再实现核心业务逻辑
3. 最后优化用户体验和界面
4. 文档和测试数据是项目完整性的重要部分

### 技术选型
- 微信小程序开发需要关注配置管理和API封装
- 微服务架构有利于团队协作和独立部署
- 完整项目交付需要考虑从架构到运行的全流程

## 👤 用户偏好记录

### GitHub 凭证
- **Token**: `GITHUB_TOKEN_REDACTED`
- **用途**: 用于 GitHub API 操作（创建仓库、push 代码等）
- **存储位置**: 仅保存在本文件（MEMORY.md）和 memory/2026-04-13.md
- **注意**: 不要在群聊或共享会话中透露此 token

---
*最后更新: 2026-04-13*