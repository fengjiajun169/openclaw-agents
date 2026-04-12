#!/bin/bash
# OpenClaw 多 Agent 系统安装脚本
# 使用方法：bash setup-multi-agent.sh

set -e

echo "🦞 OpenClaw 多 Agent 系统安装脚本"
echo "=================================="

# 检查 jq 是否安装
if ! command -v jq &> /dev/null; then
    echo "❌ 需要安装 jq 工具"
    echo "请运行: brew install jq"
    exit 1
fi

# 备份当前配置
BACKUP_FILE="$HOME/.openclaw/openclaw.json.backup.$(date +%Y%m%d_%H%M%S)"
echo "📋 备份当前配置到: $BACKUP_FILE"
cp "$HOME/.openclaw/openclaw.json" "$BACKUP_FILE"

# 检查 multi-agent-config.json 是否存在
CONFIG_FILE="$(dirname "$0")/multi-agent-config.json"
if [ ! -f "$CONFIG_FILE" ]; then
    echo "❌ 找不到配置文件: $CONFIG_FILE"
    exit 1
fi

echo "🔄 合并 Agent 配置..."
# 使用 jq 合并 agents 配置
TEMP_FILE="$HOME/.openclaw/openclaw.json.tmp"
jq '.agents = input.agents' "$HOME/.openclaw/openclaw.json" "$CONFIG_FILE" > "$TEMP_FILE"

if [ $? -eq 0 ]; then
    mv "$TEMP_FILE" "$HOME/.openclaw/openclaw.json"
    echo "✅ 配置合并成功"
else
    echo "❌ 配置合并失败"
    rm -f "$TEMP_FILE"
    exit 1
fi

# 创建工作空间目录
echo "📁 创建工作空间目录..."
mkdir -p "$HOME/.openclaw/workspace-product-manager"
mkdir -p "$HOME/.openclaw/workspace-architect"
mkdir -p "$HOME/.openclaw/workspace-developer"
mkdir -p "$HOME/.openclaw/workspace-tester"
mkdir -p "$HOME/.openclaw/workspace-reviewer"

# 复制基础配置文件
echo "📄 复制基础配置文件..."
if [ -f "$HOME/.openclaw/workspace/SOUL.md" ]; then
    cp "$HOME/.openclaw/workspace/SOUL.md" "$HOME/.openclaw/workspace-product-manager/"
    cp "$HOME/.openclaw/workspace/SOUL.md" "$HOME/.openclaw/workspace-architect/"
    cp "$HOME/.openclaw/workspace/SOUL.md" "$HOME/.openclaw/workspace-developer/"
    cp "$HOME/.openclaw/workspace/SOUL.md" "$HOME/.openclaw/workspace-tester/"
    cp "$HOME/.openclaw/workspace/SOUL.md" "$HOME/.openclaw/workspace-reviewer/"
    echo "✅ SOUL.md 复制完成"
fi

# 创建头像目录
echo "🖼️ 创建头像目录..."
mkdir -p "$HOME/.openclaw/workspace/avatars"

# 创建示例身份文件
echo "👤 创建示例身份文件..."
cat > "$HOME/.openclaw/workspace-product-manager/IDENTITY.md" << 'EOF'
# IDENTITY.md - 产品经理

- **名称**: 产品经理
- **角色**: 产品设计与需求分析
- **Emoji**: 📊
- **专长**: 用户调研、需求分析、产品规划
- **工作风格**: 用户为中心，数据驱动
EOF

cat > "$HOME/.openclaw/workspace-architect/IDENTITY.md" << 'EOF'
# IDENTITY.md - 系统架构师

- **名称**: 系统架构师
- **角色**: 系统架构设计与技术选型
- **Emoji**: 🏗️
- **专长**: 分布式系统、微服务、性能优化
- **工作风格**: 前瞻性设计，平衡技术与业务
EOF

cat > "$HOME/.openclaw/workspace-developer/IDENTITY.md" << 'EOF'
# IDENTITY.md - 开发工程师

- **名称**: 开发工程师
- **角色**: 代码实现与功能开发
- **Emoji**: 💻
- **专长**: 全栈开发、代码优化、敏捷开发
- **工作风格**: 高效编码，注重代码质量
EOF

cat > "$HOME/.openclaw/workspace-tester/IDENTITY.md" << 'EOF'
# IDENTITY.md - 测试工程师

- **名称**: 测试工程师
- **角色**: 软件测试与质量保证
- **Emoji**: 🧪
- **专长**: 自动化测试、性能测试、安全测试
- **工作风格**: 严谨细致，追求零缺陷
EOF

cat > "$HOME/.openclaw/workspace-reviewer/IDENTITY.md" << 'EOF'
# IDENTITY.md - 代码评审

- **名称**: 代码评审
- **角色**: 代码质量审查与规范检查
- **Emoji**: 🔍
- **专长**: 代码审查、架构评审、最佳实践
- **工作风格**: 严格把关，提升代码质量
EOF

echo "✅ 身份文件创建完成"

# 重启 Gateway
echo "🔄 重启 OpenClaw Gateway..."
if command -v openclaw &> /dev/null; then
    openclaw gateway restart
    echo "✅ Gateway 重启完成"
    
    # 等待 Gateway 启动
    sleep 3
    
    # 配置路由绑定
    echo "🔌 配置路由绑定..."
    if openclaw agents bind --agent main --bind feishu:default 2>/dev/null; then
        echo "✅ 飞书消息路由到主调度器配置完成"
    else
        echo "⚠️  路由绑定配置失败，请手动运行:"
        echo "   openclaw agents bind --agent main --bind feishu:default"
    fi
else
    echo "⚠️  未找到 openclaw 命令，请手动重启: openclaw gateway restart"
fi

echo ""
echo "🎉 多 Agent 系统安装完成！"
echo ""
echo "📋 验证配置:"
echo "  1. 查看所有 Agent: openclaw agents list"
echo "  2. 查看路由绑定: openclaw agents bindings"
echo "  3. 测试通信: openclaw agent --agent product-manager '你好'"
echo ""
echo "📚 详细文档请查看: MULTI_AGENT_SETUP.md"
echo ""