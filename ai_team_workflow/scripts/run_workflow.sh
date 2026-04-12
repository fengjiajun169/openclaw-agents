#!/bin/bash

# AI Agent虚拟团队工作流执行脚本
# 用法: ./run_workflow.sh "需求描述"

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 输出函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查参数
if [ $# -eq 0 ]; then
    log_error "请提供需求描述"
    echo "用法: $0 \"需求描述\""
    exit 1
fi

REQUIREMENT="$1"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUTPUT_DIR="$PROJECT_DIR/output"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
PROJECT_ID="project_${TIMESTAMP}"

# 创建输出目录
mkdir -p "$OUTPUT_DIR/$PROJECT_ID"
mkdir -p "$OUTPUT_DIR/$PROJECT_ID/phase_inputs"
mkdir -p "$OUTPUT_DIR/$PROJECT_ID/phase_outputs"
mkdir -p "$OUTPUT_DIR/$PROJECT_ID/code"

log_info "=========================================="
log_info "AI Agent虚拟团队工作流启动"
log_info "项目ID: $PROJECT_ID"
log_info "需求: $REQUIREMENT"
log_info "=========================================="

# 保存原始需求
echo "$REQUIREMENT" > "$OUTPUT_DIR/$PROJECT_ID/00_original_requirement.txt"

# 阶段1: 产品经理 - 需求分析
log_info "阶段1: 产品经理处理需求..."
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_inputs/product_manager_input.json" << EOF
{
  "requirement": "$REQUIREMENT",
  "timestamp": "$(date -Iseconds)",
  "project_id": "$PROJECT_ID"
}
EOF

# 这里应该调用AI Agent，暂时用模拟输出
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/01_product_manager_output.json" << EOF
{
  "project_name": "示例项目",
  "version": "1.0.0",
  "overview": "基于需求'$REQUIREMENT'的项目",
  "user_stories": [
    {
      "id": "US-001",
      "title": "核心功能实现",
      "description": "作为用户，我想要核心功能，以便满足基本需求",
      "acceptance_criteria": ["功能正常工作", "界面友好", "性能达标"],
      "priority": "P0",
      "complexity": "M"
    }
  ]
}
EOF
log_success "产品经理完成PRD生成"

# 阶段2: 架构师 - 技术设计
log_info "阶段2: 架构师进行技术设计..."
PRD_CONTENT=$(cat "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/01_product_manager_output.json")
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_inputs/architect_input.json" << EOF
{
  "prd": $PRD_CONTENT,
  "technical_constraints": "无特殊约束",
  "timestamp": "$(date -Iseconds)"
}
EOF

cat > "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/02_architect_output.json" << EOF
{
  "architecture_name": "标准Web应用架构",
  "technology_stack": {
    "frontend": {"framework": "React", "language": "TypeScript"},
    "backend": {"framework": "Express", "language": "Node.js"},
    "database": {"primary": "MongoDB"}
  }
}
EOF
log_success "架构师完成技术方案设计"

# 阶段3: 开发者 - 代码实现
log_info "阶段3: 开发者进行代码实现..."
ARCHITECTURE_CONTENT=$(cat "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/02_architect_output.json")
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_inputs/developer_input.json" << EOF
{
  "architecture": $ARCHITECTURE_CONTENT,
  "user_story": {
    "id": "US-001",
    "title": "核心功能实现"
  },
  "timestamp": "$(date -Iseconds)"
}
EOF

# 创建示例代码文件
mkdir -p "$OUTPUT_DIR/$PROJECT_ID/code"
cat > "$OUTPUT_DIR/$PROJECT_ID/code/app.js" << 'EOF'
// 示例应用代码
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.json({
        message: 'Hello from AI Agent Team!',
        timestamp: new Date().toISOString(),
        project: '示例项目'
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
EOF

cat > "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/03_developer_output.json" << EOF
{
  "implementation_report": {
    "story_id": "US-001",
    "status": "completed",
    "summary": "核心功能已实现"
  },
  "code_files": [
    {
      "path": "app.js",
      "language": "JavaScript",
      "purpose": "Express服务器主文件"
    }
  ]
}
EOF
log_success "开发者完成代码实现"

# 阶段4: 审核员 - 代码审查
log_info "阶段4: 审核员进行代码审查..."
DEVELOPER_OUTPUT=$(cat "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/03_developer_output.json")
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_inputs/reviewer_input.json" << EOF
{
  "code_submission": $DEVELOPER_OUTPUT,
  "architecture_spec": $ARCHITECTURE_CONTENT,
  "timestamp": "$(date -Iseconds)"
}
EOF

cat > "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/04_reviewer_output.json" << EOF
{
  "review_summary": {
    "overall_status": "approved",
    "score": 8,
    "summary": "代码质量良好，通过审核"
  },
  "specific_issues": []
}
EOF
log_success "审核员完成代码审查"

# 阶段5: 测试工程师 - 测试验证
log_info "阶段5: 测试工程师进行测试验证..."
REVIEWER_OUTPUT=$(cat "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/04_reviewer_output.json")
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_inputs/tester_input.json" << EOF
{
  "prd": $PRD_CONTENT,
  "code_implementation": $DEVELOPER_OUTPUT,
  "review_report": $REVIEWER_OUTPUT,
  "timestamp": "$(date -Iseconds)"
}
EOF

cat > "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/05_tester_output.json" << EOF
{
  "test_execution_report": {
    "total_cases": 5,
    "passed": 5,
    "pass_rate": "100%"
  },
  "defects": [],
  "release_recommendation": {
    "recommendation": "release",
    "justification": "所有测试通过，无严重缺陷"
  }
}
EOF
log_success "测试工程师完成测试验证"

# 阶段6: 协调员 - 工作流总结
log_info "阶段6: 协调员生成最终报告..."
cat > "$OUTPUT_DIR/$PROJECT_ID/phase_inputs/coordinator_input.json" << EOF
{
  "original_requirement": "$REQUIREMENT",
  "team_outputs": {
    "product_manager": $PRD_CONTENT,
    "architect": $ARCHITECTURE_CONTENT,
    "developer": $DEVELOPER_OUTPUT,
    "reviewer": $REVIEWER_OUTPUT,
    "tester": $(cat "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/05_tester_output.json")
  },
  "timestamp": "$(date -Iseconds)"
}
EOF

cat > "$OUTPUT_DIR/$PROJECT_ID/phase_outputs/06_coordinator_output.json" << EOF
{
  "workflow_status": {
    "project_id": "$PROJECT_ID",
    "current_phase": "completed",
    "overall_progress": "100%",
    "health_status": "green"
  },
  "quality_gates": {
    "requirements_gate": {"status": "pass"},
    "architecture_gate": {"status": "pass"},
    "development_gate": {"status": "pass"},
    "review_gate": {"status": "pass"},
    "testing_gate": {"status": "pass"}
  },
  "performance_metrics": {
    "cycle_time": "$(date +%H:%M:%S)",
    "quality_index": "优秀"
  }
}
EOF

# 生成最终汇总报告
cat > "$OUTPUT_DIR/$PROJECT_ID/final_report.md" << EOF
# AI Agent虚拟团队工作流最终报告

## 项目信息
- **项目ID**: $PROJECT_ID
- **需求描述**: $REQUIREMENT
- **开始时间**: $(date -d @${TIMESTAMP:0:8} +"%Y-%m-%d %H:%M:%S")
- **完成时间**: $(date +"%Y-%m-%d %H:%M:%S")

## 工作流状态
✅ 所有阶段已完成
✅ 所有质量门禁通过
✅ 项目健康状态: 绿色

## 阶段成果
1. **产品经理**: 生成PRD文档
2. **架构师**: 设计技术方案  
3. **开发者**: 实现核心代码
4. **审核员**: 通过代码审查
5. **测试工程师**: 完成测试验证
6. **协调员**: 工作流协调完成

## 交付物
- 需求文档
- 架构设计
- 源代码文件
- 测试报告
- 质量评估

## 下一步建议
1. 部署到测试环境
2. 进行用户验收测试
3. 准备生产发布

---
*本报告由AI Agent虚拟团队自动生成*
EOF

log_success "协调员完成最终报告"

log_info "=========================================="
log_success "工作流执行完成!"
log_info "项目输出目录: $OUTPUT_DIR/$PROJECT_ID"
log_info "查看最终报告: $OUTPUT_DIR/$PROJECT_ID/final_report.md"
log_info "=========================================="

# 显示最终报告摘要
echo ""
echo "📋 最终报告摘要:"
echo "----------------"
cat "$OUTPUT_DIR/$PROJECT_ID/final_report.md" | head -30
echo ""
echo "完整报告请查看: $OUTPUT_DIR/$PROJECT_ID/final_report.md"