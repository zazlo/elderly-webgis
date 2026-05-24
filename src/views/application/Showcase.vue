<template>
  <div class="showcase-page">
    <!-- ── 顶部筛选栏 ── -->
    <div class="top-bar">
      <div class="top-bar-left">
        <h2 class="page-title">优质星级养老机构</h2>
        <el-tag type="success" effect="light" size="small">{{ currentLocationName }}</el-tag>
        <span class="count-badge">{{ displayList.length }} 家</span>
      </div>

      <div class="top-bar-right">
        <!-- 类型筛选 -->
        <div class="filter-tabs">
          <button
            v-for="tab in typeTabs"
            :key="tab.value"
            class="filter-tab"
            :class="{ active: activeType === tab.value }"
            @click="activeType = tab.value"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- 排序 -->
        <el-select v-model="sortBy" size="small" style="width: 120px">
          <el-option label="评分最高" value="rating" />
          <el-option label="床位最多" value="beds" />
          <el-option label="名称排序" value="name" />
        </el-select>

        <!-- 布局切换 -->
        <div class="layout-toggle">
          <button
            class="layout-btn"
            :class="{ active: layout === 'masonry' }"
            title="瀑布流"
            @click="layout = 'masonry'"
          >
            ⊞
          </button>
          <button
            class="layout-btn"
            :class="{ active: layout === 'grid' }"
            title="网格"
            @click="layout = 'grid'"
          >
            ⊟
          </button>
        </div>
      </div>
    </div>

    <!-- ── 卡片区域 ── -->
    <div class="card-area" :class="layout === 'masonry' ? 'masonry-layout' : 'grid-layout'">
      <div v-for="inst in displayList" :key="inst.id" class="inst-card" @click="openDialog(inst)">
        <!-- 封面图 -->
        <div class="card-cover" @click.stop="openSearchLinks(inst)">
          <img
            :src="coverUrl(inst.id)"
            :alt="inst.name"
            class="cover-img"
            loading="lazy"
            @error="onImgError($event, inst.id)"
          />
          <!-- 类型标签 -->
          <span class="cover-type-tag" :style="{ background: typeColor(inst.type) }">
            {{ inst.type }}
          </span>
          <!-- 评分角标 -->
          <div class="cover-rating-badge">
            <span class="badge-star">★</span>
            <span class="badge-score">{{ inst.rating }}</span>
          </div>
          <!-- 悬浮遮罩 -->
          <div class="cover-overlay">
            <span class="overlay-text">点击搜索养老院</span>
          </div>
        </div>

        <!-- 卡片信息 -->
        <div class="card-body">
          <h3 class="card-name">{{ inst.name }}</h3>
          <p class="card-addr">📍 {{ inst.address }}</p>

          <!-- 星级评分 -->
          <div class="card-rate-row">
            <el-rate
              :model-value="inst.rating"
              disabled
              :colors="['#10b981', '#10b981', '#10b981']"
              :void-color="'#d1fae5'"
              :disabled-void-color="'#d1fae5'"
              size="small"
              allow-half
            />
            <span class="rate-num">{{ inst.rating }}</span>
          </div>

          <!-- 底部信息行 -->
          <div class="card-footer">
            <div class="footer-item">
              <span class="footer-icon">🛏️</span>
              <span>{{ inst.beds }} 张</span>
            </div>
            <div class="footer-item">
              <span class="footer-icon">📞</span>
              <span>{{ inst.phone }}</span>
            </div>
          </div>

          <!-- 特色标签 -->
          <div class="card-tags">
            <span v-for="tag in instTags(inst)" :key="tag" class="inst-tag">{{ tag }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ── 空状态 ── -->
    <div v-if="displayList.length === 0" class="empty-state">
      <div class="empty-icon">🏠</div>
      <p>当前城市暂无符合条件的机构</p>
    </div>

    <!-- ── 全屏 Dialog ── -->
    <el-dialog
      v-model="dialogVisible"
      :title="activeInst?.name"
      fullscreen
      :append-to-body="true"
      class="showcase-dialog"
      @closed="onDialogClosed"
    >
      <template #header>
        <div class="dialog-header">
          <div class="dialog-title-row">
            <span class="dialog-name">{{ activeInst?.name }}</span>
            <el-tag
              size="small"
              :style="{
                background: typeColor(activeInst?.type ?? '') + '20',
                color: typeColor(activeInst?.type ?? ''),
                border: 'none',
              }"
              >{{ activeInst?.type }}</el-tag
            >
          </div>
          <p class="dialog-addr">📍 {{ activeInst?.address }}</p>
        </div>
      </template>

      <div v-if="activeInst" class="dialog-body">
        <!-- 3D 虚拟参观 -->
        <div class="panorama-section">
          <div class="panorama-label">
            <span class="pano-dot"></span>
            3D 虚拟参观
            <span class="pano-hint">360° 环绕视角</span>
          </div>
          <div class="virtual-tour-container">
            <div ref="tourMapRef" class="tour-map"></div>
            <!-- 加载遮罩 -->
            <transition name="fade">
              <div v-if="tourLoading" class="tour-loading">
                <div class="loading-spinner"></div>
                <span>正在加载 3D 视图...</span>
              </div>
            </transition>
          </div>
        </div>

        <!-- 详情信息 -->
        <div class="detail-section">
          <el-row :gutter="24">
            <!-- 左：基本信息 -->
            <el-col :span="14">
              <div class="detail-block">
                <p class="detail-block-title">
                  <span class="block-dot green"></span>
                  机构基本信息
                </p>
                <el-descriptions :column="2" border size="small">
                  <el-descriptions-item label="机构类型">
                    <el-tag
                      size="small"
                      :style="{
                        color: typeColor(activeInst.type),
                        background: typeColor(activeInst.type) + '15',
                        border: 'none',
                      }"
                    >
                      {{ activeInst.type }}
                    </el-tag>
                  </el-descriptions-item>
                  <el-descriptions-item label="综合评分">
                    <span style="color: #10b981; font-weight: 700; font-size: 16px">{{
                      activeInst.rating
                    }}</span>
                    <span style="color: #94a3b8; font-size: 12px"> / 5.0</span>
                  </el-descriptions-item>
                  <el-descriptions-item label="床位总数">
                    <b>{{ activeInst.beds }}</b> 张
                  </el-descriptions-item>
                  <el-descriptions-item label="联系电话">
                    {{ activeInst.phone }}
                  </el-descriptions-item>
                  <el-descriptions-item label="机构地址" :span="2">
                    {{ activeInst.address }}
                  </el-descriptions-item>
                </el-descriptions>
              </div>

              <!-- 机构简介 -->
              <div class="detail-block" style="margin-top: 20px">
                <p class="detail-block-title">
                  <span class="block-dot blue"></span>
                  机构简介
                </p>
                <p class="inst-intro">{{ instIntro(activeInst) }}</p>
              </div>
            </el-col>

            <!-- 右：服务特色 + 星级评分 -->
            <el-col :span="10">
              <div class="detail-block">
                <p class="detail-block-title">
                  <span class="block-dot orange"></span>
                  服务特色
                </p>
                <div class="feature-list">
                  <div
                    v-for="feat in instFeatures(activeInst)"
                    :key="feat.label"
                    class="feature-item"
                  >
                    <span class="feat-icon">{{ feat.icon }}</span>
                    <div class="feat-info">
                      <span class="feat-label">{{ feat.label }}</span>
                      <div class="feat-bar-wrap">
                        <div
                          class="feat-bar"
                          :style="{ width: feat.score + '%', background: feat.color }"
                        ></div>
                      </div>
                    </div>
                    <span class="feat-score" :style="{ color: feat.color }">{{ feat.score }}</span>
                  </div>
                </div>
              </div>

              <!-- 综合星级 -->
              <div class="detail-block" style="margin-top: 20px">
                <p class="detail-block-title">
                  <span class="block-dot purple"></span>
                  综合星级评定
                </p>
                <div class="star-display">
                  <el-rate
                    :model-value="activeInst.rating"
                    disabled
                    allow-half
                    :colors="['#10b981', '#10b981', '#10b981']"
                    :void-color="'#d1fae5'"
                    :disabled-void-color="'#d1fae5'"
                  />
                  <span class="star-score">{{ activeInst.rating }} 分</span>
                </div>
                <div class="star-tags">
                  <el-tag
                    v-for="tag in instTags(activeInst)"
                    :key="tag"
                    size="small"
                    type="success"
                    effect="light"
                    >{{ tag }}</el-tag
                  >
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">关闭</el-button>
          <el-button type="success"> 📞 立即咨询 </el-button>
          <el-button type="primary"> 📅 预约参观 </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useAPILoggerStore } from '@/stores/apiLogger'
import { useRealData } from '@/composables/useRealData'
import type { InstitutionRecord } from '@/types/data'

// ── 百度地图类型声明 ──────────────────────────────────────
declare global {
  interface Window {
    BMapGL: any
  }
}

// ── 数据接入 ──────────────────────────────────────────────
const apiLogger = useAPILoggerStore()
const { institutions, currentRegionKey, currentLocationName } = useRealData()

// ── 数据类型（兼容旧模板） ────────────────────────────────
interface ShowcaseInst {
  id: string
  name: string
  type: string
  address: string
  beds: number
  phone: string
  rating: number
  tagList: string[]
  description: string
  serviceHours: string
}

function toShowcase(inst: InstitutionRecord): ShowcaseInst {
  const idNum = parseInt(inst.id.replace(/\D/g, '').slice(-8) || '1', 10)
  return {
    id: inst.id,
    name: inst.name,
    type: inst.tagList[0] || '养老机构',
    address: inst.address || inst.detailAddress,
    beds: inst.bedsCount,
    phone: '',
    rating: parseFloat((3.5 + (idNum % 15) / 10).toFixed(1)),
    tagList: inst.tagList,
    description:
      inst.description ||
      `${inst.name}是一家专业的养老服务机构，提供全方位的生活照料和医疗护理服务。`,
    serviceHours: inst.serviceHours || '全天候服务',
  }
}

// ── 类型颜色 ──────────────────────────────────────────────
const TYPE_COLORS: Record<string, string> = {
  养老院: '#10b981',
  日间照料: '#3b82f6',
  社区服务站: '#f59e0b',
  居家护理: '#8b5cf6',
}

function typeColor(type: string): string {
  return TYPE_COLORS[type] ?? '#64748b'
}

// ── 筛选 & 排序状态 ───────────────────────────────────────
const activeType = ref('all')
const sortBy = ref<'rating' | 'beds' | 'name'>('rating')
const layout = ref<'masonry' | 'grid'>('masonry')

const typeTabs = [
  { label: '全部', value: 'all' },
  { label: '养老院', value: '养老院' },
  { label: '日间照料', value: '日间照料' },
  { label: '社区服务', value: '社区服务站' },
  { label: '居家护理', value: '居家护理' },
]

// ── 当前筛选 + 排序后的展示列表 ──────────────────────────
const displayList = computed<ShowcaseInst[]>(() => {
  let list = institutions.value.map(toShowcase)
  if (activeType.value !== 'all') {
    list = list.filter((i) => i.tagList.includes(activeType.value) || i.type === activeType.value)
  }
  return [...list]
    .sort((a, b) => {
      if (sortBy.value === 'rating') return b.rating - a.rating
      if (sortBy.value === 'beds') return b.beds - a.beds
      return a.name.localeCompare(b.name)
    })
    .slice(0, 200) // 最多展示 200 张卡片
})

// ── 封面图 URL ────────────────────────────────────────────
function coverUrl(id: string): string {
  const num = parseInt(id.replace(/\D/g, '').slice(-6) || '1', 10)
  return `https://picsum.photos/seed/inst${num}/600/380`
}

function onImgError(e: Event, id: string) {
  const img = e.target as HTMLImageElement
  const num = parseInt(id.replace(/\D/g, '').slice(-3) || '1', 10)
  const colors = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444']
  const color = colors[num % colors.length]
  img.style.display = 'none'
  const parent = img.parentElement
  if (parent) parent.style.background = `linear-gradient(135deg, ${color}33, ${color}66)`
}

function panoramaIds(id: string): number[] {
  const num = parseInt(id.replace(/\D/g, '').slice(-6) || '1', 10)
  return [num * 10 + 1, num * 10 + 2, num * 10 + 3, num * 10 + 4, num * 10 + 5]
}

// ── 机构特色标签 ──────────────────────────────────────────
const TAG_POOL = [
  '24小时护理',
  '医养结合',
  '专业康复',
  '绿色生态',
  '智慧养老',
  '文化活动',
  '营养膳食',
  '心理关怀',
  '无障碍设施',
  '家庭式服务',
]

function instTags(inst: ShowcaseInst): string[] {
  return inst.tagList.slice(0, 3)
}

const INTRO_TEMPLATES = [
  (name: string, beds: number) =>
    `${name}是一家专业的养老服务机构，拥有 ${beds} 张床位，提供全方位的生活照料、医疗护理和精神慰藉服务。`,
  (name: string, beds: number) =>
    `${name}秉承"以人为本、关爱生命"的服务理念，配备 ${beds} 张专业护理床位，拥有经验丰富的医护团队。`,
  (name: string, beds: number) =>
    `${name}是区域内领先的综合性养老机构，床位规模达 ${beds} 张，融合现代医疗技术与传统人文关怀。`,
]

function instIntro(inst: ShowcaseInst): string {
  if (inst.description && inst.description.length > 20) return inst.description
  const tpl =
    INTRO_TEMPLATES[
      parseInt(inst.id.replace(/\D/g, '').slice(-2) || '0', 10) % INTRO_TEMPLATES.length
    ]
  return tpl(inst.name, inst.beds)
}

function instFeatures(inst: ShowcaseInst) {
  const seed = parseInt(inst.id.replace(/\D/g, '').slice(-6) || '1', 10)
  const r = (base: number, range: number) => base + ((seed * 7 + range * 3) % range)
  return [
    { icon: '🏥', label: '医疗护理', score: r(70, 25), color: '#ef4444' },
    { icon: '🌿', label: '生活环境', score: r(72, 22), color: '#10b981' },
    { icon: '🍽️', label: '餐饮服务', score: r(68, 28), color: '#f59e0b' },
    { icon: '🎭', label: '文娱活动', score: r(65, 30), color: '#3b82f6' },
    { icon: '👨‍⚕️', label: '专业团队', score: r(75, 20), color: '#8b5cf6' },
  ]
}

// ── Dialog ────────────────────────────────────────────────
const dialogVisible = ref(false)
const activeInst = ref<ShowcaseInst | null>(null)
const tourMapRef = ref<HTMLElement | null>(null)
const tourLoading = ref(true)

let tourMap: any = null
let viewAnimation: any = null

function openSearchLinks(inst: ShowcaseInst) {
  // 在新标签页打开百度搜索和百度地图
  const searchQuery = encodeURIComponent(inst.name)
  const baiduSearchUrl = `https://www.baidu.com/s?wd=${searchQuery}`
  const baiduMapUrl = `https://map.baidu.com/?newmap=1&s=s%26wd%3D${searchQuery}`

  // 打开百度搜索
  window.open(baiduSearchUrl, '_blank')

  // 延迟打开百度地图，避免浏览器拦截
  setTimeout(() => {
    window.open(baiduMapUrl, '_blank')
  }, 300)
}

function openDialog(inst: ShowcaseInst) {
  // 打开详情对话框
  activeInst.value = inst
  dialogVisible.value = true

  // 等待 DOM 更新后初始化 3D 地图
  nextTick(() => {
    init3DTour(inst)
  })

  // 按需加载该机构所属省份的详情数据（描述、床位详情等）
  // 只在 V2 加载器启用且当前机构介绍为空时才加载
  if (!inst.description || inst.description.length < 30) {
    const realInst = institutions.value.find((i) => i.id === inst.id)
    if (realInst && realInst.province) {
      loadDetailForProvince(realInst.province, inst.id)
    }
  }
}

// 加载省份详情包并填充到 activeInst
async function loadDetailForProvince(province: string, instId: string) {
  try {
    const { loadProvinceDetail } = await import('@/utils/dataLoaderV2')
    const { instDetails } = await loadProvinceDetail(province)

    // 提取数字 ID（格式如 "I_北京市_0"，最后一段是数字 i）
    const numId = parseInt(instId.split('_').pop() || '-1', 10)
    const detail = instDetails.get(numId)

    if (detail && activeInst.value && activeInst.value.id === instId) {
      // 填充详情到 activeInst（响应式更新）
      if (detail.desc) activeInst.value.description = detail.desc
    }
  } catch (e) {
    console.warn('详情加载失败:', e)
  }
}

function onDialogClosed() {
  // 清理地图资源
  if (viewAnimation) {
    try {
      tourMap?.stopViewAnimation(viewAnimation)
    } catch (e) {
      console.warn('停止动画失败:', e)
    }
    viewAnimation = null
  }

  if (tourMap) {
    try {
      tourMap.destroy()
    } catch (e) {
      console.warn('销毁地图失败:', e)
    }
    tourMap = null
  }

  activeInst.value = null
  tourLoading.value = true
}

// ── 3D 虚拟参观初始化 ─────────────────────────────────────
async function init3DTour(inst: ShowcaseInst) {
  const startTime = Date.now()

  if (!tourMapRef.value) {
    console.error('地图容器未找到')
    tourLoading.value = false
    return
  }

  try {
    // 等待百度地图 API 加载
    await waitForBMapGL()

    const BMapGL = window.BMapGL
    if (!BMapGL) {
      throw new Error('百度地图 API 未加载')
    }

    // 获取养老院坐标（从真实数据中查找）
    const realInst = institutions.value.find((i) => i.id === inst.id)
    let centerLng = 116.404
    let centerLat = 39.915

    if (realInst && realInst.lng && realInst.lat) {
      centerLng = realInst.lng
      centerLat = realInst.lat
    } else {
      console.warn('未找到养老院坐标，使用默认位置')
    }

    console.log('初始化 3D 地图，中心点:', centerLng, centerLat)

    // 创建地图实例
    tourMap = new BMapGL.Map(tourMapRef.value)

    // 使用默认地图样式（不设置自定义样式，显示 POI 名称和图标）

    // 初始化地图中心和缩放级别
    const startPoint = new BMapGL.Point(centerLng, centerLat)
    tourMap.centerAndZoom(startPoint, 19)
    tourMap.enableScrollWheelZoom(true)
    tourMap.setTilt(45) // 设置俯视角度为 45 度

    // 创建自定义绿色标记图标
    const greenIcon = new BMapGL.Icon(
      'data:image/svg+xml;base64,' +
        btoa(`
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
          <path fill="#10b981" stroke="#ffffff" stroke-width="2" d="M16 0C9.373 0 4 5.373 4 12c0 9 12 26 12 26s12-17 12-26c0-6.627-5.373-12-12-12z"/>
          <circle cx="16" cy="12" r="5" fill="#ffffff"/>
        </svg>
      `),
      new BMapGL.Size(32, 42),
      {
        anchor: new BMapGL.Size(16, 42),
        imageSize: new BMapGL.Size(32, 42),
      },
    )

    // 添加养老院标记
    const marker = new BMapGL.Marker(startPoint, { icon: greenIcon })
    tourMap.addOverlay(marker)

    // 创建信息窗口
    const infoWindowContent = `
      <div style="padding: 12px; min-width: 200px; font-family: sans-serif;">
        <h3 style="margin: 0 0 8px 0; color: #10b981; font-size: 16px; font-weight: 700;">${inst.name}</h3>
        <p style="margin: 4px 0; color: #64748b; font-size: 13px;">
          <strong>地址：</strong>${inst.address}
        </p>
        <p style="margin: 4px 0; color: #64748b; font-size: 13px;">
          <strong>床位：</strong>${inst.beds} 张
        </p>
        <p style="margin: 4px 0; color: #64748b; font-size: 13px;">
          <strong>评分：</strong><span style="color: #10b981; font-weight: 700;">${inst.rating}</span> / 5.0
        </p>
        <p style="margin: 4px 0; color: #64748b; font-size: 13px;">
          <strong>类型：</strong>${inst.type}
        </p>
      </div>
    `

    const infoWindow = new BMapGL.InfoWindow(infoWindowContent, {
      width: 250,
      height: 160,
      title: '养老院详情',
    })

    // 点击标记打开信息窗口
    marker.addEventListener('click', () => {
      tourMap.openInfoWindow(infoWindow, startPoint)
    })

    // 自动打开信息窗口
    setTimeout(() => {
      tourMap.openInfoWindow(infoWindow, startPoint)
    }, 1500)

    // 定义 360° 环绕的关键帧（绕养老院中心点旋转，不移动相机位置）
    // 关键：center 始终保持为养老院点，只改变 heading 让镜头围绕该点旋转
    const steps = 36 // 36 个关键帧，每 10 度一帧，确保丝滑
    const keyFrames = []

    for (let i = 0; i <= steps; i++) {
      keyFrames.push({
        center: startPoint, // 中心点固定为养老院
        zoom: 19,
        tilt: 60, // 60 度俯视角度，营造环绕观察的视觉效果
        heading: -((i / steps) * 360), // 0 到 -360 度持续旋转
        percentage: i / steps,
      })
    }

    // 动画配置
    const opts = {
      duration: 24000, // 24 秒完成一圈（更慢更平滑）
      delay: 1000, // 延迟 1 秒开始
      interation: 'INFINITE', // 无限循环
    }

    // 创建视角动画
    viewAnimation = new BMapGL.ViewAnimation(keyFrames, opts)

    // 延迟启动动画
    setTimeout(() => {
      if (tourMap && viewAnimation) {
        tourMap.startViewAnimation(viewAnimation)
        console.log('3D 环绕动画已启动')
      }
      tourLoading.value = false
    }, 500)

    // 记录成功的 3D 地图初始化
    apiLogger.addLog({
      page: '成果展示',
      api: '百度地图 3D 环绕 - 地图初始化',
      method: 'SDK',
      url: `BMapGL.Map + ViewAnimation`,
      params: {
        institution: inst.name,
        center: { lng: centerLng, lat: centerLat },
        zoom: 19,
        tilt: 45,
        animationDuration: 20000,
      },
      response: {
        success: true,
        mapInitialized: true,
        animationStarted: true,
      },
      status: 'success',
      duration: Date.now() - startTime,
    })
  } catch (error) {
    console.error('3D 地图初始化失败:', error)
    tourLoading.value = false

    // 记录失败的 3D 地图初始化
    apiLogger.addLog({
      page: '成果展示',
      api: '百度地图 3D 环绕 - 地图初始化',
      method: 'SDK',
      url: `BMapGL.Map + ViewAnimation`,
      params: {
        institution: inst.name,
      },
      response: null,
      status: 'error',
      duration: Date.now() - startTime,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

// ── 等待百度地图 API 加载 ─────────────────────────────────
function waitForBMapGL(timeout = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.BMapGL) {
      resolve()
      return
    }

    const startTime = Date.now()
    const checkInterval = setInterval(() => {
      if (window.BMapGL) {
        clearInterval(checkInterval)
        resolve()
      } else if (Date.now() - startTime > timeout) {
        clearInterval(checkInterval)
        reject(new Error('百度地图 API 加载超时'))
      }
    }, 100)
  })
}

// ── 监听地区变化重置筛选 ──────────────────────────────────
watch(currentRegionKey, () => {
  activeType.value = 'all'
})

onMounted(() => {
  // 数据按需加载：选择省份后由 cityStore.setProvince → ensureProvinceLoaded 自动触发
  // 此处不再主动 loadData()，避免在未选省份时拉取全国数据
})
</script>

<style scoped>
/* ── 整体页面 ─────────────────────────────────────────────── */
.showcase-page {
  height: 100%;
  overflow-y: auto;
  background: #1a1f2e;
  display: flex;
  flex-direction: column;
}

.showcase-page::-webkit-scrollbar {
  width: 6px;
}
.showcase-page::-webkit-scrollbar-track {
  background: transparent;
}
.showcase-page::-webkit-scrollbar-thumb {
  background: #10b981;
  border-radius: 3px;
}

/* ── 顶部筛选栏 ───────────────────────────────────────────── */
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px 14px;
  background: #1e2433;
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 12px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.top-bar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
  color: #e2e8f0;
  margin: 0;
}

.count-badge {
  background: #f0fdf4;
  color: #10b981;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 12px;
  border: 1px solid #d1fae5;
}

.top-bar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* ── 类型筛选 tabs ────────────────────────────────────────── */
.filter-tabs {
  display: flex;
  gap: 4px;
  background: #151a26;
  border-radius: 10px;
  padding: 3px;
}

.filter-tab {
  padding: 5px 12px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.filter-tab:hover {
  color: #10b981;
}

.filter-tab.active {
  background: #1e2433;
  color: #10b981;
  font-weight: 700;
  box-shadow: 0 1px 4px rgba(16, 185, 129, 0.2);
}

/* ── 布局切换 ─────────────────────────────────────────────── */
.layout-toggle {
  display: flex;
  gap: 2px;
  background: #151a26;
  border-radius: 8px;
  padding: 3px;
}

.layout-btn {
  width: 30px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #94a3b8;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.layout-btn.active {
  background: #1e2433;
  color: #10b981;
  box-shadow: 0 1px 4px rgba(16, 185, 129, 0.2);
}

/* ── 卡片区域 ─────────────────────────────────────────────── */
.card-area {
  padding: 20px 24px;
  flex: 1;
}

/* 瀑布流布局 */
.masonry-layout {
  columns: 4 280px;
  column-gap: 18px;
}

.masonry-layout .inst-card {
  break-inside: avoid;
  margin-bottom: 18px;
}

/* 网格布局 */
.grid-layout {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}

/* ── 机构卡片 ─────────────────────────────────────────────── */
.inst-card {
  background: #1e2433;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(16, 185, 129, 0.15);
}

.inst-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 8px 32px rgba(16, 185, 129, 0.25),
    0 2px 8px rgba(16, 185, 129, 0.15);
  border-color: rgba(16, 185, 129, 0.4);
}

/* ── 封面图区域 ───────────────────────────────────────────── */
.card-cover {
  position: relative;
  overflow: hidden;
  border-radius: 8px 8px 0 0;
  background: #f0fdf4;
  aspect-ratio: 16 / 10;
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.inst-card:hover .cover-img {
  transform: scale(1.05);
}

/* 类型标签 */
.cover-type-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  color: #ffffff;
  backdrop-filter: blur(4px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}

/* 评分角标 */
.cover-rating-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 3px;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  border-radius: 20px;
  padding: 3px 9px;
}

.badge-star {
  color: #fbbf24;
  font-size: 12px;
}

.badge-score {
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
}

/* 悬浮遮罩 */
.cover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(16, 185, 129, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.inst-card:hover .cover-overlay {
  opacity: 1;
}

.overlay-text {
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 1px;
}

/* ── 卡片信息区 ───────────────────────────────────────────── */
.card-body {
  padding: 14px 16px 12px;
}

.card-name {
  font-size: 14px;
  font-weight: 700;
  color: #e2e8f0;
  margin: 0 0 5px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-addr {
  font-size: 11px;
  color: #94a3b8;
  margin: 0 0 10px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 星级评分行 */
.card-rate-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.rate-num {
  font-size: 13px;
  font-weight: 700;
  color: #10b981;
}

/* el-rate 颜色覆盖 */
:deep(.el-rate__icon) {
  font-size: 14px !important;
  margin-right: 2px !important;
}

/* 底部信息行 */
.card-footer {
  display: flex;
  gap: 14px;
  margin-bottom: 10px;
}

.footer-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #64748b;
}

.footer-icon {
  font-size: 12px;
}

/* 特色标签 */
.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.inst-tag {
  padding: 2px 8px;
  background: #f0fdf4;
  color: #059669;
  font-size: 10px;
  font-weight: 500;
  border-radius: 10px;
  border: 1px solid #d1fae5;
}

/* ── 空状态 ───────────────────────────────────────────────── */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #64748b;
  font-size: 14px;
}

.empty-icon {
  font-size: 48px;
}

/* ── Dialog 样式覆盖 ──────────────────────────────────────── */
:deep(.showcase-dialog .el-dialog__header) {
  padding: 16px 24px 14px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  margin-bottom: 0;
  background: #1e2433;
}

:deep(.showcase-dialog .el-dialog__body) {
  padding: 0;
  overflow-y: auto;
  max-height: calc(100vh - 140px);
  background: #1a1f2e;
}

:deep(.showcase-dialog .el-dialog__footer) {
  padding: 14px 24px;
  border-top: 1px solid rgba(16, 185, 129, 0.2);
  background: #1e2433;
}

.dialog-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dialog-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dialog-name {
  font-size: 18px;
  font-weight: 700;
  color: #e2e8f0;
}

.dialog-addr {
  font-size: 13px;
  color: #94a3b8;
  margin: 0;
}

/* ── Dialog 内容 ──────────────────────────────────────────── */
.dialog-body {
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* ── 全景轮播 ─────────────────────────────────────────────── */
.panorama-section {
  padding: 20px 24px 0;
}

.panorama-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #e2e8f0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 12px;
}

.pano-hint {
  margin-left: auto;
  font-size: 11px;
  color: #10b981;
  font-weight: 500;
  background: rgba(16, 185, 129, 0.15);
  padding: 2px 8px;
  border-radius: 10px;
}

.pano-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.6;
    transform: scale(0.85);
  }
}

/* ── 3D 虚拟参观容器 ──────────────────────────────────────── */
.virtual-tour-container {
  position: relative;
  width: 100%;
  height: 500px;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  background: #0f1419;
}

.tour-map {
  width: 100%;
  height: 100%;
}

/* ── 加载遮罩 ─────────────────────────────────────────────── */
.tour-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(15, 20, 25, 0.95);
  gap: 14px;
  font-size: 13px;
  color: #94a3b8;
  z-index: 20;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(16, 185, 129, 0.2);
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

.pano-carousel {
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.pano-slide {
  position: relative;
  width: 100%;
  height: 100%;
}

.pano-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.pano-caption {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 20px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.5));
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
}

/* ── 详情区 ───────────────────────────────────────────────── */
.detail-section {
  padding: 20px 24px 24px;
}

.detail-block {
  background: #1e2433;
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 16px;
}

.detail-block-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 700;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 12px 0;
}

.block-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.block-dot.green {
  background: #10b981;
}
.block-dot.blue {
  background: #3b82f6;
}
.block-dot.orange {
  background: #f59e0b;
}
.block-dot.purple {
  background: #8b5cf6;
}

/* el-descriptions 覆盖 */
:deep(.el-descriptions__label) {
  font-size: 12px;
  color: #94a3b8;
  background: rgba(16, 185, 129, 0.1);
}

:deep(.el-descriptions__content) {
  font-size: 13px;
  color: #cbd5e1;
  background: #1e2433;
}

/* 机构简介 */
.inst-intro {
  font-size: 13px;
  color: #cbd5e1;
  line-height: 1.8;
  margin: 0;
}

/* ── 服务特色 ─────────────────────────────────────────────── */
.feature-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.feat-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.feat-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.feat-label {
  font-size: 12px;
  color: #cbd5e1;
  font-weight: 500;
}

.feat-bar-wrap {
  height: 5px;
  background: rgba(16, 185, 129, 0.15);
  border-radius: 3px;
  overflow: hidden;
}

.feat-bar {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s ease;
}

.feat-score {
  font-size: 12px;
  font-weight: 700;
  min-width: 24px;
  text-align: right;
}

/* ── 综合星级 ─────────────────────────────────────────────── */
.star-display {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.star-score {
  font-size: 20px;
  font-weight: 700;
  color: #10b981;
}

.star-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* ── Dialog footer ────────────────────────────────────────── */
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>

<style>
/* Showcase 响应式 */
@media (max-width: 1200px) {
  .masonry-layout {
    columns: 3 240px !important;
  }
  .grid-layout {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)) !important;
  }
}

@media (max-width: 900px) {
  .masonry-layout {
    columns: 2 200px !important;
  }
  .grid-layout {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)) !important;
  }
  .top-bar {
    padding: 12px 16px 10px !important;
    flex-wrap: wrap;
    gap: 8px;
  }
  .filter-tabs {
    flex-wrap: wrap;
    gap: 3px;
  }
  .filter-tab {
    padding: 4px 8px !important;
    font-size: 11px !important;
  }
}

@media (max-width: 600px) {
  .masonry-layout {
    columns: 1 !important;
  }
  .grid-layout {
    grid-template-columns: 1fr !important;
  }
  .card-area {
    padding: 12px 14px !important;
  }
  .top-bar-right {
    width: 100%;
    justify-content: space-between;
  }
  /* 3D 虚拟参观容器高度调整 */
  .virtual-tour-container {
    height: 300px !important;
  }
  :deep(.showcase-dialog .el-dialog__body) {
    max-height: calc(100vh - 120px) !important;
  }
  .detail-section {
    padding: 12px 16px 16px !important;
  }
  .detail-section .el-col {
    width: 100% !important;
    max-width: 100% !important;
    flex: 0 0 100% !important;
  }
}

@media (max-width: 480px) {
  .page-title {
    font-size: 15px !important;
  }
  .count-badge {
    display: none;
  }
  .layout-toggle {
    display: none;
  }
}
</style>
