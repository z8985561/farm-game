<template>
  <div class="farm-page">
    <!-- 新手引导 -->
    <TutorialGuide
      v-if="!store.tutorial.completed && showTutorial"
      :steps="tutorialSteps"
      :visible="showTutorial"
      @complete="handleTutorialComplete"
      @skip="handleTutorialSkip"
      @step-change="handleStepChange"
    />

    <!-- 顶部状态栏 -->
    <div class="top-bar">
      <div class="player-info">
        <span class="avatar">👨‍🌾</span>
        <div class="player-details">
          <div class="player-name">农场主 Lv.{{ player.level }}</div>
          <div class="exp-bar">
            <div class="exp-fill" :style="{ width: expProgress + '%' }"></div>
          </div>
        </div>
      </div>
      <div class="status-items">
        <div class="status-item">
          <span>{{ weatherEmoji }}</span>
          <span class="status-label">{{ weatherName }}</span>
        </div>
        <div class="status-item">
          <span>🌱</span>
          <span class="status-label">{{ seasonName }}·第{{ day }}天</span>
        </div>
      </div>
      <div class="coins-display">
        <span>💰</span>
        <span class="coins-num">{{ player.coins }}</span>
      </div>
    </div>

    <!-- 地块选择 -->
    <div class="plot-tabs">
      <button
        v-for="(plot, idx) in plots"
        :key="idx"
        class="plot-tab"
        :class="{ active: activePlot === idx, locked: !plot.unlocked }"
        @click="selectPlot(idx)"
      >
        {{ plot.unlocked ? plot.name : '🔒 解锁需500金币' }}
      </button>
    </div>

    <!-- 菜地网格 -->
    <div class="plot-area">
      <div
        v-if="!plots[activePlot].unlocked"
        class="plot-locked-overlay"
        @click="unlockPlot(activePlot)"
      >
        <div class="lock-content">
          <div style="font-size:3rem">🔒</div>
          <div>点击解锁（500金币）</div>
        </div>
      </div>

      <div class="crop-grid">
        <div
          v-for="(cell, cellIdx) in plots[activePlot].cells"
          :key="cellIdx"
          class="grid-cell"
          :class="getCellClass(cellIdx)"
          @click="handleCellClick(cellIdx)"
        >
          <template v-if="getCropAtCell(cellIdx)">
            <div class="crop-in-cell" :class="{ ready: getCropAtCell(cellIdx)!.isReady, sick: getCropAtCell(cellIdx)!.hp < 40 }">
              <div class="crop-emoji">{{ getCropEmoji(getCropAtCell(cellIdx)!) }}</div>
              <!-- 成熟时显示采集手 -->
              <button
                v-if="getCropAtCell(cellIdx)!.isReady"
                class="action-btn harvest-btn"
                @click.stop="handleHarvestClick(cellIdx)"
              >
                🖐️
              </button>
              <!-- 缺水时显示浇水按钮 -->
              <button
                v-else-if="isCropThirsty(getCropAtCell(cellIdx)!)"
                class="action-btn water-btn"
                @click.stop="handleWaterClick(cellIdx)"
              >
                💧
              </button>
              <!-- 缺肥时显示施肥按钮 -->
              <button
                v-else-if="isCropNeedFert(getCropAtCell(cellIdx)!)"
                class="action-btn fert-btn"
                @click.stop="handleFertClick(cellIdx)"
              >
                🧪
              </button>
              <div class="hp-bar">
                <div class="hp-fill" :style="{ width: getCropAtCell(cellIdx)!.hp + '%', background: hpColor(getCropAtCell(cellIdx)!.hp) }"></div>
              </div>
            </div>
          </template>
          <template v-else-if="isCellOccupied(cellIdx)">
            <!-- 被大作物占据的辅助格，不渲染 -->
          </template>
          <template v-else>
            <div class="empty-cell-hint">+</div>
          </template>
        </div>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="tool-bar">
      <button class="tool-btn" :class="{ active: activeTool === 'plant' }" @click="activeTool = 'plant'">
        <span>🌱</span><span>种植</span>
      </button>
      <button class="tool-btn" :class="{ active: activeTool === 'water' }" @click="activeTool = 'water'">
        <span>💧</span><span>浇水</span>
      </button>
      <button class="tool-btn" :class="{ active: activeTool === 'fertilize' }" @click="activeTool = 'fertilize'">
        <span>🧪</span><span>施肥</span>
      </button>
      <button class="tool-btn" :class="{ active: activeTool === 'harvest' }" @click="activeTool = 'harvest'">
        <span>🌾</span><span>收获</span>
      </button>
    </div>

    <!-- 种植弹窗：选择种子 -->
    <Transition name="slide-up">
      <div v-if="showSeedPicker" class="bottom-sheet" @click.self="showSeedPicker = false">
        <div class="sheet-content">
          <div class="sheet-header">
            <h3>选择种子</h3>
            <button @click="showSeedPicker = false">✕</button>
          </div>
          <div v-if="availableSeeds.length === 0" class="empty-hint">
            背包里没有种子了，去商店购买吧！
          </div>
          <div class="seed-list">
            <div
              v-for="item in availableSeeds"
              :key="item.id"
              class="seed-item"
              @click="selectSeed(item.cropTypeId!)"
            >
              <span class="seed-emoji">{{ getSeedEmoji(item.cropTypeId!) }}</span>
              <div class="seed-info">
                <div class="seed-name">{{ item.name }}</div>
                <div class="seed-meta">× {{ item.quantity }} | {{ getCropGridSize(item.cropTypeId!) }}格</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 收获动画 -->
    <TransitionGroup name="coin-fly">
      <div
        v-for="anim in coinAnims"
        :key="anim.id"
        class="coin-anim"
        :style="{ left: anim.x + 'px', top: anim.y + 'px' }"
      >
        +{{ anim.amount }}💰
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useGameStore } from '../stores/gameStore'
import { getCropById } from '../data/crops'
import type { PlantedCrop } from '../types/game'
import TutorialGuide, { type TutorialStep } from '../components/TutorialGuide.vue'

const store = useGameStore()
const player = computed(() => store.player)
const plots = computed(() => store.plots)
const plantedCrops = computed(() => store.plantedCrops)
const day = computed(() => store.day)
const expProgress = computed(() => store.expProgress)

const activePlot = ref(0)
const activeTool = ref<'plant' | 'water' | 'fertilize' | 'harvest'>('plant')
const showSeedPicker = ref(false)
const pendingCellIdx = ref<number | null>(null)
const coinAnims = ref<{ id: number; x: number; y: number; amount: number }[]>([])

// 新手引导相关
const showTutorial = ref(false)
const tutorialStep = ref(0)

// 新手引导步骤
const tutorialSteps: TutorialStep[] = [
  {
    title: '欢迎来到硬核农场！',
    description: '我是你的农场助手小艾，接下来让我带你熟悉农场的基本操作。',
    buttonText: '开始引导',
  },
  {
    title: '认识你的菜地',
    description: '这是你的第一块菜地，点击其中一个空白的格子可以种植作物。',
    targetSelector: '.grid-cell:nth-child(1)',
    highlightSelector: '.grid-cell:nth-child(1)',
    arrowDirection: 'bottom',
    buttonText: '明白了',
  },
  {
    title: '选择种植工具',
    description: '当前工具是「种植」模式，点击工具栏的第一个按钮可以切换不同工具。',
    targetSelector: '.tool-btn:nth-child(1)',
    highlightSelector: '.tool-btn:nth-child(1)',
    arrowDirection: 'bottom',
    buttonText: '好的',
  },
  {
    title: '种植第一颗作物',
    description: '点击一个空格子，然后选择胡萝卜种子进行种植。',
    targetSelector: '.grid-cell:nth-child(1)',
    highlightSelector: '.grid-cell:nth-child(1)',
    arrowDirection: 'bottom',
    action: () => {
      // 模拟点击第一个格子
      const firstCell = document.querySelector('.grid-cell:nth-child(1)') as HTMLElement
      if (firstCell) {
        firstCell.click()
      }
    },
    buttonText: '开始种植',
  },
  {
    title: '新手任务',
    description: '完成任务可以获得金币和经验，点击下方「任务」按钮查看。',
    targetSelector: '.nav-item:nth-child(3)',
    highlightSelector: '.nav-item:nth-child(3)',
    arrowDirection: 'top',
    buttonText: '完成引导',
  },
]

const weatherEmoji = computed(() => {
  const map: Record<string, string> = { sunny: '☀️', cloudy: '⛅', rainy: '🌧️', stormy: '⛈️' }
  return map[store.weather] || '☀️'
})
const weatherName = computed(() => {
  const map: Record<string, string> = { sunny: '晴天', cloudy: '多云', rainy: '下雨', stormy: '暴风雨' }
  return map[store.weather] || '晴天'
})
const seasonName = computed(() => {
  const map: Record<string, string> = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
  return map[store.season] || '春'
})

const availableSeeds = computed(() =>
  store.inventory.filter(i => i.type === 'seed' && i.quantity > 0)
)

function getCropAtCell(cellIdx: number): PlantedCrop | null {
  const cell = plots.value[activePlot.value].cells[cellIdx]
  if (!cell) return null
  const crop = plantedCrops.value.find(c => c.id === cell && c.plotIndex === activePlot.value && c.cellIndex === cellIdx)
  return crop || null
}

function isCellOccupied(cellIdx: number): boolean {
  const cell = plots.value[activePlot.value].cells[cellIdx]
  if (!cell) return false
  const crop = plantedCrops.value.find(c => c.id === cell && c.plotIndex === activePlot.value)
  return crop ? crop.cellIndex !== cellIdx : false
}

function getCellClass(cellIdx: number) {
  const crop = getCropAtCell(cellIdx)
  if (crop) {
    return ['has-crop', crop.isReady ? 'crop-ready' : '', crop.hp < 40 ? 'crop-sick' : '']
  }
  if (isCellOccupied(cellIdx)) return ['occupied-by-big']
  return ['empty-cell']
}

function getCropEmoji(crop: PlantedCrop): string {
  const cropType = getCropById(crop.cropTypeId)
  if (!cropType) return '🌱'
  return cropType.stages[crop.stage] || cropType.emoji
}

function getSeedEmoji(cropTypeId: string): string {
  return getCropById(cropTypeId)?.emoji || '🌱'
}

function getCropGridSize(cropTypeId: string): number {
  return getCropById(cropTypeId)?.gridSize || 1
}

function hpColor(hp: number): string {
  if (hp >= 70) return '#4caf50'
  if (hp >= 40) return '#ff9800'
  return '#f44336'
}

function selectPlot(idx: number) {
  activePlot.value = idx
}

function unlockPlot(idx: number) {
  if (player.value.coins >= 500) {
    store.state.player.coins -= 500
    store.state.plots[idx].unlocked = true
    store.saveGame()
  } else {
    alert('金币不足！')
  }
}

function handleHarvestClick(cellIdx: number) {
  const crop = getCropAtCell(cellIdx)
  if (!crop || !crop.isReady) return
  const earned = store.harvestCrop(crop.id)
  if (earned > 0) {
    spawnCoinAnim(cellIdx, earned)
  }
}

function handleWaterClick(cellIdx: number) {
  const crop = getCropAtCell(cellIdx)
  if (!crop) return
  store.waterCrop(crop.id)
}

function handleFertClick(cellIdx: number) {
  const crop = getCropAtCell(cellIdx)
  if (!crop) return
  const ok = store.fertilizeCrop(crop.id)
  if (!ok) alert('背包里没有肥料！去商店购买吧')
}

function isCropThirsty(crop: PlantedCrop): boolean {
  if (crop.isReady) return false
  const cropType = getCropById(crop.cropTypeId)
  if (!cropType) return false
  const waterIntervalMs = 60 * 1000 * (6 - cropType.waterNeeds) * 2
  return Date.now() - crop.wateredAt > waterIntervalMs
}

function isCropNeedFert(crop: PlantedCrop): boolean {
  if (crop.isReady) return false
  return crop.fertilizedAt === 0
}

function handleCellClick(cellIdx: number) {
  if (!plots.value[activePlot.value].unlocked) return

  // 种植模式：点击空地弹出种子选择
  if (activeTool.value === 'plant') {
    const occupied = plots.value[activePlot.value].cells[cellIdx]
    if (occupied) {
      // 点击有作物的格子，智能操作
      const crop = getCropAtCell(cellIdx)
      if (!crop) return
      smartAction(cellIdx, crop)
      return
    }
    pendingCellIdx.value = cellIdx
    showSeedPicker.value = true
    return
  }

  // 其他工具模式保持原有逻辑
  const crop = getCropAtCell(cellIdx)
  if (!crop) return

  smartAction(cellIdx, crop)
}

function smartAction(cellIdx: number, crop: PlantedCrop) {
  // 成熟 → 收获
  if (crop.isReady) {
    const earned = store.harvestCrop(crop.id)
    if (earned > 0) spawnCoinAnim(cellIdx, earned)
    return
  }
  // 缺水 → 浇水
  if (isCropThirsty(crop)) {
    store.waterCrop(crop.id)
    return
  }
  // 缺肥 → 施肥
  if (isCropNeedFert(crop)) {
    const ok = store.fertilizeCrop(crop.id)
    if (!ok) alert('背包里没有肥料！去商店购买吧')
    return
  }
}

function selectSeed(cropTypeId: string) {
  if (pendingCellIdx.value === null) return
  const ok = store.plantCrop(activePlot.value, pendingCellIdx.value, cropTypeId)
  if (!ok) alert('种植失败，请检查背包或格子空间')
  showSeedPicker.value = false
  pendingCellIdx.value = null
}

let animId = 0
function spawnCoinAnim(cellIdx: number, amount: number) {
  const col = cellIdx % 4
  const row = Math.floor(cellIdx / 4)
  const x = 40 + col * 80
  const y = 200 + row * 80
  const id = animId++
  coinAnims.value.push({ id, x, y, amount })
  setTimeout(() => {
    const idx = coinAnims.value.findIndex(a => a.id === id)
    if (idx >= 0) coinAnims.value.splice(idx, 1)
  }, 1000)
}

// ========== 新手引导函数 ==========
function handleTutorialComplete() {
  store.completeTutorial()
  showTutorial.value = false
  alert('🎉 新手引导完成！现在你可以自由探索农场了！')
}

function handleTutorialSkip() {
  store.skipTutorial()
  showTutorial.value = false
  alert('你可以随时在设置中重新打开新手引导。')
}

function handleStepChange(stepIndex: number) {
  store.state.tutorial.currentStep = stepIndex
  store.completeTutorialStep(stepIndex)
}

// 检查是否需要显示新手引导
function checkTutorialStatus() {
  const tutorial = store.tutorial
  
  // 如果已经完成，不显示
  if (tutorial.completed) {
    showTutorial.value = false
    return
  }
  
  // 如果从未显示过，或者距离上次显示超过5分钟，则显示
  const now = Date.now()
  if (tutorial.lastShownAt === 0 || now - tutorial.lastShownAt > 5 * 60 * 1000) {
    showTutorial.value = true
    store.state.tutorial.lastShownAt = now
    store.saveGame()
  } else {
    showTutorial.value = false
  }
}

// 监听种植成功，推进新手引导
watch(() => plantedCrops.value.length, (newVal, oldVal) => {
  if (!store.tutorial.completed && newVal > oldVal && tutorialStep.value === 3) {
    // 用户种植了第一颗作物，推进到下一步
    setTimeout(() => {
      tutorialStep.value = 4
    }, 1500)
  }
})

// 初始化时检查新手引导
onMounted(() => {
  setTimeout(() => {
    checkTutorialStatus()
  }, 1000)
})
</script>

<style scoped>
.farm-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: linear-gradient(180deg, #87ceeb 0%, #90ee90 40%, #5a8a3c 100%);
  position: relative;
  overflow: hidden;
}

.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: rgba(0,0,0,0.3);
  backdrop-filter: blur(4px);
  color: white;
  gap: 8px;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 8px;
}
.avatar { font-size: 1.8rem; }
.player-name { font-size: 0.75rem; font-weight: bold; }
.exp-bar {
  width: 60px;
  height: 4px;
  background: rgba(255,255,255,0.3);
  border-radius: 2px;
  overflow: hidden;
  margin-top: 2px;
}
.exp-fill {
  height: 100%;
  background: #FFD700;
  border-radius: 2px;
  transition: width 0.5s;
}

.status-items {
  display: flex;
  gap: 8px;
}
.status-item {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 0.7rem;
}
.status-label { opacity: 0.9; }

.coins-display {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255,215,0,0.2);
  padding: 4px 8px;
  border-radius: 12px;
  border: 1px solid rgba(255,215,0,0.4);
}
.coins-num {
  font-weight: bold;
  color: #FFD700;
  font-size: 0.9rem;
}

.plot-tabs {
  display: flex;
  gap: 8px;
  padding: 8px 12px;
  overflow-x: auto;
}
.plot-tab {
  padding: 4px 12px;
  border-radius: 12px;
  border: 2px solid rgba(255,255,255,0.4);
  background: rgba(255,255,255,0.2);
  color: white;
  font-size: 0.75rem;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s;
}
.plot-tab.active {
  background: rgba(255,255,255,0.5);
  border-color: white;
  font-weight: bold;
}
.plot-tab.locked {
  opacity: 0.7;
  border-style: dashed;
}

.plot-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
  position: relative;
}

.plot-locked-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  cursor: pointer;
  border-radius: 12px;
}
.lock-content {
  color: white;
  text-align: center;
  font-size: 1rem;
}

.crop-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  padding: 12px;
  background: rgba(101, 67, 33, 0.6);
  border-radius: 16px;
  border: 3px solid rgba(101, 67, 33, 0.8);
  width: 100%;
  max-width: 340px;
}

.grid-cell {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.1s;
  position: relative;
  min-height: 60px;
}
.grid-cell:active { transform: scale(0.95); }

.empty-cell {
  background: rgba(139, 90, 43, 0.6);
  border: 2px dashed rgba(180, 120, 60, 0.5);
}
.empty-cell-hint {
  color: rgba(255,255,255,0.4);
  font-size: 1.5rem;
  font-weight: bold;
}

.has-crop {
  background: rgba(80, 140, 60, 0.5);
  border: 2px solid rgba(100, 160, 80, 0.6);
}
.crop-ready {
  background: rgba(255, 200, 50, 0.4) !important;
  border-color: #FFD700 !important;
  animation: pulse 1s infinite;
}
.crop-sick {
  border-color: #f44336 !important;
}
.occupied-by-big {
  background: transparent;
  border: none;
  pointer-events: none;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255,215,0,0.4); }
  50% { box-shadow: 0 0 0 6px rgba(255,215,0,0); }
}

.crop-in-cell {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}
.crop-emoji { font-size: 2rem; line-height: 1; }

/* 操作按钮（采集/浇水/施肥） */
.action-btn {
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  cursor: pointer;
  z-index: 5;
  padding: 0;
  line-height: 1;
  animation: actionBounce 1.2s ease-in-out infinite;
}
.action-btn:active {
  transform: translateX(-50%) scale(0.85);
}

/* 采集手 - 金色 */
.harvest-btn {
  border: 2px solid #FFD700;
  background: linear-gradient(135deg, #fff8dc, #ffe066);
  box-shadow: 0 2px 8px rgba(255, 215, 0, 0.5);
}

/* 浇水 - 蓝色 */
.water-btn {
  border: 2px solid #42a5f5;
  background: linear-gradient(135deg, #e3f2fd, #bbdefb);
  box-shadow: 0 2px 8px rgba(66, 165, 245, 0.5);
  animation-name: waterShake;
}

/* 施肥 - 紫色 */
.fert-btn {
  border: 2px solid #ab47bc;
  background: linear-gradient(135deg, #f3e5f5, #e1bee7);
  box-shadow: 0 2px 8px rgba(171, 71, 188, 0.5);
}

@keyframes actionBounce {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50% { transform: translateX(-50%) translateY(-4px); }
}

@keyframes waterShake {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  25% { transform: translateX(-50%) translateY(-3px) rotate(-5deg); }
  75% { transform: translateX(-50%) translateY(-3px) rotate(5deg); }
}
.hp-bar {
  width: 80%;
  height: 3px;
  background: rgba(0,0,0,0.3);
  border-radius: 2px;
  overflow: hidden;
  position: absolute;
  bottom: 4px;
}
.hp-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.5s;
}

.tool-bar {
  display: flex;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(4px);
  padding: 8px 0;
}
.tool-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0;
  background: none;
  border: none;
  color: rgba(255,255,255,0.7);
  font-size: 0.65rem;
  cursor: pointer;
  transition: all 0.2s;
  border-top: 2px solid transparent;
}
.tool-btn span:first-child { font-size: 1.4rem; }
.tool-btn.active {
  color: white;
  border-top-color: #FFD700;
}

/* 底部弹窗 */
.bottom-sheet {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 100;
  display: flex;
  align-items: flex-end;
}
.sheet-content {
  width: 100%;
  background: #1a2a0a;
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
.sheet-header h3 { color: #adf060; margin: 0; }
.sheet-header button { background: none; border: none; color: #aaa; font-size: 1.2rem; cursor: pointer; }

.empty-hint {
  color: #aaa;
  text-align: center;
  padding: 20px;
  font-size: 0.9rem;
}

.seed-list { display: flex; flex-direction: column; gap: 8px; }
.seed-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: rgba(255,255,255,0.05);
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.2s;
}
.seed-item:active { background: rgba(255,255,255,0.1); }
.seed-emoji { font-size: 2rem; }
.seed-name { color: white; font-size: 0.95rem; font-weight: bold; }
.seed-meta { color: #aaa; font-size: 0.75rem; margin-top: 2px; }

/* 金币飞起动画 */
.coin-anim {
  position: fixed;
  z-index: 200;
  color: #FFD700;
  font-size: 1rem;
  font-weight: bold;
  text-shadow: 0 1px 3px rgba(0,0,0,0.5);
  pointer-events: none;
}
.coin-fly-enter-active { animation: coinFly 1s ease-out forwards; }
@keyframes coinFly {
  0% { transform: translateY(0) scale(1); opacity: 1; }
  100% { transform: translateY(-80px) scale(1.3); opacity: 0; }
}

/* 过渡动画 */
.slide-up-enter-active, .slide-up-leave-active { transition: opacity 0.3s; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; }
</style>
