<template>
  <div class="app-container">
    <!-- 页面内容区 -->
    <div class="page-content">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </div>

    <!-- 底部导航栏 -->
    <nav class="bottom-nav">
      <RouterLink
        v-for="tab in navTabs"
        :key="tab.to"
        :to="tab.to"
        class="nav-item"
        :class="{ active: route.path === tab.to }"
      >
        <span class="nav-icon">{{ tab.icon }}</span>
        <span class="nav-label">{{ tab.label }}</span>
        <span v-if="tab.badge" class="nav-badge">{{ tab.badge }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useGameStore } from './stores/gameStore'

const route = useRoute()
const store = useGameStore()

// 自动更新作物生长
let growthTimer: ReturnType<typeof setInterval>
onMounted(() => {
  growthTimer = setInterval(() => {
    store.updateCropGrowth()
  }, 3000) // 每3秒更新一次
})
onUnmounted(() => {
  clearInterval(growthTimer)
})

const pendingTaskCount = computed(() =>
  store.tasks.filter(t => t.isCompleted && !t.isClaimed).length
)

const navTabs = computed(() => [
  { to: '/farm', icon: '🌾', label: '农场', badge: 0 },
  { to: '/nursery', icon: '🧪', label: '育苗', badge: 0 },
  { to: '/shop', icon: '🏪', label: '商店', badge: 0 },
  { to: '/task', icon: '📋', label: '任务', badge: pendingTaskCount.value },
  { to: '/signin', icon: '🗓️', label: '签到', badge: store.hasSignedInToday() ? 0 : 1 },
  { to: '/settings', icon: '⚙️', label: '设置', badge: 0 },
])
</script>

<style>
* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

#app {
  width: 100%;
  height: 100%;
}

.app-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  max-width: 480px;
  margin: 0 auto;
  background: #111;
  position: relative;
  overflow: hidden;
}

.page-content {
  flex: 1;
  overflow: hidden;
  position: relative;
}

.page-content > * {
  height: 100%;
}

/* 底部导航 */
.bottom-nav {
  display: flex;
  background: #0a0a0a;
  border-top: 1px solid rgba(255,255,255,0.08);
  height: 60px;
  flex-shrink: 0;
  z-index: 50;
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  text-decoration: none;
  color: rgba(255,255,255,0.4);
  font-size: 0.62rem;
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
}

.nav-item.active {
  color: #adf060;
}

.nav-icon { font-size: 1.4rem; line-height: 1; }
.nav-label { font-size: 0.62rem; }

.nav-badge {
  position: absolute;
  top: 4px;
  right: calc(50% - 18px);
  background: #e74c3c;
  color: white;
  font-size: 0.58rem;
  border-radius: 8px;
  padding: 1px 5px;
  min-width: 14px;
  text-align: center;
}

/* 页面过渡 */
.page-enter-active, .page-leave-active { transition: opacity 0.2s; }
.page-enter-from, .page-leave-to { opacity: 0; }
</style>
