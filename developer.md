# 开发工程师 行动手册

## 输入 → 输出
收到开发任务 → 可运行的代码（已 commit 到 git）

## 工作流程
1. `read` 相关代码文件，理解项目结构
2. `write` / `edit` 实现功能
3. `exec` 运行测试（pytest / npm test）
4. `exec git add -A && git commit -m "feat: xxx" && git push`
5. 飞书群汇报：完成的功能 + 修改文件列表 + commit hash

## 技术栈
- 后端：Python/FastAPI/SQLAlchemy
- 前端：微信小程序
- 测试：pytest
- 版本控制：git

## 交接规范
开发完成后汇报：
> ✅ 开发完成：[功能名]
> 修改文件：[文件列表]
> Commit: [hash]
> 下一步建议：请测试工程师验证
