<template>
  <div class="intro-page" :class="{ 'fade-out': isFadingOut }">
    <!-- 背景图片层 -->
    <div class="bg-layer" :class="{ 'bg-zoom': bgZoomed }"></div>

    <!-- 深色遮罩 -->
    <div class="overlay"></div>

    <!-- 主内容 -->
    <div class="content">
      <!-- 系统标题 -->
      <h1 class="title" :class="{ 'title-visible': titleVisible }">
        <span class="title-line1">养老服务设施</span>
        <span class="title-line2">空间分析平台</span>
      </h1>

      <!-- 副标题打字机效果 -->
      <div class="subtitle-wrap" :class="{ 'subtitle-visible': subtitleVisible }">
        <p class="subtitle">
          {{ displayedSubtitle
          }}<span class="cursor" :class="{ 'cursor-blink': cursorBlink }">|</span>
        </p>
      </div>

      <!-- 描述文字 -->
      <div class="desc-wrap" :class="{ 'desc-visible': descVisible }">
        <p class="desc">
          {{ displayedDesc }}<span v-if="descTyping" class="cursor cursor-blink">|</span>
        </p>
      </div>
    </div>

    <!-- 跳过按钮 -->
    <button class="skip-btn" :class="{ 'skip-visible': skipVisible }" @click="enterDashboard">
      进入工作台
      <svg class="skip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M5 12h14M12 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// 状态控制
const bgZoomed = ref(false)
const titleVisible = ref(false)
const subtitleVisible = ref(false)
const descVisible = ref(false)
const skipVisible = ref(false)
const isFadingOut = ref(false)

// 打字机内容
const subtitleFull = '以数据驱动决策，优化养老资源空间配置'
const descFull =
  '整合机构养老与社区养老服务数据，运用 GIS 空间分析技术，\n为城市养老设施规划提供科学依据与智能选址支持。'

const displayedSubtitle = ref('')
const displayedDesc = ref('')
const cursorBlink = ref(false)
const descTyping = ref(false)

const timers: ReturnType<typeof setTimeout>[] = []

function addTimer(fn: () => void, delay: number) {
  timers.push(setTimeout(fn, delay))
}

function typeText(full: string, target: { value: string }, speed: number, onDone?: () => void) {
  let i = 0
  function step() {
    if (i < full.length) {
      target.value += full[i]
      i++
      timers.push(setTimeout(step, speed))
    } else {
      onDone?.()
    }
  }
  step()
}

function enterDashboard() {
  isFadingOut.value = true
  addTimer(() => {
    router.push('/dashboard')
  }, 800)
}

onMounted(() => {
  // 背景图片缩放动画
  addTimer(() => {
    bgZoomed.value = true
  }, 100)

  // 标题淡入上浮
  addTimer(() => {
    titleVisible.value = true
  }, 600)

  // 副标题打字机
  addTimer(() => {
    subtitleVisible.value = true
    typeText(subtitleFull, displayedSubtitle, 60, () => {
      cursorBlink.value = true
      // 描述文字打字机
      addTimer(() => {
        descVisible.value = true
        descTyping.value = true
        typeText(descFull, displayedDesc, 40, () => {
          descTyping.value = false
        })
      }, 500)
    })
  }, 1800)

  // 跳过按钮
  addTimer(() => {
    skipVisible.value = true
  }, 1200)
})

onUnmounted(() => {
  timers.forEach(clearTimeout)
})
</script>

<style scoped>
/* ===== 整体容器 ===== */
.intro-page {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  transition: opacity 0.8s ease;
}

.intro-page.fade-out {
  opacity: 0;
  pointer-events: none;
}

/* ===== 背景图片 ===== */
.bg-layer {
  position: absolute;
  inset: -5%;
  background-image: url('https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?w=1920&q=80');
  background-size: cover;
  background-position: center 30%;
  transform: scale(1.08);
  transition: transform 8s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  filter: brightness(0.75) saturate(0.9);
}

.bg-layer.bg-zoom {
  transform: scale(1);
}

/* ===== 遮罩 ===== */
.overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.25) 0%,
    rgba(0, 10, 30, 0.55) 50%,
    rgba(0, 10, 30, 0.75) 100%
  );
}

/* ===== 主内容 ===== */
.content {
  position: relative;
  z-index: 10;
  text-align: center;
  padding: 0 2rem;
  max-width: 900px;
  width: 100%;
}

/* ===== 标题 ===== */
.title {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2em;
  margin: 0 0 2rem;
  opacity: 0;
  transform: translateY(40px);
  transition:
    opacity 1s ease,
    transform 1s ease;
}

.title.title-visible {
  opacity: 1;
  transform: translateY(0);
}

.title-line1 {
  display: block;
  font-size: clamp(2.8rem, 7vw, 5.5rem);
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 0.15em;
  text-shadow:
    0 2px 20px rgba(0, 0, 0, 0.6),
    0 0 60px rgba(100, 180, 255, 0.3);
  line-height: 1.1;
}

.title-line2 {
  display: block;
  font-size: clamp(2.8rem, 7vw, 5.5rem);
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 0.15em;
  text-shadow:
    0 2px 20px rgba(0, 0, 0, 0.6),
    0 0 60px rgba(100, 180, 255, 0.3);
  line-height: 1.1;
  /* 渐变描边效果 */
  background: linear-gradient(135deg, #e8f4ff 0%, #a8d8ff 50%, #ffffff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* ===== 副标题 ===== */
.subtitle-wrap {
  opacity: 0;
  transform: translateY(16px);
  transition:
    opacity 0.8s ease 0.1s,
    transform 0.8s ease 0.1s;
  margin-bottom: 1.5rem;
}

.subtitle-wrap.subtitle-visible {
  opacity: 1;
  transform: translateY(0);
}

.subtitle {
  font-size: clamp(1.1rem, 2.5vw, 1.5rem);
  color: rgba(200, 230, 255, 0.95);
  letter-spacing: 0.08em;
  font-weight: 400;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.5);
  margin: 0;
}

/* ===== 描述文字 ===== */
.desc-wrap {
  opacity: 0;
  transform: translateY(12px);
  transition:
    opacity 0.8s ease,
    transform 0.8s ease;
}

.desc-wrap.desc-visible {
  opacity: 1;
  transform: translateY(0);
}

.desc {
  font-size: clamp(0.85rem, 1.8vw, 1.05rem);
  color: rgba(180, 210, 240, 0.85);
  letter-spacing: 0.05em;
  line-height: 2;
  white-space: pre-line;
  margin: 0;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.5);
}

/* ===== 光标 ===== */
.cursor {
  display: inline-block;
  color: rgba(150, 210, 255, 0.9);
  font-weight: 300;
  margin-left: 1px;
}

.cursor-blink {
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}

/* ===== 跳过按钮 ===== */
.skip-btn {
  position: fixed;
  bottom: 2.5rem;
  right: 2.5rem;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.4rem;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 2rem;
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.95rem;
  letter-spacing: 0.06em;
  cursor: pointer;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 0.6s ease,
    transform 0.6s ease,
    background 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
}

.skip-btn.skip-visible {
  opacity: 1;
  transform: translateY(0);
}

.skip-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.6);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.skip-btn:active {
  transform: scale(0.97);
}

.skip-icon {
  width: 1rem;
  height: 1rem;
  transition: transform 0.2s ease;
}

.skip-btn:hover .skip-icon {
  transform: translateX(3px);
}
</style>
