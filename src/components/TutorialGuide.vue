<template>
  <div
    v-if="visible"
    class="tutorial-guide"
    :style="{
      '--arrow-x': `${arrowPosition.x}px`,
      '--arrow-y': `${arrowPosition.y}px`,
      '--arrow-rotation': `${arrowRotation}deg`,
    }"
  >
    <!-- 遮罩 -->
    <div class="tutorial-mask" :style="maskStyle"></div>

    <!-- 高亮区域 -->
    <div
      v-if="highlightTarget"
      class="tutorial-highlight"
      :style="highlightStyle"
    ></div>

    <!-- 箭头指示器 -->
    <div
      v-if="arrowTarget"
      class="tutorial-arrow"
      :style="arrowStyle"
    >
      <div class="arrow-head"></div>
      <div class="arrow-line"></div>
    </div>

    <!-- 引导面板 -->
    <div class="tutorial-panel" :style="panelStyle">
      <div class="tutorial-header">
        <span class="tutorial-step">步骤 {{ currentStepIndex + 1 }} / {{ totalSteps }}</span>
        <span class="tutorial-title">{{ currentStep.title }}</span>
      </div>
      <div class="tutorial-content">
        {{ currentStep.description }}
      </div>
      <div class="tutorial-actions">
        <button v-if="currentStepIndex > 0" @click="prevStep" class="tutorial-btn tutorial-btn-secondary">
          上一步
        </button>
        <button @click="nextStep" class="tutorial-btn tutorial-btn-primary">
          {{ currentStep.buttonText || (currentStepIndex < totalSteps - 1 ? '下一步' : '完成') }}
        </button>
        <button v-if="currentStepIndex === 0" @click="skipTutorial" class="tutorial-btn tutorial-btn-skip">
          跳过指引
        </button>
      </div>
      <div class="tutorial-progress">
        <div
          v-for="(step, idx) in steps"
          :key="idx"
          class="progress-dot"
          :class="{ 'active': idx === currentStepIndex, 'completed': idx < currentStepIndex }"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'

export interface TutorialStep {
  title: string
  description: string
  targetSelector?: string
  highlightSelector?: string
  arrowDirection?: 'top' | 'bottom' | 'left' | 'right'
  buttonText?: string
  action?: () => void
}

interface Props {
  steps: TutorialStep[]
  visible: boolean
  onComplete?: () => void
  onSkip?: () => void
}

const props = defineProps<Props>()
const emit = defineEmits<{
  complete: []
  skip: []
  stepChange: [index: number]
}>()

const currentStepIndex = ref(0)
const highlightTarget = ref<HTMLElement | null>(null)
const arrowTarget = ref<HTMLElement | null>(null)
const maskRects = ref<DOMRect[]>([])

const currentStep = computed(() => props.steps[currentStepIndex.value])
const totalSteps = computed(() => props.steps.length)

// 面板位置计算
const panelStyle = computed(() => {
  if (!highlightTarget.value) return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
  
  const rect = highlightTarget.value.getBoundingClientRect()
  const viewportHeight = window.innerHeight
  
  // 判断目标在屏幕上方还是下方
  const isTopHalf = rect.top < viewportHeight / 2
  const isLeftSide = rect.left < window.innerWidth / 2
  
  if (isTopHalf) {
    // 目标在上半屏，面板放在下方
    return {
      top: `${rect.bottom + 20}px`,
      left: '50%',
      transform: 'translateX(-50%)',
      maxWidth: '90vw',
    }
  } else {
    // 目标在下半屏，面板放在上方
    return {
      top: `${Math.max(20, rect.top - 150)}px`,
      left: '50%',
      transform: 'translateX(-50%)',
      maxWidth: '90vw',
    }
  }
})

// 高亮样式
const highlightStyle = computed(() => {
  if (!highlightTarget.value) return {}
  const rect = highlightTarget.value.getBoundingClientRect()
  return {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  }
})

// 箭头位置计算
const arrowPosition = computed(() => {
  if (!arrowTarget.value) return { x: 0, y: 0 }
  const rect = arrowTarget.value.getBoundingClientRect()
  const direction = currentStep.value.arrowDirection || 'bottom'
  
  switch (direction) {
    case 'top':
      return { x: rect.left + rect.width / 2, y: rect.top - 10 }
    case 'bottom':
      return { x: rect.left + rect.width / 2, y: rect.bottom + 10 }
    case 'left':
      return { x: rect.left - 10, y: rect.top + rect.height / 2 }
    case 'right':
      return { x: rect.right + 10, y: rect.top + rect.height / 2 }
    default:
      return { x: rect.left + rect.width / 2, y: rect.bottom + 10 }
  }
})

const arrowRotation = computed(() => {
  const direction = currentStep.value.arrowDirection || 'bottom'
  switch (direction) {
    case 'top': return 180
    case 'bottom': return 0
    case 'left': return 90
    case 'right': return -90
    default: return 0
  }
})

const arrowStyle = computed(() => ({
  left: `${arrowPosition.value.x}px`,
  top: `${arrowPosition.value.y}px`,
  transform: `rotate(${arrowRotation.value}deg)`,
}))

// 遮罩样式
const maskStyle = computed(() => {
  if (maskRects.value.length === 0) return {}
  
  // 创建 CSS clip-path 排除高亮区域
  const path = maskRects.value.map(rect => {
    const top = Math.max(0, rect.top - 5)
    const left = Math.max(0, rect.left - 5)
    const right = Math.min(window.innerWidth, rect.right + 5)
    const bottom = Math.min(window.innerHeight, rect.bottom + 5)
    
    return `polygon(${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px, ${left}px ${bottom}px)`
  }).join(', ')
  
  return {
    clipPath: `path("M0,0 H${window.innerWidth} V${window.innerHeight} H0 Z ${path}")`,
    WebkitClipPath: `path("M0,0 H${window.innerWidth} V${window.innerHeight} H0 Z ${path}")`,
  }
})

// 更新目标元素
function updateTargets() {
  if (!props.visible) return
  
  nextTick(() => {
    // 查找高亮目标
    if (currentStep.value.highlightSelector) {
      highlightTarget.value = document.querySelector(currentStep.value.highlightSelector)
    } else if (currentStep.value.targetSelector) {
      highlightTarget.value = document.querySelector(currentStep.value.targetSelector)
    } else {
      highlightTarget.value = null
    }
    
    // 查找箭头目标
    if (currentStep.value.targetSelector) {
      arrowTarget.value = document.querySelector(currentStep.value.targetSelector)
    } else {
      arrowTarget.value = null
    }
    
    // 更新遮罩区域（排除高亮区域）
    if (highlightTarget.value) {
      maskRects.value = [highlightTarget.value.getBoundingClientRect()]
    } else {
      maskRects.value = []
    }
  })
}

// 步骤控制
function nextStep() {
  // 执行当前步骤的 action（如果有）
  if (currentStep.value.action) {
    currentStep.value.action()
  }
  
  if (currentStepIndex.value < totalSteps.value - 1) {
    currentStepIndex.value++
    emit('stepChange', currentStepIndex.value)
    updateTargets()
  } else {
    completeTutorial()
  }
}

function prevStep() {
  if (currentStepIndex.value > 0) {
    currentStepIndex.value--
    emit('stepChange', currentStepIndex.value)
    updateTargets()
  }
}

function completeTutorial() {
  emit('complete')
}

function skipTutorial() {
  emit('skip')
}

// 监听步骤变化
watch(() => currentStepIndex.value, updateTargets)
watch(() => props.visible, (visible) => {
  if (visible) {
    nextTick(updateTargets)
  }
})

// 监听窗口变化
onMounted(() => {
  window.addEventListener('resize', updateTargets)
  window.addEventListener('scroll', updateTargets)
  if (props.visible) {
    nextTick(updateTargets)
  }
})
</script>

<style scoped>
.tutorial-guide {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9999;
  pointer-events: none;
}

.tutorial-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  pointer-events: auto;
}

.tutorial-highlight {
  position: absolute;
  border: 3px solid #4ade80;
  border-radius: 8px;
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 20px rgba(74, 222, 128, 0.6);
  z-index: 10000;
  pointer-events: none;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 20px rgba(74, 222, 128, 0.6);
  }
  50% {
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 30px rgba(74, 222, 128, 0.9);
  }
}

.tutorial-arrow {
  position: absolute;
  width: 100px;
  height: 100px;
  transform-origin: 0 0;
  z-index: 10001;
  pointer-events: none;
}

.arrow-head {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  border-left: 12px solid transparent;
  border-right: 12px solid transparent;
  border-bottom: 20px solid #3b82f6;
  transform: translate(-50%, -50%);
}

.arrow-line {
  position: absolute;
  top: 10px;
  left: 0;
  width: 2px;
  height: 80px;
  background-color: #3b82f6;
  transform: translateX(-50%);
}

.tutorial-panel {
  position: absolute;
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  z-index: 10002;
  pointer-events: auto;
  min-width: 300px;
  max-width: 500px;
}

.tutorial-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.tutorial-step {
  font-size: 14px;
  color: #6b7280;
  font-weight: 500;
}

.tutorial-title {
  font-size: 18px;
  font-weight: 700;
  color: #1f2937;
}

.tutorial-content {
  margin-bottom: 24px;
  color: #4b5563;
  line-height: 1.6;
}

.tutorial-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.tutorial-btn {
  padding: 10px 20px;
  border-radius: 8px;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  flex: 1;
}

.tutorial-btn-primary {
  background-color: #3b82f6;
  color: white;
}

.tutorial-btn-primary:hover {
  background-color: #2563eb;
}

.tutorial-btn-secondary {
  background-color: #e5e7eb;
  color: #374151;
}

.tutorial-btn-secondary:hover {
  background-color: #d1d5db;
}

.tutorial-btn-skip {
  background-color: transparent;
  color: #6b7280;
  border: 1px solid #d1d5db;
}

.tutorial-btn-skip:hover {
  background-color: #f3f4f6;
}

.tutorial-progress {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.progress-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #e5e7eb;
  transition: background-color 0.3s;
}

.progress-dot.active {
  background-color: #3b82f6;
  transform: scale(1.2);
}

.progress-dot.completed {
  background-color: #10b981;
}
</style>