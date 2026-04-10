// ========== 游戏核心数据类型 ==========

/** 作物类型 */
export interface CropType {
  id: string
  name: string
  emoji: string
  growthTime: number  // 秒（游戏内时间）
  gridSize: 1 | 2 | 4 // 占用格数
  seedCost: number    // 购买种子价格
  sellPrice: number   // 收获卖出价格
  stages: string[]    // 各生长阶段 emoji
  needNursery: boolean // 是否需要育苗
  waterNeeds: number  // 需水量 1-5
  fertilizerBonus: number // 施肥加速比例
}

/** 作物实例（种在地里的） */
export interface PlantedCrop {
  id: string
  cropTypeId: string
  plotIndex: number   // 所在地块(0-2)
  cellIndex: number   // 起始格子索引
  plantedAt: number   // 种植时间戳(ms)
  wateredAt: number   // 最后浇水时间戳
  fertilizedAt: number // 施肥时间戳
  stage: number       // 当前阶段 0-N
  isReady: boolean    // 是否可收获
  fromNursery: boolean // 是否来自育苗
  hp: number          // 健康值 0-100
}

/** 地块 */
export interface Plot {
  id: number
  name: string
  unlocked: boolean
  cells: (string | null)[]  // cellId 或 null（空格）
  size: { rows: number; cols: number }
}

/** 育苗杯 */
export interface NurseryCup {
  id: number
  cropTypeId: string | null
  startedAt: number | null
  stage: number
  isReady: boolean
  envTemp: number     // 温度
  envHumidity: number // 湿度
  envLight: number    // 光照
}

/** 背包物品 */
export interface InventoryItem {
  id: string
  type: 'seed' | 'fertilizer' | 'pesticide' | 'tool' | 'harvest'
  name: string
  emoji: string
  quantity: number
  cropTypeId?: string  // 如果是种子/收获物
  meta?: Record<string, unknown>
}

/** 商品 */
export interface ShopItem {
  id: string
  name: string
  emoji: string
  category: 'seed' | 'fertilizer' | 'pesticide' | 'tool'
  price: number
  description: string
  cropTypeId?: string
  effect?: string
}

/** 任务 */
export interface Task {
  id: string
  type: 'daily' | 'achievement' | 'seasonal' | 'tutorial'
  title: string
  description: string
  emoji: string
  target: number
  current: number
  reward: { coins: number; exp: number; items?: InventoryItem[] }
  isCompleted: boolean
  isClaimed: boolean
  expiresAt?: number
}

/** 签到记录 */
export interface SignInRecord {
  date: string // YYYY-MM-DD
  reward: { coins: number; exp: number }
}

/** 玩家状态 */
export interface PlayerState {
  coins: number
  exp: number
  level: number
  consecutiveSignIn: number
  lastSignInDate: string
  totalHarvests: number
  totalCoinsEarned: number
}

/** 新手引导状态 */
export interface TutorialState {
  completed: boolean
  currentStep: number
  completedSteps: number[]
  lastShownAt: number
}

/** 全局游戏状态 */
export interface GameState {
  player: PlayerState
  plots: Plot[]
  plantedCrops: PlantedCrop[]
  nurseryCups: NurseryCup[]
  inventory: InventoryItem[]
  tasks: Task[]
  signInRecords: SignInRecord[]
  tutorial: TutorialState
  lastSaveTime: number
  gameTime: number  // 游戏内时间（分钟）
  weather: 'sunny' | 'cloudy' | 'rainy' | 'stormy'
  season: 'spring' | 'summer' | 'autumn' | 'winter'
  day: number
}
