<template>
  <div class="task-page">
    <div class="page-header">
      <h2>📋 任务中心</h2>
    </div>

    <!-- 标签切换 -->
    <div class="type-tabs">
      <button
        v-for="type in taskTypes"
        :key="type.id"
        class="type-tab"
        :class="{ active: activeType === type.id }"
        @click="activeType = type.id"
      >
        {{ type.emoji }} {{ type.name }}
        <span v-if="pendingCount(type.id)" class="badge">{{ pendingCount(type.id) }}</span>
      </button>
    </div>

    <!-- 任务列表 -->
    <div class="task-list">
      <div
        v-for="task in filteredTasks"
        :key="task.id"
        class="task-card"
        :class="{ completed: task.isClaimed, ready: task.isCompleted && !task.isClaimed }"
      >
        <div class="task-emoji">{{ task.emoji }}</div>
        <div class="task-info">
          <div class="task-title">{{ task.title }}</div>
          <div class="task-desc">{{ task.description }}</div>
          <div class="task-progress">
            <div class="progress-bar">
              <div
                class="progress-fill"
                :style="{ width: Math.min(100, (task.current / task.target) * 100) + '%' }"
              ></div>
            </div>
            <span class="progress-text">{{ task.current }}/{{ task.target }}</span>
          </div>
          <div class="task-reward">
            <span>💰 +{{ task.reward.coins }}</span>
            <span>✨ +{{ task.reward.exp }}经验</span>
          </div>
        </div>
        <div class="task-action">
          <button
            v-if="task.isCompleted && !task.isClaimed"
            class="claim-btn"
            @click="claimReward(task.id)"
          >
            领取
          </button>
          <div v-else-if="task.isClaimed" class="claimed-label">已领取</div>
          <div v-else class="todo-label">进行中</div>
        </div>
      </div>
    </div>

    <!-- 金币飞起 -->
    <TransitionGroup name="coin-fly">
      <div v-for="anim in coinAnims" :key="anim.id" class="coin-anim">
        +{{ anim.coins }}💰 +{{ anim.exp }}✨
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()
const tasks = computed(() => store.tasks)
const activeType = ref('daily')

const taskTypes = [
  { id: 'daily', name: '每日', emoji: '📅' },
  { id: 'achievement', name: '成就', emoji: '🏆' },
  { id: 'tutorial', name: '新手', emoji: '📖' },
  { id: 'seasonal', name: '季节', emoji: '🍂' },
]

const filteredTasks = computed(() =>
  tasks.value.filter(t => t.type === activeType.value)
)

function pendingCount(type: string): number {
  return tasks.value.filter(t => t.type === type && t.isCompleted && !t.isClaimed).length
}

const coinAnims = ref<{ id: number; coins: number; exp: number }[]>([])
let animId = 0

function claimReward(taskId: string) {
  const task = tasks.value.find(t => t.id === taskId)
  if (!task) return
  const ok = store.claimTaskReward(taskId)
  if (ok) {
    const id = animId++
    coinAnims.value.push({ id, coins: task.reward.coins, exp: task.reward.exp })
    setTimeout(() => {
      const idx = coinAnims.value.findIndex(a => a.id === id)
      if (idx >= 0) coinAnims.value.splice(idx, 1)
    }, 1500)
  }
}
</script>

<style scoped>
.task-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1a0f0a;
  color: white;
}

.page-header {
  padding: 14px 16px;
  background: rgba(255,255,255,0.04);
  border-bottom: 1px solid rgba(255,255,255,0.07);
}
.page-header h2 { margin: 0; font-size: 1.2rem; color: #ffcc66; }

.type-tabs {
  display: flex;
  padding: 8px 12px;
  gap: 6px;
  overflow-x: auto;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}

.type-tab {
  padding: 6px 12px;
  border-radius: 16px;
  border: 1px solid rgba(255,255,255,0.12);
  background: transparent;
  color: rgba(255,255,255,0.6);
  font-size: 0.78rem;
  cursor: pointer;
  white-space: nowrap;
  position: relative;
  transition: all 0.2s;
}
.type-tab.active {
  background: #5a3a0a;
  border-color: #ffcc66;
  color: #ffcc66;
}
.badge {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #e74c3c;
  color: white;
  font-size: 0.6rem;
  border-radius: 8px;
  padding: 1px 5px;
  min-width: 14px;
  text-align: center;
}

.task-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 14px;
  padding: 12px;
  transition: all 0.2s;
}
.task-card.ready {
  background: rgba(255,200,50,0.08);
  border-color: rgba(255,200,50,0.3);
}
.task-card.completed {
  opacity: 0.5;
}

.task-emoji { font-size: 2.2rem; flex-shrink: 0; }

.task-info { flex: 1; min-width: 0; }
.task-title { font-size: 0.9rem; font-weight: bold; color: #ffe0aa; }
.task-desc { font-size: 0.72rem; color: #888; margin-top: 2px; }

.task-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}
.progress-bar {
  flex: 1;
  height: 5px;
  background: rgba(255,255,255,0.1);
  border-radius: 3px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: #ffcc66;
  border-radius: 3px;
  transition: width 0.5s;
}
.progress-text { font-size: 0.7rem; color: #888; white-space: nowrap; }

.task-reward {
  display: flex;
  gap: 10px;
  margin-top: 5px;
  font-size: 0.72rem;
  color: #aaa;
}

.task-action { flex-shrink: 0; display: flex; align-items: center; }

.claim-btn {
  padding: 6px 14px;
  background: #d4a017;
  border: none;
  border-radius: 10px;
  color: white;
  font-size: 0.82rem;
  font-weight: bold;
  cursor: pointer;
  animation: pulse-gold 1.5s infinite;
}
@keyframes pulse-gold {
  0%, 100% { box-shadow: 0 0 0 0 rgba(212,160,23,0.4); }
  50% { box-shadow: 0 0 0 5px rgba(212,160,23,0); }
}

.claimed-label { font-size: 0.72rem; color: #555; }
.todo-label { font-size: 0.72rem; color: #666; }

.coin-anim {
  position: fixed;
  top: 40%;
  left: 50%;
  transform: translateX(-50%);
  color: #FFD700;
  font-size: 1.1rem;
  font-weight: bold;
  z-index: 200;
  pointer-events: none;
}
.coin-fly-enter-active { animation: floatUp 1.5s ease-out forwards; }
@keyframes floatUp {
  0% { opacity: 1; transform: translateX(-50%) translateY(0); }
  100% { opacity: 0; transform: translateX(-50%) translateY(-60px); }
}
</style>
