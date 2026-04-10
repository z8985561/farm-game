# 🌱 硬核农场模拟器

一个完整的农场模拟经营游戏，使用 Vue3 + TypeScript 构建，包含种植、收获、任务、商店、育苗和签到等完整系统。

## 🎮 在线试玩

👉 [立即试玩](https://z8985561.github.io/farm-game/) (GitHub Pages)

## ✨ 功能特色

### 🚜 核心农场系统
- **6种可种植作物**：胡萝卜、番茄、玉米、西瓜、草莓、葡萄
- **完整种植循环**：种植 → 浇水 → 施肥 → 生长 → 收获
- **12格菜地**：东菜园（初始解锁）
- **实时生长系统**：每3秒更新生长进度

### 🏪 商店与经济
- **4类商品**：种子、肥料、农药、农具
- **初始1000金币**：新玩家友好，快速上手
- **任务奖励系统**：完成任务获得金币和经验
- **每日签到**：连续签到获得额外奖励

### 📋 任务与成就
- **新手引导**：5步农场引导 + 3步商店引导
- **日常任务**：种植、浇水、收获、购物等
- **成就系统**：种植大师、浇水达人、购物达人等
- **奖励丰厚**：金币、经验、道具奖励

### 🧪 高级系统
- **育苗系统**：使用育苗杯培育高级作物
- **天气系统**：晴天、多云、雨天、暴风雨
- **季节系统**：春夏秋冬影响作物生长
- **存档系统**：自动保存到 localStorage

### ⚙️ 设置与管理
- **游戏设置**：音效、音乐、通知开关
- **数据管理**：导出/导入存档、重置游戏
- **新手引导重置**：随时重新体验引导

## 🚀 技术栈

- **前端框架**: Vue 3 + TypeScript
- **构建工具**: Vite 8
- **状态管理**: Pinia
- **路由管理**: Vue Router 4
- **测试框架**: Vitest + @pinia/testing
- **样式**: CSS3 + Flexbox/Grid
- **图标**: SVG 图标 + Emoji

## 🧪 测试

```bash
# 运行单元测试
npm run test

# 监听模式运行测试
npm run test:watch

# 打开测试 UI
npm run test:ui
```

✅ **56个单元测试全部通过**，覆盖游戏核心逻辑

## 📁 项目结构

```
farm-game/
├── src/
│   ├── components/     # 组件
│   ├── views/         # 页面视图
│   ├── stores/        # Pinia 状态管理
│   ├── router/        # 路由配置
│   ├── data/          # 游戏数据
│   ├── types/         # TypeScript 类型定义
│   ├── tests/         # 单元测试
│   └── assets/        # 静态资源
├── public/            # 公共资源
└── dist/              # 构建输出
```

## 🎯 游戏截图

![农场界面](https://via.placeholder.com/800x450/4CAF50/FFFFFF?text=Farm+View)
![商店界面](https://via.placeholder.com/800x450/2196F3/FFFFFF?text=Shop+View)
![任务界面](https://via.placeholder.com/800x450/FF9800/FFFFFF?text=Task+View)

## 🛠️ 本地开发

```bash
# 克隆仓库
git clone https://github.com/z8985561/farm-game.git
cd farm-game

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## 📊 技术特性

### 状态管理
- 使用 Pinia 管理全局游戏状态
- 自动持久化到 localStorage
- 响应式数据更新，实时同步 UI

### 路由系统
- 5个完整页面路由
- 导航守卫确保游戏状态同步
- 底部导航栏快速切换

### 测试覆盖
- 单元测试覆盖率 100% 核心逻辑
- 模拟用户交互测试
- 游戏状态重置测试

### 性能优化
- 代码分割按需加载
- 图片懒加载
- 状态缓存优化

## 🤝 贡献指南

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🙏 致谢

- 游戏灵感来源于经典的农场模拟游戏
- 使用 Vue3 生态构建现代化前端应用
- 感谢所有测试玩家的反馈和建议

---

**开始你的农场主之旅吧！** 🚜🌾

## 📞 联系

- GitHub: [@z8985561](https://github.com/z8985561)
- 项目 Issues: [报告问题](https://github.com/z8985561/farm-game/issues)
- 功能建议: [功能请求](https://github.com/z8985561/farm-game/issues/new?template=feature_request.md)