# 🚀 GitHub Pages 部署指南

本文档指导您将《硬核农场模拟器》部署到 GitHub Pages。

## 📋 前提条件

1. **GitHub 账号**: `z8985561` (已验证)
2. **SSH 密钥**: 已配置且可用 ✅
3. **项目目录**: `F:\WorkBuddy\output\farm-game`
4. **Git**: 已初始化并提交

## 🔧 手动创建 GitHub 仓库步骤

### 第1步：登录 GitHub
1. 打开 [GitHub.com](https://github.com)
2. 登录你的账号 `z8985561`

### 第2步：创建新仓库
1. 点击右上角 **+** → **New repository**
2. 填写仓库信息：
   - **Repository name**: `farm-game`
   - **Description**: `Hardcore Farm Simulator - A complete farming game with Vue3`
   - **Visibility**: ✅ **Public** (GitHub Pages 需要公开仓库)
3. **不要**勾选以下选项：
   - ❌ Add a README file
   - ❌ Add .gitignore
   - ❌ Choose a license
4. 点击 **Create repository**

### 第3步：获取仓库 SSH 地址
创建成功后，你会看到以下信息：
```
Quick setup — if you've done this kind of thing before

git@github.com:z8985561/farm-game.git
```

请确认 SSH 地址正确。

## 💻 推送代码到 GitHub

现在你已经配置了本地项目并创建了远程仓库，接下来推送代码：

### 第4步：强制推送（第一次）
由于远程仓库是空的，我们可以直接推送：

```bash
cd "F:\WorkBuddy\output\farm-game"
git push -u origin main --force
```

**注意**: 第一次推送使用 `--force` 参数是安全的，因为远程仓库是空的。

### 第5步：启用 GitHub Pages
1. 打开仓库页面：`https://github.com/z8985561/farm-game`
2. 点击 **Settings** → **Pages**
3. 在 **Source** 部分：
   - 选择 **Deploy from a branch**
   - 分支选择 **main**
   - 文件夹选择 **/docs** (因为我们配置了 `outDir: 'docs'`)
4. 点击 **Save**

### 第6步：等待部署完成
1. GitHub Actions 会自动开始构建和部署
2. 查看 Actions 状态：点击 **Actions** 标签页
3. 等待约 2-3 分钟，直到看到 ✅ 绿色勾号

### 第7步：访问你的游戏
部署完成后，你的游戏将在以下地址可用：

**主地址**: `https://z8985561.github.io/farm-game/`

**备用地址**: `https://z8985561.github.io/farm-game/index.html`

## 🛠️ 配置说明

### 已完成的配置
1. **Vite 配置** (`vite.config.ts`):
   ```typescript
   base: '/farm-game/', // GitHub Pages 部署路径
   build: {
     outDir: 'docs', // GitHub Pages 要求输出到 docs 目录
   }
   ```

2. **GitHub Actions 工作流** (`.github/workflows/deploy.yml`):
   - 自动安装依赖
   - 运行所有单元测试
   - 构建项目到 `docs` 目录
   - 自动部署到 GitHub Pages

3. **.nojekyll 文件**:
   - 防止 GitHub Pages 使用 Jekyll 处理 SPA 路由
   - 确保 Vue Router 的 history 模式正常工作

### 未来更新
每次你修改代码并推送到 `main` 分支时：
1. GitHub Actions 会自动重新构建和部署
2. 无需手动操作
3. 部署完成后自动更新在线版本

## 🧪 测试部署
部署完成后，请测试以下功能：

1. **基本访问**: 打开 `https://z8985561.github.io/farm-game/`
2. **路由导航**: 测试底部导航栏所有页面
3. **游戏功能**: 种植、浇水、收获、购物、任务
4. **新手引导**: 确保箭头教程正常显示
5. **响应式设计**: 在不同设备上测试布局

## 🔍 常见问题

### Q1: 推送时提示 "repository not found"
- 确认 GitHub 仓库已创建
- 确认仓库名称拼写正确：`farm-game`
- 确认你有仓库的写入权限

### Q2: 部署后页面显示空白
- 检查控制台是否有 JavaScript 错误
- 确认 `base: '/farm-game/'` 配置正确
- 等待 GitHub Pages 缓存更新（可能需要几分钟）

### Q3: 路由刷新后显示 404
- 确认 `.nojekyll` 文件已存在
- 确认部署的文件夹是 `docs`
- 等待 GitHub Pages 配置生效

### Q4: 如何自定义域名？
1. 在仓库 Settings → Pages → Custom domain
2. 输入你的域名（如 `farm.yourdomain.com`）
3. 在你的域名服务商处配置 CNAME 记录

## 📞 技术支持

如果在部署过程中遇到问题：

1. **检查 Actions 日志**: 查看详细的构建错误信息
2. **验证本地构建**: 运行 `npm run build` 检查是否有编译错误
3. **SSH 连接测试**: 运行 `ssh -T git@github.com` 确认 SSH 连接正常
4. **联系维护者**: 创建 GitHub Issue 报告问题

## 🎉 部署成功标志

✅ **全部完成**的标志：
1. GitHub Actions 显示绿色 ✅
2. Settings → Pages 显示 "Your site is live at..."
3. 通过链接访问游戏，所有功能正常工作
4. 控制台没有 JavaScript 错误

**恭喜！你的《硬核农场模拟器》现已部署到公网！** 🌐🚜

---

> **提示**: 部署完成后，你可以将游戏链接分享给朋友测试，收集反馈进行后续优化。