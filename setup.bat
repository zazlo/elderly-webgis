@echo off
chcp 65001 >nul
echo ==========================================
echo 智慧养老资源空间评估系统 - 快速安装
echo ==========================================
echo.

REM 检查 Node.js 是否安装
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js 未安装，请先安装 Node.js
    pause
    exit /b 1
)

echo ✅ Node.js 已安装
node -v
echo.

REM 安装 Element Plus
echo 📦 正在安装 Element Plus...
call npm install element-plus

echo.
echo 📦 正在安装 Element Plus 图标库...
call npm install @element-plus/icons-vue

echo.
echo ==========================================
echo ✅ 安装完成！
echo ==========================================
echo.
echo 📝 接下来的步骤：
echo.
echo 1. 更新 src/main.ts 文件（参考 ELEMENT_PLUS_SETUP.md）
echo 2. 运行 npm run dev 启动开发服务器
echo 3. 访问 http://localhost:5173
echo.
echo 📚 详细文档：
echo    - ELEMENT_PLUS_SETUP.md - Element Plus 配置指南
echo    - README_LAYOUT.md - Layout 组件使用文档
echo.
echo 🎉 祝您使用愉快！
echo.
pause
