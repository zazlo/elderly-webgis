<template>
  <div class="blindspot-page">
    <div class="side-panel">
      <div class="panel-title-bar">
        <span class="title-icon">&#x1F50D;</span>
        <span class="title-text">盲区体检</span>
        <el-tag size="small" type="success" effect="light" class="city-tag">
          {{ currentLocationName }}
        </el-tag>
      </div>

      <div class="panel-section">
        <p class="section-label"><span class="label-dot"></span>服务半径（米）</p>
        <el-input-number
          v-model="bufferRadius"
          :min="200"
          :max="5000"
          :step="100"
          controls-position="right"
          style="width: 100%"
        />
        <div class="radius-presets">
          <button
            v-for="p in presets"
            :key="p.val"
            class="preset-btn"
            :class="{ active: bufferRadius === p.val }"
            @click="bufferRadius = p.val"
          >
            {{ p.label }}
          </button>
        </div>
      </div>

      <div class="panel-section">
        <p class="section-label"><span class="label-dot"></span>分析范围</p>
        <el-radio-group v-model="analysisScope" size="small" style="width: 100%">
          <el-radio-button value="all" style="flex: 1">全部机构</el-radio-button>
          <el-radio-button value="nursing" style="flex: 1">仅养老院</el-radio-button>
        </el-radio-group>
      </div>

      <div class="panel-section">
        <p class="section-label"><span class="label-dot"></span>分析数据量</p>
        <el-radio-group v-model="dataLevel" size="small" style="width: 100%">
          <el-radio-button value="fast" style="flex: 1">快速</el-radio-button>
          <el-radio-button value="normal" style="flex: 1">标准</el-radio-button>
          <el-radio-button value="full" style="flex: 1">完整</el-radio-button>
        </el-radio-group>
        <div class="data-level-hint">{{ dataLevelHint }}</div>
      </div>

      <button
        class="run-btn"
        :class="{ loading: analyzing }"
        :disabled="analyzing"
        @click="runAnalysis"
      >
        <span v-if="!analyzing" class="btn-content">
          <span class="btn-icon">&#x25B6;</span>执行盲区分析
        </span>
        <span v-else class="btn-content"> <span class="btn-spinner"></span>分析中... </span>
      </button>

      <transition name="result-fade">
        <div v-if="analyzed" class="result-area">
          <div class="gauge-wrap">
            <div ref="gaugeRef" class="gauge-chart"></div>
          </div>

          <div class="coverage-bar-wrap">
            <div class="coverage-bar-label">
              <span>服务覆盖率</span>
              <span class="coverage-pct green">{{ coverageRate }}%</span>
            </div>
            <el-progress
              :percentage="coverageRate"
              :stroke-width="10"
              :color="coverageColor"
              :show-text="false"
            />
            <div class="coverage-bar-label" style="margin-top: 8px">
              <span>盲区占比</span>
              <span class="coverage-pct red">{{ blindRate }}%</span>
            </div>
            <el-progress
              :percentage="blindRate"
              :stroke-width="10"
              color="#ef4444"
              :show-text="false"
            />
          </div>

          <div class="metric-grid">
            <div class="metric-card">
              <span class="metric-val green">{{ coverageRate }}%</span>
              <span class="metric-key">覆盖率</span>
            </div>
            <div class="metric-card">
              <span class="metric-val red">{{ blindRate }}%</span>
              <span class="metric-key">盲区率</span>
            </div>
            <div class="metric-card">
              <span class="metric-val">{{ circleCount }}</span>
              <span class="metric-key">覆盖点数</span>
            </div>
            <div class="metric-card">
              <span class="metric-val">{{ bufferRadius }}m</span>
              <span class="metric-key">服务半径</span>
            </div>
          </div>

          <div v-if="blindAreaKm2 > 0" class="area-card">
            <span class="area-icon">&#x1F4D0;</span>
            <div class="area-info">
              <span class="area-val">{{ blindAreaKm2 }} km²</span>
              <span class="area-label">估算盲区面积</span>
            </div>
          </div>

          <div class="report-card">
            <div class="report-header">
              <span class="report-icon">&#x1F4CB;</span>
              <span class="report-title">分析报告</span>
            </div>
            <p class="report-city">{{ currentLocationName }}</p>
            <p class="report-text" :class="reportLevel.cls">{{ reportLevel.text }}</p>
            <div class="report-tags">
              <el-tag
                v-for="tag in reportLevel.tags"
                :key="tag.text"
                :type="tag.type"
                size="small"
                effect="light"
                >{{ tag.text }}</el-tag
              >
            </div>
            <p class="report-suggest">{{ reportLevel.suggest }}</p>
          </div>

          <div class="blind-legend">
            <div class="blind-legend-title">图层说明</div>
            <div class="blind-legend-item">
              <span
                class="blind-dot"
                style="background: rgba(16, 185, 129, 0.3); border: 2px solid #10b981"
              ></span>
              <span>已覆盖区域（缓冲圆）</span>
            </div>
            <div class="blind-legend-item">
              <span
                class="blind-dot"
                style="background: rgba(239, 68, 68, 0.45); border: 2px solid #ef4444"
              ></span>
              <span>服务盲区（差集）</span>
            </div>
            <div class="blind-legend-item">
              <span
                class="blind-dot"
                style="background: rgba(251, 146, 60, 0.4); border: 2px solid #f59e0b"
              ></span>
              <span>需求热点（估算）</span>
            </div>
          </div>

          <button class="reset-btn" @click="resetAnalysis">清除图层</button>
        </div>
      </transition>

      <div v-if="!analyzed && !analyzing" class="hint-area">
        <div class="hint-icon">&#x1F3E0;</div>
        <p class="hint-text">
          基于 Turf.js 对养老机构点进行缓冲合并，再与城市行政边界做差集，精确计算服务盲区。
        </p>
      </div>
    </div>

    <div class="map-area">
      <div ref="mapRef" class="map-container"></div>
      <div v-if="analyzed" class="map-legend">
        <div class="legend-row">
          <span class="legend-circle green-circle"></span><span>服务覆盖区</span>
        </div>
        <div class="legend-row">
          <span class="legend-circle red-circle"></span><span>服务盲区</span>
        </div>
      </div>

      <!-- 分析进度遮罩 -->
      <AnalysisProgress
        :visible="analyzing"
        :progress="analysisProgress"
        :stage="analysisStage"
        :hint="analysisHint"
      />

      <transition name="fade">
        <div v-if="mapLoading" class="map-loading">
          <div class="loading-ring"></div>
          <span>地图初始化...</span>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as turf from '@turf/turf'
import type { Feature, Polygon, MultiPolygon } from 'geojson'
import { useDataStore } from '@/stores/data'
import { useRealData } from '@/composables/useRealData'
import { filterGeoOutliers } from '@/utils/geoOutlierFilter'
import { getLargestClusterAdaptive } from '@/utils/geoCluster'
import AnalysisProgress from '@/components/AnalysisProgress.vue'
import type { AnyRecord } from '@/types/data'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const L: any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const echarts: any

// ── 城市边界 bbox [minLng, minLat, maxLng, maxLat] ────────
// 注意：以下代码已不再使用，现在使用养老院分布区域的凸包作为分析边界
// 保留此代码以备将来可能需要
const CITY_BBOX: Record<string, [number, number, number, number]> = {
  '\u6d4e\u5357\u5e02': [116.11, 36.17, 117.93, 37.53],
  '\u5317\u4eac\u5e02': [115.42, 39.44, 117.51, 41.06],
  '\u4e0a\u6d77\u5e02': [120.85, 30.67, 122.12, 31.88],
  '\u5e7f\u5dde\u5e02': [112.97, 22.52, 114.05, 23.94],
  '\u6210\u90fd\u5e02': [102.92, 30.05, 104.9, 31.44],
  '\u6b66\u6c49\u5e02': [113.7, 29.97, 115.08, 31.36],
  '\u897f\u5b89\u5e02': [107.4, 33.42, 109.65, 34.77],
  '\u676d\u5dde\u5e02': [118.33, 29.18, 120.71, 30.56],
  '\u5357\u4eac\u5e02': [118.22, 31.14, 119.27, 32.62],
  '\u91cd\u5e86\u5e02': [105.25, 28.17, 110.19, 32.2],
  '\u5929\u6d25\u5e02': [116.7, 38.55, 118.05, 40.25],
  '\u6c88\u9633\u5e02': [122.4, 41.2, 123.8, 42.4],
  '\u54c8\u5c14\u6ee8\u5e02': [125.7, 44.8, 127.8, 46.4],
  '\u957f\u6c99\u5e02': [111.9, 27.5, 114.2, 29.0],
  '\u90d1\u5dde\u5e02': [112.7, 34.2, 114.2, 35.2],
  '\u5408\u80a5\u5e02': [116.8, 31.4, 117.8, 32.6],
  '\u5357\u660c\u5e02': [115.4, 28.0, 116.4, 29.2],
  '\u5357\u5b81\u5e02': [107.5, 22.2, 109.0, 23.6],
  '\u6606\u660e\u5e02': [102.1, 24.4, 103.2, 25.6],
}

function makeBboxPolygon(bbox: [number, number, number, number]): Feature<Polygon> {
  const [w, s, e, n] = bbox
  return turf.polygon([
    [
      [w, s],
      [e, s],
      [e, n],
      [w, n],
      [w, s],
    ],
  ])
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const CITY_BOUNDARIES: Record<string, Feature<Polygon | MultiPolygon>> = Object.fromEntries(
  Object.entries(CITY_BBOX).map(([k, v]) => [k, makeBboxPolygon(v)]),
)

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function buildDefaultBoundary(items: AnyRecord[]): Feature<Polygon> | null {
  if (items.length < 3) return null
  const pts = turf.featureCollection(items.map((i) => turf.point([i.lng, i.lat])))
  try {
    const hull = turf.convex(pts)
    if (!hull) return null
    return turf.buffer(hull, 5, { units: 'kilometers' }) as Feature<Polygon>
  } catch {
    return null
  }
}

// ── 数据接入 ──────────────────────────────────────────────
// 与"数据查询"页面保持一致：使用 filteredAll（机构 + 社区），
// 这样空间分析覆盖全部养老服务点位
const dataStore = useDataStore()
const { currentRegionKey, currentLocationName } = useRealData()

// ── 数据量级（与热力图保持一致） ─────────────────────────
const dataLevel = ref<'fast' | 'normal' | 'full'>('normal')

const dataLevelHint = computed(() => {
  if (dataLevel.value === 'fast') return '最多 1000 条 · 秒级出图'
  if (dataLevel.value === 'normal') return '最多 3000 条 · 推荐使用'
  return '全部数据 · 大数据量时较慢'
})

const dataLevelLimit = computed(() => {
  if (dataLevel.value === 'fast') return 1000
  if (dataLevel.value === 'normal') return 3000
  return Infinity
})

// ── 进度条 ────────────────────────────────────────────────
const analysisProgress = ref(0)
const analysisStage = ref('')
const analysisHint = ref('')

// ── 应用异常值过滤 ────────────────────────────────────────
const institutions = computed<AnyRecord[]>(() => {
  // 没有选择省份时，不显示任何点位（避免无意识加载全国数据）
  if (!dataStore.filterProvince) return []

  // 1. 基础过滤：剔除无效坐标
  const baseFiltered = dataStore.filteredAll.filter((i) => i.lat !== 0 && i.lng !== 0)

  // 2. 选择了具体城市时，进一步剔除地理异常值（坐标偏离明显的脏数据）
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

// ── 状态 ──────────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const gaugeRef = ref<HTMLElement | null>(null)
const mapLoading = ref(true)
const analyzing = ref(false)
const analyzed = ref(false)

const bufferRadius = ref(1500)
const analysisScope = ref<'all' | 'nursing'>('all')
const coverageRate = ref(0)
const blindRate = computed(() => Math.max(0, 100 - coverageRate.value))
const circleCount = ref(0)
const blindAreaKm2 = ref(0)

const presets = [
  { label: '1km', val: 1000 },
  { label: '2km', val: 2000 },
  { label: '3km', val: 3000 },
  { label: '5km', val: 5000 },
]

const coverageColor = computed(() => {
  if (coverageRate.value >= 70) return '#10b981'
  if (coverageRate.value >= 40) return '#f59e0b'
  return '#ef4444'
})

// ── 分析报告（纯英文/Unicode 避免截断） ──────────────────
const reportLevel = computed(() => {
  const r = coverageRate.value
  const city = currentLocationName.value
  if (r >= 75)
    return {
      cls: 'report-good',
      text:
        city +
        '\u517b\u8001\u8bbe\u65bd\u5e03\u5c40\u8f83\u4e3a\u5747\u8861\uff0c\u670d\u52a1\u8986\u76d6\u7387\u8fbe ' +
        r +
        '%\uff0c\u6574\u4f53\u7a7a\u95f4\u5206\u5e03\u5408\u7406\uff0c\u8001\u5e74\u4eba\u53ef\u53ca\u6027\u826f\u597d\u3002',
      tags: [
        { text: '\u5e03\u5c40\u5747\u8861', type: 'success' },
        { text: '\u8986\u76d6\u5145\u5206', type: 'success' },
      ],
      suggest:
        '\u5efa\u8bae\u6301\u7eed\u4f18\u5316\u8fb9\u7f18\u533a\u57df\u8986\u76d6\uff0c\u63d0\u5347\u670d\u52a1\u8d28\u91cf\u3002',
    }
  if (r >= 45)
    return {
      cls: 'report-warn',
      text:
        city +
        '\u517b\u8001\u8bbe\u65bd\u8986\u76d6\u7387\u4e3a ' +
        r +
        '%\uff0c\u5b58\u5728\u4e00\u5b9a\u670d\u52a1\u76f2\u533a\uff0c\u90e8\u5206\u533a\u57df\u8001\u5e74\u4eba\u5c31\u8fd1\u517b\u8001\u9700\u6c42\u5c1a\u672a\u6ee1\u8db3\u3002',
      tags: [
        { text: '\u4e2d\u7b49\u8986\u76d6', type: 'warning' },
        { text: '\u5b58\u5728\u76f2\u533a', type: 'warning' },
      ],
      suggest:
        '\u5efa\u8bae\u5728\u76f2\u533a\u96c6\u4e2d\u533a\u57df\u65b0\u589e\u793e\u533a\u517b\u8001\u670d\u52a1\u7ad9\u70b9\u3002',
    }
  return {
    cls: 'report-bad',
    text:
      city +
      '\u517b\u8001\u8bbe\u65bd\u8986\u76d6\u7387\u4ec5 ' +
      r +
      '%\uff0c\u670d\u52a1\u76f2\u533a\u9762\u79ef\u8f83\u5927\uff0c\u517b\u8001\u8d44\u6e90\u7a7a\u95f4\u5206\u5e03\u4e0d\u5747\u8861\uff0c\u4ea6\u9700\u52a0\u5f3a\u8bbe\u65bd\u5efa\u8bbe\u3002',
    tags: [
      { text: '\u8986\u76d6\u4e0d\u8db3', type: 'danger' },
      { text: '\u6025\u9700\u8865\u5145', type: 'danger' },
    ],
    suggest:
      '\u5efa\u8bae\u4f18\u5148\u5728\u7ea2\u8272\u76f2\u533a\u533a\u57df\u89c4\u5212\u65b0\u5efa\u517b\u8001\u673a\u6784\u6216\u793e\u533a\u670d\u52a1\u4e2d\u5fc3\u3002',
  }
})

// ── 地图实例 ──────────────────────────────────────────────
let map: any = null // eslint-disable-line @typescript-eslint/no-explicit-any
let coverageLayer: any = null // eslint-disable-line @typescript-eslint/no-explicit-any
let blindLayer: any = null // eslint-disable-line @typescript-eslint/no-explicit-any
let demandLayer: any = null // eslint-disable-line @typescript-eslint/no-explicit-any
let boundaryLayer: any = null // eslint-disable-line @typescript-eslint/no-explicit-any
let gaugeChart: any = null // eslint-disable-line @typescript-eslint/no-explicit-any

function getCityInstitutions(): AnyRecord[] {
  // institutions 已经过基础过滤（无效坐标 + MAD 异常值剔除）
  let list = institutions.value
  if (analysisScope.value === 'nursing') {
    // "仅养老院"：从机构 + 社区中筛出名称或标签包含"养老院"的
    list = list.filter(
      (i) => i.tagList.includes('\u517b\u8001\u9662') || i.name.includes('\u517b\u8001\u9662'),
    )
  }
  return list
}

// ── Turf.js 盲区计算 ───────────────────────────────────────
// 关键改动：以"最多数点形成的多边形"作为盲区分析边界。
// 即使经过 MAD 过滤，仍可能残留位于全市边缘的零星孤立点，
// 它们会让凸包/缓冲后的分析区域被无意义地放大。
// 这里使用网格聚类找到主点群，仅用主点群构造分析边界。
async function computeBlindZone(
  items: AnyRecord[],
  radiusM: number,
  onProgress?: (progress: number, stage: string, hint?: string) => void,
) {
  const radiusKm = radiusM / 1000

  // 1. 先用网格聚类剔除离群点群，得到"密度最高的点群"
  onProgress?.(5, '分析点位分布', `共 ${items.length} 个点`)
  await new Promise((r) => setTimeout(r, 0))

  const mainCluster = getLargestClusterAdaptive(items)
  console.log(
    `[BlindSpot] 主点群: ${mainCluster.length}/${items.length}（剔除 ${items.length - mainCluster.length} 个离群点）`,
  )
  onProgress?.(15, '生成服务缓冲圆', `主点群 ${mainCluster.length} 个`)

  // 2. 仅对主点群中的点生成缓冲圆并合并
  const buffers: Feature<Polygon>[] = []
  for (let i = 0; i < mainCluster.length; i++) {
    const inst = mainCluster[i]!
    try {
      const buf = turf.buffer(turf.point([inst.lng, inst.lat]), radiusKm, {
        units: 'kilometers',
      })
      if (buf) buffers.push(buf as Feature<Polygon>)
    } catch {
      /* skip */
    }
    if (i % 200 === 0) {
      onProgress?.(
        15 + Math.round((i / mainCluster.length) * 25),
        '生成服务缓冲圆',
        `${i + 1} / ${mainCluster.length}`,
      )
      await new Promise((r) => setTimeout(r, 0))
    }
  }
  if (buffers.length === 0) return null

  // 分批合并，避免一次性合并过多多边形导致 UI 卡顿
  onProgress?.(40, '合并覆盖区域', `${buffers.length} 个缓冲圆`)
  let unionResult: Feature<Polygon | MultiPolygon> = buffers[0]!
  const batchSize = 50
  for (let i = 1; i < buffers.length; i++) {
    try {
      const merged = turf.union(turf.featureCollection([unionResult, buffers[i]!]))
      if (merged) unionResult = merged
      if (i % batchSize === 0) {
        onProgress?.(
          40 + Math.round((i / buffers.length) * 40),
          '合并覆盖区域',
          `${i} / ${buffers.length}`,
        )
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    } catch {
      /* skip */
    }
  }

  // 3. 用主点群的凸包 + 合理缓冲作为分析边界
  onProgress?.(85, '构建分析边界')
  await new Promise((r) => setTimeout(r, 0))
  let analysisArea: Feature<Polygon | MultiPolygon>
  try {
    const points = turf.featureCollection(mainCluster.map((i) => turf.point([i.lng, i.lat])))
    const hull = turf.convex(points)

    if (hull) {
      // 凸包再向外扩 1.5 倍服务半径，避免主簇边缘点附近被全部判定为盲区
      const bufferedHull = turf.buffer(hull, radiusKm * 1.5, { units: 'kilometers' })
      analysisArea = bufferedHull as Feature<Polygon | MultiPolygon>
    } else {
      analysisArea = unionResult
    }
  } catch {
    analysisArea = unionResult
  }

  onProgress?.(92, '计算服务盲区')
  await new Promise((r) => setTimeout(r, 0))
  const totalArea = turf.area(analysisArea)
  const coveredArea = turf.area(unionResult)
  const rate = Math.min(Math.round((coveredArea / totalArea) * 100), 100)

  let blindZone: Feature<Polygon | MultiPolygon> | null = null
  try {
    blindZone = turf.difference(turf.featureCollection([analysisArea, unionResult]))
  } catch {
    /* skip */
  }

  onProgress?.(100, '分析完成')
  const blindArea = blindZone ? turf.area(blindZone) / 1_000_000 : 0
  return {
    cityBoundary: analysisArea,
    unionResult,
    blindZone,
    rate,
    blindArea,
    coveredCount: mainCluster.length,
  }
}

function drawLayers(
  cityBoundary: Feature<Polygon | MultiPolygon>,
  unionResult: Feature<Polygon | MultiPolygon>,
  blindZone: Feature<Polygon | MultiPolygon> | null,
) {
  if (!map) return

  // 清除所有旧图层
  if (coverageLayer) {
    map.removeLayer(coverageLayer)
    coverageLayer = null
  }
  if (blindLayer) {
    map.removeLayer(blindLayer)
    blindLayer = null
  }
  if (demandLayer) {
    map.removeLayer(demandLayer)
    demandLayer = null
  }
  if (boundaryLayer) {
    map.removeLayer(boundaryLayer)
    boundaryLayer = null
  }

  // 绘制城市边界（虚线）
  boundaryLayer = L.geoJSON(cityBoundary, {
    style: { color: '#64748b', weight: 2, fillOpacity: 0, dashArray: '6 4' },
  })
  boundaryLayer.addTo(map)

  // 绘制覆盖区域
  coverageLayer = L.geoJSON(unionResult, {
    style: { color: '#10b981', weight: 1.5, fillColor: '#10b981', fillOpacity: 0.22 },
  })
  coverageLayer.addTo(map)

  // 绘制盲区
  if (blindZone) {
    blindLayer = L.geoJSON(blindZone, {
      style: { color: '#ef4444', weight: 1, fillColor: '#ef4444', fillOpacity: 0.4 },
    })
    blindLayer.addTo(map)

    // 添加需求热点标注（在盲区中心位置）
    try {
      const demandHotspots = identifyDemandHotspots(blindZone, cityBoundary)
      if (demandHotspots.length > 0) {
        demandLayer = L.layerGroup()
        demandHotspots.forEach((hotspot) => {
          L.circleMarker([hotspot.lat, hotspot.lng], {
            radius: 8,
            fillColor: '#f59e0b',
            color: '#f59e0b',
            weight: 2,
            opacity: 0.9,
            fillOpacity: 0.5,
          })
            .bindTooltip(`<b>需求热点</b><br>估算需求指数: ${hotspot.demand}<br>建议新增养老设施`, {
              direction: 'top',
            })
            .addTo(demandLayer)
        })
        demandLayer.addTo(map)
      }
    } catch (e) {
      console.warn('[BlindSpot] 需求热点识别失败', e)
    }
  }

  try {
    const bounds = L.geoJSON(cityBoundary).getBounds()
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 12, animate: true })
  } catch {
    /* skip */
  }
}

// ── 识别需求热点（简单模拟：基于盲区中心和城市中心距离） ──
function identifyDemandHotspots(
  blindZone: Feature<Polygon | MultiPolygon>,
  cityBoundary: Feature<Polygon | MultiPolygon>,
): Array<{ lat: number; lng: number; demand: number }> {
  try {
    // 获取城市中心点
    const cityCenter = turf.center(cityBoundary)

    // 获取盲区的质心点
    const blindCentroids: Array<{ lat: number; lng: number; demand: number }> = []

    if (blindZone.geometry.type === 'Polygon') {
      const centroid = turf.centroid(blindZone)
      const [lng, lat] = centroid.geometry.coordinates
      const distance = turf.distance(cityCenter, centroid, { units: 'kilometers' })
      // 距离市中心越近，需求指数越高（简单模拟人口密度）
      const demand = Math.max(0, Math.round(100 - distance * 5))
      if (demand > 30) {
        // 只显示需求指数 > 30 的热点
        blindCentroids.push({ lat, lng, demand })
      }
    } else if (blindZone.geometry.type === 'MultiPolygon') {
      blindZone.geometry.coordinates.forEach((polyCoords) => {
        try {
          const poly = turf.polygon(polyCoords)
          const centroid = turf.centroid(poly)
          const [lng, lat] = centroid.geometry.coordinates
          const distance = turf.distance(cityCenter, centroid, { units: 'kilometers' })
          const demand = Math.max(0, Math.round(100 - distance * 5))
          if (demand > 30) {
            blindCentroids.push({ lat, lng, demand })
          }
        } catch {
          /* skip */
        }
      })
    }

    // 最多显示5个需求热点
    return blindCentroids.sort((a, b) => b.demand - a.demand).slice(0, 5)
  } catch (e) {
    console.warn('[BlindSpot] 需求热点计算失败', e)
    return []
  }
}

async function updateGauge(rate: number) {
  await nextTick()
  if (!gaugeRef.value || !echarts) return
  if (!gaugeChart) gaugeChart = echarts.init(gaugeRef.value)
  gaugeChart.setOption(
    {
      backgroundColor: 'transparent',
      series: [
        {
          type: 'gauge',
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 100,
          radius: '90%',
          center: ['50%', '60%'],
          pointer: { show: false },
          progress: {
            show: true,
            overlap: false,
            roundCap: true,
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 1,
                y2: 0,
                colorStops: [
                  { offset: 0, color: '#34d399' },
                  { offset: 1, color: '#10b981' },
                ],
              },
            },
          },
          axisLine: { lineStyle: { width: 12, color: [[1, '#f1f5f9']] } },
          splitLine: { show: false },
          axisTick: { show: false },
          axisLabel: { show: false },
          data: [
            {
              value: rate,
              name: '\u8986\u76d6\u7387',
              title: {
                offsetCenter: ['0%', '25%'],
                color: '#94a3b8',
                fontSize: 11,
                fontWeight: 500,
              },
              detail: {
                offsetCenter: ['0%', '-5%'],
                valueAnimation: true,
                formatter: '{value}%',
                color: '#10b981',
                fontSize: 28,
                fontWeight: 700,
              },
            },
          ],
        },
      ],
    },
    true,
  )
}

async function runAnalysis() {
  if (analyzing.value) return
  analyzing.value = true
  analysisProgress.value = 0
  analysisStage.value = '准备数据'
  analysisHint.value = ''
  await new Promise((r) => setTimeout(r, 200))
  const items = getCityInstitutions()
  if (items.length === 0) {
    analyzing.value = false
    return
  }
  try {
    const result = await computeBlindZone(items, bufferRadius.value, (p, stage, hint) => {
      analysisProgress.value = p
      analysisStage.value = stage
      analysisHint.value = hint || ''
    })
    if (result) {
      const { cityBoundary, unionResult, blindZone, rate, blindArea, coveredCount } = result
      coverageRate.value = rate
      blindAreaKm2.value = Math.round(blindArea * 10) / 10
      // 使用主点群的数量作为"覆盖点数"，与边界构造保持一致
      circleCount.value = coveredCount
      drawLayers(cityBoundary, unionResult, blindZone)
      analyzed.value = true
      updateGauge(rate)
    }
  } catch (e) {
    console.error('[BlindSpot]', e)
  } finally {
    analyzing.value = false
  }
}

function resetAnalysis() {
  if (coverageLayer) {
    map?.removeLayer(coverageLayer)
    coverageLayer = null
  }
  if (blindLayer) {
    map?.removeLayer(blindLayer)
    blindLayer = null
  }
  if (demandLayer) {
    map?.removeLayer(demandLayer)
    demandLayer = null
  }
  if (boundaryLayer) {
    map?.removeLayer(boundaryLayer)
    boundaryLayer = null
  }
  analyzed.value = false
  coverageRate.value = 0
  blindAreaKm2.value = 0
  circleCount.value = 0
  gaugeChart?.dispose()
  gaugeChart = null
}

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
}

function waitFor(key: string, timeout = 6000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      if ((window as unknown as Record<string, unknown>)[key]) return resolve()
      if (Date.now() - start > timeout) return reject(new Error(key + ' timeout'))
      setTimeout(tick, 80)
    }
    tick()
  })
}

onMounted(async () => {
  try {
    await waitFor('L')
    initMap()
  } catch (e) {
    console.warn('Leaflet load failed', e)
    mapLoading.value = false
  }
  window.addEventListener('resize', () => {
    map?.invalidateSize({ animate: false })
    gaugeChart?.resize()
  })
})

onUnmounted(() => {
  gaugeChart?.dispose()
  if (map) {
    map.remove()
    map = null
  }
})

watch(currentRegionKey, () => resetAnalysis())
</script>

<style scoped>
.blindspot-page {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1f2e;
}

.side-panel {
  width: 290px;
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto;
  background: #1e2433;
  border-right: 1px solid rgba(16, 185, 129, 0.2);
  display: flex;
  flex-direction: column;
  padding: 0 0 20px 0;
}
.side-panel::-webkit-scrollbar {
  width: 4px;
}
.side-panel::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.3);
  border-radius: 2px;
}

.panel-title-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 16px 14px;
  background: rgba(30, 36, 51, 0.95);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  flex-shrink: 0;
}
.title-icon {
  font-size: 18px;
}
.title-text {
  flex: 1;
  font-size: 15px;
  font-weight: 700;
  color: #10b981;
}

.panel-section {
  padding: 14px 16px 10px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.15);
}
.section-label {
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

.radius-presets {
  display: flex;
  gap: 6px;
  margin-top: 10px;
  flex-wrap: wrap;
}
.preset-btn {
  flex: 1;
  min-width: 48px;
  padding: 5px 0;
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

.data-level-hint {
  margin-top: 8px;
  font-size: 11px;
  color: #94a3b8;
  text-align: center;
  padding: 4px 8px;
  background: rgba(16, 185, 129, 0.08);
  border-radius: 6px;
}
.preset-btn.active {
  border-color: #10b981;
  background: #10b981;
  color: #fff;
  font-weight: 600;
}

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
  border-color: rgba(16, 185, 129, 0.3) !important;
  color: #cbd5e1;
  background: rgba(30, 36, 51, 0.5) !important;
}
:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: #10b981 !important;
  border-color: #10b981 !important;
  box-shadow: -1px 0 0 0 #10b981 !important;
  color: white !important;
}
:deep(.el-input-number .el-input__wrapper) {
  border-color: rgba(16, 185, 129, 0.3);
  background: rgba(30, 36, 51, 0.5);
}
:deep(.el-input-number .el-input__wrapper:hover) {
  border-color: #10b981;
}
:deep(.el-input-number .el-input__wrapper.is-focus) {
  border-color: #10b981;
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
}
:deep(.el-input-number .el-input__inner) {
  color: #e2e8f0;
}

.run-btn {
  margin: 16px 16px 0;
  width: calc(100% - 32px);
  padding: 12px 0;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}
.run-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.45);
}
.run-btn:disabled {
  opacity: 0.8;
  cursor: not-allowed;
}
.btn-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.result-area {
  padding: 14px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gauge-wrap {
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 14px;
  padding: 4px;
}
.gauge-chart {
  width: 100%;
  height: 150px;
}

.coverage-bar-wrap {
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 10px;
  padding: 12px;
}
.coverage-bar-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #cbd5e1;
  margin-bottom: 6px;
}
.coverage-pct {
  font-weight: 700;
  font-size: 14px;
}
.coverage-pct.green {
  color: #10b981;
}
.coverage-pct.red {
  color: #ef4444;
}
:deep(.el-progress-bar__outer) {
  border-radius: 6px;
}
:deep(.el-progress-bar__inner) {
  border-radius: 6px;
}

.metric-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.metric-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 10px;
  padding: 10px 6px;
  transition: border-color 0.2s;
}
.metric-card:hover {
  border-color: #10b981;
}
.metric-val {
  font-size: 18px;
  font-weight: 700;
  color: #e2e8f0;
  line-height: 1.2;
}
.metric-val.green {
  color: #10b981;
}
.metric-val.red {
  color: #ef4444;
}
.metric-key {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 3px;
}

.area-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 10px;
  padding: 10px 12px;
}
.area-icon {
  font-size: 20px;
}
.area-info {
  display: flex;
  flex-direction: column;
}
.area-val {
  font-size: 16px;
  font-weight: 700;
  color: #ef4444;
}
.area-label {
  font-size: 11px;
  color: #94a3b8;
}

.report-card {
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 12px;
  padding: 14px;
}
.report-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.report-icon {
  font-size: 16px;
}
.report-title {
  font-size: 13px;
  font-weight: 700;
  color: #065f46;
}
.report-city {
  font-size: 12px;
  color: #64748b;
  margin: 0 0 6px 0;
  font-weight: 600;
}
.report-text {
  font-size: 12px;
  line-height: 1.7;
  margin: 0 0 8px 0;
  border-radius: 6px;
  padding: 6px 8px;
}
.report-good {
  color: #065f46;
  background: rgba(16, 185, 129, 0.08);
}
.report-warn {
  color: #92400e;
  background: rgba(245, 158, 11, 0.08);
}
.report-bad {
  color: #991b1b;
  background: rgba(239, 68, 68, 0.08);
}
.report-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}
.report-suggest {
  font-size: 11px;
  color: #64748b;
  margin: 0;
  line-height: 1.6;
  font-style: italic;
}

.blind-legend {
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 10px;
  padding: 10px 12px;
}
.blind-legend-title {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 8px;
}
.blind-legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #cbd5e1;
  margin-bottom: 5px;
}
.blind-legend-item:last-child {
  margin-bottom: 0;
}
.blind-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex-shrink: 0;
}

.reset-btn {
  width: 100%;
  padding: 8px 0;
  border: 1.5px solid rgba(239, 68, 68, 0.3);
  border-radius: 10px;
  background: rgba(30, 36, 51, 0.5);
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}
.reset-btn:hover {
  border-color: #ef4444;
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

.hint-area {
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  flex: 1;
}
.hint-icon {
  font-size: 40px;
  opacity: 0.5;
}
.hint-text {
  font-size: 13px;
  color: #cbd5e1;
  text-align: center;
  line-height: 1.7;
  margin: 0;
}

.result-fade-enter-active {
  transition: all 0.4s ease;
}
.result-fade-leave-active {
  transition: all 0.25s ease;
}
.result-fade-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.result-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.map-area {
  flex: 1;
  position: relative;
  overflow: hidden;
}
.map-container {
  width: 100%;
  height: 100%;
}

.map-legend {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.legend-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #475569;
}
.legend-circle {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex-shrink: 0;
}
.green-circle {
  background: rgba(16, 185, 129, 0.25);
  border: 2px solid #10b981;
}
.red-circle {
  background: rgba(239, 68, 68, 0.25);
  border: 2px solid #ef4444;
}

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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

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
@media (max-width: 1100px) {
  .side-panel {
    width: 250px !important;
  }
}
@media (max-width: 768px) {
  .blindspot-page {
    flex-direction: column !important;
  }
  .side-panel {
    width: 100% !important;
    height: auto !important;
    max-height: 45vh;
    border-right: none !important;
    border-bottom: 1px solid #e2e8f0;
  }
  .map-area {
    flex: 1;
    min-height: 55vh;
  }
  .gauge-chart {
    height: 120px !important;
  }
  .metric-grid {
    grid-template-columns: repeat(4, 1fr) !important;
  }
}
</style>
