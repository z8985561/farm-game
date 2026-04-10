import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { GameState, PlantedCrop, InventoryItem, NurseryCup, Task } from '../types/game'
import { getCropById } from '../data/crops'

const STORAGE_KEY = 'farm_game_save'

const DEFAULT_TASKS: Task[] = [
  {
    id: 'daily_harvest_3',
    type: 'daily',
    title: '今日大丰收',
    description: '今天收获3次作物',
    emoji: '🌾',
    target: 3,
    current: 0,
    reward: { coins: 50, exp: 30 },
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'daily_water_5',
    type: 'daily',
    title: '辛勤园丁',
    description: '今天浇水5次',
    emoji: '💧',
    target: 5,
    current: 0,
    reward: { coins: 30, exp: 20 },
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'daily_shop_100',
    type: 'daily',
    title: '购物达人',
    description: '今天消费满100金币',
    emoji: '🛒',
    target: 100,
    current: 0,
    reward: { coins: 60, exp: 40 },
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'achievement_harvest_50',
    type: 'achievement',
    title: '百亩良田',
    description: '累计收获50次作物',
    emoji: '🏆',
    target: 50,
    current: 0,
    reward: { coins: 500, exp: 300 },
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'achievement_coins_1000',
    type: 'achievement',
    title: '万贯家财',
    description: '累计赚取1000金币',
    emoji: '💰',
    target: 1000,
    current: 0,
    reward: { coins: 200, exp: 150 },
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'tutorial_first_plant',
    type: 'tutorial',
    title: '初次种植',
    description: '种下你的第一颗种子',
    emoji: '🌱',
    target: 1,
    current: 0,
    reward: { coins: 20, exp: 10 },
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'tutorial_first_harvest',
    type: 'tutorial',
    title: '初次收获',
    description: '收获你的第一个作物',
    emoji: '🎉',
    target: 1,
    current: 0,
    reward: { coins: 30, exp: 20 },
    isCompleted: false,
    isClaimed: false,
  },
]

function createDefaultState(): GameState {
  return {
    player: {
      coins: 1000, // 用户默认进入赠送1000金币
      exp: 0,
      level: 1,
      consecutiveSignIn: 0,
      lastSignInDate: '',
      totalHarvests: 0,
      totalCoinsEarned: 0,
    },
    plots: [
      {
        id: 0, name: '东菜园', unlocked: true,
        cells: new Array(12).fill(null),
        size: { rows: 3, cols: 4 },
      },
      {
        id: 1, name: '西菜园', unlocked: false,
        cells: new Array(12).fill(null),
        size: { rows: 3, cols: 4 },
      },
      {
        id: 2, name: '南菜园', unlocked: false,
        cells: new Array(12).fill(null),
        size: { rows: 3, cols: 4 },
      },
    ],
    plantedCrops: [],
    nurseryCups: Array.from({ length: 6 }, (_, i) => ({
      id: i,
      cropTypeId: null,
      startedAt: null,
      stage: 0,
      isReady: false,
      envTemp: 25,
      envHumidity: 60,
      envLight: 70,
    })),
    inventory: [
      { id: 'seed_carrot_init', type: 'seed', name: '胡萝卜种子', emoji: '🌰', quantity: 3, cropTypeId: 'carrot' },
      { id: 'seed_tomato_init', type: 'seed', name: '番茄种子', emoji: '🌰', quantity: 2, cropTypeId: 'tomato' },
    ],
    tasks: JSON.parse(JSON.stringify(DEFAULT_TASKS)),
    signInRecords: [],
    tutorial: {
      completed: false,
      currentStep: 0,
      completedSteps: [],
      lastShownAt: 0,
    },
    lastSaveTime: Date.now(),
    gameTime: 8 * 60, // 早上8点
    weather: 'sunny',
    season: 'spring',
    day: 1,
  }
}

export const useGameStore = defineStore('game', () => {
  const state = ref<GameState>(loadGame())

  function loadGame(): GameState {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) return JSON.parse(saved)
    } catch {}
    return createDefaultState()
  }

  function saveGame() {
    state.value.lastSaveTime = Date.now()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.value))
  }

  // ===== 计算属性 =====
  const player = computed(() => state.value.player)
  const plots = computed(() => state.value.plots)
  const plantedCrops = computed(() => state.value.plantedCrops)
  const nurseryCups = computed(() => state.value.nurseryCups)
  const inventory = computed(() => state.value.inventory)
  const tasks = computed(() => state.value.tasks)
  const tutorial = computed(() => state.value.tutorial)
  const weather = computed(() => state.value.weather)
  const season = computed(() => state.value.season)
  const day = computed(() => state.value.day)

  const levelExp = computed(() => {
    const lv = state.value.player.level
    return lv * lv * 100
  })

  const expProgress = computed(() => {
    return Math.min(100, (state.value.player.exp / levelExp.value) * 100)
  })

  // ===== 作物操作 =====
  function plantCrop(plotIndex: number, cellIndex: number, cropTypeId: string, fromNursery = false) {
    const crop = getCropById(cropTypeId)
    if (!crop) return false

    // 检查背包中是否有种子
    if (!fromNursery) {
      const seedItem = state.value.inventory.find(
        i => i.type === 'seed' && i.cropTypeId === cropTypeId
      )
      if (!seedItem || seedItem.quantity <= 0) return false
      seedItem.quantity--
      if (seedItem.quantity <= 0) {
        const idx = state.value.inventory.indexOf(seedItem)
        state.value.inventory.splice(idx, 1)
      }
    }

    // 标记格子占用
    const plot = state.value.plots[plotIndex]
    const cells = plot.cells as (string | null)[]

    const newCropId = `crop_${Date.now()}_${Math.random().toString(36).slice(2)}`

    // 占用格子
    const occupyCells: number[] = []
    if (crop.gridSize === 1) {
      occupyCells.push(cellIndex)
    } else if (crop.gridSize === 2) {
      occupyCells.push(cellIndex, cellIndex + 1)
    } else if (crop.gridSize === 4) {
      const col = cellIndex % 4
      const row = Math.floor(cellIndex / 4)
      occupyCells.push(cellIndex, cellIndex + 1, cellIndex + 4, cellIndex + 5)
    }

    for (const ci of occupyCells) {
      cells[ci] = newCropId
    }

    const newCrop: PlantedCrop = {
      id: newCropId,
      cropTypeId,
      plotIndex,
      cellIndex,
      plantedAt: Date.now(),
      wateredAt: Date.now(),
      fertilizedAt: 0,
      stage: 0,
      isReady: false,
      fromNursery,
      hp: 100,
    }

    state.value.plantedCrops.push(newCrop)

    // 更新任务进度
    updateTaskProgress('tutorial_first_plant', 1)
    updateTaskProgress('daily_plant', 1)

    saveGame()
    return true
  }

  function waterCrop(cropId: string) {
    const crop = state.value.plantedCrops.find(c => c.id === cropId)
    if (!crop) return
    crop.wateredAt = Date.now()
    crop.hp = Math.min(100, crop.hp + 10)

    updateTaskProgress('daily_water_5', 1)
    addExp(2)
    saveGame()
  }

  function harvestCrop(cropId: string): number {
    const cropInst = state.value.plantedCrops.find(c => c.id === cropId)
    if (!cropInst || !cropInst.isReady) return 0

    const cropType = getCropById(cropInst.cropTypeId)
    if (!cropType) return 0

    // 从地块清除格子占用
    const plot = state.value.plots[cropInst.plotIndex]
    const cells = plot.cells as (string | null)[]
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] === cropId) cells[i] = null
    }

    // 获得金币
    const earned = cropType.sellPrice
    state.value.player.coins += earned
    state.value.player.totalCoinsEarned += earned
    state.value.player.totalHarvests++

    // 加背包
    const existing = state.value.inventory.find(
      i => i.type === 'harvest' && i.cropTypeId === cropInst.cropTypeId
    )
    if (existing) {
      existing.quantity++
    } else {
      state.value.inventory.push({
        id: `harvest_${cropInst.cropTypeId}_${Date.now()}`,
        type: 'harvest',
        name: cropType.name,
        emoji: cropType.emoji,
        quantity: 1,
        cropTypeId: cropInst.cropTypeId,
      })
    }

    // 移除作物实例
    const idx = state.value.plantedCrops.indexOf(cropInst)
    state.value.plantedCrops.splice(idx, 1)

    // 更新任务
    updateTaskProgress('daily_harvest_3', 1)
    updateTaskProgress('tutorial_first_harvest', 1)
    updateTaskProgress('achievement_harvest_50', 1)
    updateTaskProgress('achievement_coins_1000', earned)
    addExp(10)

    saveGame()
    return earned
  }

  function fertilizeCrop(cropId: string) {
    const crop = state.value.plantedCrops.find(c => c.id === cropId)
    if (!crop) return false

    const fertItem = state.value.inventory.find(i => i.type === 'fertilizer')
    if (!fertItem || fertItem.quantity <= 0) return false

    fertItem.quantity--
    if (fertItem.quantity <= 0) {
      const idx = state.value.inventory.indexOf(fertItem)
      state.value.inventory.splice(idx, 1)
    }

    crop.fertilizedAt = Date.now()
    crop.hp = Math.min(100, crop.hp + 5)
    saveGame()
    return true
  }

  // ===== 作物生长更新 =====
  function updateCropGrowth() {
    const now = Date.now()
    for (const crop of state.value.plantedCrops) {
      const cropType = getCropById(crop.cropTypeId)
      if (!cropType || crop.isReady) continue

      const totalGrowthMs = cropType.growthTime * 1000

      // 施肥加速
      let elapsed = now - crop.plantedAt
      if (crop.fertilizedAt > crop.plantedAt) {
        const fertBonus = cropType.fertilizerBonus
        const fertElapsed = now - crop.fertilizedAt
        elapsed += fertElapsed * fertBonus
      }

      const progress = Math.min(1, elapsed / totalGrowthMs)
      const totalStages = cropType.stages.length - 1
      crop.stage = Math.floor(progress * totalStages)

      if (progress >= 1) {
        crop.isReady = true
        crop.stage = totalStages
      }

      // 缺水扣HP
      const waterIntervalMs = 60 * 1000 * (6 - cropType.waterNeeds) * 2
      if (now - crop.wateredAt > waterIntervalMs) {
        crop.hp = Math.max(0, crop.hp - 1)
      }
    }

    // 更新育苗杯
    for (const cup of state.value.nurseryCups) {
      if (!cup.cropTypeId || !cup.startedAt || cup.isReady) continue
      const crop = getCropById(cup.cropTypeId)
      if (!crop) continue
      const elapsed = Date.now() - cup.startedAt
      const totalMs = crop.growthTime * 500 // 育苗时间是正常一半
      const progress = Math.min(1, elapsed / totalMs)
      cup.stage = Math.floor(progress * (crop.stages.length - 1))
      if (progress >= 1) cup.isReady = true
    }
  }

  // ===== 商店操作 =====
  function buyItem(itemId: string, price: number, itemData: Partial<InventoryItem>) {
    if (state.value.player.coins < price) return false

    state.value.player.coins -= price

    // 更新任务消费
    updateTaskProgress('daily_shop_100', price)

    // 加入背包
    const existing = state.value.inventory.find(i => i.id === itemId || (i.cropTypeId === itemData.cropTypeId && i.type === itemData.type))
    if (existing) {
      existing.quantity++
    } else {
      state.value.inventory.push({
        id: `${itemId}_${Date.now()}`,
        type: itemData.type || 'seed',
        name: itemData.name || '',
        emoji: itemData.emoji || '📦',
        quantity: 1,
        cropTypeId: itemData.cropTypeId,
      })
    }

    saveGame()
    return true
  }

  // ===== 育苗操作 =====
  function startNursery(cupId: number, cropTypeId: string) {
    const cup = state.value.nurseryCups.find(c => c.id === cupId)
    if (!cup || cup.cropTypeId) return false

    const seedItem = state.value.inventory.find(i => i.type === 'seed' && i.cropTypeId === cropTypeId)
    if (!seedItem || seedItem.quantity <= 0) return false

    seedItem.quantity--
    if (seedItem.quantity <= 0) {
      const idx = state.value.inventory.indexOf(seedItem)
      state.value.inventory.splice(idx, 1)
    }

    cup.cropTypeId = cropTypeId
    cup.startedAt = Date.now()
    cup.stage = 0
    cup.isReady = false
    saveGame()
    return true
  }

  function collectNursery(cupId: number) {
    const cup = state.value.nurseryCups.find(c => c.id === cupId)
    if (!cup || !cup.isReady || !cup.cropTypeId) return false

    const cropType = getCropById(cup.cropTypeId)
    if (!cropType) return false

    // 加入背包作为种苗（特殊标记）
    const existing = state.value.inventory.find(i => i.type === 'seed' && i.cropTypeId === cup.cropTypeId)
    if (existing) {
      existing.quantity++
    } else {
      state.value.inventory.push({
        id: `nursery_${cup.cropTypeId}_${Date.now()}`,
        type: 'seed',
        name: `${cropType.name}种苗`,
        emoji: '🌿',
        quantity: 1,
        cropTypeId: cup.cropTypeId,
      })
    }

    // 重置育苗杯
    cup.cropTypeId = null
    cup.startedAt = null
    cup.stage = 0
    cup.isReady = false
    saveGame()
    return true
  }

  // ===== 任务操作 =====
  function updateTaskProgress(taskId: string, amount: number) {
    const task = state.value.tasks.find(t => t.id === taskId)
    if (!task || task.isCompleted) return
    task.current = Math.min(task.target, task.current + amount)
    if (task.current >= task.target) {
      task.isCompleted = true
    }
  }

  function claimTaskReward(taskId: string): boolean {
    const task = state.value.tasks.find(t => t.id === taskId)
    if (!task || !task.isCompleted || task.isClaimed) return false

    state.value.player.coins += task.reward.coins
    addExp(task.reward.exp)
    task.isClaimed = true
    saveGame()
    return true
  }

  // ===== 签到 =====
  function signIn(): boolean {
    const today = new Date().toISOString().split('T')[0]
    if (state.value.player.lastSignInDate === today) return false

    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    if (state.value.player.lastSignInDate === yesterday) {
      state.value.player.consecutiveSignIn++
    } else {
      state.value.player.consecutiveSignIn = 1
    }

    state.value.player.lastSignInDate = today
    const days = state.value.player.consecutiveSignIn
    const reward = { coins: 10 + days * 5, exp: 5 + days * 3 }

    state.value.player.coins += reward.coins
    addExp(reward.exp)
    state.value.signInRecords.push({ date: today, reward })
    saveGame()
    return true
  }

  function hasSignedInToday(): boolean {
    const today = new Date().toISOString().split('T')[0]
    return state.value.player.lastSignInDate === today
  }

  // ===== 辅助 =====
  function addExp(amount: number) {
    state.value.player.exp += amount
    const needed = state.value.player.level * state.value.player.level * 100
    if (state.value.player.exp >= needed) {
      state.value.player.exp -= needed
      state.value.player.level++
    }
  }

  function addCoins(amount: number) {
    state.value.player.coins += amount
  }

  // ===== 新手引导管理 =====
  function completeTutorialStep(stepId: number) {
    if (!state.value.tutorial.completedSteps.includes(stepId)) {
      state.value.tutorial.completedSteps.push(stepId)
      saveGame()
    }
  }

  function completeTutorial() {
    state.value.tutorial.completed = true
    state.value.tutorial.currentStep = 0
    state.value.tutorial.completedSteps = [0,1,2,3,4,5,6,7]
    saveGame()
  }

  function skipTutorial() {
    state.value.tutorial.completed = true
    state.value.tutorial.currentStep = 0
    state.value.tutorial.completedSteps = []
    saveGame()
  }

  function resetTutorial() {
    state.value.tutorial.completed = false
    state.value.tutorial.currentStep = 0
    state.value.tutorial.completedSteps = []
    state.value.tutorial.lastShownAt = 0
    saveGame()
  }

  function resetGame() {
    state.value = createDefaultState()
    saveGame()
  }

  return {
    state,
    player,
    plots,
    plantedCrops,
    nurseryCups,
    inventory,
    tasks,
    tutorial,
    weather,
    season,
    day,
    levelExp,
    expProgress,
    plantCrop,
    waterCrop,
    harvestCrop,
    fertilizeCrop,
    updateCropGrowth,
    buyItem,
    startNursery,
    collectNursery,
    claimTaskReward,
    signIn,
    hasSignedInToday,
    addExp,
    addCoins,
    saveGame,
    resetGame,
    completeTutorialStep,
    completeTutorial,
    skipTutorial,
    resetTutorial,
    updateTaskProgress,
  }
})
