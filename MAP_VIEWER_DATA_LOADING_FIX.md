# 地图浏览页面数据加载修复

## 问题描述

地图浏览页面在加载全国养老院数据时，没有完全加载所有省份的数据。

## 问题原因

1. **重复加载逻辑**：`loadAllProvinces` 函数使用了 `ensureProvinceLoaded` 方法，该方法会跳过已加载的省份，导致在页面初始化时如果部分数据已加载，就不会重新加载
2. **进度报告不准确**：批量加载时，进度回调只在每批次结束时调用一次，而不是每个省份加载完成时调用
3. **缺少加载状态同步**：地图页面的加载状态没有与 dataStore 的加载状态同步

## 修复方案

### 1. 改用 `dataStore.loadData()` 方法

**文件**: `src/views/map/MapViewer.vue`

```typescript
async function loadAllProvinces() {
  // 如果已经加载完成，直接渲染
  if (dataStore.loaded) {
    ElMessage.info('全国数据已加载')
    renderMarkers()
    return
  }

  loading.value = true
  loadingText.value = '正在加载全国数据...'

  try {
    // 使用 dataStore 的 loadData 方法一次性加载全国数据
    await dataStore.loadData()

    const totalLoaded = dataStore.institutionList.length + dataStore.communityList.length
    ElMessage.success(`已加载全国数据：共 ${totalLoaded.toLocaleString()} 条记录`)

    // 加载完成后渲染标记点
    renderMarkers()
  } catch (error) {
    console.error('加载全国数据失败:', error)
    ElMessage.error('加载全国数据失败，请检查网络连接')
  } finally {
    loading.value = false
    loadingText.value = '地图加载中...'
  }
}
```

**优势**：

- 使用统一的数据加载入口
- 避免重复加载已加载的省份
- 自动处理加载状态和进度

### 2. 优化初始化逻辑

```typescript
function initMap() {
  // ... 地图初始化代码 ...

  loading.value = false

  // 自动加载全国数据（如果还未加载）
  if (!dataStore.loaded && !dataStore.loading) {
    loadAllProvinces()
  } else if (dataStore.loaded) {
    // 如果数据已经加载，直接渲染
    renderMarkers()
  }
}
```

**优势**：

- 避免重复加载
- 如果数据已加载，直接渲染标记点

### 3. 添加加载进度监听

```typescript
// 监听数据加载进度
watch(
  () => dataStore.loadingProvince,
  (province) => {
    if (province && dataStore.loading) {
      loadingText.value = `正在加载 ${province}... (${dataStore.loadProgress}%)`
    }
  },
)

watch(
  () => dataStore.loading,
  (isLoading) => {
    if (isLoading) {
      loading.value = true
    } else if (dataStore.loaded) {
      loading.value = false
    }
  },
)
```

**优势**：

- 实时显示加载进度
- 同步加载状态

### 4. 改进批量加载进度报告

**文件**: `src/utils/dataLoader.ts`

```typescript
export async function loadAllProvinces(
  onProgress?: (loaded: number, total: number, province: string) => void,
): Promise<{ institutions: InstitutionRecord[]; communities: CommunityRecord[] }> {
  const meta = await loadMeta()
  const allInst: InstitutionRecord[] = []
  const allComm: CommunityRecord[] = []

  const provinces = meta.provinces
  let loaded = 0

  console.log(`[DataLoader] 开始加载全国数据，共 ${provinces.length} 个省份`)

  // 并发加载，每批 3 个省份
  const BATCH = 3
  for (let i = 0; i < provinces.length; i += BATCH) {
    const batch = provinces.slice(i, i + BATCH)
    console.log(
      `[DataLoader] 加载批次 ${Math.floor(i / BATCH) + 1}/${Math.ceil(provinces.length / BATCH)}:`,
      batch.join(', '),
    )

    const results = await Promise.all(batch.map((p) => loadProvinceData(p)))

    for (let j = 0; j < results.length; j++) {
      const r = results[j]
      allInst.push(...r.institutions)
      allComm.push(...r.communities)
      loaded++

      // 每加载完一个省份就报告进度
      const currentProvince = batch[j]
      console.log(`[DataLoader] ${currentProvince} 加载完成 (${loaded}/${provinces.length})`)
      onProgress?.(loaded, provinces.length, currentProvince)
    }
  }

  console.log(`[DataLoader] 全国数据加载完成：机构 ${allInst.length} 条，社区 ${allComm.length} 条`)
  return { institutions: allInst, communities: allComm }
}
```

**优势**：

- 每个省份加载完成后立即报告进度
- 添加详细的控制台日志，便于调试
- 准确显示加载进度百分比

## 测试验证

### 测试步骤

1. **清除缓存测试**

   ```javascript
   // 在浏览器控制台执行
   indexedDB.deleteDatabase('elderly_data_v1')
   location.reload()
   ```

2. **访问地图浏览页面**
   - 观察加载进度是否正确显示
   - 检查控制台日志，确认所有省份都被加载

3. **验证数据完整性**
   - 查看右上角控制面板的"全国总数"
   - 点击"数据统计"按钮，查看省份统计列表
   - 确认所有省份都有数据

4. **重复加载测试**
   - 点击"加载全国"按钮
   - 应该提示"全国数据已加载"，不会重复加载

### 预期结果

- ✅ 所有省份数据都被加载
- ✅ 加载进度准确显示（0% → 100%）
- ✅ 控制台显示每个省份的加载日志
- ✅ 数据统计显示所有省份
- ✅ 地图上显示全国所有养老院标记点
- ✅ 不会重复加载已加载的数据

## 性能优化

### 批量加载策略

- **批次大小**: 每批 3 个省份并发加载
- **原因**: 平衡加载速度和浏览器并发请求限制
- **效果**: 约 10-15 秒加载完全国 34 个省份

### IndexedDB 缓存

- **缓存有效期**: 7 天
- **缓存粒度**: 按省份缓存
- **缓存大小**: 约 5-10 MB（全国数据）

### 地图渲染优化

- **聚合渲染**: 使用 Leaflet.markercluster 插件
- **数据限制**: `filteredAllWithCoord` 最多返回 5000 条记录
- **采样策略**: 超过 5000 条时按步长采样

## 相关文件

- `src/views/map/MapViewer.vue` - 地图浏览页面
- `src/stores/data.ts` - 数据存储
- `src/utils/dataLoader.ts` - 数据加载器
- `src/composables/useRealData.ts` - 数据接入 composable

## 注意事项

1. **网络依赖**: 首次加载需要从 CDN 下载所有省份数据，请确保网络连接稳定
2. **缓存清理**: 如果数据更新，需要清除 IndexedDB 缓存
3. **浏览器兼容**: IndexedDB 在所有现代浏览器中都支持，但隐私模式可能限制使用
4. **内存占用**: 全国数据约占用 50-100 MB 内存，移动设备可能需要优化

## 后续优化建议

1. **增量加载**: 根据地图视野范围动态加载数据
2. **虚拟滚动**: 统计列表使用虚拟滚动优化性能
3. **Web Worker**: 将数据处理移到 Worker 线程
4. **压缩传输**: 使用 gzip 或 brotli 压缩 JSON 文件
5. **CDN 优化**: 使用更快的 CDN 服务（如阿里云 OSS）

---

**修复日期**: 2026-05-21  
**修复人员**: AI Assistant  
**影响范围**: 地图浏览页面数据加载功能
