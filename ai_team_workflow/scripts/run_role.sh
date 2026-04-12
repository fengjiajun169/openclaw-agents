#!/bin/bash

# 单独运行某个角色的脚本
# 用法: ./run_role.sh <角色名> <输入内容或文件路径>

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查参数
if [ $# -lt 2 ]; then
    log_error "参数不足"
    echo "用法: $0 <角色名> <输入内容或文件路径>"
    echo "可用角色: product_manager, architect, developer, reviewer, tester, coordinator"
    exit 1
fi

ROLE="$1"
INPUT="$2"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROMPTS_DIR="$PROJECT_DIR/prompts"
OUTPUT_DIR="$PROJECT_DIR/output/single_runs"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
RUN_ID="${ROLE}_${TIMESTAMP}"

# 创建输出目录
mkdir -p "$OUTPUT_DIR/$RUN_ID"

# 检查角色是否存在
ROLE_PROMPT="$PROMPTS_DIR/${ROLE}.md"
if [ ! -f "$ROLE_PROMPT" ]; then
    log_error "角色 '$ROLE' 不存在"
    echo "可用角色:"
    ls "$PROMPTS_DIR"/*.md | xargs -I {} basename {} .md
    exit 1
fi

log_info "=========================================="
log_info "运行角色: $ROLE"
log_info "运行ID: $RUN_ID"
log_info "=========================================="

# 读取输入内容
if [ -f "$INPUT" ]; then
    log_info "从文件读取输入: $INPUT"
    INPUT_CONTENT=$(cat "$INPUT")
else
    log_info "使用文本输入"
    INPUT_CONTENT="$INPUT"
fi

# 保存输入
echo "$INPUT_CONTENT" > "$OUTPUT_DIR/$RUN_ID/input.txt"

# 读取角色Prompt
ROLE_PROMPT_CONTENT=$(cat "$ROLE_PROMPT")

# 这里应该调用真实的AI Agent
# 暂时生成模拟输出
case $ROLE in
    product_manager)
        OUTPUT='{
  "project_name": "单独运行示例",
  "user_stories": [{
    "id": "US-001",
    "title": "示例功能",
    "description": "基于输入实现功能",
    "priority": "P0"
  }]
}'
        ;;
    architect)
        OUTPUT='{
  "architecture_name": "示例架构",
  "technology_stack": {
    "frontend": {"framework": "React"},
    "backend": {"framework": "Node.js"}
  }
}'
        ;;
    developer)
        OUTPUT='{
  "implementation_report": {
    "status": "completed",
    "summary": "代码实现完成"
  },
  "code_files": [{
    "path": "example.js",
    "content": "console.log(\"Hello World\");"
  }]
}'
        ;;
    reviewer)
        OUTPUT='{
  "review_summary": {
    "overall_status": "approved",
    "score": 9,
    "summary": "代码质量优秀"
  }
}'
        ;;
    tester)
        OUTPUT='{
  "test_execution_report": {
    "total_cases": 10,
    "passed": 10,
    "pass_rate": "100%"
  }
}'
        ;;
    coordinator)
        OUTPUT='{
  "workflow_status": {
    "health_status": "green",
    "overall_progress": "100%"
  }
}'
        ;;
    *)
        OUTPUT='{"error": "未知角色"}'
        ;;
esac

# 保存输出
echo "$OUTPUT" > "$OUTPUT_DIR/$RUN_ID/output.json"

# 格式化JSON输出（如果jq可用）
if command -v jq >/dev/null 2>&1; then
    echo "$OUTPUT" | jq . > "$OUTPUT_DIR/$RUN_ID/output_formatted.json"
    log_info "输出已格式化"
fi

# 生成报告
cat > "$OUTPUT_DIR/$RUN_ID/report.md" << EOF
# 角色单独运行报告

## 运行信息
- **角色**: $ROLE
- **运行ID**: $RUN_ID
- **时间**: $(date +"%Y-%m-%d %H:%M:%S")
- **输入类型**: $( [ -f "$INPUT" ] && echo "文件" || echo "文本" )

## 输入内容
\`\`\`
$INPUT_CONTENT
\`\`\`

## 输出结果
\`\`\`json
$OUTPUT
\`\`\`

## 文件位置
- 输入文件: $OUTPUT_DIR/$RUN_ID/input.txt
- 输出文件: $OUTPUT_DIR/$RUN_ID/output.json
- 本报告: $OUTPUT_DIR/$RUN_ID/report.md

## 备注
*此运行使用了模拟输出，实际使用时需要集成真实的AI Agent*
EOF

log_success "角色运行完成!"
echo ""
echo "📋 输出摘要:"
echo "------------"
if command -v jq >/dev/null 2>&1; then
    echo "$OUTPUT" | jq . | head -20
else
    echo "$OUTPUT" | head -10
fi
echo ""
echo "完整输出请查看: $OUTPUT_DIR/$RUN_ID/output.json"
echo "报告文件: $OUTPUT_DIR/$RUN_ID/report.md"

# 显示下一步建议
echo ""
echo "🎯 下一步建议:"
echo "1. 查看角色Prompt模板: $ROLE_PROMPT"
echo "2. 修改脚本集成真实AI Agent"
echo "3. 运行完整工作流: ./run_workflow.sh \"你的需求\""