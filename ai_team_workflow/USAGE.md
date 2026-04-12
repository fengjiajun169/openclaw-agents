# 使用说明

## 快速开始

### 1. 环境设置
```bash
./scripts/setup.sh
```

### 2. 运行完整工作流
```bash
./scripts/run_workflow.sh "你的需求描述"
```

### 3. 查看结果
结果保存在 `output/` 目录下，按项目ID组织。

## 高级用法

### 单独运行某个角色
```bash
# 产品经理
./scripts/run_role.sh product_manager "需求描述"

# 架构师  
./scripts/run_role.sh architect "PRD文件路径"

# 开发者
./scripts/run_role.sh developer "架构方案路径"
```

### 自定义配置
编辑 `config.json` 文件：
- 调整各角色的AI模型参数
- 修改质量门禁标准
- 配置输出选项

### 集成真实AI Agent
修改 `scripts/run_workflow.sh` 中的模拟调用，替换为真实的AI API调用。

## 目录结构
```
ai_team_workflow/
├── prompts/          # 各角色Prompt模板
├── scripts/          # 执行脚本
├── templates/        # 输出模板
├── output/           # 工作流输出
├── examples/         # 示例文件
├── config.json       # 配置文件
├── README.md         # 项目说明
└── USAGE.md         # 使用说明
```

## 扩展工作流

### 添加新角色
1. 在 `prompts/` 目录下创建角色Prompt模板
2. 在 `config.json` 中添加角色配置
3. 在 `scripts/run_workflow.sh` 中添加对应的处理逻辑

### 自定义质量门禁
修改 `config.json` 中的 `quality_gates` 部分，调整各阶段的通过标准。

## 故障排除

### 常见问题
1. **脚本权限问题**: `chmod +x scripts/*.sh`
2. **目录不存在**: 运行 `./scripts/setup.sh` 重新初始化
3. **输出文件乱码**: 确保系统支持UTF-8编码

### 日志查看
工作流执行日志保存在 `logs/` 目录下。
