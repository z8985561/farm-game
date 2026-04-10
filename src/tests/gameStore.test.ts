/**
 * 硬核农场模拟器 - GameStore 单元测试
 * 测试框架: Vitest + @pinia/testing + happy-dom
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useGameStore } from '../stores/gameStore'

// ──────────────────────────────────────────
// 辅助：模拟 localStorage（happy-dom 已内置，
// 这里额外做一次清空确保每个测试相互隔离）
// ──────────────────────────────────────────
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

// ══════════════════════════════════════════
// 1. 初始化状态
// ══════════════════════════════════════════
describe('初始化状态', () => {
  it('玩家初始金币应为 1000', () => {
    const store = useGameStore()
    expect(store.player.coins).toBe(1000)
  })

  it('玩家初始等级应为 1', () => {
    const store = useGameStore()
    expect(store.player.level).toBe(1)
  })

  it('初始背包应有胡萝卜种子 3 个和番茄种子 2 个', () => {
    const store = useGameStore()
    const carrotSeed = store.inventory.find(i => i.cropTypeId === 'carrot' && i.type === 'seed')
    const tomatoSeed = store.inventory.find(i => i.cropTypeId === 'tomato' && i.type === 'seed')
    expect(carrotSeed?.quantity).toBe(3)
    expect(tomatoSeed?.quantity).toBe(2)
  })

  it('初始地块应有3块，第一块已解锁，其余未解锁', () => {
    const store = useGameStore()
    expect(store.plots).toHaveLength(3)
    expect(store.plots[0].unlocked).toBe(true)
    expect(store.plots[1].unlocked).toBe(false)
    expect(store.plots[2].unlocked).toBe(false)
  })

  it('初始任务列表应不为空', () => {
    const store = useGameStore()
    expect(store.tasks.length).toBeGreaterThan(0)
  })
})

// ══════════════════════════════════════════
// 2. 种植系统
// ══════════════════════════════════════════
describe('种植系统', () => {
  it('种植成功：背包有种子时可种植', () => {
    const store = useGameStore()
    const result = store.plantCrop(0, 0, 'carrot')
    expect(result).toBe(true)
  })

  it('种植后背包种子数量减少 1', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const carrotSeed = store.inventory.find(i => i.cropTypeId === 'carrot' && i.type === 'seed')
    expect(carrotSeed?.quantity).toBe(2)
  })

  it('种植后 plantedCrops 新增记录', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    expect(store.plantedCrops).toHaveLength(1)
    expect(store.plantedCrops[0].cropTypeId).toBe('carrot')
  })

  it('种植后地块对应格子被占用', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    expect(store.plots[0].cells[0]).not.toBeNull()
  })

  it('背包种子不足时种植失败', () => {
    const store = useGameStore()
    // 先把种子全部用完
    store.plantCrop(0, 0, 'carrot')
    store.plantCrop(0, 1, 'carrot')
    store.plantCrop(0, 2, 'carrot')
    // 第4次应失败
    const result = store.plantCrop(0, 3, 'carrot')
    expect(result).toBe(false)
  })

  it('背包种子耗尽时从背包移除该条目', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    store.plantCrop(0, 1, 'carrot')
    store.plantCrop(0, 2, 'carrot')
    const carrotSeed = store.inventory.find(i => i.cropTypeId === 'carrot' && i.type === 'seed')
    expect(carrotSeed).toBeUndefined()
  })

  it('种植玉米（gridSize=2）应占用两个格子', () => {
    const store = useGameStore()
    // 先买玉米种子
    store.buyItem('seed_corn', 20, { type: 'seed', name: '玉米种子', emoji: '🌰', cropTypeId: 'corn' })
    store.plantCrop(0, 0, 'corn')
    const cells = store.plots[0].cells
    expect(cells[0]).not.toBeNull()
    expect(cells[1]).not.toBeNull()
  })

  it('新手任务"初次种植"进度在首次种植后应推进', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const task = store.tasks.find(t => t.id === 'tutorial_first_plant')
    expect(task?.current).toBe(1)
  })
})

// ══════════════════════════════════════════
// 3. 浇水系统
// ══════════════════════════════════════════
describe('浇水系统', () => {
  it('浇水后 wateredAt 时间戳更新', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    const before = crop.wateredAt
    // 稍微等一下再浇水让时间戳不同
    vi.setSystemTime(Date.now() + 1000)
    store.waterCrop(crop.id)
    expect(crop.wateredAt).toBeGreaterThan(before)
    vi.useRealTimers()
  })

  it('浇水后 HP 上限为 100', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    crop.hp = 95
    store.waterCrop(crop.id)
    expect(crop.hp).toBe(100) // 95 + 10 上限 100
  })

  it('浇水后每日任务"辛勤园丁"进度推进', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    store.waterCrop(store.plantedCrops[0].id)
    const task = store.tasks.find(t => t.id === 'daily_water_5')
    expect(task?.current).toBe(1)
  })
})

// ══════════════════════════════════════════
// 4. 施肥系统
// ══════════════════════════════════════════
describe('施肥系统', () => {
  it('背包有肥料时施肥成功', () => {
    const store = useGameStore()
    // 购买肥料
    store.buyItem('fertilizer_basic', 20, { type: 'fertilizer', name: '基础肥料', emoji: '🧪' })
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    const result = store.fertilizeCrop(crop.id)
    expect(result).toBe(true)
  })

  it('施肥后 fertilizedAt 被记录', () => {
    const store = useGameStore()
    store.buyItem('fertilizer_basic', 20, { type: 'fertilizer', name: '基础肥料', emoji: '🧪' })
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    store.fertilizeCrop(crop.id)
    expect(crop.fertilizedAt).toBeGreaterThan(0)
  })

  it('无肥料时施肥失败', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const result = store.fertilizeCrop(store.plantedCrops[0].id)
    expect(result).toBe(false)
  })
})

// ══════════════════════════════════════════
// 5. 收获系统
// ══════════════════════════════════════════
describe('收获系统', () => {
  it('作物未成熟时无法收获，返回 0', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    expect(crop.isReady).toBe(false)
    const earned = store.harvestCrop(crop.id)
    expect(earned).toBe(0)
  })

  it('作物成熟后收获获得金币', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    // 手动置为成熟
    crop.isReady = true
    const coinsBefore = store.player.coins
    const earned = store.harvestCrop(crop.id)
    expect(earned).toBe(25) // carrot sellPrice
    expect(store.player.coins).toBe(coinsBefore + 25)
  })

  it('收获后 plantedCrops 移除该作物', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    crop.isReady = true
    store.harvestCrop(crop.id)
    expect(store.plantedCrops).toHaveLength(0)
  })

  it('收获后地块格子被清空', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    crop.isReady = true
    store.harvestCrop(crop.id)
    expect(store.plots[0].cells[0]).toBeNull()
  })

  it('收获后背包增加收获物品', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    crop.isReady = true
    store.harvestCrop(crop.id)
    const harvested = store.inventory.find(i => i.type === 'harvest' && i.cropTypeId === 'carrot')
    expect(harvested).toBeDefined()
    expect(harvested?.quantity).toBe(1)
  })

  it('收获后 totalHarvests 计数增加', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    crop.isReady = true
    store.harvestCrop(crop.id)
    expect(store.player.totalHarvests).toBe(1)
  })

  it('新手任务"初次收获"进度在首次收获后完成', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    const crop = store.plantedCrops[0]
    crop.isReady = true
    store.harvestCrop(crop.id)
    const task = store.tasks.find(t => t.id === 'tutorial_first_harvest')
    expect(task?.isCompleted).toBe(true)
  })
})

// ══════════════════════════════════════════
// 6. 商店系统
// ══════════════════════════════════════════
describe('商店系统', () => {
  it('金币足够时购买成功', () => {
    const store = useGameStore()
    const result = store.buyItem('seed_tomato', 15, {
      type: 'seed', name: '番茄种子', emoji: '🌰', cropTypeId: 'tomato'
    })
    expect(result).toBe(true)
  })

  it('购买后扣除对应金币', () => {
    const store = useGameStore()
    const coinsBefore = store.player.coins
    store.buyItem('seed_tomato', 15, { type: 'seed', name: '番茄种子', emoji: '🌰', cropTypeId: 'tomato' })
    expect(store.player.coins).toBe(coinsBefore - 15)
  })

  it('购买后背包中对应种子数量+1', () => {
    const store = useGameStore()
    const before = store.inventory.find(i => i.cropTypeId === 'tomato' && i.type === 'seed')?.quantity ?? 0
    store.buyItem('seed_tomato', 15, { type: 'seed', name: '番茄种子', emoji: '🌰', cropTypeId: 'tomato' })
    const after = store.inventory.find(i => i.cropTypeId === 'tomato' && i.type === 'seed')?.quantity ?? 0
    expect(after).toBe(before + 1)
  })

  it('金币不足时购买失败', () => {
    const store = useGameStore()
    store.state.player.coins = 5
    const result = store.buyItem('tool_greenhouse', 500, { type: 'tool', name: '迷你温室', emoji: '🏠' })
    expect(result).toBe(false)
  })

  it('购买后每日任务"购物达人"消费进度正确累计', () => {
    const store = useGameStore()
    store.buyItem('seed_carrot', 10, { type: 'seed', name: '胡萝卜种子', emoji: '🌰', cropTypeId: 'carrot' })
    const task = store.tasks.find(t => t.id === 'daily_shop_100')
    expect(task?.current).toBe(10)
  })
})

// ══════════════════════════════════════════
// 7. 任务系统
// ══════════════════════════════════════════
describe('任务系统', () => {
  it('updateTaskProgress 累加进度', () => {
    const store = useGameStore()
    store.updateTaskProgress('daily_water_5', 3)
    const task = store.tasks.find(t => t.id === 'daily_water_5')
    expect(task?.current).toBe(3)
  })

  it('进度达到目标时 isCompleted 变为 true', () => {
    const store = useGameStore()
    store.updateTaskProgress('tutorial_first_plant', 1)
    const task = store.tasks.find(t => t.id === 'tutorial_first_plant')
    expect(task?.isCompleted).toBe(true)
  })

  it('进度不能超过 target', () => {
    const store = useGameStore()
    store.updateTaskProgress('tutorial_first_plant', 999)
    const task = store.tasks.find(t => t.id === 'tutorial_first_plant')
    expect(task?.current).toBe(task?.target)
  })

  it('任务完成后可领取奖励', () => {
    const store = useGameStore()
    store.updateTaskProgress('tutorial_first_plant', 1)
    const coinsBefore = store.player.coins
    const task = store.tasks.find(t => t.id === 'tutorial_first_plant')!
    const result = store.claimTaskReward('tutorial_first_plant')
    expect(result).toBe(true)
    expect(store.player.coins).toBe(coinsBefore + task.reward.coins)
  })

  it('未完成任务不能领取奖励', () => {
    const store = useGameStore()
    const result = store.claimTaskReward('daily_harvest_3')
    expect(result).toBe(false)
  })

  it('奖励不能重复领取', () => {
    const store = useGameStore()
    store.updateTaskProgress('tutorial_first_plant', 1)
    store.claimTaskReward('tutorial_first_plant')
    const coinsBefore = store.player.coins
    store.claimTaskReward('tutorial_first_plant') // 再次领取
    expect(store.player.coins).toBe(coinsBefore) // 金币不变
  })
})

// ══════════════════════════════════════════
// 8. 每日签到
// ══════════════════════════════════════════
describe('每日签到', () => {
  it('首次签到成功，返回 true', () => {
    const store = useGameStore()
    const result = store.signIn()
    expect(result).toBe(true)
  })

  it('签到后 lastSignInDate 更新为今天', () => {
    const store = useGameStore()
    store.signIn()
    const today = new Date().toISOString().split('T')[0]
    expect(store.player.lastSignInDate).toBe(today)
  })

  it('签到后获得金币', () => {
    const store = useGameStore()
    const coinsBefore = store.player.coins
    store.signIn()
    expect(store.player.coins).toBeGreaterThan(coinsBefore)
  })

  it('同一天不能重复签到', () => {
    const store = useGameStore()
    store.signIn()
    const result2 = store.signIn()
    expect(result2).toBe(false)
  })

  it('hasSignedInToday 在签到后返回 true', () => {
    const store = useGameStore()
    store.signIn()
    expect(store.hasSignedInToday()).toBe(true)
  })

  it('未签到时 hasSignedInToday 返回 false', () => {
    const store = useGameStore()
    expect(store.hasSignedInToday()).toBe(false)
  })

  it('连续签到时 consecutiveSignIn 递增', () => {
    const store = useGameStore()
    const today = new Date()
    const yesterday = new Date(today.getTime() - 86400000).toISOString().split('T')[0]
    store.state.player.lastSignInDate = yesterday
    store.state.player.consecutiveSignIn = 1
    store.signIn()
    expect(store.player.consecutiveSignIn).toBe(2)
  })

  it('断签后 consecutiveSignIn 重置为 1', () => {
    const store = useGameStore()
    store.state.player.lastSignInDate = '2000-01-01' // 很久以前
    store.state.player.consecutiveSignIn = 10
    store.signIn()
    expect(store.player.consecutiveSignIn).toBe(1)
  })
})

// ══════════════════════════════════════════
// 9. 升级系统
// ══════════════════════════════════════════
describe('升级系统', () => {
  it('addExp 增加经验值', () => {
    const store = useGameStore()
    store.addExp(50)
    expect(store.player.exp).toBe(50)
  })

  it('经验值达到阈值后升级', () => {
    const store = useGameStore()
    // 等级1需要 1*1*100 = 100 经验
    store.addExp(100)
    expect(store.player.level).toBe(2)
    expect(store.player.exp).toBe(0) // 升级后经验归零
  })

  it('升级后经验阈值提高（等级2需要 400 经验）', () => {
    const store = useGameStore()
    store.addExp(100) // 升到 2 级
    expect(store.levelExp).toBe(400) // 2*2*100
  })

  it('expProgress 计算正确', () => {
    const store = useGameStore()
    store.addExp(50)
    expect(store.expProgress).toBe(50) // 50/100 * 100 = 50%
  })
})

// ══════════════════════════════════════════
// 10. 育苗系统
// ══════════════════════════════════════════
describe('育苗系统', () => {
  it('有种子时启动育苗成功', () => {
    const store = useGameStore()
    const result = store.startNursery(0, 'carrot')
    expect(result).toBe(true)
  })

  it('启动育苗后背包种子减少 1', () => {
    const store = useGameStore()
    const before = store.inventory.find(i => i.cropTypeId === 'carrot' && i.type === 'seed')?.quantity ?? 0
    store.startNursery(0, 'carrot')
    const after = store.inventory.find(i => i.cropTypeId === 'carrot' && i.type === 'seed')?.quantity ?? before
    expect(after).toBe(before - 1)
  })

  it('育苗杯已在使用时无法重复启动', () => {
    const store = useGameStore()
    store.startNursery(0, 'carrot')
    const result = store.startNursery(0, 'tomato')
    expect(result).toBe(false)
  })

  it('育苗完成后可收取种苗进背包', () => {
    const store = useGameStore()
    store.startNursery(0, 'carrot')
    // 手动置为完成
    store.nurseryCups[0].isReady = true
    const result = store.collectNursery(0)
    expect(result).toBe(true)
    const seedling = store.inventory.find(i => i.type === 'seed' && i.cropTypeId === 'carrot')
    expect(seedling).toBeDefined()
  })

  it('收取后育苗杯重置为空', () => {
    const store = useGameStore()
    store.startNursery(0, 'carrot')
    store.nurseryCups[0].isReady = true
    store.collectNursery(0)
    expect(store.nurseryCups[0].cropTypeId).toBeNull()
    expect(store.nurseryCups[0].isReady).toBe(false)
  })
})

// ══════════════════════════════════════════
// 11. 游戏重置
// ══════════════════════════════════════════
describe('游戏重置', () => {
  it('resetGame 后金币恢复为 200', () => {
    const store = useGameStore()
    store.addCoins(9999)
    store.resetGame()
    expect(store.player.coins).toBe(1000)
  })

  it('resetGame 后 plantedCrops 清空', () => {
    const store = useGameStore()
    store.plantCrop(0, 0, 'carrot')
    store.resetGame()
    expect(store.plantedCrops).toHaveLength(0)
  })
})
