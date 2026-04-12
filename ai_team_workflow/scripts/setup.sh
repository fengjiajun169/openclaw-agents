#!/bin/bash

# AI Agent虚拟团队工作流设置脚本

set -e

# 颜色定义
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}==========================================${NC}"
echo -e "${BLUE}  AI Agent虚拟团队工作流设置${NC}"
echo -e "${BLUE}==========================================${NC}"

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# 检查目录结构
echo "检查项目目录结构..."
mkdir -p "$PROJECT_DIR/output"
mkdir -p "$PROJECT_DIR/logs"
mkdir -p "$PROJECT_DIR/templates"

# 设置执行权限
echo "设置脚本执行权限..."
chmod +x "$PROJECT_DIR/scripts/"*.sh

# 创建配置文件
echo "创建配置文件..."
cat > "$PROJECT_DIR/config.json" << EOF
{
  "workflow": {
    "name": "AI Agent虚拟团队工作流",
    "version": "1.0.0",
    "description": "多角色AI Agent协作开发工作流"
  },
  "roles": {
    "product_manager": {
      "enabled": true,
      "model": "deepseek/deepseek-chat",
      "temperature": 0.7
    },
    "architect": {
      "enabled": true,
      "model": "deepseek/deepseek-chat",
      "temperature": 0.5
    },
    "developer": {
      "enabled": true,
      "model": "deepseek/deepseek-chat",
      "temperature": 0.3
    },
    "reviewer": {
      "enabled": true,
      "model": "deepseek/deepseek-chat",
      "temperature": 0.2
    },
    "tester": {
      "enabled": true,
      "model": "deepseek/deepseek-chat",
      "temperature": 0.4
    },
    "coordinator": {
      "enabled": true,
      "model": "deepseek/deepseek-chat",
      "temperature": 0.6
    }
  },
  "quality_gates": {
    "requirements_completeness": 0.8,
    "architecture_approval": true,
    "code_review_pass": true,
    "test_coverage": 0.7,
    "defect_severity": "medium"
  },
  "output": {
    "directory": "./output",
    "keep_intermediate": true,
    "generate_report": true
  }
}
EOF

# 创建环境检查脚本
cat > "$PROJECT_DIR/scripts/check_environment.sh" << 'EOF'
#!/bin/bash

echo "环境检查..."
echo "1. 检查Python..."
python3 --version || echo "Python3未安装"

echo "2. 检查Node.js..."
node --version || echo "Node.js未安装"

echo "3. 检查Git..."
git --version || echo "Git未安装"

echo "4. 检查OpenClaw..."
openclaw --version 2>/dev/null && echo "OpenClaw已安装" || echo "OpenClaw未安装或不在PATH中"

echo "环境检查完成"
EOF
chmod +x "$PROJECT_DIR/scripts/check_environment.sh"

# 创建示例需求文件
cat > "$PROJECT_DIR/examples/sample_requirements.txt" << 'EOF'
# 示例需求1: 待办事项应用
创建一个简单的待办事项Web应用，支持：
1. 添加、编辑、删除任务
2. 标记任务完成状态
3. 按状态筛选任务
4. 数据持久化存储

# 示例需求2: 天气查询API
创建一个天气查询REST API，支持：
1. 根据城市名称查询天气
2. 返回温度、湿度、天气状况
3. 支持历史查询记录
4. 简单的缓存机制

# 示例需求3: 文件上传服务
创建一个文件上传服务，支持：
1. 多文件上传
2. 文件类型检查
3. 文件大小限制
4. 上传进度显示
5. 文件管理界面
EOF

# 创建使用说明
cat > "$PROJECT_DIR/USAGE.md" << 'EOF'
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
EOF

echo -e "${GREEN}✅ 设置完成!${NC}"
echo ""
echo "项目目录: $PROJECT_DIR"
echo "使用说明: cat $PROJECT_DIR/USAGE.md"
echo ""
echo "接下来可以运行:"
echo "  ./scripts/run_workflow.sh \"创建一个待办事项应用\""
echo -e "${BLUE}==========================================${NC}"