<template>
  <div class="eval-page">
    <!-- ── 左侧权重面板 ── -->
    <div class="weight-panel">
      <div class="panel-header">
        <span class="panel-icon">⚖️</span>
        <span class="panel-title">AHP 权重配置</span>
        <el-tag size="small" type="success" effect="light">{{ currentLocationName }}</el-tag>
      </div>

      <!-- 权重总和提示 -->
      <div class="weight-sum-bar" :class="{ valid: weightSum === 100, invalid: weightSum !== 100 }">
        <span class="sum-label">权重总和</span>
        <span class="sum-val">{{ weightSum }} / 100</span>
        <span class="sum-icon">{{ weightSum === 100 ? '✓' : '!' }}</span>
      </div>

      <!-- 三个因子 slider -->
      <div class="factor-list">
        <div v-for="(factor, idx) in factors" :key="factor.key" class="factor-item">
          <div class="factor-header">
            <span class="factor-dot" :style="{ background: factor.color }"></span>
            <span class="factor-name">{{ factor.label }}</span>
            <span class="factor-weight">{{ factor.weight }}%</span>
          </div>
          <el-slider
            v-model="factor.weight"
            :min="0"
            :max="100"
            :step="1"
            :show-tooltip="false"
            :style="`--slider-color: ${factor.color}`"
            class="factor-slider"
            @change="onWeightChange(idx)"
          />
          <div class="factor-desc">{{ factor.desc }}</div>
        </div>
      </div>

      <div class="panel-divider"></div>

      <!-- 快捷预设 -->
      <div class="preset-section">
        <p class="preset-label">快捷预设</p>
        <div class="preset-btns">
          <button
            v-for="p in presets"
            :key="p.name"
            class="preset-btn"
            @click="applyPreset(p.weights)"
          >
            {{ p.name }}
          </button>
        </div>
      </div>

      <div class="panel-divider"></div>

      <!-- 数据量级 -->
      <div class="preset-section">
        <p class="preset-label">分析数据量</p>
        <el-radio-group v-model="dataLevel" size="small" class="data-level-radio">
          <el-radio-button value="fast">快速</el-radio-button>
          <el-radio-button value="normal">标准</el-radio-button>
          <el-radio-button value="full">完整</el-radio-button>
        </el-radio-group>
        <div class="data-level-hint">{{ dataLevelHint }}</div>
      </div>

      <div class="panel-divider"></div>

      <!-- 排行榜 -->
      <div class="rank-section">
        <p class="rank-label">
          <span>综合得分排行</span>
          <span class="rank-count">TOP {{ Math.min(rankList.length, 5) }}</span>
        </p>
        <div class="rank-list">
          <div
            v-for="(item, i) in rankList.slice(0, 5)"
            :key="item.id"
            class="rank-item"
            @click="openDrawer(item)"
          >
            <span class="rank-no" :class="`rank-${i + 1}`">{{ i + 1 }}</span>
            <div class="rank-info">
              <span class="rank-name">{{ item.name }}</span>
              <div class="rank-bar-wrap">
                <div
                  class="rank-bar"
                  :style="{
                    width: `${(item.totalScore / 100) * 100}%`,
                    background: scoreColor(item.totalScore),
                  }"
                ></div>
              </div>
            </div>
            <span class="rank-score" :style="{ color: scoreColor(item.totalScore) }">
              {{ item.totalScore }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- ── 右侧地图 ── -->
    <div class="map-area">
      <div ref="mapRef" class="map-container"></div>

      <!-- 气泡图例 -->
      <div class="bubble-legend">
        <div class="legend-title">综合得分</div>
        <div class="legend-gradient"></div>
        <div class="legend-labels"><span>低</span><span>中</span><span>高</span></div>
        <div class="legend-size-row">
          <div class="size-demo">
            <div class="size-circle small"></div>
            <span>低分</span>
          </div>
          <div class="size-demo">
            <div class="size-circle large"></div>
            <span>高分</span>
          </div>
        </div>
      </div>

      <!-- 进度条遮罩 -->
      <AnalysisProgress
        :visible="analysisRunning"
        :progress="analysisProgress"
        :stage="analysisStage"
        :hint="analysisHint"
      />

      <!-- 加载遮罩 -->
      <transition name="fade">
        <div v-if="mapLoading" class="map-loading">
          <div class="loading-ring"></div>
          <span>地图初始化...</span>
        </div>
      </transition>
    </div>

    <!-- ── 详情抽屉 ── -->
    <el-drawer
      v-model="drawerVisible"
      :title="drawerInst?.name ?? ''"
      direction="rtl"
      size="380px"
      :append-to-body="true"
    >
      <template #header>
        <div class="drawer-header">
          <div class="drawer-title-row">
            <span class="drawer-name">{{ drawerInst?.name }}</span>
            <el-tag
              size="small"
              :style="{
                background: scoreColor(drawerInst?.totalScore ?? 0) + '20',
                color: scoreColor(drawerInst?.totalScore ?? 0),
                border: 'none',
              }"
            >
              综合 {{ drawerInst?.totalScore }} 分
            </el-tag>
          </div>
          <p class="drawer-addr">📍 {{ drawerInst?.address }}</p>
        </div>
      </template>

      <div class="drawer-body">
        <!-- 雷达图 -->
        <div ref="radarRef" class="radar-chart"></div>

        <!-- 因子得分明细 -->
        <div class="score-detail">
          <p class="detail-title">各因子得分明细</p>
          <div v-for="factor in factors" :key="factor.key" class="detail-row">
            <div class="detail-left">
              <span class="detail-dot" :style="{ background: factor.color }"></span>
              <span class="detail-name">{{ factor.label }}</span>
            </div>
            <div class="detail-right">
              <div class="detail-bar-wrap">
                <div
                  class="detail-bar"
                  :style="{
                    width: `${drawerInst?.scores[factor.key] ?? 0}%`,
                    background: factor.color,
                  }"
                ></div>
              </div>
              <span class="detail-score">{{ drawerInst?.scores[factor.key] ?? 0 }}</span>
              <span class="detail-weight">×{{ factor.weight }}%</span>
            </div>
          </div>
        </div>

        <!-- 基础信息 -->
        <div class="basic-info">
          <p class="detail-title">基础信息</p>
          <div class="info-grid">
            <div class="info-cell">
              <span class="info-key">机构类型</span>
              <span class="info-val">{{ drawerInst?.type }}</span>
            </div>
            <div class="info-cell">
              <span class="info-key">床位数量</span>
              <span class="info-val">{{ drawerInst?.beds }} 张</span>
            </div>
            <div class="info-cell">
              <span class="info-key">服务评分</span>
              <span class="info-val">⭐ {{ drawerInst?.rating }}</span>
            </div>
            <div class="info-cell">
              <span class="info-key">联系电话</span>
              <span class="info-val">{{ drawerInst?.phone }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useDataStore } from '@/stores/data'
import { useRealData } from '@/composables/useRealData'
import { filterGeoOutliers } from '@/utils/geoOutlierFilter'
import AnalysisProgress from '@/components/AnalysisProgress.vue'
import type { AnyRecord, InstitutionRecord } from '@/types/data'

// ── 类型声明 ──────────────────────────────────────────────
declare const L: any
declare const echarts: any

// ── 数据接入 ──────────────────────────────────────────────
const dataStore = useDataStore()
const { currentLocationName } = useRealData()

// ── 数据量级（与热力图保持一致） ─────────────────────────
const dataLevel = ref<'fast' | 'normal' | 'full'>('normal')

const dataLevelHint = computed(() => {
  if (dataLevel.value === 'fast') return '最多 1000 条 · 秒级渲染'
  if (dataLevel.value === 'normal') return '最多 3000 条 · 推荐使用'
  return '全部数据 · 大数据量时可能稍慢'
})

const dataLevelLimit = computed(() => {
  if (dataLevel.value === 'fast') return 1000
  if (dataLevel.value === 'normal') return 3000
  return Infinity
})

// ── 进度条 ────────────────────────────────────────────────
// analysisRunning 用 v-if 显示遮罩，仅在长任务时才出现
const analysisRunning = ref(false)
const analysisProgress = ref(0)
const analysisStage = ref('')
const analysisHint = ref('')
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

// ── 使用全部数据并应用异常值过滤 ────────────────────────
// 与"数据查询"页面保持一致：使用 filteredAll（机构 + 社区）
const institutions = computed<AnyRecord[]>(() => {
  // 没有选择省份时，不显示任何点位（避免无意识加载全国数据）
  if (!dataStore.filterProvince) return []

  // 1. 基础过滤：只过滤无效坐标
  const baseFiltered = dataStore.filteredAll.filter((i) => i.lat !== 0 && i.lng !== 0)

  // 2. 选择了具体城市时，剔除地理异常值
  let cleaned: AnyRecord[]
  if (dataStore.filterCity && baseFiltered.length > 10) {
    cleaned = filterGeoOutliers(baseFiltered, {
      madThreshold: 3,
      debug: false,
    })
  } else {
    cleaned = baseFiltered
  }

  // 3. 应用数据量级限制
  const limit = dataLevelLimit.value
  if (cleaned.length <= limit) return cleaned
  // 等步长采样，保留分布均匀
  const step = cleaned.length / limit
  const sampled: AnyRecord[] = []
  for (let i = 0; i < limit; i++) {
    sampled.push(cleaned[Math.floor(i * step)]!)
  }
  return sampled
})

// ── 数据类型（兼容旧接口） ────────────────────────────────
interface ScoredInst {
  id: string
  name: string
  lat: number
  lng: number
  scores: Record<string, number>
  totalScore: number
  // 兼容旧模板字段
  type: string
  address: string
  beds: number
  phone: string
  rating: number
}

// ── 因子配置 ──────────────────────────────────────────────
const factors = ref([
  {
    key: 'medical',
    label: '医疗便利度',
    desc: '周边医疗机构密度与可达性',
    weight: 40,
    color: '#10b981',
  },
  {
    key: 'ecology',
    label: '生态环境',
    desc: '绿化覆盖率与空气质量指数',
    weight: 35,
    color: '#3b82f6',
  },
  {
    key: 'traffic',
    label: '交通便利度',
    desc: '公共交通站点覆盖与道路通达性',
    weight: 25,
    color: '#f59e0b',
  },
])

// ── 权重总和 ──────────────────────────────────────────────
const weightSum = computed(() => factors.value.reduce((s, f) => s + f.weight, 0))

// ── 快捷预设 ──────────────────────────────────────────────
const presets = [
  { name: '均等权重', weights: [34, 33, 33] },
  { name: '医疗优先', weights: [60, 25, 15] },
  { name: '生态优先', weights: [20, 60, 20] },
  { name: '交通优先', weights: [20, 20, 60] },
]

function applyPreset(weights: number[]) {
  factors.value.forEach((f, i) => {
    f.weight = weights[i]
  })
  recalcAndRedraw()
}

// ── 权重联动逻辑 ──────────────────────────────────────────
// 调整第 idx 个因子后，按其余两个因子的当前比例分配剩余权重
function onWeightChange(idx: number) {
  const changed = factors.value[idx].weight
  const remaining = 100 - changed
  const others = factors.value.filter((_, i) => i !== idx)
  const otherSum = others.reduce((s, f) => s + f.weight, 0)

  if (otherSum === 0) {
    // 其余两个都是 0，平均分配
    others.forEach((f) => {
      f.weight = Math.round(remaining / 2)
    })
    // 修正舍入误差
    const diff = 100 - factors.value.reduce((s, f) => s + f.weight, 0)
    if (diff !== 0) others[0].weight += diff
  } else {
    // 按比例分配
    let allocated = 0
    others.forEach((f, i) => {
      if (i < others.length - 1) {
        const w = Math.round((f.weight / otherSum) * remaining)
        f.weight = w
        allocated += w
      } else {
        f.weight = remaining - allocated
      }
    })
  }

  // 边界保护
  factors.value.forEach((f) => {
    f.weight = Math.max(0, Math.min(100, f.weight))
  })

  recalcAndRedraw()
}

// ── 确定性伪随机因子得分 ──────────────────────────────────
function factorScore(id: number, key: string): number {
  const seed = id * 1000 + key.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const x = Math.sin(seed) * 43758.5453
  const raw = x - Math.floor(x)
  return Math.round(50 + raw * 45)
}

// ── 计算所有机构综合得分 ──────────────────────────────────
function calcScores(items: AnyRecord[]): ScoredInst[] {
  return items.map((inst) => {
    const scores: Record<string, number> = {}
    let total = 0
    // 用 id 字符串的数字部分做种子
    const idNum = parseInt(inst.id.replace(/\D/g, '').slice(-8) || '1', 10)
    for (const f of factors.value) {
      const s = factorScore(idNum, f.key)
      scores[f.key] = s
      total += s * (f.weight / 100)
    }
    // 兼容机构 / 社区两种记录
    const isInst = inst.dataSource === 'institution'
    const beds = isInst ? (inst as InstitutionRecord).bedsCount : 0
    const type = inst.tagList[0] || (isInst ? '养老机构' : '社区服务')
    return {
      id: inst.id,
      name: inst.name,
      lat: inst.lat,
      lng: inst.lng,
      // 兼容旧模板字段
      type,
      address: inst.address || inst.detailAddress,
      beds,
      phone: '',
      rating: parseFloat((3.5 + (idNum % 15) / 10).toFixed(1)),
      scores,
      totalScore: Math.round(total),
    }
  })
}

// ── 得分颜色映射（低→蓝色，高→红色） ────────────────────
function scoreColor(score: number): string {
  // 50-95 映射到颜色
  const t = Math.max(0, Math.min(1, (score - 50) / 45))
  // 蓝色 #3b82f6 → 红色 #ef4444
  const r = Math.round(59 + (239 - 59) * t)
  const g = Math.round(130 + (68 - 130) * t)
  const b = Math.round(246 + (68 - 246) * t)
  return `rgb(${r},${g},${b})`
}

// ── 气泡半径映射（8-28px） ────────────────────────────────
function bubbleRadius(score: number): number {
  const t = Math.max(0, Math.min(1, (score - 50) / 45))
  return Math.round(8 + t * 20)
}

// ── 排行榜 ────────────────────────────────────────────────
const rankList = ref<ScoredInst[]>([])

// ── 地图 ──────────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const mapLoading = ref(true)
let map: any = null
let bubbleLayer: any = null
// 渲染版本号：每次启动新的 drawBubbles 时 +1，旧任务发现版本不一致就放弃
let renderToken = 0

// ── 抽屉 ──────────────────────────────────────────────────
const drawerVisible = ref(false)
const drawerInst = ref<ScoredInst | null>(null)
const radarRef = ref<HTMLElement | null>(null)
let radarChart: any = null

// ── 绘制气泡（修复竞态：旧任务用版本号自我取消） ───────
// 注意：调用方 recalcAndRedraw 已经分配了 renderToken，drawBubbles 不再自增，
// 而是复用当前 token。这样数据计算和气泡渲染共用一个生命周期，
// 用户切换筛选时整套流程一起被取消。
function drawBubbles(scored: ScoredInst[], useProgress = true) {
  if (!map) return
  const myToken = renderToken

  // 1. 旧 layer 立即从地图移除
  if (bubbleLayer) {
    map.removeLayer(bubbleLayer)
    bubbleLayer = null
  }

  const layer = L.layerGroup()
  bubbleLayer = layer

  if (useProgress) {
    analysisStage.value = '绘制评分气泡'
    analysisHint.value = `共 ${scored.length} 个评分点位`
  }

  const total = scored.length
  if (total === 0) {
    hideProgress()
    return
  }

  // 分批添加标记，避免一次性渲染过多导致卡顿
  const batchSize = 100
  let currentIndex = 0

  function addBatch() {
    // 如果 token 已变（用户切换了筛选/数据量），放弃旧任务
    if (myToken !== renderToken) return

    const end = Math.min(currentIndex + batchSize, total)

    for (let i = currentIndex; i < end; i++) {
      const inst = scored[i]
      if (!inst) continue

      const color = scoreColor(inst.totalScore)
      const radius = bubbleRadius(inst.totalScore)

      const marker = L.circleMarker([inst.lat, inst.lng], {
        radius,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 0.9,
        fillOpacity: 0.82,
      })

      // hover tooltip
      marker.bindTooltip(
        `<b>${inst.name}</b><br>综合得分：<b style="color:${color}">${inst.totalScore}</b>`,
        { direction: 'top', className: 'bubble-tooltip' },
      )

      // 点击打开抽屉
      marker.on('click', () => openDrawer(inst))

      layer.addLayer(marker)
    }

    currentIndex = end
    if (useProgress) {
      // 50% 起步（评分阶段已结束），50%-100% 用于绘制
      analysisProgress.value = 50 + Math.round((currentIndex / total) * 50)
      analysisHint.value = `已渲染 ${currentIndex} / ${total}`
    }

    if (currentIndex < total) {
      requestAnimationFrame(addBatch)
    } else {
      // 完成时再次确认 token 没变才挂图
      if (myToken === renderToken) {
        layer.addTo(map)
      }
      hideProgress()
    }
  }

  addBatch()
}

// ── 重新计算并重绘（异步分批 + 进度反馈） ─────────────────
async function recalcAndRedraw() {
  // 启一个新版本号，旧任务自我退出
  renderToken += 1
  const myToken = renderToken

  // 让出主线程，让 UI 更新进度条
  await new Promise((r) => setTimeout(r, 0))
  if (myToken !== renderToken) return

  // 使用 institutions.value（已应用 filteredAll → MAD → dataLevel 三层过滤）
  const items = institutions.value
  if (items.length === 0) {
    rankList.value = []
    if (bubbleLayer) {
      map?.removeLayer(bubbleLayer)
      bubbleLayer = null
    }
    hideProgress()
    return
  }

  // 数据量较小时（≤300）跳过进度条，秒级完成
  const useProgress = items.length > 300
  if (useProgress) {
    showProgressDeferred('计算综合得分', `共 ${items.length} 个点位`)
  } else {
    hideProgress()
  }

  // 分批计算评分
  const scored: ScoredInst[] = []
  const batchSize = 500
  for (let i = 0; i < items.length; i += batchSize) {
    if (myToken !== renderToken) return
    const batch = items.slice(i, i + batchSize)
    scored.push(...calcScores(batch))
    if (useProgress) {
      analysisProgress.value = Math.round(
        (Math.min(i + batchSize, items.length) / items.length) * 50,
      )
      analysisHint.value = `${Math.min(i + batchSize, items.length)} / ${items.length}`
    }
    if (i % (batchSize * 4) === 0) {
      await new Promise((r) => setTimeout(r, 0))
    }
  }

  if (myToken !== renderToken) return

  rankList.value = [...scored].sort((a, b) => b.totalScore - a.totalScore)

  if (drawerVisible.value && drawerInst.value) {
    const updated = scored.find((s) => s.id === drawerInst.value!.id)
    if (updated) {
      drawerInst.value = updated
      nextTick(() => renderRadar(updated))
    }
  }

  // drawBubbles 接管 token 与 UI 状态
  drawBubbles(scored, useProgress)
}

// ── 打开抽屉 ──────────────────────────────────────────────
function openDrawer(inst: ScoredInst) {
  drawerInst.value = inst
  drawerVisible.value = true
  nextTick(() => renderRadar(inst))
}

// ── 渲染雷达图 ────────────────────────────────────────────
function renderRadar(inst: ScoredInst) {
  if (!radarRef.value || !echarts) return

  if (!radarChart) {
    radarChart = echarts.init(radarRef.value)
  }

  const indicators = factors.value.map((f) => ({
    name: f.label,
    max: 100,
  }))

  const values = factors.value.map((f) => inst.scores[f.key] ?? 0)

  radarChart.setOption(
    {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderColor: '#e2e8f0',
        textStyle: { color: '#334155', fontSize: 12 },
      },
      radar: {
        indicator: indicators,
        shape: 'polygon',
        radius: '65%',
        center: ['50%', '52%'],
        splitNumber: 4,
        axisName: {
          color: '#475569',
          fontSize: 12,
          fontWeight: 600,
        },
        splitLine: {
          lineStyle: { color: '#e2e8f0', width: 1 },
        },
        splitArea: {
          areaStyle: {
            color: ['rgba(240,253,244,0.5)', 'rgba(255,255,255,0.3)'],
          },
        },
        axisLine: {
          lineStyle: { color: '#d1fae5' },
        },
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: values,
              name: inst.name,
              symbol: 'circle',
              symbolSize: 6,
              lineStyle: { color: '#10b981', width: 2 },
              areaStyle: {
                color: {
                  type: 'radial',
                  x: 0.5,
                  y: 0.5,
                  r: 0.5,
                  colorStops: [
                    { offset: 0, color: 'rgba(16,185,129,0.5)' },
                    { offset: 1, color: 'rgba(16,185,129,0.08)' },
                  ],
                },
              },
              itemStyle: {
                color: '#10b981',
                borderColor: '#ffffff',
                borderWidth: 2,
              },
            },
          ],
        },
      ],
    },
    true,
  )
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

  L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    {
      maxZoom: 18,
      minZoom: 3,
      subdomains: ['1', '2', '3', '4'],
    },
  ).addTo(map)

  mapLoading.value = false
  // 初始化时若已有数据（用户已选省份且加载完成）就立即渲染
  if (institutions.value.length > 0) recalcAndRedraw()
}

// ── 等待 CDN ──────────────────────────────────────────────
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

// ── 生命周期 ──────────────────────────────────────────────
onMounted(async () => {
  try {
    await waitFor('L')
    initMap()
  } catch (e) {
    console.warn('Leaflet 加载失败', e)
    mapLoading.value = false
  }
  window.addEventListener('resize', () => {
    map?.invalidateSize({ animate: false })
    radarChart?.resize()
  })
})

onUnmounted(() => {
  radarChart?.dispose()
  if (map) {
    map.remove()
    map = null
  }
})

// ── 监听数据变化 ──────────────────────────────────────────
// 直接监听 institutions（已包含省份/城市/数据量级三重过滤）
watch(institutions, () => {
  if (map) recalcAndRedraw()
})

// ── 抽屉关闭时销毁雷达图 ─────────────────────────────────
watch(drawerVisible, (v) => {
  if (!v) {
    radarChart?.dispose()
    radarChart = null
  }
})
</script>

<style scoped>
/* ── 整体布局 ─────────────────────────────────────────────── */
.eval-page {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* ── 左侧权重面板 ─────────────────────────────────────────── */
.weight-panel {
  width: 300px;
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto;
  background: #1e2433;
  border-right: 1px solid rgba(16, 185, 129, 0.2);
  display: flex;
  flex-direction: column;
}

.weight-panel::-webkit-scrollbar {
  width: 4px;
}
.weight-panel::-webkit-scrollbar-track {
  background: transparent;
}
.weight-panel::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.3);
  border-radius: 2px;
}

/* ── 面板标题 ─────────────────────────────────────────────── */
.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px;
  background: rgba(30, 36, 51, 0.95);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  flex-shrink: 0;
}

.panel-icon {
  font-size: 18px;
}

.panel-title {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: #10b981;
}

/* ── 权重总和提示条 ───────────────────────────────────────── */
.weight-sum-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 600;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.weight-sum-bar.valid {
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
  border-bottom: 1px solid rgba(16, 185, 129, 0.3);
}

.weight-sum-bar.invalid {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border-bottom: 1px solid rgba(239, 68, 68, 0.3);
}

.sum-label {
  flex: 1;
}
.sum-val {
  font-size: 14px;
  font-weight: 700;
}
.sum-icon {
  font-size: 14px;
}

/* ── 因子列表 ─────────────────────────────────────────────── */
.factor-list {
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex-shrink: 0;
}

.factor-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.factor-header {
  display: flex;
  align-items: center;
  gap: 7px;
}

.factor-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.factor-name {
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.factor-weight {
  font-size: 14px;
  font-weight: 700;
  color: #10b981;
  min-width: 36px;
  text-align: right;
}

.factor-desc {
  font-size: 11px;
  color: #94a3b8;
  padding-left: 15px;
  line-height: 1.4;
}

/* ── Slider 颜色覆盖（通过 CSS 变量） ────────────────────── */
.factor-slider :deep(.el-slider__runway) {
  background: rgba(30, 36, 51, 0.8);
  height: 5px;
}

.factor-slider :deep(.el-slider__bar) {
  background: var(--slider-color, #10b981);
  height: 5px;
}

.factor-slider :deep(.el-slider__button) {
  border-color: var(--slider-color, #10b981);
  width: 14px;
  height: 14px;
  transition: transform 0.15s ease;
}

.factor-slider :deep(.el-slider__button:hover) {
  transform: scale(1.3);
}

/* ── 分割线 ───────────────────────────────────────────────── */
.panel-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, #e2e8f0, transparent);
  margin: 4px 0;
  flex-shrink: 0;
}

/* ── 快捷预设 ─────────────────────────────────────────────── */
.preset-section {
  padding: 10px 16px 12px;
  flex-shrink: 0;
}

.preset-label {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 8px 0;
}

.preset-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.preset-btn {
  padding: 6px 0;
  border: 1.5px solid rgba(16, 185, 129, 0.3);
  border-radius: 8px;
  background: rgba(30, 36, 51, 0.5);
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.preset-btn:hover {
  border-color: #10b981;
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
}

/* ── 数据量级单选 ─────────────────────────────────────────── */
.data-level-radio {
  width: 100%;
  display: flex;
}
.data-level-radio :deep(.el-radio-button) {
  flex: 1;
}
.data-level-radio :deep(.el-radio-button__inner) {
  width: 100%;
  font-size: 12px;
  padding: 6px 0;
  border-color: rgba(16, 185, 129, 0.3) !important;
  color: #cbd5e1;
  background: rgba(30, 36, 51, 0.5) !important;
}
.data-level-radio :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: #10b981 !important;
  border-color: #10b981 !important;
  box-shadow: -1px 0 0 0 #10b981 !important;
  color: white !important;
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

/* ── 排行榜 ───────────────────────────────────────────────── */
.rank-section {
  padding: 10px 16px;
  flex: 1;
}

.rank-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 10px 0;
}

.rank-count {
  background: #f0fdf4;
  color: #10b981;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
}

.rank-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rank-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.2);
  cursor: pointer;
  transition: all 0.15s ease;
}

.rank-item:hover {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.1);
  transform: translateX(2px);
}

.rank-no {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
  background: rgba(148, 163, 184, 0.3);
  color: #cbd5e1;
}

.rank-1 {
  background: #fef3c7;
  color: #d97706;
}
.rank-2 {
  background: #f1f5f9;
  color: #64748b;
}
.rank-3 {
  background: #fef3c7;
  color: #b45309;
}

.rank-info {
  flex: 1;
  min-width: 0;
}

.rank-name {
  font-size: 12px;
  font-weight: 600;
  color: #e2e8f0;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}

.rank-bar-wrap {
  height: 4px;
  background: rgba(30, 36, 51, 0.8);
  border-radius: 2px;
  overflow: hidden;
}

.rank-bar {
  height: 100%;
  border-radius: 2px;
  transition: width 0.5s ease;
}

.rank-score {
  font-size: 14px;
  font-weight: 700;
  flex-shrink: 0;
}

/* ── 右侧地图 ─────────────────────────────────────────────── */
.map-area {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
}

/* ── 气泡图例 ─────────────────────────────────────────────── */
.bubble-legend {
  position: absolute;
  bottom: 40px;
  right: 16px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  min-width: 150px;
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

.legend-gradient {
  height: 10px;
  border-radius: 5px;
  background: linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899, #ef4444);
  margin-bottom: 4px;
}

.legend-labels {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #94a3b8;
  margin-bottom: 10px;
}

.legend-size-row {
  display: flex;
  justify-content: space-around;
  align-items: center;
}

.size-demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: #94a3b8;
}

.size-circle {
  border-radius: 50%;
  background: rgba(16, 185, 129, 0.5);
  border: 2px solid #10b981;
}

.size-circle.small {
  width: 12px;
  height: 12px;
}
.size-circle.large {
  width: 24px;
  height: 24px;
}

/* ── 加载遮罩 ─────────────────────────────────────────────── */
.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(248, 250, 252, 0.88);
  gap: 14px;
  font-size: 14px;
  color: #64748b;
  z-index: 2000;
}

.loading-ring {
  width: 36px;
  height: 36px;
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

/* ── 抽屉样式覆盖 ─────────────────────────────────────────── */
:deep(.el-drawer__header) {
  padding: 16px 20px 12px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 0;
}

:deep(.el-drawer__body) {
  padding: 0;
  overflow-y: auto;
}

.drawer-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.drawer-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.drawer-name {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  flex: 1;
}

.drawer-addr {
  font-size: 12px;
  color: #94a3b8;
  margin: 0;
}

/* ── 抽屉内容 ─────────────────────────────────────────────── */
.drawer-body {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.radar-chart {
  width: 100%;
  height: 260px;
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 14px;
}

/* ── 得分明细 ─────────────────────────────────────────────── */
.score-detail {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.detail-title {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 4px 0;
}

.detail-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-left {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 90px;
  flex-shrink: 0;
}

.detail-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.detail-name {
  font-size: 12px;
  color: #475569;
  font-weight: 500;
}

.detail-right {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-bar-wrap {
  flex: 1;
  height: 6px;
  background: rgba(30, 36, 51, 0.8);
  border-radius: 3px;
  overflow: hidden;
}

.detail-bar {
  height: 100%;
  border-radius: 3px;
  transition: width 0.5s ease;
}

.detail-score {
  font-size: 13px;
  font-weight: 700;
  color: #e2e8f0;
  min-width: 24px;
  text-align: right;
}

.detail-weight {
  font-size: 11px;
  color: #94a3b8;
  min-width: 36px;
}

/* ── 基础信息 ─────────────────────────────────────────────── */
.basic-info {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.info-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 8px;
  padding: 8px 10px;
}

.info-key {
  font-size: 10px;
  color: #94a3b8;
  font-weight: 500;
}

.info-val {
  font-size: 13px;
  color: #e2e8f0;
  font-weight: 600;
}
</style>

<style>
/* 气泡 tooltip（非 scoped） */
.bubble-tooltip {
  background: rgba(255, 255, 255, 0.96) !important;
  border: 1px solid #d1fae5 !important;
  border-radius: 8px !important;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1) !important;
  color: #334155 !important;
  font-size: 12px !important;
  padding: 7px 12px !important;
}
.bubble-tooltip::before {
  border-top-color: #d1fae5 !important;
}
</style>

<style>
/* Evaluation 响应式 */
@media (max-width: 1100px) {
  .weight-panel {
    width: 260px !important;
  }
}

@media (max-width: 768px) {
  .eval-page {
    flex-direction: column !important;
  }
  .weight-panel {
    width: 100% !important;
    height: auto !important;
    max-height: 45vh;
    border-right: none !important;
    border-bottom: 1px solid #e2e8f0;
    overflow-y: auto;
  }
  .map-area {
    flex: 1;
    min-height: 55vh;
  }
  .factor-list {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 8px;
    padding: 10px 12px !important;
  }
  .preset-btns {
    grid-template-columns: repeat(4, 1fr) !important;
  }
  .rank-section {
    display: none;
  }
  .bubble-legend {
    bottom: 8px !important;
    right: 8px !important;
    min-width: 120px !important;
  }
}

@media (max-width: 480px) {
  .factor-list {
    grid-template-columns: 1fr !important;
  }
  .weight-panel {
    max-height: 40vh;
  }
}
</style>
