<template>
  <div class="sign-page">
    <div class="page-header">
      <h2>🗓️ 每日签到</h2>
      <div class="streak-badge">
        <span>🔥</span>
        <span>连续 {{ player.consecutiveSignIn }} 天</span>
      </div>
    </div>

    <!-- 本周签到日历 -->
    <div class="week-calendar">
      <div
        v-for="(dayInfo, idx) in weekDays"
        :key="idx"
        class="day-cell"
        :class="{
          today: dayInfo.isToday,
          signed: dayInfo.isSigned,
          future: dayInfo.isFuture,
        }"
      >
        <div class="day-label">{{ dayInfo.label }}</div>
        <div class="day-reward">{{ dayInfo.reward }}</div>
        <div v-if="dayInfo.isSigned" class="check-mark">✓</div>
      </div>
    </div>

    <!-- 今日奖励预览 -->
    <div class="today-reward">
      <h3>今日签到奖励</h3>
      <div class="reward-items">
        <div class="reward-item">
          <span class="ri-emoji">💰</span>
          <span class="ri-value">+{{ todayCoins }}</span>
        </div>
        <div class="reward-item">
          <span class="ri-emoji">✨</span>
          <span class="ri-value">+{{ todayExp }} 经验</span>
        </div>
      </div>
    </div>

    <!-- 签到按钮 -->
    <div class="sign-action">
      <button
        class="sign-btn"
        :class="{ disabled: hasSigned }"
        @click="doSignIn"
        :disabled="hasSigned"
      >
        {{ hasSigned ? '✅ 今日已签到' : '📅 立即签到' }}
      </button>
    </div>

    <!-- 累计奖励说明 -->
    <div class="reward-table">
      <div class="rt-header">连续签到奖励说明</div>
      <div class="rt-row" v-for="r in rewardRules" :key="r.days">
        <span>第 {{ r.days }} 天</span>
        <span>💰 +{{ r.coins }} / ✨ +{{ r.exp }}</span>
        <span v-if="player.consecutiveSignIn >= r.days" class="rt-done">已达成</span>
        <span v-else class="rt-todo">待解锁</span>
      </div>
    </div>

    <!-- Toast -->
    <Transition name="toast">
      <div v-if="toast" class="toast">{{ toast }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()
const player = computed(() => store.player)
const hasSigned = computed(() => store.hasSignedInToday())

const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const rewardRules = [
  { days: 1, coins: 15, exp: 8 },
  { days: 2, coins: 20, exp: 11 },
  { days: 3, coins: 25, exp: 14 },
  { days: 5, coins: 35, exp: 20 },
  { days: 7, coins: 60, exp: 35 },
  { days: 14, coins: 120, exp: 70 },
  { days: 30, coins: 300, exp: 150 },
]

const todayCoins = computed(() => {
  const days = Math.min(player.value.consecutiveSignIn + (hasSigned.value ? 0 : 1), 30)
  return 10 + days * 5
})
const todayExp = computed(() => {
  const days = Math.min(player.value.consecutiveSignIn + (hasSigned.value ? 0 : 1), 30)
  return 5 + days * 3
})

// 生成本周日历
const weekDays = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const result = []

  for (let i = -3; i <= 3; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]
    const dayIdx = d.getDay()
    const labels = ['日', '一', '二', '三', '四', '五', '六']
    const dayNum = i - (-3) + 1

    const isSigned = store.state.signInRecords.some(r => r.date === dateStr)
    const isToday = i === 0

    result.push({
      label: labels[dayIdx],
      date: dateStr,
      isToday,
      isSigned,
      isFuture: i > 0,
      reward: `+${10 + dayNum * 5}🪙`,
    })
  }
  return result
})

function doSignIn() {
  if (hasSigned.value) return
  const ok = store.signIn()
  if (ok) {
    showToast(`🎉 签到成功！获得 ${todayCoins.value} 金币`)
  }
}

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2500)
}
</script>

<style scoped>
.sign-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1a1030;
  color: white;
  overflow-y: auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: rgba(255,255,255,0.04);
  border-bottom: 1px solid rgba(255,255,255,0.07);
}
.page-header h2 { margin: 0; font-size: 1.2rem; color: #cc99ff; }

.streak-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(255,100,50,0.2);
  border: 1px solid rgba(255,100,50,0.4);
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  color: #ff9977;
}

.week-calendar {
  display: flex;
  gap: 6px;
  padding: 14px 12px;
  justify-content: center;
  border-bottom: 1px solid rgba(255,255,255,0.07);
}

.day-cell {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  background: rgba(255,255,255,0.04);
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.08);
  position: relative;
  min-width: 0;
}

.day-cell.today {
  background: rgba(150,80,255,0.15);
  border-color: rgba(150,80,255,0.4);
}

.day-cell.signed {
  background: rgba(50,200,100,0.12);
  border-color: rgba(50,200,100,0.3);
}

.day-cell.future { opacity: 0.4; }

.day-label { font-size: 0.7rem; color: #aaa; }
.day-reward { font-size: 0.6rem; color: #cc99ff; }
.check-mark {
  position: absolute;
  top: 4px;
  right: 4px;
  color: #4caf50;
  font-size: 0.7rem;
  font-weight: bold;
}

.today-reward {
  padding: 16px;
  border-bottom: 1px solid rgba(255,255,255,0.07);
}
.today-reward h3 {
  margin: 0 0 12px;
  font-size: 0.9rem;
  color: #cc99ff;
}
.reward-items {
  display: flex;
  gap: 16px;
}
.reward-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.06);
  padding: 10px 16px;
  border-radius: 12px;
}
.ri-emoji { font-size: 1.5rem; }
.ri-value { font-size: 1rem; font-weight: bold; color: #FFD700; }

.sign-action {
  padding: 16px;
  border-bottom: 1px solid rgba(255,255,255,0.07);
}
.sign-btn {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #6030d0, #9060ff);
  border: none;
  border-radius: 14px;
  color: white;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
}
.sign-btn:active { transform: scale(0.98); }
.sign-btn.disabled {
  background: #333;
  color: #666;
  cursor: not-allowed;
}

.reward-table {
  padding: 16px;
}
.rt-header {
  font-size: 0.85rem;
  color: #cc99ff;
  margin-bottom: 10px;
  font-weight: bold;
}
.rt-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  font-size: 0.8rem;
  color: #bbb;
}
.rt-done { color: #4caf50; font-size: 0.72rem; }
.rt-todo { color: #555; font-size: 0.72rem; }

.toast {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.85);
  color: white;
  padding: 10px 20px;
  border-radius: 20px;
  font-size: 0.85rem;
  z-index: 200;
}
.toast-enter-active, .toast-leave-active { transition: all 0.3s; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(10px); }
</style>
