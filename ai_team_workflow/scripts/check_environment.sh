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
