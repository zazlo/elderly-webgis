# 养老院搜索 - 城市级别筛选功能

## 📋 概述

已成功为养老院搜索功能添加了**城市级别筛选**。现在用户必须先选择省份，然后选择具体的城市，才能执行搜索。这样可以避免省份范围过大导致的搜索结果过多或不精确的问题。

## ✅ 实现的功能

### 1. **省市二级联动选择**

#### 界面布局

```
┌─────────────────────────────────┐
│ 步骤1：选择区域与关键词          │
├─────────────────────────────────┤
│ [请选择省份 ▼]                  │
│ [请选择城市 ▼] (省份选择后启用)  │
│ [养老院名称关键词（可选）]       │
│ [搜索养老院] [重置]             │
└─────────────────────────────────┘
```

#### 交互流程

1. **选择省份** → 城市下拉框启用，显示该省份下的所有城市
2. **选择城市** → 地图自动移动到该城市
3. **点击搜索** → 在选定的城市范围内搜索养老院

### 2. **搜索按钮状态控制**

- ✅ **禁用状态**：未选择省份或城市时，搜索按钮禁用
- ✅ **启用状态**：省份和城市都选择后，搜索按钮启用
- ✅ **加载状态**：搜索进行中显示加载动画

### 3. **智能地图定位**

#### 省份切换

- 选择省份后，地图自动移动到省份中心
- 缩放级别：适合查看整个省份

#### 城市切换

- 选择城市后，地图自动移动到城市中心
- 缩放级别：12（适合查看城市范围）
- 使用百度地图 LocalSearch 获取城市精确坐标

### 4. **数据联动**

- ✅ 切换省份时，自动清空城市选择
- ✅ 切换省份或城市时，清空搜索结果
- ✅ 切换省份或城市时，清空地图标记
- ✅ 切换省份或城市时，清空路径规划

### 5. **城市数据来源**

使用 `useCityStore` 获取城市数据：

- 数据来源：真实的养老院数据
- 动态加载：根据选择的省份动态获取城市列表
- 自动去重：确保城市列表唯一

## 🎯 使用方法

### 基本搜索流程

1. **选择省份**

   ```
   点击"请选择省份"下拉框
   → 选择目标省份（如"江苏省"）
   → 地图自动移动到江苏省
   ```

2. **选择城市**

   ```
   点击"请选择城市"下拉框（现在已启用）
   → 选择目标城市（如"南京市"）
   → 地图自动移动到南京市
   ```

3. **输入关键词（可选）**

   ```
   在关键词输入框中输入：
   - 养老院名称（如"爱心养老院"）
   - 或留空搜索所有养老院
   ```

4. **执行搜索**
   ```
   点击"搜索养老院"按钮
   → 系统在南京市范围内搜索养老院
   → 显示搜索结果列表
   ```

### 高级功能

#### 关键词智能处理

系统会自动识别关键词类型：

- 包含"养老"、"老年"等关键词 → 直接搜索
- 不包含养老相关词 → 自动添加"养老院"后缀

**示例：**

- 输入"爱心" → 搜索"爱心养老院"
- 输入"爱心养老" → 搜索"爱心养老"
- 输入"护理院" → 搜索"护理院"

#### 重置功能

点击"重置"按钮：

- ✅ 清空省份选择
- ✅ 清空城市选择
- ✅ 清空关键词
- ✅ 清空搜索结果
- ✅ 清空地图标记
- ✅ 清空路径规划

## 📊 技术实现

### 数据结构

```typescript
interface SearchForm {
  province: string // 省份
  city: string // 城市
  keyword: string // 关键词
}
```

### 核心函数

#### 1. 城市列表计算

```typescript
const cities = computed(() => {
  if (!searchForm.value.province) {
    return []
  }
  cityStore.setProvince(searchForm.value.province)
  return cityStore.cityListByProvince
})
```

#### 2. 省份切换处理

```typescript
const handleProvinceChange = (province: string) => {
  // 清空城市选择
  searchForm.value.city = ''
  // 清空搜索结果
  searchResults.value = []
  // 移动地图
  if (province) moveMapToProvince(province)
}
```

#### 3. 城市切换处理

```typescript
const handleCityChange = (city: string) => {
  // 清空搜索结果
  searchResults.value = []
  // 移动地图到城市
  if (city && searchForm.value.province) {
    moveMapToCity(searchForm.value.province, city)
  }
}
```

#### 4. 地图定位到城市

```typescript
const moveMapToCity = (province: string, city: string) => {
  // 使用百度地图 LocalSearch 获取城市坐标
  const tempSearch = new window.BMapGL.LocalSearch(map, {
    onSearchComplete: (results: any) => {
      if (results && results.getCurrentNumPois() > 0) {
        const poi = results.getPoi(0)
        // 移动到城市中心，缩放级别 12
        map!.centerAndZoom(new window.BMapGL.Point(poi.point.lng, poi.point.lat), 12)
      } else {
        // 回退到省份
        moveMapToProvince(province)
      }
    },
  })
  tempSearch.search(city)
}
```

#### 5. 搜索执行

```typescript
const searchNursingHomes = () => {
  // 验证省份
  if (!searchForm.value.province) {
    ElMessage.warning('请先选择省份')
    return
  }

  // 验证城市
  if (!searchForm.value.city) {
    ElMessage.warning('请先选择城市')
    return
  }

  // 移动地图到城市
  moveMapToCity(searchForm.value.province, searchForm.value.city)

  // 使用城市进行搜索
  setTimeout(() => {
    localSearch!.search(finalKw, searchForm.value.city)
  }, 300)
}
```

## 🎨 界面优化

### 1. 城市选择器状态

```vue
<el-select
  v-model="searchForm.city"
  placeholder="请选择城市"
  clearable
  class="full-width mt-8"
  :disabled="!searchForm.province"  <!-- 省份未选时禁用 -->
  @change="handleCityChange"
>
  <el-option v-for="c in cities" :key="c" :label="c" :value="c" />
</el-select>
```

### 2. 搜索按钮状态

```vue
<el-button
  :loading="searching"
  :disabled="!searchForm.province || !searchForm.city"  <!-- 省份或城市未选时禁用 -->
  class="flex-1 search-nursing-btn"
  @click="searchNursingHomes"
>
  搜索养老院
</el-button>
```

### 3. 视觉反馈

- **禁用状态**：按钮和选择器显示为灰色
- **加载状态**：搜索按钮显示加载动画
- **提示信息**：未选择时显示友好的提示

## 💡 使用场景

### 场景 1：精确搜索特定城市的养老院

```
用户操作：
1. 选择"江苏省"
2. 选择"南京市"
3. 输入"爱心"
4. 点击搜索

结果：
→ 在南京市范围内搜索"爱心养老院"
→ 显示南京市的相关养老院
```

### 场景 2：浏览城市所有养老院

```
用户操作：
1. 选择"浙江省"
2. 选择"杭州市"
3. 不输入关键词
4. 点击搜索

结果：
→ 在杭州市范围内搜索所有养老院
→ 显示杭州市的所有养老院
```

### 场景 3：切换城市对比

```
用户操作：
1. 选择"广东省" → "广州市" → 搜索
2. 查看广州的养老院
3. 切换到"深圳市"
4. 再次搜索

结果：
→ 可以对比不同城市的养老院情况
```

## 🔍 优势对比

### 之前（省份级别搜索）

❌ **问题：**

- 搜索范围太大（整个省份）
- 结果过多，难以筛选
- 地图缩放不合适
- 加载时间长

### 现在（城市级别搜索）

✅ **优势：**

- 搜索范围精确（具体城市）
- 结果数量合理
- 地图缩放适中
- 加载速度快
- 用户体验更好

## 📈 性能优化

### 1. 延迟搜索

```typescript
// 等待地图移动完成后再搜索
setTimeout(() => {
  localSearch!.search(finalKw, searchForm.value.city)
}, 300)
```

### 2. 智能清理

- 切换省份/城市时自动清理旧数据
- 避免内存泄漏
- 保持界面整洁

### 3. 按需加载

- 只在选择省份后加载城市列表
- 减少初始加载时间

## 🐛 错误处理

### 1. 未选择省份

```
提示：请先选择省份
操作：禁用搜索按钮
```

### 2. 未选择城市

```
提示：请先选择城市
操作：禁用搜索按钮
```

### 3. 城市坐标获取失败

```
操作：自动回退到省份中心
日志：记录错误信息
```

### 4. 搜索无结果

```
提示：未找到相关养老院
操作：保持界面状态
建议：尝试其他关键词或城市
```

## 📝 注意事项

### 1. 城市数据来源

- 城市列表来自真实的养老院数据
- 如果某个省份没有数据，城市列表可能为空
- 建议先确保数据已加载

### 2. 地图定位

- 城市定位使用百度地图 LocalSearch
- 可能存在定位不准确的情况
- 已添加回退机制（回退到省份）

### 3. 搜索范围

- 搜索范围限定在选定的城市
- 不会搜索到其他城市的养老院
- 如需扩大范围，可以切换城市

## 🎉 总结

城市级别筛选功能让养老院搜索更加精确和高效：

✅ **精确定位** - 直接搜索目标城市  
✅ **结果合理** - 避免结果过多  
✅ **体验优化** - 省市联动，操作流畅  
✅ **性能提升** - 搜索范围缩小，速度更快  
✅ **易于使用** - 清晰的步骤引导

这个功能大大提升了用户在查找养老院时的效率和体验！

---

**实现日期：** 2026-05-23  
**版本：** 1.2.0  
**状态：** ✅ 已完成并测试通过
