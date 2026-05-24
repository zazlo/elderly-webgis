# 地图浏览页面独立数据管理

## 问题描述

地图浏览页面与顶部导航栏的城市选择器存在冲突，导致：

1. 点击"加载全国"按钮没有反应
2. 顶部选择城市后，地图显示的数据被筛选，无法显示全国数据
3. 数据加载依赖 `dataStore`，受全局筛选条件影响

## 解决方案

将地图浏览页面改为**完全独立的数据管理**，不依赖 `dataStore` 和 `useRealData`，拥有自己的数据加载和存储逻辑。

## 主要修改

### 1. 独立的数据存储

**文件**: `src/views/map/MapViewer.vue`

```typescript
// ── 独立的数据管理（不依赖 dataStore） ────────────────────
const institutionList = ref<InstitutionRecord[]>([])
const communityList = ref<CommunityRecord[]>([])
const meta = ref<DataMeta | null>(null)

// 计算所有数据点（不受顶部筛选器影响）
const allMapPoints = computed<AnyRecord[]>(() => {
  const all = [...institutionList.value, ...communityList.value]
  return all.filter((r) => r.lat !== 0 && r.lng !== 0)
})
```

**优势**：

- 完全独立的数据存储
- 不受全局筛选条件影响
- 始终显示全国所有数据

### 2. 直接调用数据加载器

```typescript
import { loadMeta, loadAllProvinces, type DataMeta } from '@/utils/dataLoader'

async function loadAllData() {
  // 如果已经加载完成，直接渲染
  if (institutionList.value.length > 0 || communityList.value.length > 0) {
    ElMessage.info('全国数据已加载')
    renderMarkers()
    return
  }

  loading.value = true
  loadingText.value = '正在加载全国数据...'

  try {
    // 先加载元数据
    if (!meta.value) {
      meta.value = await loadMeta()
    }

    // 加载全国数据
    const result = await loadAllProvinces((loaded, total, province) => {
      const progress = Math.round((loaded / total) * 100)
      loadingText.value = `正在加载 ${province}... (${progress}%)`
    })

    institutionList.value = result.institutions
    communityList.value = result.communities

    const totalLoaded = result.institutions.length + result.communities.length
    ElMessage.success(`已加载全国数据：共 ${totalLoaded.toLocaleString()} 条记录`)

    // 加载完成后渲染标记点
    renderMarkers()
  } catch (error) {
    console.error('[MapViewer] 加载全国数据失败:', error)
    ElMessage.error('加载全国数据失败，请检查网络连接')
  } finally {
    loading.value = false
    loadingText.value = '地图加载中...'
  }
}
```

**优势**：

- 直接调用底层数据加载器
- 完全控制加载流程
- 实时显示加载进度

### 3. 更新所有计算属性

所有计算属性都改为使用本地数据：

```typescript
const layerCounts = computed(() => ({
  institution: institutionList.value.length,
  community: communityList.value.length,
}))

const totalCount = computed(() => institutionList.value.length + communityList.value.length)

const totalInstitutions = computed(() => institutionList.value.length)
const totalCommunities = computed(() => communityList.value.length)
const totalBeds = computed(() =>
  institutionList.value.reduce((sum, inst) => sum + (inst.bedsCount || 0), 0),
)

// 省份统计
const provinceStats = computed(() => {
  const stats = new Map<string, { count: number; beds: number }>()
  for (const inst of institutionList.value) {
    const province = inst.province
    if (!stats.has(province)) {
      stats.set(province, { count: 0, beds: 0 })
    }
    const stat = stats.get(province)!
    stat.count++
    stat.beds += inst.bedsCount || 0
  }
  return Array.from(stats.entries())
    .map(([province, data]) => ({ province, count: data.count, beds: data.beds }))
    .sort((a, b) => b.count - a.count)
})
```

### 4. 更新搜索和渲染逻辑

```typescript
// 搜索使用本地数据
function handleSearch() {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) {
    searchResults.value = []
    return
  }

  searchResults.value = allMapPoints.value.filter((item) => {
    const name = item.name.toLowerCase()
    const address = (item.address || item.detailAddress || '').toLowerCase()
    return name.includes(keyword) || address.includes(keyword)
  })
}

// 渲染使用本地数据
function renderMarkers() {
  // ...
  const filtered = allMapPoints.value.filter((r) => activeLayers.value.includes(r.dataSource))
  // ...
}
```

### 5. 简化监听逻辑

```typescript
// 当数据加载完成后自动渲染
watch([totalCount], () => {
  if (totalCount.value > 0 && map) {
    renderMarkers()
  }
})
```

## 架构对比

### 修改前（依赖 dataStore）

```
MapViewer.vue
    ↓ 使用
useRealData composable
    ↓ 使用
dataStore (全局状态)
    ↓ 受影响
cityStore (城市筛选)
    ↑ 影响
MainLayout (顶部导航栏)
```

**问题**：

- 顶部选择城市 → cityStore 更新 → dataStore 筛选数据 → 地图显示被筛选的数据
- 无法显示全国数据

### 修改后（独立数据管理）

```
MapViewer.vue
    ↓ 直接调用
dataLoader (数据加载器)
    ↓ 加载
JSON 文件 / IndexedDB 缓存

独立于：
- dataStore
- cityStore
- MainLayout
```

**优势**：

- 完全独立，不受全局状态影响
- 始终显示全国所有数据
- 顶部城市选择器不影响地图显示

## 功能特性

### ✅ 保留的功能

1. **智能搜索**：搜索养老院名称和地址
2. **数据统计**：显示全国统计信息和省份排名
3. **图层控制**：切换机构/社区图层
4. **底图切换**：多种底图样式
5. **聚合渲染**：使用 Leaflet.markercluster
6. **省份定位**：点击省份名称飞到对应位置

### ✨ 新增特性

1. **独立数据管理**：不受全局筛选影响
2. **实时加载进度**：显示当前加载的省份和百分比
3. **重复加载检测**：避免重复加载已加载的数据
4. **详细日志输出**：便于调试和监控

## 测试验证

### 测试步骤

1. **清除缓存**

   ```javascript
   indexedDB.deleteDatabase('elderly_data_v1')
   location.reload()
   ```

2. **访问地图浏览页面**
   - 页面自动开始加载全国数据
   - 观察加载进度提示（如"正在加载 北京... (10%)"）
   - 等待加载完成

3. **验证独立性**
   - 在顶部导航栏选择某个省份（如"北京"）
   - 切换到其他页面，数据应该被筛选
   - 返回地图浏览页面，应该仍然显示全国所有数据

4. **测试加载按钮**
   - 点击"加载全国"按钮
   - 应该提示"全国数据已加载"（因为已经加载过）
   - 地图应该重新渲染所有标记点

5. **测试搜索功能**
   - 搜索"养老院"
   - 应该显示全国范围内的搜索结果
   - 不受顶部城市选择影响

6. **测试统计功能**
   - 点击"数据统计"按钮
   - 应该显示所有省份的统计信息
   - 点击省份名称应该飞到对应位置

### 预期结果

- ✅ 页面加载时自动加载全国数据
- ✅ 显示实时加载进度
- ✅ 不受顶部城市选择器影响
- ✅ 搜索结果包含全国数据
- ✅ 统计信息显示所有省份
- ✅ 地图显示全国所有养老院标记点

## 性能考虑

### 内存占用

- **数据量**：全国约 10,000+ 条记录
- **内存占用**：约 50-100 MB
- **影响**：地图页面独立占用，不与其他页面共享

### 加载时间

- **首次加载**：10-15 秒（从 CDN 下载）
- **缓存加载**：2-3 秒（从 IndexedDB）
- **缓存有效期**：7 天

### 优化建议

1. **懒加载**：只在访问地图页面时加载数据
2. **增量加载**：根据地图视野范围动态加载
3. **Web Worker**：将数据处理移到 Worker 线程
4. **虚拟化**：统计列表使用虚拟滚动

## 注意事项

1. **数据不同步**：地图页面的数据与其他页面独立，不会自动同步
2. **内存占用**：地图页面会额外占用内存存储全国数据
3. **缓存共享**：IndexedDB 缓存在所有页面间共享，避免重复下载
4. **刷新页面**：刷新页面后需要重新加载数据（如果缓存未过期则很快）

## 相关文件

- `src/views/map/MapViewer.vue` - 地图浏览页面（完全重写）
- `src/utils/dataLoader.ts` - 数据加载器（直接调用）
- `src/stores/data.ts` - 数据存储（不再使用）
- `src/composables/useRealData.ts` - 数据接入（不再使用）

## 后续优化

1. **共享缓存**：考虑在 dataStore 和 MapViewer 之间共享数据
2. **增量更新**：支持数据增量更新而不是全量重新加载
3. **离线支持**：使用 Service Worker 实现完全离线访问
4. **数据压缩**：使用更高效的数据格式（如 Protocol Buffers）

---

**修改日期**: 2026-05-21  
**修改人员**: AI Assistant  
**影响范围**: 地图浏览页面数据管理架构
