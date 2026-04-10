<template>
  <div class="shop-page">
    <!-- 商店新手引导 -->
    <TutorialGuide
      v-if="!store.tutorial.completed && showShopTutorial"
      :steps="shopTutorialSteps"
      :visible="showShopTutorial"
      @complete="handleShopTutorialComplete"
      @skip="handleShopTutorialSkip"
    />

    <div class="shop-header">
      <h2 class="shop-title">🏪 农资商店</h2>
      <div class="coins-badge">💰 {{ player.coins }}</div>
    </div>

    <!-- 分类标签 -->
    <div class="category-tabs">
      <button
        v-for="cat in categories"
        :key="cat.id"
        class="cat-tab"
        :class="{ active: activeCategory === cat.id }"
        @click="activeCategory = cat.id"
      >
        {{ cat.emoji }} {{ cat.name }}
      </button>
    </div>

    <!-- 商品列表 -->
    <div class="items-list">
      <div
        v-for="item in filteredItems"
        :key="item.id"
        class="shop-item"
      >
        <div class="item-icon">{{ item.emoji }}</div>
        <div class="item-info">
          <div class="item-name">{{ item.name }}</div>
          <div class="item-desc">{{ item.description }}</div>
        </div>
        <div class="item-right">
          <div class="item-price">💰 {{ item.price }}</div>
          <button
            class="buy-btn"
            :class="{ disabled: player.coins < item.price }"
            @click="handleBuy(item)"
          >
            购买
          </button>
        </div>
      </div>
    </div>

    <!-- 购买成功提示 -->
    <Transition name="toast">
      <div v-if="toastMsg" class="toast">{{ toastMsg }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useGameStore } from '../stores/gameStore'
import { SHOP_ITEMS } from '../data/crops'
import type { ShopItem } from '../types/game'
import TutorialGuide, { type TutorialStep } from '../components/TutorialGuide.vue'

const store = useGameStore()
const player = computed(() => store.player)

const categories = [
  { id: 'seed', name: '种子', emoji: '🌰' },
  { id: 'fertilizer', name: '肥料', emoji: '🧪' },
  { id: 'pesticide', name: '农药', emoji: '🧴' },
  { id: 'tool', name: '农具', emoji: '🔧' },
]

const activeCategory = ref<string>('seed')
const toastMsg = ref('')

const filteredItems = computed(() =>
  SHOP_ITEMS.filter(i => i.category === activeCategory.value)
)

// 商店新手引导相关
const showShopTutorial = ref(false)
const shopTutorialSteps: TutorialStep[] = [
  {
    title: '农资商店',
    description: '这里可以购买种子、肥料、农药和农具，让你成为更专业的农场主。',
    buttonText: '继续',
  },
  {
    title: '商品分类',
    description: '点击不同的分类标签（种子/肥料/农药/农具）查看相应商品。',
    targetSelector: '.cat-tab:nth-child(1)',
    highlightSelector: '.cat-tab:nth-child(1)',
    arrowDirection: 'bottom',
    buttonText: '明白了',
  },
  {
    title: '购买商品',
    description: '点击「购买」按钮购买商品，注意你的金币余额哦！',
    targetSelector: '.shop-item:nth-child(1) .buy-btn',
    highlightSelector: '.shop-item:nth-child(1)',
    arrowDirection: 'bottom',
    buttonText: '开始购物',
  },
]

let toastTimer: ReturnType<typeof setTimeout> | null = null

function handleBuy(item: ShopItem) {
  if (player.value.coins < item.price) {
    showToast('💰 金币不足！')
    return
  }

  const ok = store.buyItem(item.id, item.price, {
    type: item.category === 'seed' ? 'seed' : item.category === 'fertilizer' ? 'fertilizer' : item.category === 'pesticide' ? 'pesticide' : 'tool',
    name: item.name,
    emoji: item.emoji,
    cropTypeId: item.cropTypeId,
  })

  if (ok) {
    showToast(`✅ 购买成功：${item.name}`)
  }
}

function showToast(msg: string) {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMsg.value = '' }, 2000)
}

// ========== 商店新手引导函数 ==========
function handleShopTutorialComplete() {
  store.completeTutorialStep(5)
  store.completeTutorialStep(6)
  store.completeTutorialStep(7)
  showShopTutorial.value = false
}

function handleShopTutorialSkip() {
  showShopTutorial.value = false
}

// 检查是否需要显示商店新手引导
function checkShopTutorialStatus() {
  const tutorial = store.tutorial
  
  // 如果已经完成农场新手引导，且从未在商店显示过引导
  if (tutorial.completedSteps.includes(4) && !tutorial.completedSteps.includes(5)) {
    showShopTutorial.value = true
  } else {
    showShopTutorial.value = false
  }
}

// 监听购买成功，推进新手引导
watch(() => store.player.coins, (newVal, oldVal) => {
  if (newVal < oldVal && showShopTutorial.value) {
    // 用户成功购买，可以关闭商店引导
    setTimeout(() => {
      handleShopTutorialComplete()
      showToast('🎉 购买成功！商店引导完成！')
    }, 1500)
  }
})

// 初始化时检查商店新手引导
onMounted(() => {
  setTimeout(() => {
    checkShopTutorialStatus()
  }, 1000)
})
</script>

<style scoped>
.shop-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #0f1f0a;
  color: white;
}

.shop-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: rgba(255,255,255,0.05);
  border-bottom: 1px solid rgba(255,255,255,0.08);
}

.shop-title {
  margin: 0;
  font-size: 1.2rem;
  color: #adf060;
}

.coins-badge {
  background: rgba(255,215,0,0.15);
  border: 1px solid rgba(255,215,0,0.4);
  padding: 4px 12px;
  border-radius: 12px;
  color: #FFD700;
  font-weight: bold;
  font-size: 0.9rem;
}

.category-tabs {
  display: flex;
  padding: 10px 12px;
  gap: 8px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  overflow-x: auto;
}

.cat-tab {
  padding: 6px 14px;
  border-radius: 20px;
  border: 1px solid rgba(255,255,255,0.15);
  background: transparent;
  color: rgba(255,255,255,0.6);
  font-size: 0.8rem;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.cat-tab.active {
  background: #3a7a1a;
  border-color: #5aaa2a;
  color: white;
}

.items-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.shop-item {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 12px;
  padding: 12px;
  transition: background 0.2s;
}

.shop-item:active { background: rgba(255,255,255,0.08); }

.item-icon { font-size: 2.2rem; flex-shrink: 0; }

.item-info {
  flex: 1;
  min-width: 0;
}
.item-name {
  font-size: 0.95rem;
  font-weight: bold;
  color: #e0f0c0;
}
.item-desc {
  font-size: 0.72rem;
  color: #888;
  margin-top: 3px;
  line-height: 1.4;
}

.item-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  flex-shrink: 0;
}
.item-price {
  color: #FFD700;
  font-size: 0.85rem;
  font-weight: bold;
}
.buy-btn {
  padding: 5px 14px;
  background: #3a7a1a;
  border: none;
  border-radius: 10px;
  color: white;
  font-size: 0.82rem;
  cursor: pointer;
  transition: background 0.2s;
}
.buy-btn:active { background: #4a9a2a; }
.buy-btn.disabled {
  background: #333;
  color: #666;
  cursor: not-allowed;
}

/* Toast */
.toast {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.8);
  color: white;
  padding: 10px 20px;
  border-radius: 20px;
  font-size: 0.85rem;
  z-index: 200;
  white-space: nowrap;
}
.toast-enter-active, .toast-leave-active { transition: all 0.3s; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(10px); }
</style>
