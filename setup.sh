#!/bin/bash

echo "=========================================="
echo "智慧养老资源空间评估系统 - 快速安装"
echo "=========================================="
echo ""

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null
then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"
echo ""

# 安装 Element Plus
echo "📦 正在安装 Element Plus..."
npm install element-plus

echo ""
echo "📦 正在安装 Element Plus 图标库..."
npm install @element-plus/icons-vue

echo ""
echo "=========================================="
echo "✅ 安装完成！"
echo "=========================================="
echo ""
echo "📝 接下来的步骤："
echo ""
echo "1. 更新 src/main.ts 文件（参考 ELEMENT_PLUS_SETUP.md）"
echo "2. 运行 npm run dev 启动开发服务器"
echo "3. 访问 http://localhost:5173"
echo ""
echo "📚 详细文档："
echo "   - ELEMENT_PLUS_SETUP.md - Element Plus 配置指南"
echo "   - README_LAYOUT.md - Layout 组件使用文档"
echo ""
echo "🎉 祝您使用愉快！"
