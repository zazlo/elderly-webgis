<template>
  <el-container class="main-layout">
    <!-- 顶部导航栏 -->
    <el-header class="layout-header">
      <!-- 粒子 Canvas 背景特效 -->
      <canvas ref="canvasRef" class="header-canvas"></canvas>

      <!-- 左侧：Logo + 艺术字标题 -->
      <div class="header-left">
        <!-- 自定义 SVG 图标（绿色定位图标） -->
        <div class="logo-wrap">
          <svg class="logo-svg" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <!-- 定义渐变 -->
            <defs>
              <linearGradient id="greenGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: #10b981; stop-opacity: 1" />
                <stop offset="50%" style="stop-color: #34d399; stop-opacity: 1" />
                <stop offset="100%" style="stop-color: #6ee7b7; stop-opacity: 1" />
              </linearGradient>
            </defs>

            <!-- 外圈脉冲圈 -->
            <circle
              cx="24"
              cy="24"
              r="20"
              stroke="url(#greenGradient)"
              stroke-width="1.5"
              stroke-dasharray="3 2"
              opacity="0.4"
              fill="none"
            />

            <!-- 定位图标主体 -->
            <path
              d="M24 8 C17.373 8 12 13.373 12 20 C12 28 24 40 24 40 C24 40 36 28 36 20 C36 13.373 30.627 8 24 8 Z"
              fill="url(#greenGradient)"
              opacity="0.9"
            />

            <!-- 内圈 -->
            <circle cx="24" cy="20" r="5" fill="#0f1e2e" stroke="#6ee7b7" stroke-width="1.5" />

            <!-- 中心点 -->
            <circle cx="24" cy="20" r="2.5" fill="#10b981" />

            <!-- 四角装饰点 -->
            <circle cx="10" cy="10" r="1.5" fill="#34d399" opacity="0.8" />
            <circle cx="38" cy="10" r="1.5" fill="#34d399" opacity="0.8" />
            <circle cx="10" cy="38" r="1.5" fill="#6ee7b7" opacity="0.8" />
            <circle cx="38" cy="38" r="1.5" fill="#6ee7b7" opacity="0.8" />
          </svg>
          <!-- 图标光晕动画 -->
          <div class="logo-glow"></div>
        </div>

        <!-- 艺术字标题 -->
        <div class="title-block">
          <h1 class="system-title">
            <span class="title-zh">智慧养老资源</span>
            <span class="title-accent">空间评估</span>
          </h1>
          <div class="title-sub">GIS · Spatial Analysis · Smart Elderly Care</div>
        </div>

        <div class="header-divider"></div>
      </div>

      <!-- 中部：导航菜单 -->
      <div class="header-center" v-show="!mobileMenuOpen || !isMobile">
        <el-menu
          :default-active="activeMenu"
          mode="horizontal"
          :ellipsis="true"
          class="top-menu"
          @select="handleMenuSelect"
        >
          <el-menu-item index="/dashboard">
            <span class="menu-item-inner">
              <svg class="menu-icon" viewBox="0 0 20 20" fill="currentColor">
                <path
                  d="M3 4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 8a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H4a1 1 0 01-1-1v-4zm8-8a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V4zm0 8a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
                />
              </svg>
              工作台
            </span>
          </el-menu-item>

          <el-sub-menu index="analysis">
            <template #title>
              <span class="menu-item-inner">
                <svg class="menu-icon" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M12 1.586l-4 4v12.828l4-4V1.586zM3.707 3.293A1 1 0 002 4v10a1 1 0 00.293.707L6 18.414V5.586L3.707 3.293zM17.707 5.293L14 1.586v12.828l2.293 2.293A1 1 0 0018 16V6a1 1 0 00-.293-.707z"
                    clip-rule="evenodd"
                  />
                </svg>
                空间分析
              </span>
            </template>
            <el-menu-item index="/analysis/heatmap">热力图分析</el-menu-item>
            <el-menu-item index="/analysis/blindspot">盲区识别</el-menu-item>
            <el-menu-item index="/analysis/evaluation">资源评估</el-menu-item>
            <el-menu-item index="/analysis/site-selection">选址建议</el-menu-item>
          </el-sub-menu>

          <el-sub-menu index="application">
            <template #title>
              <span class="menu-item-inner">
                <svg class="menu-icon" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z"
                  />
                </svg>
                应用服务
              </span>
            </template>
            <el-menu-item index="/application/data-query" @click="handleDataQueryClick"
              >数据查询</el-menu-item
            >
            <el-menu-item index="/application/nursing-home-search">养老院搜索</el-menu-item>
            <el-menu-item index="/application/showcase">成果展示</el-menu-item>
            <el-menu-item index="/application/feedback">意见反馈</el-menu-item>
          </el-sub-menu>

          <el-menu-item index="/map">
            <span class="menu-item-inner">
              <svg class="menu-icon" viewBox="0 0 20 20" fill="#94a3b8" style="color: #94a3b8">
                <path
                  fill-rule="evenodd"
                  d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                  clip-rule="evenodd"
                />
              </svg>
              地图浏览
            </span>
          </el-menu-item>

          <el-menu-item index="/admin/config">
            <span class="menu-item-inner">
              <svg class="menu-icon" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
                  clip-rule="evenodd"
                />
              </svg>
              系统配置
            </span>
          </el-menu-item>

          <el-menu-item v-if="isDev" index="/debug/data" class="dev-item">
            <span class="menu-item-inner">🔧 调试</span>
          </el-menu-item>
        </el-menu>
      </div>

      <!-- 右侧 -->
      <div class="header-right">
        <div v-if="dataStore.loading" class="data-loading-tip">
          <span class="loading-dot"></span>
          <span class="loading-text">
            {{
              dataStore.loadingProvince ? `加载 ${dataStore.loadingProvince}...` : '数据加载中...'
            }}
            <span v-if="dataStore.loadProgress > 0 && dataStore.loadProgress < 100">
              {{ dataStore.loadProgress }}%
            </span>
          </span>
        </div>

        <el-select
          v-model="cityStore.selectedProvince"
          placeholder="省份"
          class="region-selector province-selector"
          clearable
          filterable
          @change="onProvinceChange"
        >
          <el-option label="全部省份" value="" />
          <el-option
            v-for="prov in cityStore.provinceList"
            :key="prov"
            :label="prov"
            :value="prov"
          />
        </el-select>

        <el-select
          v-model="cityStore.selectedCity"
          placeholder="城市"
          class="region-selector city-selector"
          clearable
          filterable
          :disabled="!cityStore.selectedProvince"
          @change="onCityChange"
        >
          <el-option label="全部城市" value="" />
          <el-option
            v-for="city in cityStore.cityListByProvince"
            :key="city"
            :label="city"
            :value="city"
          />
        </el-select>

        <el-select
          v-if="cityStore.districtList.length > 0"
          v-model="cityStore.selectedDistrict"
          placeholder="区县"
          class="region-selector district-selector"
          clearable
          @change="onDistrictChange"
        >
          <el-option label="全部区县" value="" />
          <el-option
            v-for="dist in cityStore.districtList"
            :key="dist"
            :label="dist"
            :value="dist"
          />
        </el-select>

        <el-dropdown class="user-dropdown" trigger="click" @command="handleUserCommand">
          <div class="user-avatar">
            <el-avatar
              :size="32"
              src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png"
            />
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">个人中心</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <button class="hamburger-btn" @click="mobileMenuOpen = !mobileMenuOpen">
          <span class="hamburger-line" :class="{ open: mobileMenuOpen }"></span>
          <span class="hamburger-line" :class="{ open: mobileMenuOpen }"></span>
          <span class="hamburger-line" :class="{ open: mobileMenuOpen }"></span>
        </button>
      </div>
    </el-header>

    <!-- 移动端菜单 -->
    <transition name="mobile-menu">
      <div v-if="mobileMenuOpen && isMobile" class="mobile-nav">
        <div
          v-for="item in mobileMenuItems"
          :key="item.path"
          class="mobile-nav-item"
          :class="{ active: activeMenu === item.path }"
          @click="handleMobileNavClick(item)"
        >
          <span class="mobile-nav-icon">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </div>
      </div>
    </transition>

    <!-- 主体 -->
    <el-main class="layout-main">
      <router-view v-slot="{ Component }">
        <transition name="fade-transform" mode="out-in">
          <component :is="Component" class="page-root" />
        </transition>
      </router-view>
    </el-main>

    <!-- AI Agent 助手（除了导入页和登录页外显示） -->
    <AIAgent v-if="showAIAgent" />

    <!-- API 调试控制台悬浮按钮（除了导入页和登录页外显示） -->
    <div v-if="showAIAgent" class="api-console-fab" @click="apiConsoleVisible = true">
      <svg class="fab-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M9 17H7a2 2 0 01-2-2V5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2h-2"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
        <path
          d="M9 13l2 2 4-4"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="12" cy="19" r="2" fill="currentColor" />
      </svg>
      <span class="fab-badge" v-if="apiLogger.logs.length > 0">{{ apiLogger.logs.length }}</span>
    </div>

    <!-- API 调试控制台对话框 -->
    <APIDebugConsole v-model:visible="apiConsoleVisible" />
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useCityStore } from '@/stores/city'
import { useDataStore } from '@/stores/data'
import { useAPILoggerStore } from '@/stores/apiLogger'
import { ElMessage } from 'element-plus'
import AIAgent from '@/components/AIAgent.vue'
import APIDebugConsole from '@/components/APIDebugConsole.vue'

const router = useRouter()
const route = useRoute()
const cityStore = useCityStore()
const dataStore = useDataStore()
const apiLogger = useAPILoggerStore()

const activeMenu = computed(() => route.path)
const mobileMenuOpen = ref(false)
const isMobile = ref(false)
const isDev = import.meta.env.DEV
const canvasRef = ref<HTMLCanvasElement | null>(null)
const apiConsoleVisible = ref(false)

// AI Agent 显示控制（排除导入页和登录页）
const showAIAgent = computed(() => {
  const path = route.path
  return path !== '/intro' && path !== '/login'
})

// ── 移动端菜单项 ──────────────────────────────────────────
const mobileMenuItems = [
  { path: '/dashboard', label: '工作台', icon: '📊' },
  { path: '/analysis/heatmap', label: '热力图分析', icon: '🔥' },
  { path: '/analysis/blindspot', label: '盲区识别', icon: '🔍' },
  { path: '/analysis/evaluation', label: '资源评估', icon: '⚖️' },
  { path: '/analysis/site-selection', label: '选址建议', icon: '📍' },
  { path: '/application/data-query', label: '数据查询', icon: '🗂️', requireProvince: true },
  { path: '/application/nursing-home-search', label: '养老院搜索', icon: '🏥' },
  { path: '/application/showcase', label: '成果展示', icon: '🏆' },
  { path: '/application/feedback', label: '意见反馈', icon: '💬' },
  { path: '/map', label: '地图浏览', icon: '🗺️' },
  { path: '/admin/config', label: '系统配置', icon: '⚙️' },
]

// ── Canvas 粒子流动特效 ───────────────────────────────────
// 模拟 GIS 数据流：小圆点沿随机路径漂移，代表空间数据流动
interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  life: number
  maxLife: number
}

let animId = 0
let particles: Particle[] = []

function initCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const header = canvas.parentElement!
  canvas.width = header.offsetWidth
  canvas.height = header.offsetHeight
  particles = []
  for (let i = 0; i < 55; i++) spawnParticle(canvas, true)
  drawCanvas()
}

function spawnParticle(canvas: HTMLCanvasElement, randomLife = false) {
  const maxLife = 120 + Math.random() * 180
  particles.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.55,
    vy: (Math.random() - 0.5) * 0.35,
    r: 0.8 + Math.random() * 1.6,
    alpha: 0.15 + Math.random() * 0.45,
    life: randomLife ? Math.random() * maxLife : 0,
    maxLife,
  })
}

function drawCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // 连线：距离 < 90px 的粒子之间画细线
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i]!,
        b = particles[j]!
      const dx = a.x - b.x,
        dy = a.y - b.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 90) {
        const fade = (1 - dist / 90) * 0.18
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.strokeStyle = `rgba(16,185,129,${fade})`
        ctx.lineWidth = 0.6
        ctx.stroke()
      }
    }
  }

  // 绘制粒子
  for (const p of particles) {
    const progress = p.life / p.maxLife
    // 淡入淡出
    const fade = progress < 0.15 ? progress / 0.15 : progress > 0.85 ? (1 - progress) / 0.15 : 1
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(16,185,129,${p.alpha * fade})`
    ctx.fill()
  }

  // 更新粒子
  const canvas2 = canvas
  particles = particles.filter((p) => {
    p.x += p.vx
    p.y += p.vy
    p.life++
    // 边界反弹
    if (p.x < 0 || p.x > canvas2.width) p.vx *= -1
    if (p.y < 0 || p.y > canvas2.height) p.vy *= -1
    return p.life < p.maxLife
  })

  // 补充粒子
  while (particles.length < 55) spawnParticle(canvas2)

  animId = requestAnimationFrame(drawCanvas)
}

// ── 响应式 ────────────────────────────────────────────────
function checkMobile() {
  isMobile.value = window.innerWidth < 900
  if (!isMobile.value) mobileMenuOpen.value = false
}

function handleResize() {
  checkMobile()
  const canvas = canvasRef.value
  if (!canvas) return
  const header = canvas.parentElement!
  canvas.width = header.offsetWidth
  canvas.height = header.offsetHeight
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', handleResize)
  // 等 DOM 渲染完再初始化 canvas
  requestAnimationFrame(initCanvas)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  cancelAnimationFrame(animId)
})

// ── 路由 ──────────────────────────────────────────────────
const handleMenuSelect = (index: string) => router.push(index)
const handleMobileNav = (path: string) => {
  router.push(path)
  mobileMenuOpen.value = false
}

// ── 用户下拉菜单处理 ──────────────────────────────────────
const handleUserCommand = (command: string) => {
  if (command === 'profile') {
    router.push('/login')
  } else if (command === 'logout') {
    ElMessage.success('已退出登录')
    router.push('/intro')
  }
}

// ── 数据查询点击处理 ──────────────────────────────────────
const handleDataQueryClick = (e: Event) => {
  if (!cityStore.selectedProvince) {
    e.preventDefault()
    e.stopPropagation()
    ElMessage.warning({
      message: '请先选择省份后再进行数据查询',
      duration: 3000,
      showClose: true,
    })
    return false
  }
}

// ── 移动端菜单点击处理 ────────────────────────────────────
const handleMobileNavClick = (item: { path: string; requireProvince?: boolean }) => {
  if (item.requireProvince && !cityStore.selectedProvince) {
    ElMessage.warning({
      message: '请先选择省份后再进行数据查询',
      duration: 3000,
      showClose: true,
    })
    return
  }
  handleMobileNav(item.path)
}

// ── 三级联动 ──────────────────────────────────────────────
function onProvinceChange(province: string) {
  cityStore.setProvince(province)
}
function onCityChange(city: string) {
  cityStore.selectedCity = city
  cityStore.selectedDistrict = ''
  dataStore.filterCity = city
  dataStore.filterDistrict = ''
}
function onDistrictChange(district: string) {
  cityStore.setDistrict(district)
}
</script>

<style scoped>
.main-layout {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ═══════════════════════════════════════════
   顶部导航栏
═══════════════════════════════════════════ */
.layout-header {
  height: 68px !important;
  background: linear-gradient(135deg, #0f1e2e 0%, #162032 50%, #0d1b2a 100%);
  border-bottom: 1px solid rgba(16, 185, 129, 0.25);
  box-shadow:
    0 2px 20px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(16, 185, 129, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  position: relative;
  z-index: 200;
  flex-shrink: 0;
  overflow: hidden;
}

/* Canvas 粒子背景 */
.header-canvas {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

/* ── 左侧 Logo + 标题 ── */
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

/* Logo 容器 */
.logo-wrap {
  position: relative;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
}

.logo-svg {
  width: 44px;
  height: 44px;
  position: relative;
  z-index: 1;
  /* 呼吸旋转动画 */
  animation: logo-breathe 4s ease-in-out infinite;
  filter: drop-shadow(0 0 6px rgba(16, 185, 129, 0.5));
}

@keyframes logo-breathe {
  0%,
  100% {
    filter: drop-shadow(0 0 5px rgba(16, 185, 129, 0.4));
    transform: scale(1);
  }
  50% {
    filter: drop-shadow(0 0 12px rgba(16, 185, 129, 0.75));
    transform: scale(1.04);
  }
}

/* 图标光晕 */
.logo-glow {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.18) 0%, transparent 70%);
  animation: glow-pulse 4s ease-in-out infinite;
  pointer-events: none;
}

@keyframes glow-pulse {
  0%,
  100% {
    opacity: 0.6;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.15);
  }
}

/* 艺术字标题 */
.title-block {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.system-title {
  margin: 0;
  line-height: 1.15;
  display: flex;
  align-items: baseline;
  gap: 6px;
}

/* 主标题：渐变 + 字间距 */
.title-zh {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 2px;
  background: linear-gradient(90deg, #e2e8f0 0%, #f8fafc 40%, #a7f3d0 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  /* 文字光泽扫过动画 */
  background-size: 200% 100%;
  animation: title-shine 5s linear infinite;
}

@keyframes title-shine {
  0% {
    background-position: 200% center;
  }
  100% {
    background-position: -200% center;
  }
}

/* 强调词：绿色渐变 */
.title-accent {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 2px;
  background: linear-gradient(90deg, #10b981 0%, #34d399 50%, #6ee7b7 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: none;
  position: relative;
}

/* 强调词下划线装饰 */
.title-accent::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  right: 0;
  height: 1.5px;
  background: linear-gradient(90deg, #10b981, #34d399, transparent);
  border-radius: 1px;
}

/* 副标题英文 */
.title-sub {
  font-size: 9.5px;
  color: rgba(148, 163, 184, 0.65);
  letter-spacing: 1.8px;
  font-weight: 400;
  text-transform: uppercase;
  font-family: 'Courier New', monospace;
}

/* 分隔线 */
.header-divider {
  width: 1px;
  height: 28px;
  background: linear-gradient(to bottom, transparent, rgba(16, 185, 129, 0.3), transparent);
  margin-left: 4px;
}

/* ── 中部菜单 ── */
.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  overflow: hidden;
  position: relative;
  z-index: 1;
}

.top-menu {
  border-bottom: none;
  background: transparent;
}

:deep(.el-menu--horizontal) {
  border-bottom: none;
  background: transparent !important;
}

:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
  color: #94a3b8 !important;
  font-size: 13.5px;
  font-weight: 500;
  border-bottom: 2px solid transparent !important;
  transition: all 0.22s ease;
  background: transparent !important;
  height: 68px !important;
  line-height: 68px !important;
  letter-spacing: 0.3px;
  padding: 0 14px !important;
}

:deep(.el-menu-item:hover),
:deep(.el-sub-menu__title:hover) {
  color: #e2e8f0 !important;
  background: rgba(255, 255, 255, 0.05) !important;
}

:deep(.el-menu-item.is-active) {
  color: #10b981 !important;
  border-bottom-color: #10b981 !important;
  background: rgba(16, 185, 129, 0.06) !important;
}

:deep(.el-sub-menu.is-active .el-sub-menu__title) {
  color: #10b981 !important;
  border-bottom-color: #10b981 !important;
}

/* 菜单项内部（图标 + 文字） */
.menu-item-inner {
  display: flex;
  align-items: center;
  gap: 5px;
}

.menu-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  opacity: 0.8;
}

/* 下拉菜单 */
:deep(.el-menu--popup) {
  background: #162032 !important;
  border: 1px solid rgba(16, 185, 129, 0.2) !important;
  border-radius: 10px !important;
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(16, 185, 129, 0.08) !important;
  padding: 6px 0 !important;
  min-width: 140px !important;
}

:deep(.el-menu--popup .el-menu-item) {
  color: #94a3b8 !important;
  font-size: 13px !important;
  height: 40px !important;
  line-height: 40px !important;
  padding: 0 18px !important;
  border-radius: 0 !important;
  transition: all 0.15s ease !important;
}

:deep(.el-menu--popup .el-menu-item:hover) {
  background: rgba(16, 185, 129, 0.1) !important;
  color: #34d399 !important;
  padding-left: 22px !important;
}

:deep(.el-menu--popup .el-menu-item.is-active) {
  color: #10b981 !important;
  background: rgba(16, 185, 129, 0.08) !important;
}

.dev-item {
  color: #f59e0b !important;
}

/* ── 右侧 ── */
.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

/* 数据加载提示 */
.data-loading-tip {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #64748b;
}

.loading-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.75);
  }
}

.loading-text {
  white-space: nowrap;
  color: #64748b;
}

/* 地区选择器 */
:deep(.region-selector .el-input__wrapper) {
  background: rgba(30, 36, 51, 0.95) !important;
  border-color: rgba(16, 185, 129, 0.3) !important;
  border-radius: 6px;
  box-shadow: none !important;
  transition: all 0.2s ease;
  height: 32px !important;
}

:deep(.region-selector .el-input__wrapper:hover) {
  border-color: rgba(16, 185, 129, 0.6) !important;
  background: rgba(30, 36, 51, 1) !important;
}

:deep(.region-selector .el-input__wrapper.is-focus) {
  border-color: #10b981 !important;
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2) !important;
}

:deep(.region-selector .el-input__inner) {
  color: #e2e8f0 !important;
  font-size: 12px;
  height: 32px !important;
  line-height: 32px !important;
}

:deep(.region-selector .el-input__inner::placeholder) {
  color: #64748b !important;
}
:deep(.region-selector .el-select__caret) {
  color: #10b981 !important;
}

.province-selector {
  width: 108px;
}
.city-selector {
  width: 100px;
}
.district-selector {
  width: 92px;
}

/* 用户头像 */
.user-dropdown {
  cursor: pointer;
}

.user-avatar {
  display: flex;
  align-items: center;
  padding: 2px;
  border-radius: 50%;
  border: 1.5px solid rgba(16, 185, 129, 0.35);
  transition: all 0.2s ease;
}

.user-avatar:hover {
  border-color: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.3);
}

/* 汉堡按钮 */
.hamburger-btn {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 36px;
  height: 36px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
  transition: background 0.2s;
}

.hamburger-btn:hover {
  background: rgba(255, 255, 255, 0.08);
}

.hamburger-line {
  display: block;
  width: 22px;
  height: 2px;
  background: #94a3b8;
  border-radius: 2px;
  transition: all 0.3s ease;
  transform-origin: center;
}

.hamburger-line.open:nth-child(1) {
  transform: translateY(7px) rotate(45deg);
}
.hamburger-line.open:nth-child(2) {
  opacity: 0;
  transform: scaleX(0);
}
.hamburger-line.open:nth-child(3) {
  transform: translateY(-7px) rotate(-45deg);
}

/* ── 移动端菜单 ── */
.mobile-nav {
  position: fixed;
  top: 68px;
  left: 0;
  right: 0;
  background: #0f1e2e;
  border-bottom: 1px solid rgba(16, 185, 129, 0.15);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  z-index: 999;
  padding: 8px 0;
  max-height: calc(100vh - 68px);
  overflow-y: auto;
}

.mobile-nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  font-size: 14px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.15s;
}

.mobile-nav-item:hover,
.mobile-nav-item.active {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.mobile-nav-icon {
  font-size: 16px;
}

.mobile-menu-enter-active {
  transition: all 0.25s ease;
}
.mobile-menu-leave-active {
  transition: all 0.2s ease;
}
.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* ═══════════════════════════════════════════
   主体内容区域
═══════════════════════════════════════════ */
.layout-main {
  flex: 1;
  min-height: 0;
  background: #1a1f2e;
  padding: 0 !important;
  overflow: hidden;
}

.page-root {
  width: 100%;
  height: 100%;
  display: block;
}

.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.25s ease;
}
.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-8px);
}
.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(8px);
}

/* ═══════════════════════════════════════════
   响应式
═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   全局悬浮按钮组（AI 助手 + API 控制台）
═══════════════════════════════════════════ */
/* API 调试控制台悬浮按钮 */
.api-console-fab {
  position: fixed;
  bottom: 24px;
  right: 96px; /* AI 按钮右侧 60px + 间距 12px + 自身宽度一半 */
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  box-shadow:
    0 4px 20px rgba(59, 130, 246, 0.4),
    0 2px 8px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 9998; /* 比 AI 按钮低一层 */
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: none;
}

.api-console-fab:hover {
  transform: scale(1.1);
  box-shadow:
    0 6px 28px rgba(59, 130, 246, 0.5),
    0 4px 12px rgba(0, 0, 0, 0.25);
}

.api-console-fab:active {
  transform: scale(0.95);
}

.fab-icon {
  width: 28px;
  height: 28px;
  color: #ffffff;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
  position: relative;
  z-index: 2;
}

.fab-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: #ef4444;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.4);
  border: 2px solid #ffffff;
  animation: badge-pulse 2s ease-in-out infinite;
  z-index: 3;
}

@keyframes badge-pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

/* 响应式调整 */
@media (max-width: 900px) {
  .api-console-fab {
    bottom: 24px;
    right: 88px; /* AI 按钮 56px + 间距 8px + 自身宽度一半 */
    width: 56px;
    height: 56px;
  }

  .fab-icon {
    width: 24px;
    height: 24px;
  }

  .fab-badge {
    min-width: 18px;
    height: 18px;
    font-size: 10px;
  }
}

@media (max-width: 480px) {
  .api-console-fab {
    bottom: 24px;
    right: 88px;
    width: 56px;
    height: 56px;
  }

  .fab-icon {
    width: 24px;
    height: 24px;
  }
}

/* ═══════════════════════════════════════════
   响应式
═══════════════════════════════════════════ */
@media (max-width: 1200px) {
  .title-sub {
    display: none;
  }
  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    font-size: 13px;
    padding: 0 10px !important;
  }
}

@media (max-width: 1000px) {
  .title-zh,
  .title-accent {
    font-size: 15px;
  }
  .logo-wrap {
    width: 38px;
    height: 38px;
  }
  .logo-svg {
    width: 38px;
    height: 38px;
  }
  .province-selector {
    width: 96px;
  }
  .city-selector {
    width: 88px;
  }
}

@media (max-width: 900px) {
  .title-block {
    display: none;
  }
  .header-divider {
    display: none;
  }
  .header-center {
    display: none;
  }
  .hamburger-btn {
    display: flex;
  }
  .layout-header {
    padding: 0 14px;
  }
  .layout-main {
    overflow-y: auto;
  }
}

@media (max-width: 480px) {
  .logo-wrap {
    width: 32px;
    height: 32px;
  }
  .logo-svg {
    width: 32px;
    height: 32px;
  }
  .city-selector {
    width: 78px;
  }
  .header-right {
    gap: 6px;
  }
}
</style>
