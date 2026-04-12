#!/bin/bash

# OpenClaw集成示例脚本
# 展示如何将工作流与OpenClaw AI Agent集成

set -e

echo "=========================================="
echo "OpenClaw集成示例"
echo "=========================================="

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# 检查OpenClaw是否可用
if ! command -v openclaw &> /dev/null; then
    echo "❌ OpenClaw未安装或不在PATH中"
    echo "请先安装OpenClaw: npm install -g openclaw"
    exit 1
fi

echo "✅ OpenClaw已安装: $(openclaw --version 2>/dev/null || echo '未知版本')"

# 创建OpenClaw会话示例
cat > "$PROJECT_DIR/scripts/openclaw_product_manager.js" << 'EOF'
// OpenClaw产品经理角色示例
// 使用OpenClaw API调用AI Agent

const { spawn } = require('child_process');

async function runProductManager(requirement) {
    console.log('🎯 产品经理处理需求:', requirement);
    
    // 构建Prompt
    const prompt = `你是一个资深产品经理，请将以下需求转化为结构化的PRD JSON格式：

需求: ${requirement}

请按照以下JSON格式输出：
{
  "project_name": "项目名称",
  "user_stories": [
    {
      "id": "US-001",
      "title": "用户故事标题",
      "description": "作为[角色]，我想要[功能]，以便[价值]",
      "acceptance_criteria": ["标准1", "标准2"],
      "priority": "P0/P1/P2"
    }
  ]
}`;

    // 这里应该调用OpenClaw API
    // 暂时使用模拟响应
    const mockResponse = {
        project_name: "OpenClaw集成示例项目",
        user_stories: [
            {
                id: "US-001",
                title: "OpenClaw集成功能",
                description: `作为开发者，我想要将AI Agent工作流与OpenClaw集成，以便自动化开发流程`,
                acceptance_criteria: [
                    "支持OpenClaw API调用",
                    "保持工作流完整性",
                    "提供错误处理机制"
                ],
                priority: "P0"
            }
        ]
    };

    return mockResponse;
}

// 示例使用
if (require.main === module) {
    const requirement = process.argv[2] || "创建一个与OpenClaw集成的AI Agent工作流";
    runProductManager(requirement).then(result => {
        console.log('📋 产品经理输出:');
        console.log(JSON.stringify(result, null, 2));
    });
}

module.exports = { runProductManager };
EOF

# 创建OpenClaw配置示例
cat > "$PROJECT_DIR/openclaw_integration.md" << 'EOF'
# OpenClaw集成指南

## 集成方式

### 1. 直接API调用
```javascript
const { exec } = require('child_process');

function callOpenClawAgent(prompt, role) {
    return new Promise((resolve, reject) => {
        const command = `openclaw agent run --prompt "${prompt}" --model deepseek/deepseek-chat`;
        exec(command, (error, stdout, stderr) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(stdout);
        });
    });
}
```

### 2. 会话模式
```bash
# 创建持久会话
openclaw sessions create --label "product_manager"

# 发送消息
openclaw sessions send --label "product_manager" --message "需求: 创建一个待办事项应用"
```

### 3. 工作流集成
将各角色映射到不同的OpenClaw会话：

```yaml
roles:
  product_manager:
    session: "pm_session"
    model: "deepseek/deepseek-chat"
    temperature: 0.7
  
  architect:
    session: "arch_session" 
    model: "deepseek/deepseek-chat"
    temperature: 0.5
```

## 实际集成步骤

### 步骤1: 初始化各角色会话
```bash
#!/bin/bash
# init_sessions.sh

openclaw sessions create --label "pm" --model "deepseek/deepseek-chat"
openclaw sessions create --label "arch" --model "deepseek/deepseek-chat"
openclaw sessions create --label "dev" --model "deepseek/deepseek-chat"
openclaw sessions create --label "review" --model "deepseek/deepseek-chat"
openclaw sessions create --label "test" --model "deepseek/deepseek-chat"
openclaw sessions create --label "coord" --model "deepseek/deepseek-chat"
```

### 步骤2: 创建角色调用函数
```javascript
// role_caller.js
const { spawn } = require('child_process');

class RoleCaller {
    constructor(role, sessionLabel) {
        this.role = role;
        this.sessionLabel = sessionLabel;
    }

    async call(prompt) {
        return new Promise((resolve, reject) => {
            const command = `openclaw sessions send --label "${this.sessionLabel}" --message "${promrompt}"`;
            const process = spawn('sh', ['-c', command]);
            
            let output = '';
            process.stdout.on('data', (data) => {
                output += data.toString();
            });
            
            process.stderr.on('data', (data) => {
                console.error(`stderr: ${data}`);
            });
            
            process.on('close', (code) => {
                if (code === 0) {
                    resolve(output);
                } else {
                    reject(new Error(`Process exited with code ${code}`));
                }
            });
        });
    }
}
```

### 步骤3: 集成到工作流脚本
修改 `run_workflow.sh`，将模拟调用替换为真实的OpenClaw调用。

## 最佳实践

### 1. 错误处理
```javascript
async function safeAgentCall(prompt, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await callOpenClawAgent(prompt);
        } catch (error) {
            if (i === maxRetries - 1) throw error;
            await sleep(1000 * (i + 1)); // 指数退避
        }
    }
}
```

### 2. 超时控制
```javascript
async function callWithTimeout(prompt, timeoutMs = 30000) {
    return Promise.race([
        callOpenClawAgent(prompt),
        new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), timeoutMs)
        )
    ]);
}
```

### 3. 结果解析
```javascript
function parseAgentResponse(response) {
    try {
        // 尝试提取JSON
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        return { raw: response };
    } catch (error) {
        return { error: '解析失败', raw: response };
    }
}
```

## 性能优化

### 1. 并行执行
```javascript
async function parallelRoleCalls(rolesData) {
    const promises = rolesData.map(({ role, prompt }) => 
        roleCallers[role].call(prompt)
    );
    return Promise.all(promises);
}
```

### 2. 缓存策略
缓存常见的需求处理结果，减少重复的AI调用。

### 3. 批处理
将多个小任务合并为一个大任务，减少API调用次数。

## 监控与日志

### 1. 记录所有调用
```javascript
class MonitoredRoleCaller extends RoleCaller {
    async call(prompt) {
        const startTime = Date.now();
        try {
            const result = await super.call(prompt);
            const duration = Date.now() - startTime;
            logCall(this.role, prompt, result, duration, 'success');
            return result;
        } catch (error) {
            const duration = Date.now() - startTime;
            logCall(this.role, prompt, error.message, duration, 'error');
            throw error;
        }
    }
}
```

### 2. 性能指标
- 平均响应时间
- 成功率
- Token使用量
- 成本统计

## 下一步
1. 实现真实的OpenClaw集成
2. 添加配置管理
3. 实现Web界面
4. 添加团队协作功能
EOF

echo "✅ 集成示例创建完成"
echo ""
echo "文件位置:"
echo "1. OpenClaw产品经理示例: $PROJECT_DIR/scripts/openclaw_product_manager.js"
echo "2. 集成指南: $PROJECT_DIR/openclaw_integration.md"
echo ""
echo "运行示例:"
echo "  node $PROJECT_DIR/scripts/openclaw_product_manager.js \"测试需求\""
echo ""
echo "下一步: 实现真实的OpenClaw API集成"