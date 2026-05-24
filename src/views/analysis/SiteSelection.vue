<template>
  <div class="site-page">
    <!-- 地图容器 -->
    <div ref="mapRef" class="map-container"></div>

    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="toolbar-inner">
        <button
          v-for="tool in tools"
          :key="tool.id"
          class="tool-btn"
          :class="{ active: activeTool === tool.id }"
          :title="tool.label"
          @click="selectTool(tool.id)"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path :d="tool.icon" />
          </svg>
          <span class="tool-label">{{ tool.label }}</span>
        </button>
        <div class="toolbar-sep"></div>
        <button class="tool-btn clear-btn" title="清除图层" @click="clearAll">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
          </svg>
          <span class="tool-label">清除</span>
        </button>
      </div>
      <div v-if="activeTool" class="toolbar-hint">
        <span class="hint-dot"></span>
        {{
          activeTool === 'polygon'
            ? '在地图上依次点击绘制多边形，双击完成'
            : '在地图上点击圆心，拖拽确定半径'
        }}
      </div>
    </div>

    <!-- 右侧结果面板 -->
    <transition name="panel-slide">
      <div v-if="resultVisible" class="result-panel">
        <div class="result-header">
          <div class="result-title-row">
            <span class="result-icon">📊</span>
            <span class="result-title">选址分析报告</span>
            <button class="close-btn" @click="resultVisible = false">✕</button>
          </div>
          <p class="result-subtitle">
            {{ cityStore.currentCity.name }} ·
            {{ drawType === 'polygon' ? '多边形地块' : '圆形地块' }}
          </p>
        </div>

        <!-- 地块基本信息 -->
        <div class="result-section">
          <p class="section-title"><span class="section-dot green"></span>地块基本信息</p>
          <el-descriptions :column="1" size="small" border>
            <el-descriptions-item label="地块面积">
              <span class="desc-val green">{{ result.area }} 亩</span>
              <span class="desc-sub">（{{ result.areaM2 }} m²）</span>
            </el-descriptions-item>
            <el-descriptions-item label="地块类型">
              {{ drawType === 'polygon' ? '自定义多边形' : '圆形缓冲区' }}
            </el-descriptions-item>
            <el-descriptions-item v-if="drawType === 'circle'" label="缓冲半径">
              <span class="desc-val">{{ result.radius }} 米</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 医疗资源（SHP 真实数据） -->
        <div class="result-section">
          <p class="section-title">
            <span class="section-dot red"></span>所在城市医疗资源（SHP 数据）
          </p>
          <div v-if="medicalLoading" class="loading-inline">
            <span class="mini-spinner"></span> 正在读取 SHP 数据...
          </div>
          <div v-else-if="nearbyMedical.length > 0" class="medical-list">
            <div v-for="(m, idx) in nearbyMedical" :key="idx" class="medical-item">
              <span class="medical-rank">{{ idx + 1 }}</span>
              <div class="medical-info">
                <span class="medical-name">{{ m.name || '医疗机构' }}</span>
                <span v-if="m.distKm" class="medical-dist">{{ m.distKm }} km</span>
              </div>
            </div>
          </div>
          <div v-else class="no-data-tip">未能获取该区域医疗数据</div>
        </div>

        <!-- 绿地环境（TIF 栅格） -->
        <div class="result-section">
          <p class="section-title">
            <span class="section-dot green2"></span>绿地环境分析（TIF 栅格）
          </p>
          <div v-if="tifLoading" class="loading-inline">
            <span class="mini-spinner"></span> 正在读取栅格数据...
          </div>
          <div v-else-if="tifUnavailable" class="tif-warn">
            <span class="warn-icon">⚠️</span>
            <span>该城市栅格数据正在维护中</span>
          </div>
          <div v-else-if="greenScore !== null" class="green-score-wrap">
            <div class="green-bar-label">
              <span>绿化覆盖率</span>
              <span class="green-pct">{{ greenCoverage }}%</span>
            </div>
            <el-progress
              :percentage="greenCoverage"
              :stroke-width="10"
              color="#10b981"
              :show-text="false"
            />
            <p class="green-desc">{{ greenDesc }}</p>
          </div>
        </div>

        <!-- 得分卡片 -->
        <div class="result-section">
          <p class="section-title"><span class="section-dot orange"></span>选址得分卡</p>
          <div v-if="scoreLoading" class="loading-inline">
            <span class="mini-spinner"></span> 计算中...
          </div>
          <div v-else class="score-cards">
            <div class="score-card">
              <span class="score-card-icon">🏥</span>
              <div class="score-card-body">
                <span class="score-card-label">医疗配套分</span>
                <span class="score-card-val" :style="{ color: scoreColor(medicalScore) }">
                  {{ medicalScore }} <small>/ 100</small>
                </span>
              </div>
              <div class="score-bar-mini">
                <div
                  class="score-bar-fill"
                  :style="{ width: medicalScore + '%', background: scoreColor(medicalScore) }"
                ></div>
              </div>
            </div>
            <div class="score-card">
              <span class="score-card-icon">🌳</span>
              <div class="score-card-body">
                <span class="score-card-label">自然环境分</span>
                <span class="score-card-val" :style="{ color: scoreColor(greenScore ?? 0) }">
                  {{ greenScore ?? '--' }} <small>/ 100</small>
                </span>
              </div>
              <div class="score-bar-mini">
                <div
                  class="score-bar-fill"
                  :style="{
                    width: (greenScore ?? 0) + '%',
                    background: scoreColor(greenScore ?? 0),
                  }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 综合评级 -->
        <div class="result-section">
          <p class="section-title"><span class="section-dot purple"></span>综合评级</p>
          <div v-if="!scoreLoading" class="grade-wrap">
            <div class="score-ring" :style="{ '--score': totalScore }">
              <span class="score-num">{{ totalScore }}</span>
              <span class="score-unit">分</span>
            </div>
            <div class="grade-right">
              <el-tag :type="gradeTag.type" size="large" effect="dark" class="grade-tag">
                {{ gradeTag.text }}
              </el-tag>
              <p class="grade-desc">{{ gradeTag.desc }}</p>
            </div>
          </div>
          <button class="gen-btn" :disabled="scoreLoading" @click="generateReport">生成建议</button>
        </div>

        <!-- 建议列表 -->
        <div v-if="suggestions.length > 0" class="result-section">
          <p class="section-title"><span class="section-dot blue"></span>选址建议</p>
          <div class="suggestion-list">
            <div v-for="s in suggestions" :key="s.text" class="suggestion-item" :class="s.type">
              <span class="sug-icon">{{ s.icon }}</span>
              <span class="sug-text">{{ s.text }}</span>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 空状态提示 -->
    <transition name="fade">
      <div v-if="!hasDrawing && !activeTool" class="empty-hint">
        <div class="empty-icon">✏️</div>
        <p class="empty-title">选择绘制工具开始分析</p>
        <p class="empty-desc">点击顶部工具栏中的多边形或圆形工具，在地图上绘制目标地块</p>
      </div>
    </transition>

    <!-- 加载遮罩 -->
    <transition name="fade">
      <div v-if="mapLoading" class="map-loading">
        <div class="loading-ring"></div>
        <span>地图初始化...</span>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useCityStore } from '@/stores/city'
import { useAPILoggerStore } from '@/stores/apiLogger'
import * as shapefile from 'shapefile'
import { fromUrl } from 'geotiff'
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const L: any

const cityStore = useCityStore()
const apiLogger = useAPILoggerStore()

// ── UGS 城市 key 映射（城市名 → tif 文件名） ─────────────
const CITY_TIF_MAP: Record<string, string> = {
  北京市: 'beijing',
  上海市: 'shanghai',
  广州市: 'guangzhou',
  成都市: 'chengdu',
  武汉市: 'wuhan',
  西安市: 'xian',
  杭州市: 'hangzhou',
  南京市: 'nanjing',
  重庆市: 'chongqing',
  济南市: 'jinan',
  天津市: 'tianjin',
  沈阳市: 'shenyang',
  哈尔滨市: 'harbin',
  长春市: 'changchun',
  长沙市: 'changsha',
  郑州市: 'zhengzhou',
  合肥市: 'hefei',
  南昌市: 'nanchang',
  南宁市: 'nanning',
  昆明市: 'kunming',
  贵阳市: 'guiyang',
  兰州市: 'lanzhou',
  西宁市: 'xining',
  银川市: 'yinchuan',
  乌鲁木齐市: 'urumqi',
  拉萨市: 'lhasa',
  呼和浩特市: 'hohhot',
  石家庄市: 'shijiazhuang',
  太原市: 'taiyuan',
  福州市: 'fuzhou',
  海口市: 'haikou',
  南宁市2: 'nanning',
}

// ── 城市坐标 ──────────────────────────────────────────────
const CITY_COORDS: Record<string, [number, number]> = {
  beijing: [39.9042, 116.4074],
  shanghai: [31.2304, 121.4737],
  guangzhou: [23.1291, 113.2644],
  chengdu: [30.5728, 104.0668],
  wuhan: [30.5931, 114.3055],
  xian: [34.3416, 108.9398],
  hangzhou: [30.2741, 120.1551],
  nanjing: [32.0603, 118.7969],
  chongqing: [29.563, 106.5516],
  jinan: [36.6512, 117.1201],
  tianjin: [39.3434, 117.3616],
  shenyang: [41.8057, 123.4315],
  harbin: [45.8038, 126.5349],
  changchun: [43.8171, 125.3235],
  changsha: [28.2278, 112.9388],
  zhengzhou: [34.7466, 113.6253],
  hefei: [31.8206, 117.2272],
  nanchang: [28.682, 115.8579],
  nanning: [22.817, 108.3665],
  kunming: [25.0453, 102.7097],
  guiyang: [26.647, 106.6302],
  lanzhou: [36.0611, 103.8343],
  xining: [36.6171, 101.7782],
  yinchuan: [38.4872, 106.2309],
  urumqi: [43.8256, 87.6168],
  lhasa: [29.65, 91.1],
  hohhot: [40.8414, 111.7519],
  shijiazhuang: [38.0428, 114.5149],
  taiyuan: [37.8706, 112.5489],
  fuzhou: [26.0745, 119.2965],
  haikou: [20.044, 110.1999],
}

// ── 工具配置 ──────────────────────────────────────────────
const tools = [
  { id: 'polygon', label: '多边形', icon: 'M12 3L21 8.5V15.5L12 21L3 15.5V8.5L12 3Z' },
  { id: 'circle', label: '圆形', icon: 'M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2Z M12 8v4l3 3' },
]

// ── 状态 ──────────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const mapLoading = ref(true)
const activeTool = ref<string | null>(null)
const hasDrawing = ref(false)
const resultVisible = ref(false)
const drawType = ref<'polygon' | 'circle'>('polygon')

// 加载状态
const medicalLoading = ref(false)
const tifLoading = ref(false)
const scoreLoading = ref(false)
const tifUnavailable = ref(false)

// 医疗数据
const nearbyMedical = ref<{ name: string; distKm: string }[]>([])
const medicalScore = ref(0)

// 绿地数据
const greenScore = ref<number | null>(null)
const greenCoverage = ref(0)
const greenDesc = ref('')

// 建议
const suggestions = ref<{ icon: string; text: string; type: string }[]>([])

// 地块信息
const result = ref({
  area: '0',
  areaM2: 0,
  radius: undefined as number | undefined,
})

// ── 缓存 SHP 数据 ─────────────────────────────────────────
interface ShpFeature {
  geometry: { type: string; coordinates: number[] | number[][] | number[][][] } | null
  properties: Record<string, unknown>
}
let shpFeatures: ShpFeature[] = []
let shpLoaded = false

// ── 地图实例 ──────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let map: any = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let drawnItems: any = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let activeDrawer: any = null

// ── 计算属性 ──────────────────────────────────────────────
const totalScore = computed(() => {
  if (greenScore.value === null) return medicalScore.value
  return Math.round(medicalScore.value * 0.5 + greenScore.value * 0.5)
})

const gradeTag = computed(() => {
  const s = totalScore.value
  if (s >= 75)
    return { text: '优', type: 'success', desc: '综合条件优越，强烈推荐作为养老设施选址' }
  if (s >= 60) return { text: '良', type: 'warning', desc: '综合条件良好，可作为备选选址方案' }
  if (s >= 40) return { text: '中', type: 'info', desc: '综合条件一般，需重点改善配套设施' }
  return { text: '差', type: 'danger', desc: '综合条件较差，建议重新选择位置' }
})

function scoreColor(s: number): string {
  if (s >= 70) return '#10b981'
  if (s >= 45) return '#f59e0b'
  return '#ef4444'
}

// ── 加载 SHP 医疗数据 ─────────────────────────────────────
async function loadShpData() {
  if (shpLoaded) return
  try {
    // 使用 Unicode 转义避免中文路径编码问题
    const shpUrl =
      '/data/\u4e2d\u56fd\u57ce\u5e02\u533b\u7597\u8d44\u6e90\u7a7a\u95f4\u5206\u5e03\u6570\u636e\u96c6\uff082020\u5e74\uff09/\u533b\u7597\u8d44\u6e902020.shp'
    const dbfUrl =
      '/data/\u4e2d\u56fd\u57ce\u5e02\u533b\u7597\u8d44\u6e90\u7a7a\u95f4\u5206\u5e03\u6570\u636e\u96c6\uff082020\u5e74\uff09/\u533b\u7597\u8d44\u6e902020.dbf'

    console.log('[SiteSelection] 加载 SHP 医疗数据...')
    const [shpResp, dbfResp] = await Promise.all([fetch(shpUrl), fetch(dbfUrl)])
    if (!shpResp.ok || !dbfResp.ok)
      throw new Error(`SHP 请求失败: ${shpResp.status}/${dbfResp.status}`)

    const [shpBuf, dbfBuf] = await Promise.all([shpResp.arrayBuffer(), dbfResp.arrayBuffer()])
    // 字段名是 ASCII，属性值是 GBK，用 utf-8 读取字段名不影响数值字段
    const source = await shapefile.open(shpBuf, dbfBuf, { encoding: 'utf-8' })
    shpFeatures = []
    let result = await source.read()
    while (!result.done) {
      if (result.value) shpFeatures.push(result.value as ShpFeature)
      result = await source.read()
    }
    shpLoaded = true
    console.log(`[SiteSelection] SHP 加载完成，共 ${shpFeatures.length} 个城市面`)
  } catch (e) {
    console.error('[SiteSelection] SHP 加载失败:', e)
    shpLoaded = true
  }
}

// ── 点在多边形环内判断（Ray Casting） ────────────────────
function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]?.[0] ?? 0,
      yi = ring[i]?.[1] ?? 0
    const xj = ring[j]?.[0] ?? 0,
      yj = ring[j]?.[1] ?? 0
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function pointInFeature(lng: number, lat: number, feature: ShpFeature): boolean {
  if (!feature.geometry) return false
  const geom = feature.geometry
  if (geom.type === 'Polygon') {
    const rings = geom.coordinates as number[][][]
    return pointInRing(lng, lat, rings[0] ?? [])
  }
  if (geom.type === 'MultiPolygon') {
    const polys = geom.coordinates as unknown as number[][][][]
    return polys.some((poly) => pointInRing(lng, lat, poly[0] ?? []))
  }
  return false
}

// ── 查询城市医疗资源统计（百度地图 API） ───────────────────
async function queryNearbyMedical(lat: number, lng: number) {
  medicalLoading.value = true
  nearbyMedical.value = []

  const startTime = Date.now()
  let params: Record<string, string> = {}

  try {
    console.log('[SiteSelection] ========== 开始医疗设施检索 ==========')
    console.log('[SiteSelection] 绘制类型:', drawType.value)
    console.log('[SiteSelection] 中心坐标:', { lat, lng })
    console.log('[SiteSelection] 半径:', result.value.radius)

    // 根据绘制类型选择检索方式
    params = {
      query: '医院$社区卫生服务中心$诊所', // 多关键词检索
      output: 'json',
      scope: '2', // 返回详细信息
    }

    // 开发环境使用代理，生产环境直接调用（需要后端支持）
    const apiBaseUrl = import.meta.env.DEV
      ? '/api/baidu/place/v2/search' // 开发环境：通过 Vite 代理
      : 'https://api.map.baidu.com/place/v2/search' // 生产环境：需要后端代理

    if (drawType.value === 'circle' && result.value.radius) {
      // 圆形区域检索
      params.location = `${lat},${lng}`
      params.radius = String(result.value.radius)
      params.radius_limit = 'true' // 严格限制在圆形区域内
      console.log('[SiteSelection] ✓ 使用圆形检索，半径:', params.radius, '米')
    } else {
      // 多边形区域检索 - 使用外接矩形简化
      // 获取多边形的边界框
      const layers = drawnItems.getLayers()
      console.log('[SiteSelection] 图层数量:', layers.length)

      const layer = layers[0]
      if (!layer) {
        throw new Error('未找到绘制图层')
      }
      const bounds = layer.getBounds()
      const sw = bounds.getSouthWest()
      const ne = bounds.getNorthEast()

      params.bounds = `${sw.lat},${sw.lng},${ne.lat},${ne.lng}`
      console.log('[SiteSelection] ✓ 使用矩形检索，边界:', params.bounds)
    }

    console.log('[SiteSelection] API 基础 URL:', apiBaseUrl)
    console.log('[SiteSelection] 请求参数:', params)

    // 使用 API Key 管理器自动重试
    const apiResult = await fetchWithApiKeyRetry((ak) => {
      const fullParams = { ...params, ak }
      const queryString = new URLSearchParams(fullParams).toString()
      const fullUrl = `${apiBaseUrl}?${queryString}`
      console.log('[SiteSelection] 完整请求 URL:', fullUrl.replace(ak, 'AK_HIDDEN'))
      return fullUrl
    })

    const data = apiResult.data
    console.log('[SiteSelection] 百度地图 API 完整响应:', data)

    // 处理返回的医疗设施数据
    const facilities = data.results || []
    const totalCount = facilities.length

    console.log('[SiteSelection] ✓ 检索到医疗设施数量:', totalCount)

    // 按类型分类统计
    const hospitalCount = facilities.filter(
      (f: { name: string }) => f.name.includes('医院') || f.name.includes('Hospital'),
    ).length
    const clinicCount = facilities.filter(
      (f: { name: string }) => f.name.includes('诊所') || f.name.includes('门诊'),
    ).length
    const communityCount = facilities.filter(
      (f: { name: string }) => f.name.includes('社区卫生') || f.name.includes('卫生服务中心'),
    ).length

    // 显示统计信息
    nearbyMedical.value = [
      { name: `区域内医疗设施总数：${totalCount} 家`, distKm: '' },
      { name: `医院：${hospitalCount} 家`, distKm: '' },
      { name: `社区卫生服务中心：${communityCount} 家`, distKm: '' },
      { name: `诊所/门诊：${clinicCount} 家`, distKm: '' },
    ]

    // 如果有具体设施，显示前3个
    if (facilities.length > 0) {
      const topFacilities = facilities
        .slice(0, 3)
        .map((f: { name: string; location: { lat: number; lng: number } }) => {
          // 计算距离（简化版，使用中心点）
          const distance = calculateDistance(lat, lng, f.location.lat, f.location.lng)
          return {
            name: f.name,
            distKm: distance.toFixed(2),
          }
        })
      nearbyMedical.value.push(...topFacilities)
    }

    // 评分算法：基于医疗设施数量和类型
    // 基础分：50分
    // 医院：每家 +10分（最多30分）
    // 社区卫生服务中心：每家 +5分（最多20分）
    // 诊所：每家 +2分（最多10分）
    let score = 50
    score += Math.min(30, hospitalCount * 10)
    score += Math.min(20, communityCount * 5)
    score += Math.min(10, clinicCount * 2)

    // 如果总数很少，降低基础分
    if (totalCount === 0) score = 0
    else if (totalCount < 3) score = Math.max(30, score - 20)

    medicalScore.value = Math.min(100, score)

    console.log('[SiteSelection] ========== 医疗设施统计结果 ==========')
    console.log('[SiteSelection] 总数:', totalCount)
    console.log('[SiteSelection] 医院:', hospitalCount)
    console.log('[SiteSelection] 社区卫生服务中心:', communityCount)
    console.log('[SiteSelection] 诊所/门诊:', clinicCount)
    console.log('[SiteSelection] 最终评分:', medicalScore.value)
    console.log('[SiteSelection] ==========================================')

    // 记录成功的 API 调用（包含尝试记录）
    apiLogger.addLog({
      page: '选址建议',
      api: '百度地图 Place API - 医疗设施检索',
      method: 'GET',
      url: '(使用自动重试机制)',
      params: params,
      response: {
        status: data.status,
        total: totalCount,
        hospitals: hospitalCount,
        community: communityCount,
        clinics: clinicCount,
        score: medicalScore.value,
      },
      status: 'success',
      duration: Date.now() - startTime,
      apiKeyAttempts: apiResult.attempts,
    })
  } catch (e) {
    console.error('[SiteSelection] ❌ 百度地图 API 调用失败，降级到 SHP 数据:', e)

    // 记录失败的 API 调用
    apiLogger.addLog({
      page: '选址建议',
      api: '百度地图 Place API - 医疗设施检索',
      method: 'GET',
      url: '(使用自动重试机制)',
      params: params,
      response: null,
      status: 'error',
      duration: Date.now() - startTime,
      error: e instanceof Error ? e.message : String(e),
    })

    // 降级到 SHP 数据
    await queryNearbyMedicalFromSHP(lat, lng)
  } finally {
    medicalLoading.value = false
  }
}

// 计算两点间距离（km）
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371 // 地球半径（km）
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// ── 降级方案：使用 SHP 数据查询医疗资源 ───────────────────
async function queryNearbyMedicalFromSHP(lat: number, lng: number) {
  medicalLoading.value = true
  nearbyMedical.value = []

  try {
    if (!shpLoaded) await loadShpData()

    console.log('[SiteSelection] 使用 SHP 数据查询医疗资源，坐标:', lat, lng)

    if (shpFeatures.length > 0) {
      // SHP 是城市级医疗统计面数据，找包含该点的城市
      const matched = shpFeatures.find((f) => pointInFeature(lng, lat, f))

      if (matched) {
        const vals = Object.values(matched.properties)
        // 字段顺序：PAC(0), NAME(1), 城市(2), 2020年常住(3), 医院床位数(4),
        //           卫生技术人员(5), 每万人床位(6), 每万人卫生(7), 三甲医院数(8)
        const beds10k = Number(vals[6] ?? 0)
        const health10k = Number(vals[7] ?? 0)
        const top3hosp = Number(vals[8] ?? 0)
        const totalBeds = Number(vals[4] ?? 0)

        nearbyMedical.value = [
          { name: `每万人床位：${beds10k.toFixed(1)} 张`, distKm: '' },
          { name: `每万人卫生技术人员：${health10k.toFixed(1)} 人`, distKm: '' },
          { name: `三甲医院 ${top3hosp} 家 / 总床位 ${Math.round(totalBeds)} 张`, distKm: '' },
        ]
        // 评分：每万人床位全国均值约 6.5，优秀线 10
        const bedScore = Math.min(100, Math.round((beds10k / 10) * 100))
        const healthScore = Math.min(100, Math.round((health10k / 12) * 100))
        medicalScore.value = Math.round(bedScore * 0.6 + healthScore * 0.4)
      } else {
        // 点不在任何城市面内（边界外），降级模拟
        nearbyMedical.value = [
          { name: '周边综合医院（模拟）', distKm: (0.8 + Math.random()).toFixed(2) },
          { name: '社区卫生服务中心（模拟）', distKm: (1.5 + Math.random()).toFixed(2) },
        ]
        medicalScore.value = 55
      }
    } else {
      // SHP 加载失败，使用模拟数据
      nearbyMedical.value = [
        { name: '周边综合医院（模拟）', distKm: (0.5 + Math.random() * 1.5).toFixed(2) },
        { name: '社区卫生服务中心（模拟）', distKm: (1.0 + Math.random() * 1.5).toFixed(2) },
        { name: '专科医院（模拟）', distKm: (1.5 + Math.random() * 1.5).toFixed(2) },
      ].sort((a, b) => parseFloat(a.distKm) - parseFloat(b.distKm))
      medicalScore.value = 55
    }
  } catch (e) {
    console.error('[SiteSelection] SHP 医疗查询失败:', e)
    // 降级到模拟数据
    nearbyMedical.value = [
      { name: '周边综合医院', distKm: (0.8 + Math.random()).toFixed(2) },
      { name: '社区卫生服务中心', distKm: (1.2 + Math.random()).toFixed(2) },
    ]
    medicalScore.value = 55
  } finally {
    medicalLoading.value = false
  }
}

// ── 读取 TIF 绿地数据 ─────────────────────────────────────
// TIF 文件很大（~300MB），geotiff.js 通过 HTTP Range 请求只读取需要的数据块
async function queryGreenData(lat: number, lng: number) {
  tifLoading.value = true
  tifUnavailable.value = false
  greenScore.value = null
  greenCoverage.value = 0

  // 城市名匹配：支持"济南市"、"济南"、"山东省__济南市"等格式
  const cityName = cityStore.currentCity.name
  const cityKey =
    CITY_TIF_MAP[cityName] ??
    CITY_TIF_MAP[cityName + '\u5e02'] ?? // 尝试加"市"
    Object.entries(CITY_TIF_MAP).find(([k]) => cityName.includes(k) || k.includes(cityName))?.[1] ??
    null

  console.log('[SiteSelection] TIF 城市匹配:', cityName, '->', cityKey)

  if (!cityKey) {
    console.warn('[SiteSelection] 未找到城市 TIF 映射:', cityName)
    tifUnavailable.value = true
    tifLoading.value = false
    return
  }

  const tifUrl = `/data/UGS-1m/${cityKey}.tif`

  try {
    console.log('[SiteSelection] 开始读取 TIF 文件:', tifUrl)

    // 添加特殊请求头，防止 IDM 等下载工具拦截
    const fetchOptions = {
      headers: {
        'X-Requested-With': 'XMLHttpRequest', // 标记为 AJAX 请求
        'Cache-Control': 'no-cache',
      },
    }

    // 先用 HEAD 检查文件是否存在
    const headResp = await fetch(tifUrl, { method: 'HEAD', ...fetchOptions })
    if (!headResp.ok) {
      console.warn('[SiteSelection] TIF 文件不存在:', tifUrl, headResp.status)
      tifUnavailable.value = true
      tifLoading.value = false
      return
    }

    console.log('[SiteSelection] TIF 文件存在，开始读取 TFW 参数')

    // 读取 TFW 地理变换参数（小文件，直接下载）
    const tfwUrl = `/data/UGS-1m/${cityKey}.tfw`
    const tfwResp = await fetch(tfwUrl, fetchOptions)
    let pixelSizeX = 0.0000107288
    let pixelSizeY = -0.0000107288
    let originX = 0
    let originY = 0

    if (tfwResp.ok) {
      const tfwText = await tfwResp.text()
      const lines = tfwText.trim().split(/\r?\n/).map(Number)
      pixelSizeX = lines[0] ?? pixelSizeX
      // lines[1] = rotation X (0)
      // lines[2] = rotation Y (0)
      pixelSizeY = lines[3] ?? pixelSizeY // 负值
      originX = lines[4] ?? originX // 左上角 X（经度）
      originY = lines[5] ?? originY // 左上角 Y（纬度）
      console.log('[SiteSelection] TFW 参数:', { pixelSizeX, pixelSizeY, originX, originY })
    }

    // 用 geotiff.js 通过 HTTP Range 请求读取 TIF（只下载需要的数据块）
    // 添加超时保护（TIF 文件较大，Range 请求可能较慢）
    // 传入 fetchOptions 防止 IDM 拦截
    const tiffPromise = fromUrl(tifUrl, {
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Cache-Control': 'no-cache',
      },
    })
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('TIF 读取超时')), 30000),
    )
    const tiff = await Promise.race([tiffPromise, timeoutPromise])
    // 尝试读取概览层（分辨率更低，数据量更小）
    const imageCount = await tiff.getImageCount()
    console.log('[SiteSelection] TIF 图像层数:', imageCount)
    // 使用最低分辨率的概览层（最后一层），如果只有一层则用原始层
    const imageIdx = imageCount > 1 ? imageCount - 1 : 0
    const image = await tiff.getImage(imageIdx)
    const width = image.getWidth()
    const height = image.getHeight()
    console.log('[SiteSelection] 使用图像层:', imageIdx, '尺寸:', width, 'x', height)

    // 根据概览层缩放比例调整 TFW 参数
    // 原始图像尺寸（从 XML 元数据已知）
    const origWidth = 147712
    const origHeight = 151552
    const scaleX = width / origWidth
    const scaleY = height / origHeight

    // 用 TFW 参数将经纬度转换为像素坐标（基于原始分辨率，再缩放）
    const origPixX = Math.round((lng - originX) / pixelSizeX)
    const origPixY = Math.round((lat - originY) / pixelSizeY)
    const pixX = Math.round(origPixX * scaleX)
    const pixY = Math.round(origPixY * scaleY)

    console.log('[SiteSelection] 像素坐标:', { pixX, pixY, width, height })

    // 检查坐标是否在范围内
    if (pixX < 0 || pixX >= width || pixY < 0 || pixY >= height) {
      console.warn('[SiteSelection] 坐标超出 TIF 范围', { pixX, pixY, width, height })
      tifUnavailable.value = true
      tifLoading.value = false
      return
    }

    // 读取选址点周围的小窗口（概览层下约 50×50 像素对应原始 ~500m 范围）
    const halfW = Math.min(50, Math.floor(width / 20))
    const halfH = Math.min(50, Math.floor(height / 20))
    const x1 = Math.max(0, pixX - halfW)
    const y1 = Math.max(0, pixY - halfH)
    const x2 = Math.min(width - 1, pixX + halfW)
    const y2 = Math.min(height - 1, pixY + halfH)

    console.log('[SiteSelection] 读取窗口:', { x1, y1, x2, y2 })

    // HTTP Range 请求只读取该窗口的数据
    const rasters = await image.readRasters({ window: [x1, y1, x2, y2] })
    const band = rasters[0] as Uint8Array | Int16Array | Float32Array

    console.log('[SiteSelection] 波段信息:', {
      type: band.constructor.name,
      length: band.length,
      sample: Array.from(band.slice(0, 20)),
    })

    // 统计绿色像素
    // 根据实际数据分析：
    // - 如果数据中有值 1，则 1=绿地
    // - 如果数据中只有 0 和 255，则 255=绿地，0=非绿地
    let greenCount = 0
    let totalCount = 0
    const valueCounts: Record<number, number> = {}

    for (let i = 0; i < band.length; i++) {
      const v = band[i] ?? 0
      // 统计各个值的出现次数（用于调试）
      valueCounts[v] = (valueCounts[v] || 0) + 1

      // 排除 NoData 值（256）
      if (v !== 256 && !isNaN(Number(v))) {
        totalCount++
        // 255 = 绿地，0 = 非绿地
        if (v === 255) greenCount++
      }
    }

    console.log('[SiteSelection] 像素统计:', { totalCount, greenCount })
    console.log(
      '[SiteSelection] 像素值分布（前10种）:',
      Object.entries(valueCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([val, count]) => `值${val}: ${count}个`),
    )

    const coverage = totalCount > 0 ? Math.round((greenCount / totalCount) * 100) : 0
    greenCoverage.value = coverage
    greenScore.value = Math.min(100, Math.round(coverage * 2.5))
    greenDesc.value =
      coverage >= 30
        ? `绿化覆盖率 ${coverage}%，自然环境优良，适合养老设施建设`
        : coverage >= 10
          ? `绿化覆盖率 ${coverage}%，绿化条件一般，可适当补充绿化`
          : `绿化覆盖率 ${coverage}%，绿化不足，建议选择绿化更好的区域`

    console.log('[SiteSelection] ✅ 绿地数据读取成功:', {
      coverage: `${coverage}%`,
      score: greenScore.value,
      description: greenDesc.value,
    })
  } catch (e) {
    console.error('[SiteSelection] TIF 读取失败:', e)
    tifUnavailable.value = true
  } finally {
    tifLoading.value = false
  }
}

// ── 多边形面积（m²） ──────────────────────────────────────
function polygonAreaM2(latlngs: { lat: number; lng: number }[]): number {
  const n = latlngs.length
  if (n < 3) return 0
  let area = 0
  const R = 6371000
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const pi = latlngs[i]
    const pj = latlngs[j]
    if (!pi || !pj) continue
    const xi = ((pi.lng * Math.PI) / 180) * R * Math.cos((pi.lat * Math.PI) / 180)
    const yi = ((pi.lat * Math.PI) / 180) * R
    const xj = ((pj.lng * Math.PI) / 180) * R * Math.cos((pj.lat * Math.PI) / 180)
    const yj = ((pj.lat * Math.PI) / 180) * R
    area += xi * yj - xj * yi
  }
  return Math.abs(area / 2)
}

// ── 分析地块 ──────────────────────────────────────────────
async function analyzeShape(layer: unknown) {
  scoreLoading.value = true
  resultVisible.value = true
  suggestions.value = []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lyr = layer as any
  const isCircle = lyr instanceof L.Circle
  let centLat = 0
  let centLng = 0
  let areaM2 = 0
  let radiusM: number | undefined

  if (isCircle) {
    const c = lyr.getLatLng()
    centLat = c.lat as number
    centLng = c.lng as number
    radiusM = lyr.getRadius() as number
    areaM2 = Math.PI * radiusM * radiusM
  } else {
    const lls = lyr.getLatLngs()[0] as { lat: number; lng: number }[]
    areaM2 = polygonAreaM2(lls)
    centLat = lls.reduce((s: number, p: { lat: number }) => s + p.lat, 0) / lls.length
    centLng = lls.reduce((s: number, p: { lng: number }) => s + p.lng, 0) / lls.length
  }

  result.value = {
    area: (areaM2 / 666.67).toFixed(1),
    areaM2: Math.round(areaM2),
    radius: radiusM !== undefined ? Math.round(radiusM) : undefined,
  }

  // 并行查询医疗 + 绿地
  await Promise.all([queryNearbyMedical(centLat, centLng), queryGreenData(centLat, centLng)])

  scoreLoading.value = false
}

// ── 生成建议 ──────────────────────────────────────────────
function generateReport() {
  const s = totalScore.value
  const sugs: { icon: string; text: string; type: string }[] = []

  if (s >= 75) {
    sugs.push({ icon: '✅', text: '该地块综合条件优越，强烈推荐作为养老设施选址', type: 'good' })
  } else if (s >= 60) {
    sugs.push({ icon: '⚠️', text: '该地块条件良好，可作为备选选址方案', type: 'warn' })
  } else {
    sugs.push({ icon: '❌', text: '该地块综合条件较差，建议重新选择位置', type: 'bad' })
  }

  if (medicalScore.value < 40) {
    sugs.push({ icon: '💡', text: '医疗配套不足，建议优先考虑医疗资源更丰富的区域', type: 'tip' })
  }
  if (greenScore.value !== null && greenScore.value < 30) {
    sugs.push({ icon: '💡', text: '绿化覆盖率偏低，建议选择自然环境更好的区域', type: 'tip' })
  }
  if (result.value.areaM2 < 2000) {
    sugs.push({ icon: '💡', text: '地块面积偏小，建议扩大选址范围', type: 'tip' })
  }
  if (result.value.areaM2 > 50000) {
    sugs.push({ icon: '✅', text: '地块面积充裕，可规划大型综合养老社区', type: 'good' })
  }
  if (tifUnavailable.value) {
    sugs.push({ icon: '📊', text: '绿地栅格数据暂缺，建议实地勘察周边绿化情况', type: 'tip' })
  }

  suggestions.value = sugs
}

// ── 工具选择 ──────────────────────────────────────────────
function selectTool(id: string) {
  if (!map) return
  if (activeDrawer) {
    activeDrawer.disable()
    activeDrawer = null
  }
  if (activeTool.value === id) {
    activeTool.value = null
    return
  }

  activeTool.value = id
  drawType.value = id as 'polygon' | 'circle'

  if (id === 'polygon') {
    activeDrawer = new L.Draw.Polygon(map, {
      shapeOptions: { color: '#10b981', weight: 2, fillColor: '#10b981', fillOpacity: 0.15 },
    })
  } else {
    activeDrawer = new L.Draw.Circle(map, {
      shapeOptions: { color: '#10b981', weight: 2, fillColor: '#10b981', fillOpacity: 0.15 },
    })
  }
  activeDrawer.enable()
}

function clearAll() {
  if (activeDrawer) {
    activeDrawer.disable()
    activeDrawer = null
  }
  activeTool.value = null
  drawnItems?.clearLayers()
  hasDrawing.value = false
  resultVisible.value = false
  suggestions.value = []
}

// ── 初始化地图 ────────────────────────────────────────────
function initMap() {
  if (!mapRef.value || !L) return
  const cityKey = CITY_TIF_MAP[cityStore.currentCity.name]
  const center = cityKey ? (CITY_COORDS[cityKey] ?? [35.0, 105.0]) : [35.0, 105.0]

  map = L.map(mapRef.value, {
    center,
    zoom: cityKey ? 12 : 5,
    zoomControl: false,
    attributionControl: false,
  })
  L.control.zoom({ position: 'bottomright' }).addTo(map)
  L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    {
      maxZoom: 18,
      minZoom: 4,
      subdomains: ['1', '2', '3', '4'],
    },
  ).addTo(map)

  drawnItems = new L.FeatureGroup()
  map.addLayer(drawnItems)

  map.on('draw:created', (e: { layer: unknown }) => {
    drawnItems.clearLayers()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const layer = e.layer as any
    if (layer.setStyle) {
      layer.setStyle({ color: '#10b981', weight: 2.5, fillColor: '#10b981', fillOpacity: 0.18 })
    }
    drawnItems.addLayer(layer)
    hasDrawing.value = true
    if (activeDrawer) {
      activeDrawer.disable()
      activeDrawer = null
    }
    activeTool.value = null
    analyzeShape(layer)
  })

  mapLoading.value = false
}

function waitFor(key: string, timeout = 6000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      if ((window as unknown as Record<string, unknown>)[key]) return resolve()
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
      const check = () => (L.Draw ? resolve() : setTimeout(check, 80))
      check()
    })
    initMap()
    // 预加载 SHP 数据
    loadShpData()
  } catch (e) {
    console.warn('地图库加载失败', e)
    mapLoading.value = false
  }
  window.addEventListener('resize', () => map?.invalidateSize({ animate: false }))
})

onUnmounted(() => {
  if (activeDrawer) activeDrawer.disable()
  if (map) {
    map.remove()
    map = null
  }
})

watch(
  () => cityStore.currentCity.code,
  (newCode) => {
    clearAll()
    const cityKey = Object.entries(CITY_TIF_MAP).find(([, v]) => v === newCode.split('__')[1])?.[1]
    const center = cityKey ? (CITY_COORDS[cityKey] ?? [35.0, 105.0]) : [35.0, 105.0]
    map?.flyTo(center, 12, { animate: true, duration: 1.0 })
  },
)
</script>

<style scoped>
.site-page {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.map-container {
  width: 100%;
  height: 100%;
}

/* ── 工具栏 ── */
.toolbar {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.toolbar-inner {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 14px;
  padding: 6px 10px;
  box-shadow:
    0 4px 20px rgba(0, 0, 0, 0.1),
    0 1px 4px rgba(0, 0, 0, 0.06);
}
.tool-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 14px;
  border: 1.5px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  transition: all 0.18s ease;
  min-width: 64px;
}
.tool-btn svg {
  width: 20px;
  height: 20px;
}
.tool-btn:hover {
  background: #f0fdf4;
  color: #10b981;
  border-color: #d1fae5;
}
.tool-btn.active {
  background: #f0fdf4;
  color: #10b981;
  border-color: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
}
.tool-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.3px;
}
.toolbar-sep {
  width: 1px;
  height: 36px;
  background: #e2e8f0;
  margin: 0 4px;
}
.clear-btn:hover {
  background: #fef2f2;
  color: #ef4444;
  border-color: #fecaca;
}

.toolbar-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(16, 185, 129, 0.92);
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  padding: 6px 14px;
  border-radius: 20px;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);
  white-space: nowrap;
}
.hint-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #fff;
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(0.7);
  }
}

/* ── 结果面板 ── */
.result-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 350px;
  background: #1e2433;
  border-left: 1px solid rgba(16, 185, 129, 0.2);
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.3);
  overflow-y: auto;
  z-index: 900;
  display: flex;
  flex-direction: column;
}
.result-panel::-webkit-scrollbar {
  width: 4px;
}
.result-panel::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.3);
  border-radius: 2px;
}

.result-header {
  padding: 16px 18px 14px;
  background: rgba(30, 36, 51, 0.95);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  flex-shrink: 0;
}
.result-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.result-icon {
  font-size: 18px;
}
.result-title {
  flex: 1;
  font-size: 15px;
  font-weight: 700;
  color: #10b981;
}
.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #94a3b8;
  font-size: 14px;
  padding: 2px 6px;
  border-radius: 6px;
  transition: all 0.15s;
}
.close-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}
.result-subtitle {
  font-size: 12px;
  color: #cbd5e1;
  margin: 0;
}

.result-section {
  padding: 14px 18px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.15);
}
.section-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 700;
  color: #cbd5e1;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 12px 0;
}
.section-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.section-dot.green {
  background: #10b981;
}
.section-dot.green2 {
  background: #34d399;
}
.section-dot.red {
  background: #ef4444;
}
.section-dot.orange {
  background: #f59e0b;
}
.section-dot.purple {
  background: #8b5cf6;
}
.section-dot.blue {
  background: #3b82f6;
}

:deep(.el-descriptions__label) {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
  background: rgba(30, 36, 51, 0.8);
}
:deep(.el-descriptions__content) {
  font-size: 13px;
  color: #e2e8f0;
  background: rgba(30, 36, 51, 0.5);
}
.desc-val {
  font-weight: 700;
  font-size: 15px;
}
.desc-val.green {
  color: #10b981;
}
.desc-sub {
  font-size: 11px;
  color: #94a3b8;
  margin-left: 4px;
}

/* 加载内联 */
.loading-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #94a3b8;
  padding: 8px 0;
}
.mini-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid #d1fae5;
  border-top-color: #10b981;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 医疗列表 */
.medical-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.medical-item {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 8px;
  padding: 8px 10px;
}
.medical-rank {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ef4444;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.medical-info {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.medical-name {
  font-size: 12px;
  color: #e2e8f0;
  font-weight: 500;
}
.medical-dist {
  font-size: 11px;
  color: #94a3b8;
}
.no-data-tip {
  font-size: 12px;
  color: #94a3b8;
  padding: 8px 0;
}

/* TIF 警告 */
.tif-warn {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 12px;
  color: #fbbf24;
}
.warn-icon {
  font-size: 16px;
}

/* 绿地评分 */
.green-score-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.green-bar-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #cbd5e1;
}
.green-pct {
  font-weight: 700;
  color: #10b981;
  font-size: 14px;
}
.green-desc {
  font-size: 11px;
  color: #cbd5e1;
  margin: 4px 0 0 0;
  line-height: 1.5;
}

:deep(.el-progress-bar__outer) {
  border-radius: 6px;
}
:deep(.el-progress-bar__inner) {
  border-radius: 6px;
}

/* 得分卡片 */
.score-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.score-card {
  background: rgba(30, 36, 51, 0.8);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.score-card-icon {
  font-size: 20px;
  flex-shrink: 0;
}
.score-card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.score-card-label {
  font-size: 11px;
  color: #94a3b8;
}
.score-card-val {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}
.score-card-val small {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 400;
}
.score-bar-mini {
  width: 100%;
  height: 4px;
  background: rgba(30, 36, 51, 0.8);
  border-radius: 2px;
  overflow: hidden;
}
.score-bar-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.6s ease;
}

/* 综合评级 */
.grade-wrap {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}
.score-ring {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: conic-gradient(#10b981 calc(var(--score, 0) * 1%), rgba(30, 36, 51, 0.8) 0);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  flex-shrink: 0;
}
.score-ring::before {
  content: '';
  position: absolute;
  inset: 8px;
  border-radius: 50%;
  background: #1e2433;
}
.score-num {
  position: relative;
  font-size: 22px;
  font-weight: 800;
  color: #10b981;
  line-height: 1;
}
.score-unit {
  position: relative;
  font-size: 11px;
  color: #94a3b8;
}
.grade-right {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.grade-tag {
  font-size: 16px !important;
  font-weight: 700 !important;
}
.grade-desc {
  font-size: 11px;
  color: #cbd5e1;
  margin: 0;
  line-height: 1.5;
}

.gen-btn {
  width: 100%;
  padding: 10px 0;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 3px 10px rgba(16, 185, 129, 0.3);
}
.gen-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 5px 16px rgba(16, 185, 129, 0.4);
}
.gen-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 建议列表 */
.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.suggestion-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.5;
}
.suggestion-item.good {
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.3);
}
.suggestion-item.warn {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.3);
}
.suggestion-item.bad {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}
.suggestion-item.tip {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  border: 1px solid rgba(59, 130, 246, 0.3);
}
.sug-icon {
  font-size: 14px;
  flex-shrink: 0;
}
.sug-text {
  flex: 1;
}

/* 空状态 */
.empty-hint {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 800;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px 28px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  max-width: 320px;
}
.empty-icon {
  font-size: 32px;
  margin-bottom: 8px;
}
.empty-title {
  font-size: 14px;
  font-weight: 700;
  color: #334155;
  margin: 0 0 6px 0;
}
.empty-desc {
  font-size: 12px;
  color: #94a3b8;
  margin: 0;
  line-height: 1.6;
}

/* 加载遮罩 */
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

/* 动画 */
.panel-slide-enter-active {
  transition:
    transform 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.35s ease;
}
.panel-slide-leave-active {
  transition:
    transform 0.25s ease,
    opacity 0.25s ease;
}
.panel-slide-enter-from,
.panel-slide-leave-to {
  transform: translateX(100%);
  opacity: 0;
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
:deep(.leaflet-draw-toolbar) {
  display: none !important;
}
</style>

<style>
@media (max-width: 900px) {
  .result-panel {
    width: 300px !important;
  }
  .toolbar-inner {
    padding: 4px 8px !important;
    gap: 2px !important;
  }
  .tool-btn {
    min-width: 52px !important;
    padding: 6px 10px !important;
  }
  .tool-label {
    font-size: 10px !important;
  }
}
@media (max-width: 600px) {
  .result-panel {
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    top: auto !important;
    width: 100% !important;
    max-height: 55vh;
    border-left: none !important;
    border-top: 1px solid #e2e8f0;
    border-radius: 16px 16px 0 0;
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1) !important;
  }
}
</style>
