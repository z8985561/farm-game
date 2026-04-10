<template>
  <div class="nursery-page">
    <div class="nursery-header">
      <h2>🧪 育苗实验室</h2>
      <div class="env-summary">
        <span>🌡️ {{ globalTemp }}°C</span>
        <span>💧 {{ globalHumidity }}%</span>
        <span>☀️ {{ globalLight }}%</span>
      </div>
    </div>

    <!-- 环境控制面板 -->
    <div class="env-panel">
      <div class="env-item">
        <label>🌡️ 温度</label>
        <input type="range" min="15" max="40" v-model.number="globalTemp" class="slider" />
        <span class="env-val" :class="tempClass">{{ globalTemp }}°C</span>
      </div>
      <div class="env-item">
        <label>💧 湿度</label>
        <input type="range" min="20" max="95" v-model.number="globalHumidity" class="slider" />
        <span class="env-val" :class="humidityClass">{{ globalHumidity }}%</span>
      </div>
      <div class="env-item">
        <label>☀️ 光照</label>
        <input type="range" min="10" max="100" v-model.number="globalLight" class="slider" />
        <span class="env-val" :class="lightClass">{{ globalLight }}%</span>
      </div>
    </div>

    <!-- 育苗杯网格 -->
    <div class="cups-grid">
      <div
        v-for="cup in nurseryCups"
        :key="cup.id"
        class="nursery-cup"
        :class="{ ready: cup.isReady, occupied: cup.cropTypeId && !cup.isReady }"
        @click="handleCupClick(cup)"
      >
        <template v-if="cup.cropTypeId">
          <div class="cup-emoji">
            {{ getCupEmoji(cup) }}
          </div>
          <div class="cup-name">{{ getCropName(cup.cropTypeId) }}</div>
          <div v-if="cup.isReady" class="cup-ready-badge">育成！</div>
          <div v-else class="cup-progress">
            <div class="cup-bar">
              <div class="cup-fill" :style="{ width: getCupProgress(cup) + '%' }"></div>
            </div>
            <div class="cup-pct">{{ getCupProgress(cup) }}%</div>
          </div>
        </template>
        <template v-else>
          <div class="cup-empty">
            <div style="font-size:2rem">🌱</div>
            <div style="font-size:0.7rem;color:#aaa;margin-top:4px">点击育苗</div>
          </div>
        </template>
      </div>
    </div>

    <!-- 选择种子弹窗 -->
    <Transition name="slide-up">
      <div v-if="showPicker" class="bottom-sheet" @click.self="showPicker = false">
        <div class="sheet-content">
          <div class="sheet-header">
            <h3>选择育苗作物</h3>
            <button @click="showPicker = false">✕</button>
          </div>
          <div v-if="nurserySeeds.length === 0" class="empty-hint">
            背包里没有需要育苗的种子，请去商店购买西瓜/草莓/南瓜种子
          </div>
          <div class="seed-list">
            <div
              v-for="item in nurserySeeds"
              :key="item.id"
              class="seed-item"
              @click="startNursery(item.cropTypeId!)"
            >
              <span class="seed-emoji">{{ getCropEmoji(item.cropTypeId!) }}</span>
              <div class="seed-info">
                <div class="seed-name">{{ item.name }}</div>
                <div class="seed-meta">× {{ item.quantity }} | 需要育苗</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Toast -->
    <Transition name="toast">
      <div v-if="toast" class="toast">{{ toast }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore'
import { getCropById } from '../data/crops'
import type { NurseryCup } from '../types/game'

const store = useGameStore()
const nurseryCups = computed(() => store.nurseryCups)

const globalTemp = ref(25)
const globalHumidity = ref(65)
const globalLight = ref(75)

const showPicker = ref(false)
const pendingCupId = ref<number | null>(null)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const tempClass = computed(() => {
  if (globalTemp.value >= 20 && globalTemp.value <= 32) return 'good'
  return 'warn'
})
const humidityClass = computed(() => {
  if (globalHumidity.value >= 50 && globalHumidity.value <= 80) return 'good'
  return 'warn'
})
const lightClass = computed(() => {
  if (globalLight.value >= 60) return 'good'
  return 'warn'
})

const nurserySeeds = computed(() =>
  store.inventory.filter(i => {
    if (i.type !== 'seed' || i.quantity <= 0) return false
    const crop = getCropById(i.cropTypeId || '')
    return crop?.needNursery
  })
)

function getCupEmoji(cup: NurseryCup): string {
  if (!cup.cropTypeId) return '🌱'
  const crop = getCropById(cup.cropTypeId)
  if (!crop) return '🌱'
  return crop.stages[Math.min(cup.stage, crop.stages.length - 1)] || crop.emoji
}

function getCropName(id: string): string {
  return getCropById(id)?.name || ''
}

function getCropEmoji(id: string): string {
  return getCropById(id)?.emoji || '🌱'
}

function getCupProgress(cup: NurseryCup): number {
  if (!cup.cropTypeId || !cup.startedAt) return 0
  const crop = getCropById(cup.cropTypeId)
  if (!crop) return 0
  const totalMs = crop.growthTime * 500
  const elapsed = Date.now() - cup.startedAt
  return Math.min(100, Math.floor((elapsed / totalMs) * 100))
}

function handleCupClick(cup: NurseryCup) {
  if (cup.isReady) {
    store.collectNursery(cup.id)
    showToast('🌿 收取种苗成功！已加入背包')
    return
  }
  if (cup.cropTypeId) {
    showToast('育苗中，请等待完成...')
    return
  }
  pendingCupId.value = cup.id
  showPicker.value = true
}

function startNursery(cropTypeId: string) {
  if (pendingCupId.value === null) return
  const ok = store.startNursery(pendingCupId.value, cropTypeId)
  showPicker.value = false
  pendingCupId.value = null
  if (ok) {
    showToast('🌱 开始育苗！')
  } else {
    showToast('❌ 背包中没有该种子')
  }
}

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2000)
}
</script>

<style scoped>
.nursery-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #0a1a25;
  color: white;
}

.nursery-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: rgba(255,255,255,0.04);
  border-bottom: 1px solid rgba(255,255,255,0.07);
}

.nursery-header h2 {
  margin: 0;
  font-size: 1.2rem;
  color: #70d0ff;
}

.env-summary {
  display: flex;
  gap: 8px;
  font-size: 0.75rem;
  color: #aaa;
}

.env-panel {
  padding: 12px 16px;
  background: rgba(0,100,150,0.15);
  border-bottom: 1px solid rgba(255,255,255,0.06);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.env-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.env-item label {
  font-size: 0.8rem;
  color: #aaa;
  width: 50px;
  flex-shrink: 0;
}

.slider {
  flex: 1;
  -webkit-appearance: none;
  height: 4px;
  background: rgba(255,255,255,0.15);
  border-radius: 2px;
  outline: none;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #70d0ff;
  cursor: pointer;
}

.env-val {
  font-size: 0.8rem;
  font-weight: bold;
  width: 45px;
  text-align: right;
}
.env-val.good { color: #4caf50; }
.env-val.warn { color: #ff9800; }

.cups-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 14px;
  overflow-y: auto;
}

.nursery-cup {
  background: rgba(255,255,255,0.05);
  border: 2px solid rgba(255,255,255,0.08);
  border-radius: 14px;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 100px;
}

.nursery-cup.occupied {
  background: rgba(0,100,150,0.2);
  border-color: rgba(100,200,255,0.25);
}

.nursery-cup.ready {
  background: rgba(80,200,80,0.15);
  border-color: #4caf50;
  animation: pulse-green 1.5s infinite;
}

@keyframes pulse-green {
  0%, 100% { box-shadow: 0 0 0 0 rgba(76,175,80,0.3); }
  50% { box-shadow: 0 0 0 6px rgba(76,175,80,0); }
}

.cup-emoji { font-size: 2rem; }
.cup-name { font-size: 0.7rem; color: #aaa; }

.cup-ready-badge {
  background: #4caf50;
  color: white;
  font-size: 0.65rem;
  padding: 2px 8px;
  border-radius: 8px;
  font-weight: bold;
}

.cup-progress {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.cup-bar {
  width: 80%;
  height: 4px;
  background: rgba(255,255,255,0.15);
  border-radius: 2px;
  overflow: hidden;
}
.cup-fill {
  height: 100%;
  background: #70d0ff;
  border-radius: 2px;
  transition: width 0.5s;
}
.cup-pct { font-size: 0.65rem; color: #888; }

.cup-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

/* 底部弹窗 */
.bottom-sheet {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.6);
  z-index: 100;
  display: flex;
  align-items: flex-end;
}
.sheet-content {
  width: 100%;
  background: #0f1f30;
  border-radius: 20px 20px 0 0;
  padding: 16px;
  max-height: 60vh;
  overflow-y: auto;
}
.sheet-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.sheet-header h3 { color: #70d0ff; margin: 0; }
.sheet-header button { background: none; border: none; color: #aaa; font-size: 1.2rem; cursor: pointer; }

.empty-hint { color: #888; text-align: center; padding: 20px; font-size: 0.85rem; }

.seed-list { display: flex; flex-direction: column; gap: 8px; }
.seed-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: rgba(255,255,255,0.05);
  border-radius: 10px;
  cursor: pointer;
}
.seed-emoji { font-size: 2rem; }
.seed-name { color: white; font-size: 0.95rem; font-weight: bold; }
.seed-meta { color: #aaa; font-size: 0.75rem; }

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
.slide-up-enter-active, .slide-up-leave-active { transition: opacity 0.3s; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; }
</style>
