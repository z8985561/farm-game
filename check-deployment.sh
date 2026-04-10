#!/bin/bash
# GitHub Pages 部署检查脚本

echo "🔍 检查 GitHub Pages 部署状态..."
echo "========================================="

# 检查本地构建
echo "1. 检查本地构建..."
if [ -d "docs" ] && [ -f "docs/index.html" ]; then
    echo "✅ 本地构建成功：docs/ 目录存在"
    echo "   - index.html 文件大小: $(wc -c < docs/index.html) 字节"
    echo "   - assets/ 目录: $(ls -la docs/assets/ 2>/dev/null | wc -l) 个文件"
else
    echo "❌ 本地构建失败：docs/ 目录不存在"
    echo "   请运行: npm run build"
fi

echo ""
echo "2. 检查 GitHub Actions 配置..."
if [ -f ".github/workflows/deploy.yml" ]; then
    echo "✅ GitHub Actions 工作流存在"
    echo "   文件: .github/workflows/deploy.yml"
else
    echo "❌ GitHub Actions 工作流不存在"
fi

echo ""
echo "3. 检查 Vite 配置..."
if grep -q "base: '/farm-game/'" vite.config.ts 2>/dev/null; then
    echo "✅ Vite base 配置正确: '/farm-game/'"
else
    echo "❌ Vite base 配置错误"
fi

if grep -q "outDir: 'docs'" vite.config.ts 2>/dev/null; then
    echo "✅ Vite 输出目录配置正确: 'docs'"
else
    echo "❌ Vite 输出目录配置错误"
fi

echo ""
echo "4. 检查 .nojekyll 文件..."
if [ -f ".nojekyll" ]; then
    echo "✅ .nojekyll 文件存在（确保 SPA 路由正常工作）"
else
    echo "⚠️  .nojekyll 文件不存在，SPA 路由可能有问题"
fi

echo ""
echo "5. 检查依赖..."
if npm list @vitejs/plugin-vue 2>/dev/null | grep -q "@vitejs/plugin-vue"; then
    echo "✅ @vitejs/plugin-vue 已安装"
else
    echo "❌ @vitejs/plugin-vue 未安装"
fi

echo ""
echo "6. 部署状态摘要..."
echo "========================================="
echo "✅ 本地构建检查完成"
echo ""
echo "📋 下一步操作："
echo "1. 访问 GitHub 仓库: https://github.com/z8985561/farm-game"
echo "2. 点击 'Actions' 标签页查看构建状态"
echo "3. 如果构建成功，点击 'Settings' → 'Pages'"
echo "4. 设置 Source: Deploy from a branch"
echo "5. 设置 Branch: main, Folder: /docs"
echo "6. 点击 Save"
echo ""
echo "🌐 部署地址（启用后）："
echo "   - https://z8985561.github.io/farm-game/"
echo "   - https://z8985561.github.io/farm-game/index.html"
echo ""
echo "🔧 如果构建失败，检查："
echo "   - GitHub Actions 日志中的详细错误信息"
echo "   - 确保所有依赖在 devDependencies 中"
echo "   - 确保 TypeScript 编译无错误"