<template>
  <div class="heatmap-page">
    <!-- 地图容器（铺满全屏） -->
    <div ref="mapRef" class="map-container"></div>

    <!-- 左上角配置卡片（磨砂玻璃） -->
    <div class="config-card" :class="{ collapsed: cardCollapsed }">
      <!-- 卡片标题栏 -->
      <div class="card-header" @click="cardCollapsed = !cardCollapsed">
        <div class="header-left">
          <span class="header-icon">🔥</span>
          <span class="header-title">热力图配置</span>
        </div>
        <div class="header-right">
          <el-tag size="small" type="success" effect="light">
            {{ currentLocationName }}
          </el-tag>
          <span class="collapse-btn">{{ cardCollapsed ? '▼' : '▲' }}</span>
        </div>
      </div>

      <!-- 可折叠内容区 -->
      <transition name="card-slide">
        <div v-show="!cardCollapsed" class="card-body">
          <!-- 数据量选择 -->
          <div class="config-section">
            <p class="config-label">
              <span class="label-dot"></span>
              数据量级
              <span class="config-value">{{ dataLevelLabel }}</span>
            </p>
            <el-radio-group v-model="dataLevel" size="small" @change="redrawHeatmap">
              <el-radio-button value="fast">快速</el-radio-button>
              <el-radio-button value="normal">标准</el-radio-button>
              <el-radio-button value="full">完整</el-radio-button>
            </el-radio-group>
            <div class="data-level-hint">
              <span v-if="dataLevel === 'fast'">1000条 · 秒级加载</span>
              <span v-else-if="dataLevel === 'normal'">3000条 · 推荐使用</span>
              <span v-else>全部数据 · 可能较慢</span>
            </div>
          </div>

          <div class="config-divider"></div>

          <!-- 权重模式 -->
          <div class="config-section">
            <p class="config-label">
              <span class="label-dot"></span>
              权重计算方式
            </p>
            <el-radio-group v-model="weightMode" size="small" @change="redrawHeatmap">
              <el-radio-button value="count">按机构数量</el-radio-button>
              <el-radio-button value="beds">按床位数量</el-radio-button>
            </el-radio-group>
          </div>

          <div class="config-divider"></div>

          <!-- 热力半径 -->
          <div class="config-section">
            <p class="config-label">
              <span class="label-dot"></span>
              热力半径
              <span class="config-value">{{ heatRadius }}px</span>
            </p>
            <el-slider
              v-model="heatRadius"
              :min="10"
              :max="50"
              :step="1"
              :show-tooltip="false"
              @input="onRadiusInput"
              @change="restyleHeatLayer"
            />
            <div class="slider-range">
              <span>10</span>
              <span>50</span>
            </div>
          </div>

          <div class="config-divider"></div>

          <!-- 热力透明度 -->
          <div class="config-section">
            <p class="config-label">
              <span class="label-dot"></span>
              热力透明度
              <span class="config-value">{{ Math.round(heatOpacity * 100) }}%</span>
            </p>
            <el-slider
              v-model="heatOpacityPct"
              :min="10"
              :max="100"
              :step="1"
              :show-tooltip="false"
              @input="onOpacityInput"
            />
            <div class="slider-range">
              <span>10%</span>
              <span>100%</span>
            </div>
          </div>

          <div class="config-divider"></div>

          <!-- 统计信息 -->
          <div class="stats-grid">
            <div class="stat-cell">
              <span class="stat-num">{{ currentPoints }}</span>
              <span class="stat-desc">热力点数</span>
            </div>
            <div class="stat-cell">
              <span class="stat-num">{{ maxWeight }}</span>
              <span class="stat-desc">最大权重</span>
            </div>
          </div>
        </div>
      </transition>
    </div>

    <!-- 右下角色带图例 -->
    <div class="gradient-legend">
      <div class="legend-title">密度强度</div>
      <div class="legend-bar"></div>
      <div class="legend-labels">
        <span>低</span>
        <span>中</span>
        <span>高</span>
      </div>
    </div>

    <!-- 加载遮罩 -->
    <transition name="fade">
      <div v-if="loading" class="map-loading">
        <div class="loading-ring"></div>
        <span>热力图加载中...</span>
      </div>
    </transition>

    <!-- 分析进度条 -->
    <AnalysisProgress
      :visible="analysisRunning"
      :progress="analysisProgress"
      :stage="analysisStage"
      :hint="analysisHint"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useDataStore } from '@/stores/data'
import { useRealData } from '@/composables/useRealData'
import { filterGeoOutliers } from '@/utils/geoOutlierFilter'
import AnalysisProgress from '@/components/AnalysisProgress.vue'

// ── 类型声明 ──────────────────────────────────────────────
declare const L: any

// ── 数据接入 ──────────────────────────────────────────────
const dataStore = useDataStore()
const { currentLocationName } = useRealData()

// ── 使用全部数据并应用异常值过滤 ────────────────────────
// 与"数据查询"页面保持一致：使用 filteredAll（机构 + 社区）
const institutions = computed(() => {
  // 没有选择省份时，不显示任何点位（避免无意识加载全国数据）
  if (!dataStore.filterProvince) return []

  // 1. 基础过滤：只过滤无效坐标
  const baseFiltered = dataStore.filteredAll.filter((i) => i.lat !== 0 && i.lng !== 0)

  // 2. 如果选择了具体城市，剔除地理异常值
  if (dataStore.filterCity && baseFiltered.length > 10) {
    return filterGeoOutliers(baseFiltered, {
      madThreshold: 3,
      debug: false,
    })
  }

  return baseFiltered
})

// ── 配置状态 ──────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const loading = ref(true)
const cardCollapsed = ref(false)
const dataLevel = ref<'fast' | 'normal' | 'full'>('normal')
const weightMode = ref<'count' | 'beds'>('count')
const heatRadius = ref(25)
const heatOpacityPct = ref(65)
const heatOpacity = computed(() => heatOpacityPct.value / 100)

// ── 数据量级标签 ──────────────────────────────────────────
const dataLevelLabel = computed(() => {
  if (dataLevel.value === 'fast') return '1000条'
  if (dataLevel.value === 'normal') return '3000条'
  return '全部'
})

// ── 根据数据量级获取最大数据量 ────────────────────────────
const maxDataCount = computed(() => {
  if (dataLevel.value === 'fast') return 1000
  if (dataLevel.value === 'normal') return 3000
  return institutions.value.length // 全部数据，使用实际数据量
})

// ── 统计 ──────────────────────────────────────────────────
const currentPoints = ref(0)
const maxWeight = ref(0)

// ── 进度条 ────────────────────────────────────────────────
const analysisRunning = ref(false)
const analysisProgress = ref(0)
const analysisStage = ref('')
const analysisHint = ref('')
// 渲染版本号：用于在快速切换时取消旧的渲染任务
let renderToken = 0
// 延迟显示进度遮罩：仅在任务超过 300ms 还没完成时才显示
let progressShowTimer: ReturnType<typeof setTimeout> | null = null
function showProgressDeferred(stage: string, hint = '') {
  analysisStage.value = stage
  analysisHint.value = hint
  analysisProgress.value = 0
  if (progressShowTimer) clearTimeout(progressShowTimer)
  progressShowTimer = setTimeout(() => {
    analysisRunning.value = true
    progressShowTimer = null
  }, 300)
}
function hideProgress() {
  if (progressShowTimer) {
    clearTimeout(progressShowTimer)
    progressShowTimer = null
  }
  analysisRunning.value = false
}

// ── 地图 & 热力图实例 ─────────────────────────────────────
let map: any = null
let heatLayer: any = null
let tileLayer: any = null

// 缓存上次生成的热力点位，半径调整时复用，不必重新计算
let cachedPoints: [number, number, number][] = []

// ── 热力图色带 ────────────────────────────────────────────
const HEAT_GRADIENT = {
  0.0: 'rgba(0,0,0,0)',
  0.15: 'rgba(134,239,172,0.6)',
  0.35: 'rgba(74,222,128,0.75)',
  0.55: 'rgba(250,204,21,0.85)',
  0.75: 'rgba(251,146,60,0.9)',
  1.0: 'rgba(239,68,68,1)',
}

// ── 异步生成热力点（分批 + 进度回调） ────────────────────
async function buildHeatPoints(
  myToken: number,
  onProgress: (p: number, hint: string) => void,
): Promise<[number, number, number][] | null> {
  const allValid = institutions.value
  const base = dataLevel.value === 'full' ? allValid : allValid.slice(0, maxDataCount.value)
  const points: [number, number, number][] = []

  function seededRand(seed: number, idx: number): number {
    const x = Math.sin(seed * 9301 + idx * 49297 + 233) * 93847
    return x - Math.floor(x)
  }

  const total = base.length
  const batch = 200

  for (let i = 0; i < total; i++) {
    // 旧任务取消
    if (myToken !== renderToken) return null

    const inst = base[i]!
    const idNum = parseInt(inst.id.replace(/\D/g, '').slice(-6) || '1', 10)
    // 社区记录无床位字段；机构按 bedsCount，否则 0
    const beds = inst.dataSource === 'institution' ? inst.bedsCount || 0 : 0
    const weight = weightMode.value === 'beds' ? beds || 1 : 1

    points.push([inst.lat, inst.lng, weight])

    const spreadBase = dataLevel.value === 'fast' ? 3 : dataLevel.value === 'normal' ? 5 : 6
    const spread =
      weightMode.value === 'beds'
        ? Math.min(Math.ceil((beds || 10) / 25), spreadBase + 4)
        : spreadBase

    const distBase = dataLevel.value === 'fast' ? 0.01 : 0.015

    for (let k = 0; k < spread; k++) {
      const angle = seededRand(idNum, k * 2) * Math.PI * 2
      const dist = seededRand(idNum, k * 2 + 1) * distBase
      const w = weight * (0.3 + seededRand(idNum, k + 100) * 0.5)
      points.push([inst.lat + Math.sin(angle) * dist, inst.lng + Math.cos(angle) * dist, w])
    }

    if (i % batch === 0) {
      onProgress(Math.round((i / total) * 100), `${i} / ${total}`)
      // 让出主线程
      await new Promise((r) => setTimeout(r, 0))
    }
  }

  onProgress(100, `${total} / ${total}`)
  return points
}

// ── 重绘热力图（异步 + 版本号取消） ───────────────────────
// 用于：数据/筛选/数据量级/权重模式 改变时重新计算点位
async function redrawHeatmap() {
  if (!map || !L) return

  // 启动新版本，旧任务自我取消
  renderToken += 1
  const myToken = renderToken

  // 先看一下数据规模，决定是否显示进度条
  const items = institutions.value
  const targetCount =
    dataLevel.value === 'full' ? items.length : Math.min(items.length, maxDataCount.value)
  const useProgress = targetCount > 500

  if (useProgress) {
    showProgressDeferred('生成热力点位', `共 ${targetCount} 个点位`)
  } else {
    hideProgress()
  }

  try {
    const points = await buildHeatPoints(myToken, (p, hint) => {
      if (myToken !== renderToken) return
      if (useProgress) {
        analysisProgress.value = p
        analysisHint.value = hint
      }
    })

    // 旧任务被取消（用户已切换数据/筛选）：直接退出，让新任务接管 UI
    if (points === null || myToken !== renderToken) return

    if (!map) return

    cachedPoints = points
    currentPoints.value = points.length
    maxWeight.value = points.length > 0 ? Math.max(...points.map((p) => p[2])) : 1

    // 没有点位（如未选省份）：清掉旧图层
    if (points.length === 0) {
      if (heatLayer) {
        map.removeLayer(heatLayer)
        heatLayer = null
      }
      return
    }

    // 应用图层（leaflet.heat 内部渲染较慢，再次让出主线程一次）
    if (useProgress) {
      analysisStage.value = '渲染热力图层'
      analysisHint.value = `${points.length} 个点位`
      analysisProgress.value = 100
    }
    await new Promise((r) => setTimeout(r, 0))
    if (myToken !== renderToken || !map) return
    applyHeatLayer(points)

    // 自动调整视野
    try {
      const validPts = points.filter((p) => p[0] !== 0 && p[1] !== 0).slice(0, 500)
      if (validPts.length > 0) {
        map.fitBounds(L.latLngBounds(validPts.map((p) => [p[0], p[1]])), {
          padding: [30, 30],
          maxZoom: 13,
          animate: true,
        })
      }
    } catch {}
  } finally {
    // 只有"自己仍是最新 token"时才关闭遮罩；
    // 否则让新任务自己负责 UI 状态
    if (myToken === renderToken) {
      hideProgress()
    }
  }
}

// ── 仅重建热力图层（不重新计算点位） ──────────────────────
// 用于：拖动热力半径滑块释放时
function restyleHeatLayer() {
  if (!map || !L || cachedPoints.length === 0) return
  applyHeatLayer(cachedPoints)
}

// 构造并挂载热力图层（不显示进度条，瞬时完成）
function applyHeatLayer(points: [number, number, number][]) {
  if (heatLayer) map.removeLayer(heatLayer)

  heatLayer = (L as any).heatLayer(points, {
    radius: heatRadius.value,
    blur: Math.round(heatRadius.value * 0.8),
    maxZoom: 17,
    max: maxWeight.value || 1,
    minOpacity: 0.01,
    gradient: HEAT_GRADIENT,
  })
  heatLayer.addTo(map)

  requestAnimationFrame(() => {
    const canvas = heatLayer._canvas as HTMLCanvasElement | undefined
    if (canvas) canvas.style.opacity = String(heatOpacity.value)
  })
}

// 拖动半径滑块时（input 事件，频繁触发）：节流地仅重建图层、不进度条
let radiusRebuildTimer: ReturnType<typeof setTimeout> | null = null
function onRadiusInput() {
  if (radiusRebuildTimer) clearTimeout(radiusRebuildTimer)
  radiusRebuildTimer = setTimeout(() => {
    restyleHeatLayer()
    radiusRebuildTimer = null
  }, 60)
}

function onOpacityInput() {
  if (heatLayer?._canvas) {
    ;(heatLayer._canvas as HTMLCanvasElement).style.opacity = String(heatOpacity.value)
  }
}

// ── 初始化地图 ────────────────────────────────────────────
function initMap() {
  if (!mapRef.value || !L) return

  map = L.map(mapRef.value, {
    center: [35.0, 105.0],
    zoom: 5,
    zoomControl: false,
    attributionControl: false,
  })

  L.control.zoom({ position: 'bottomright' }).addTo(map)

  tileLayer = L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    {
      maxZoom: 18,
      minZoom: 3,
      subdomains: ['1', '2', '3', '4'],
    },
  ).addTo(map)

  loading.value = false

  // 数据已加载则立即绘制，否则等待
  if (institutions.value.length > 0) {
    redrawHeatmap()
  }
}

function waitFor(key: string, timeout = 6000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      if ((window as any)[key]) return resolve()
      if (Date.now() - start > timeout) return reject(new Error(`${key} 超时`))
      setTimeout(tick, 80)
    }
    tick()
  })
}

onMounted(async () => {
  try {
    await waitFor('L')
    await new Promise<void>((resolve) => {
      const check = () => ((L as any).heatLayer ? resolve() : setTimeout(check, 80))
      check()
    })
    initMap()
  } catch (e) {
    console.warn('地图库加载失败', e)
    loading.value = false
  }
  window.addEventListener('resize', () => map?.invalidateSize({ animate: false }))
})

onUnmounted(() => {
  if (map) {
    map.remove()
    map = null
  }
})

// ── 监听数据变化 ──────────────────────────────────────────
// 直接监听 institutions（已包含省份/城市/数据量级三重过滤）
watch(institutions, () => {
  if (map) redrawHeatmap()
})
</script>

<style scoped>
/* ── 页面容器 ─────────────────────────────────────────────── */
.heatmap-page {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
}

/* ── 配置卡片（磨砂玻璃） ─────────────────────────────────── */
.config-card {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 1000;
  width: 260px;
  background: rgba(30, 36, 51, 0.92);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 16px;
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.4),
    0 2px 8px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 rgba(16, 185, 129, 0.1);
  overflow: hidden;
  transition: box-shadow 0.3s ease;
}

.config-card:hover {
  box-shadow:
    0 12px 40px rgba(16, 185, 129, 0.3),
    0 4px 12px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(16, 185, 129, 0.15);
}

/* ── 卡片标题 ─────────────────────────────────────────────── */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.1));
  border-bottom: 1px solid rgba(16, 185, 129, 0.25);
  cursor: pointer;
  user-select: none;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 7px;
}

.header-icon {
  font-size: 16px;
  line-height: 1;
}

.header-title {
  font-size: 14px;
  font-weight: 700;
  color: #10b981;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.collapse-btn {
  font-size: 10px;
  color: #10b981;
  font-weight: 700;
}

/* ── 卡片内容 ─────────────────────────────────────────────── */
.card-body {
  padding: 14px;
}

.config-section {
  margin-bottom: 4px;
}

.config-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #cbd5e1;
  margin: 0 0 10px 0;
}

.label-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  flex-shrink: 0;
}

.config-value {
  margin-left: auto;
  font-size: 13px;
  font-weight: 700;
  color: #10b981;
}

.data-level-hint {
  margin-top: 6px;
  font-size: 11px;
  color: #94a3b8;
  text-align: center;
  padding: 4px 8px;
  background: rgba(16, 185, 129, 0.08);
  border-radius: 6px;
}

/* ── Radio 按钮组覆盖 ─────────────────────────────────────── */
:deep(.el-radio-group) {
  width: 100%;
  display: flex;
}

:deep(.el-radio-button) {
  flex: 1;
}

:deep(.el-radio-button__inner) {
  width: 100%;
  font-size: 12px;
  padding: 6px 0;
  border-color: #d1fae5 !important;
  color: #475569;
}

:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: #10b981 !important;
  border-color: #10b981 !important;
  box-shadow: -1px 0 0 0 #10b981 !important;
  color: white !important;
}

/* ── Slider 覆盖 ──────────────────────────────────────────── */
:deep(.el-slider__runway) {
  background: #d1fae5;
  height: 4px;
}

:deep(.el-slider__bar) {
  background: linear-gradient(90deg, #34d399, #10b981);
  height: 4px;
}

:deep(.el-slider__button) {
  border-color: #10b981;
  width: 14px;
  height: 14px;
}

.slider-range {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #94a3b8;
  margin-top: 2px;
}

/* ── 分割线 ───────────────────────────────────────────────── */
.config-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.25), transparent);
  margin: 12px 0;
}

/* ── 统计格 ───────────────────────────────────────────────── */
.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 4px;
}

.stat-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 10px;
  padding: 8px 4px;
}

.stat-num {
  font-size: 16px;
  font-weight: 700;
  color: #10b981;
  line-height: 1.2;
}

.stat-desc {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 3px;
}

/* ── 折叠动画 ─────────────────────────────────────────────── */
.card-slide-enter-active,
.card-slide-leave-active {
  transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.card-slide-enter-from,
.card-slide-leave-to {
  max-height: 0;
  opacity: 0;
}

.card-slide-enter-to,
.card-slide-leave-from {
  max-height: 500px;
  opacity: 1;
}

/* ── 色带图例 ─────────────────────────────────────────────── */
.gradient-legend {
  position: absolute;
  bottom: 40px;
  right: 16px;
  z-index: 1000;
  background: rgba(30, 36, 51, 0.92);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  min-width: 160px;
}

.legend-title {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
  text-align: center;
}

.legend-bar {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(
    90deg,
    rgba(134, 239, 172, 0.6) 0%,
    rgba(74, 222, 128, 0.75) 30%,
    rgba(250, 204, 21, 0.85) 55%,
    rgba(251, 146, 60, 0.9) 75%,
    rgba(239, 68, 68, 1) 100%
  );
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
}

.legend-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 5px;
  font-size: 11px;
  color: #94a3b8;
  font-weight: 500;
}

/* ── 加载遮罩 ─────────────────────────────────────────────── */
.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(26, 31, 46, 0.88);
  gap: 14px;
  font-size: 14px;
  color: #94a3b8;
  z-index: 2000;
}

.loading-ring {
  width: 40px;
  height: 40px;
  border: 3px solid #d1fae5;
  border-top-color: #10b981;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ── 遮罩淡出 ─────────────────────────────────────────────── */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ── Leaflet 缩放控件 ─────────────────────────────────────── */
:deep(.leaflet-control-zoom) {
  border: none !important;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1) !important;
  border-radius: 10px !important;
  overflow: hidden;
}

:deep(.leaflet-control-zoom a) {
  color: #334155 !important;
  font-weight: 700 !important;
  border: none !important;
  border-bottom: 1px solid #f1f5f9 !important;
}

:deep(.leaflet-control-zoom a:last-child) {
  border-bottom: none !important;
}

:deep(.leaflet-control-zoom a:hover) {
  background: #f0fdf4 !important;
  color: #10b981 !important;
}
</style>

<style>
/* Heatmap 响应式 */
@media (max-width: 900px) {
  .config-card {
    width: 220px !important;
  }
}

@media (max-width: 600px) {
  /* 配置卡片改为底部浮层 */
  .config-card {
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    top: auto !important;
    width: 100% !important;
    border-radius: 16px 16px 0 0 !important;
    max-height: 55vh;
    overflow-y: auto;
    z-index: 1001;
  }
  .card-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 16px;
  }
  .config-divider {
    display: none;
  }
  .gradient-legend {
    bottom: auto !important;
    top: 16px !important;
    right: 16px !important;
    min-width: 120px !important;
  }
}
</style>
