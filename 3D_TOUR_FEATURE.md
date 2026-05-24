# 3D 虚拟参观功能实现说明

## 📋 功能概述

在 **成果展示（Showcase）** 页面的详情对话框中，将原有的轮播图替换为 **3D 虚拟参观功能**，使用百度地图 WebGL API 实现养老院的 360° 环绕俯视视角。

---

## ✨ 核心特性

### 1. **3D 视角展示**

- ✅ 俯视角度：45°
- ✅ 360° 自动环绕
- ✅ 20 秒完成一圈
- ✅ 无限循环播放

### 2. **交互功能**

- ✅ 鼠标拖动旋转视角
- ✅ 滚轮缩放地图
- ✅ 自动环绕动画

### 3. **视觉效果**

- ✅ 清新地图样式
- ✅ 养老院标记点
- ✅ 加载动画
- ✅ 控制提示面板

---

## 🔧 技术实现

### 使用的 API

**百度地图 WebGL API**

```javascript
// API 地址
https://api.map.baidu.com/api?type=webgl&v=1.0&ak=YOUR_API_KEY
```

### 核心代码

#### 1. 地图初始化

```typescript
tourMap = new BMapGL.Map(tourMapRef.value)
tourMap.setMapStyleV2({ styleId: '24a3391f7a8e70079f82d9a1fc196f6d' })
tourMap.centerAndZoom(startPoint, 19)
tourMap.setTilt(45) // 45° 俯视角
```

#### 2. 360° 环绕关键帧

```typescript
const keyFrames = [
  { center: Point(lng, lat - radius), zoom: 19, tilt: 45, heading: 0 }, // 南
  { center: Point(lng + radius, lat), zoom: 19, tilt: 45, heading: -90 }, // 东
  { center: Point(lng, lat + radius), zoom: 19, tilt: 45, heading: -180 }, // 北
  { center: Point(lng - radius, lat), zoom: 19, tilt: 45, heading: -270 }, // 西
  { center: Point(lng, lat - radius), zoom: 19, tilt: 45, heading: -360 }, // 回到南
]
```

#### 3. 动画配置

```typescript
const opts = {
  duration: 20000, // 20 秒
  delay: 1000, // 延迟 1 秒
  interation: 'INFINITE', // 无限循环
}

viewAnimation = new BMapGL.ViewAnimation(keyFrames, opts)
tourMap.startViewAnimation(viewAnimation)
```

---

## 📁 修改的文件

### 1. `src/views/application/Showcase.vue`

#### 模板部分

- ❌ 删除：`<el-carousel>` 轮播图组件
- ✅ 新增：`<div class="virtual-tour-container">` 3D 地图容器
- ✅ 新增：控制提示面板
- ✅ 新增：加载遮罩

#### 脚本部分

- ✅ 新增：`tourMapRef` 地图容器引用
- ✅ 新增：`tourLoading` 加载状态
- ✅ 新增：`init3DTour()` 初始化 3D 地图
- ✅ 新增：`waitForBMapGL()` 等待 API 加载
- ✅ 修改：`openDialog()` 打开对话框时初始化地图
- ✅ 修改：`onDialogClosed()` 关闭时清理资源

#### 样式部分

- ✅ 新增：`.virtual-tour-container` 容器样式
- ✅ 新增：`.tour-map` 地图样式
- ✅ 新增：`.tour-controls` 控制面板样式
- ✅ 新增：`.tour-loading` 加载遮罩样式
- ✅ 新增：响应式适配（移动端高度调整）

### 2. `index.html`

- ✅ 新增：Font Awesome 图标库
- ✅ 新增：百度地图 WebGL API

---

## 🎨 UI 设计

### 控制提示面板

```
┌─────────────────────┐
│ 🖱️ 拖动旋转         │
│ 🔍 滚轮缩放         │
│ ▶️ 自动环绕         │
└─────────────────────┘
```

### 加载状态

```
┌─────────────────────┐
│   ⭕ (旋转动画)     │
│ 正在加载 3D 视图... │
└─────────────────────┘
```

---

## 📊 数据流程

```
用户点击养老院卡片
    ↓
openDialog(inst)
    ↓
dialogVisible = true
    ↓
nextTick() 等待 DOM 更新
    ↓
init3DTour(inst)
    ↓
waitForBMapGL() 等待 API
    ↓
创建地图实例
    ↓
设置中心点和样式
    ↓
定义环绕关键帧
    ↓
启动视角动画
    ↓
tourLoading = false
```

---

## 🔍 关键参数说明

| 参数         | 值       | 说明                  |
| ------------ | -------- | --------------------- |
| `tilt`       | 45       | 俯视角度（0-90°）     |
| `heading`    | 0 → -360 | 旋转角度（顺时针）    |
| `zoom`       | 19       | 缩放级别（最大 21）   |
| `radius`     | 0.0015   | 环绕半径（约 150 米） |
| `duration`   | 20000    | 动画时长（毫秒）      |
| `interation` | INFINITE | 循环模式              |

---

## 🎯 使用方法

### 用户操作流程

1. **进入成果展示页面**
   - 导航栏点击"成果展示"

2. **选择养老院**
   - 点击任意养老院卡片

3. **查看 3D 虚拟参观**
   - 详情对话框自动加载 3D 地图
   - 地图自动开始 360° 环绕
   - 可手动拖动、缩放地图

4. **关闭对话框**
   - 点击"关闭"按钮
   - 地图资源自动清理

---

## 🐛 错误处理

### 1. API 加载失败

```typescript
try {
  await waitForBMapGL()
} catch (error) {
  console.error('百度地图 API 加载超时')
  tourLoading.value = false
}
```

### 2. 坐标缺失

```typescript
if (!realInst || !realInst.lng || !realInst.lat) {
  console.warn('未找到养老院坐标，使用默认位置')
  centerLng = 116.404
  centerLat = 39.915
}
```

### 3. 资源清理

```typescript
onDialogClosed() {
  if (viewAnimation) tourMap?.stopViewAnimation(viewAnimation)
  if (tourMap) tourMap.destroy()
}
```

---

## 📱 响应式适配

### 桌面端（>600px）

- 地图高度：500px
- 完整控制提示

### 移动端（≤600px）

- 地图高度：300px
- 简化控制提示（仅图标）

---

## 🚀 性能优化

1. **懒加载**：只在打开对话框时初始化地图
2. **资源清理**：关闭对话框时销毁地图实例
3. **异步加载**：使用 `waitForBMapGL()` 等待 API
4. **错误容错**：API 加载失败时优雅降级

---

## 🎓 扩展建议

### 可以进一步添加的功能

1. **多视角切换**
   - 俯视 45°
   - 平视 0°
   - 鸟瞰 60°

2. **速度控制**
   - 慢速（30 秒）
   - 正常（20 秒）
   - 快速（10 秒）

3. **暂停/播放**
   - 添加播放控制按钮
   - 支持手动暂停动画

4. **路径标注**
   - 标注周边设施
   - 显示交通路线
   - 添加信息窗口

5. **截图功能**
   - 保存当前视角
   - 分享到社交媒体

---

## 📝 注意事项

1. **API 密钥**
   - 当前使用的是示例密钥
   - 生产环境需要申请正式密钥
   - 配置在 `index.html` 中

2. **坐标数据**
   - 需要养老院的真实经纬度
   - 从 `institutions` 数据中获取
   - 缺失时使用默认坐标

3. **浏览器兼容性**
   - 需要支持 WebGL
   - 推荐使用 Chrome/Edge/Firefox
   - IE 不支持

4. **网络依赖**
   - 需要加载百度地图 API
   - 离线环境无法使用
   - 建议添加加载失败提示

---

## 🎉 效果展示

### 功能亮点

✨ **沉浸式体验**：360° 环绕视角，如同亲临现场  
✨ **自动播放**：无需操作，自动展示全景  
✨ **交互灵活**：支持手动拖动和缩放  
✨ **视觉精美**：清新地图样式，专业控制面板  
✨ **性能优秀**：懒加载 + 资源清理，流畅运行

---

## 📞 技术支持

如有问题，请查看：

- 百度地图 WebGL API 文档：https://lbsyun.baidu.com/index.php?title=jspopularGL
- ViewAnimation 动画文档：https://lbsyun.baidu.com/cms/jsapi/reference/jsapi_webgl_1_0.html#a7b21

---

**版本**: 1.0.0  
**创建日期**: 2025-01-XX  
**状态**: ✅ 已完成
