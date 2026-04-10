<template>
  <div class="settings-page">
    <h2 class="settings-title">⚙️ 游戏设置</h2>
    
    <div class="settings-section">
      <h3 class="section-title">🎮 游戏控制</h3>
      <div class="setting-item">
        <div class="setting-label">游戏音效</div>
        <div class="setting-control">
          <button class="toggle-btn" :class="{ active: soundEnabled }" @click="soundEnabled = !soundEnabled">
            {{ soundEnabled ? '开启' : '关闭' }}
          </button>
        </div>
      </div>
      <div class="setting-item">
        <div class="setting-label">作物生长动画</div>
        <div class="setting-control">
          <button class="toggle-btn" :class="{ active: growthAnimation }" @click="growthAnimation = !growthAnimation">
            {{ growthAnimation ? '开启' : '关闭' }}
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">📚 新手引导</h3>
      <div class="setting-item">
        <div class="setting-label">新手引导状态</div>
        <div class="setting-control">
          <div class="status-badge" :class="{ completed: store.tutorial.completed }">
            {{ store.tutorial.completed ? '已完成' : '未完成' }}
          </div>
        </div>
      </div>
      <div class="setting-item">
        <div class="setting-label">已完成的步骤</div>
        <div class="setting-control">
          <div class="steps-count">{{ store.tutorial.completedSteps.length }} / 8</div>
        </div>
      </div>
      <div class="setting-item">
        <div class="setting-actions">
          <button class="action-btn action-btn-primary" @click="resetTutorial" :disabled="!store.tutorial.completed">
            🔄 重置新手引导
          </button>
          <button class="action-btn action-btn-secondary" @click="openTutorialNow">
            🎓 立即重新打开引导
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">💾 游戏数据</h3>
      <div class="setting-item">
        <div class="setting-label">游戏存档</div>
        <div class="setting-control">
          <div class="save-info">
            <div>最后保存: {{ formatTime(store.state.lastSaveTime) }}</div>
            <div>游戏时长: {{ formatPlayTime() }}</div>
          </div>
        </div>
      </div>
      <div class="setting-item">
        <div class="setting-actions">
          <button class="action-btn action-btn-danger" @click="confirmResetGame">
            🗑️ 重置游戏（清除所有数据）
          </button>
        </div>
      </div>
    </div>

    <div class="settings-footer">
      <div class="version-info">硬核农场模拟器 v0.1.0</div>
      <div class="build-info">构建时间: {{ buildTime }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()

const soundEnabled = ref(true)
const growthAnimation = ref(true)
const buildTime = ref('')

function formatTime(timestamp: number): string {
  if (!timestamp) return '从未保存'
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

function formatPlayTime(): string {
  const harvests = store.player.totalHarvests
  if (harvests < 10) return '新手'
  if (harvests < 50) return '中级'
  if (harvests < 100) return '资深'
  return '大师'
}

function resetTutorial() {
  if (confirm('确定要重置新手引导吗？你已完成的所有引导步骤将被清除。')) {
    store.resetTutorial()
    alert('新手引导已重置，下次进入农场时将重新显示引导。')
  }
}

function openTutorialNow() {
  store.state.tutorial.completed = false
  store.state.tutorial.lastShownAt = 0
  store.saveGame()
  alert('新手引导已重新开启，请返回农场查看引导。')
}

function confirmResetGame() {
  if (confirm('⚠️ 警告：这将清除所有游戏数据（金币、等级、作物、任务等），不可恢复！\n\n确定要重置游戏吗？')) {
    if (confirm('最后一次确认：你真的要清除所有游戏数据吗？')) {
      store.resetGame()
      alert('游戏已重置，请重新开始你的农场生涯！')
    }
  }
}

onMounted(() => {
  buildTime.value = new Date().toLocaleString()
})
</script>

<style scoped>
.settings-page {
  padding: 20px;
  background: #1a1a2e;
  color: #e6e6e6;
  min-height: 100%;
}

.settings-title {
  margin: 0 0 24px;
  font-size: 1.5rem;
  color: #4ade80;
  text-align: center;
}

.settings-section {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.section-title {
  margin: 0 0 16px;
  font-size: 1.1rem;
  color: #60a5fa;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 8px;
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.setting-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.setting-label {
  font-size: 0.95rem;
  color: #cbd5e1;
}

.setting-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toggle-btn {
  padding: 6px 16px;
  border: 1px solid #4b5563;
  background: #374151;
  color: #d1d5db;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.2s;
  min-width: 70px;
}

.toggle-btn.active {
  background: #10b981;
  border-color: #10b981;
  color: white;
}

.status-badge {
  padding: 4px 12px;
  background: #374151;
  border-radius: 12px;
  font-size: 0.85rem;
  color: #d1d5db;
}

.status-badge.completed {
  background: #10b981;
  color: white;
}

.steps-count {
  font-size: 0.9rem;
  color: #fbbf24;
  font-weight: bold;
}

.setting-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  margin-top: 8px;
}

.action-btn {
  padding: 12px 16px;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn-primary {
  background: #3b82f6;
  color: white;
}

.action-btn-primary:hover:not(:disabled) {
  background: #2563eb;
}

.action-btn-secondary {
  background: #6b7280;
  color: white;
}

.action-btn-secondary:hover:not(:disabled) {
  background: #4b5563;
}

.action-btn-danger {
  background: #ef4444;
  color: white;
}

.action-btn-danger:hover:not(:disabled) {
  background: #dc2626;
}

.save-info {
  font-size: 0.85rem;
  color: #9ca3af;
  line-height: 1.4;
}

.settings-footer {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
  color: #9ca3af;
  font-size: 0.85rem;
}

.version-info {
  margin-bottom: 4px;
  color: #fbbf24;
}

.build-info {
  color: #6b7280;
}
</style>