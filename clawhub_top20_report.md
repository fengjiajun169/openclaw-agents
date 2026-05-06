# ClawHub Skills Top 20 汇总（进行中）

已完成：
- 解析 skills 页面分类：MCP Tools、Prompts、Workflows、Dev Tools、Data & APIs、Security、Automation、Other
- 确认列表页为前端动态加载
- 确认单个 skill 可通过下载包抓取 `SKILL.md` 与 `_meta.json`

当前阻塞：
- ClawHub 公共 HTML 不直接暴露 `sort=downloads` 前 20 列表数据
- 当前可直接访问的公开 `/api/v1/skills` 未返回列表项
- 飞书文档写入在本会话中没有现成一等工具，需要额外入口或用户提供方式

已验证样例：
- github: https://clawhub.ai/steipete/github
- 下载包： https://wry-manatee-359.convex.site/api/v1/download?slug=github

建议下一步：
1. 用户提供飞书 doc token / 可写入口，我来直接落表
2. 允许我继续通过网页自动化或外部脚本抓完整 top 20 榜单
3. 或者我先基于可抓到的 skills 做半自动整理模板
