# 完整工作流示例

## 场景：创建一个待办事项API服务

### 步骤1: 初始化项目
```bash
cd ai_team_workflow
./scripts/setup.sh
```

### 步骤2: 运行完整工作流
```bash
./scripts/run_workflow.sh "创建一个待办事项REST API服务，支持任务的增删改查，使用Node.js和MongoDB，需要身份验证和数据验证"
```

### 步骤3: 查看输出
工作流将生成以下文件结构：
```
output/project_20250409_233700/
├── 00_original_requirement.txt
├── phase_inputs/
│   ├── product_manager_input.json
│   ├── architect_input.json
│   ├── developer_input.json
│   ├── reviewer_input.json
│   ├── tester_input.json
│   └── coordinator_input.json
├── phase_outputs/
│   ├── 01_product_manager_output.json
│   ├── 02_architect_output.json
│   ├── 03_developer_output.json
│   ├── 04_reviewer_output.json
│   ├── 05_tester_output.json
│   └── 06_coordinator_output.json
├── code/
│   └── app.js
└── final_report.md
```

### 步骤4: 单独测试某个角色
```bash
# 测试产品经理
./scripts/run_role.sh product_manager "创建一个用户注册登录系统"

# 测试架构师
./scripts/run_role.sh architect @output/project_20250409_233700/phase_outputs/01_product_manager_output.json

# 测试开发者
./scripts/run_role.sh developer "实现用户登录API端点"
```

## 预期输出示例

### 产品经理输出 (01_product_manager_output.json)
```json
{
  "project_name": "待办事项API服务",
  "user_stories": [
    {
      "id": "US-001",
      "title": "用户认证",
      "description": "作为用户，我想要注册和登录账户，以便保护我的待办事项数据",
      "acceptance_criteria": [
        "支持邮箱注册",
        "支持JWT token认证",
        "密码加密存储"
      ],
      "priority": "P0"
    },
    {
      "id": "US-002",
      "title": "任务管理",
      "description": "作为已登录用户，我想要创建、查看、更新和删除待办事项",
      "acceptance_criteria": [
        "支持CRUD操作",
        "数据验证",
        "按状态筛选"
      ],
      "priority": "P0"
    }
  ]
}
```

### 架构师输出 (02_architect_output.json)
```json
{
  "architecture_name": "RESTful待办事项API",
  "technology_stack": {
    "backend": {
      "framework": "Express.js",
      "language": "Node.js",
      "authentication": "JWT + bcrypt"
    },
    "database": {
      "primary": "MongoDB",
      "odm": "Mongoose"
    }
  },
  "api_design": {
    "endpoints": [
      {
        "method": "POST",
        "path": "/api/auth/register",
        "description": "用户注册"
      },
      {
        "method": "POST", 
        "path": "/api/auth/login",
        "description": "用户登录"
      },
      {
        "method": "GET",
        "path": "/api/todos",
        "description": "获取待办事项列表"
      }
    ]
  }
}
```

### 开发者输出 (03_developer_output.json)
```json
{
  "implementation_report": {
    "status": "completed",
    "summary": "实现了用户认证和基础任务管理API"
  },
  "code_files": [
    {
      "path": "server.js",
      "content": "const express = require('express');\nconst app = express();\n// ... 完整代码"
    },
    {
      "path": "models/User.js",
      "content": "const mongoose = require('mongoose');\n// ... 用户模型"
    },
    {
      "path": "routes/auth.js",
      "content": "// 认证路由"
    }
  ]
}
```

### 最终报告 (final_report.md)
包含完整的项目总结、质量评估和下一步建议。

## 自定义工作流

### 修改角色Prompt
编辑 `prompts/` 目录下的模板文件，调整各角色的行为。

### 调整质量门禁
修改 `config.json` 中的 `quality_gates` 部分：
```json
"quality_gates": {
  "test_coverage": 0.8,  // 提高测试覆盖率要求
  "defect_severity": "low"  // 只允许低级别缺陷
}
```

### 添加新角色
1. 在 `prompts/` 创建新角色模板
2. 在 `config.json` 中添加配置
3. 在 `scripts/run_workflow.sh` 中添加处理逻辑
4. 更新协调员的调度逻辑

## 性能优化建议

### 1. 并行处理
修改工作流，让可以并行的阶段同时运行：
- 架构设计和UI设计可以并行
- 不同模块的开发可以并行

### 2. 缓存策略
缓存常见的需求处理结果，如：
- 标准认证系统实现
- 基础CRUD模板
- 常见错误处理模式

### 3. 增量更新
支持基于已有代码的增量开发，而不是每次都从头开始。

## 故障排除

### 常见问题
1. **脚本权限错误**: `chmod +x scripts/*.sh`
2. **JSON解析错误**: 检查AI输出格式是否符合预期
3. **目录不存在**: 运行 `./scripts/setup.sh`

### 调试模式
```bash
# 启用详细日志
export DEBUG=true
./scripts/run_workflow.sh "需求描述"
```

## 扩展功能

### 1. Web界面
添加基于Web的工作流管理界面。

### 2. 团队协作
支持多个AI Agent协作，每个角色由专门的Agent负责。

### 3. 版本控制
集成Git，自动提交代码变更。

### 4. 持续集成
自动运行测试和部署。

## 下一步
1. 集成真实的AI API（OpenAI, Claude, DeepSeek等）
2. 添加数据库持久化存储
3. 实现Web管理界面
4. 添加团队协作功能