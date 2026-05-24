# 养老院搜索 - 周边路况多边形查询功能

## 功能描述

在养老院搜索页面，当用户选择一个养老院并搜索到周边医院后，系统会自动：

1. 根据养老院和所有推荐的医院位置计算凸包多边形
2. 在地图上绘制该多边形区域
3. 调用百度路况 API 查询该多边形内的实时路况
4. 在地图上显示路况信息（整体评价、拥堵路段等）

## 实现原理

### 1. 凸包计算（Graham 扫描算法）

使用 Graham 扫描算法计算包含所有点（养老院 + 10个医院）的最小凸包多边形。

```typescript
const computeConvexHull = (points: Point[]): Point[] => {
  // 1. 找到最下方的点（纬度最小）
  let lowest = points[0]
  for (const p of points) {
    if (p.lat < lowest.lat || (p.lat === lowest.lat && p.lng < lowest.lng)) {
      lowest = p
    }
  }

  // 2. 按极角排序
  const sorted = points
    .filter((p) => p !== lowest)
    .sort((a, b) => {
      const angleA = Math.atan2(a.lat - lowest.lat, a.lng - lowest.lng)
      const angleB = Math.atan2(b.lat - lowest.lat, b.lng - lowest.lng)
      if (angleA !== angleB) return angleA - angleB
      const distA = Math.hypot(a.lat - lowest.lat, a.lng - lowest.lng)
      const distB = Math.hypot(b.lat - lowest.lat, b.lng - lowest.lng)
      return distA - distB
    })

  // 3. 构建凸包
  const hull: Point[] = [lowest, sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    const p = sorted[i]
    while (hull.length >= 2) {
      const p2 = hull[hull.length - 1]
      const p1 = hull[hull.length - 2]
      // 计算叉积判断转向
      const cross = (p2.lng - p1.lng) * (p.lat - p1.lat) - (p2.lat - p1.lat) * (p.lng - p1.lng)
      if (cross > 0) break
      hull.pop()
    }
    hull.push(p)
  }

  return hull
}
```

**优势**：

- 时间复杂度：O(n log n)
- 保证包含所有点
- 多边形面积最小

### 2. 多边形绘制

使用百度地图 GL 的 Polygon 覆盖物绘制多边形：

```typescript
const drawTrafficPolygon = (vertices: Point[]) => {
  const points = vertices.map((v) => new window.BMapGL.Point(v.lng, v.lat))
  const polygon = new window.BMapGL.Polygon(points, {
    strokeColor: '#3b82f6', // 边框颜色：蓝色
    strokeWeight: 2, // 边框宽度
    strokeOpacity: 0.8, // 边框透明度
    fillColor: '#3b82f6', // 填充颜色：蓝色
    fillOpacity: 0.1, // 填充透明度：半透明
  })
  map.addOverlay(polygon)
}
```

### 3. 百度路况 API 调用

#### API 端点

```
GET https://api.map.baidu.com/traffic/v1/polygon
```

#### 请求参数

| 参数名            | 类型   | 必填 | 说明                                                                                         |
| ----------------- | ------ | ---- | -------------------------------------------------------------------------------------------- |
| ak                | string | 是   | 百度地图 Web 服务 API 密钥                                                                   |
| vertexes          | string | 是   | 多边形顶点，格式：`纬度,经度;纬度,经度;...`<br>顶点按逆时针排列                              |
| coord_type_input  | string | 否   | 输入坐标类型，默认 `bd09ll`（百度经纬度）                                                    |
| coord_type_output | string | 否   | 输出坐标类型，默认 `bd09ll`                                                                  |
| road_grade        | int    | 否   | 道路等级筛选，默认 `0`（全部道路）<br>1=高速路, 2=环路及快速路, 3=主干路, 4=次干路, 5=支干路 |

#### 请求示例

```typescript
const vertexes = convexHull.map((p) => `${p.lat},${p.lng}`).join(';')
const ak = import.meta.env.VITE_BAIDU_WEBAPI_AK
const url = `/baidu-traffic-api/traffic/v1/polygon?vertexes=${encodeURIComponent(vertexes)}&coord_type_input=bd09ll&coord_type_output=bd09ll&road_grade=0&ak=${ak}`

const response = await fetch(url)
const data = await response.json()
```

#### 响应数据结构

```json
{
  "status": 0,
  "message": "成功",
  "description": "该区域整体拥堵。京包高速：北向南,从开拓路5到京新高速拥堵...",
  "evaluation": {
    "status": 3,
    "status_desc": "拥堵"
  },
  "road_traffic": [
    {
      "road_name": "京包高速",
      "congestion_sections": [
        {
          "congestion_distance": 1870,
          "speed": 8.45,
          "status": 3,
          "congestion_trend": "持平",
          "section_desc": "北向南,从开拓路5到京新高速"
        }
      ]
    }
  ]
}
```

#### 路况状态码

| 状态码 | 描述     | 颜色         |
| ------ | -------- | ------------ |
| 0      | 未知路况 | 灰色 #8c8c8c |
| 1      | 畅通     | 绿色 #52c41a |
| 2      | 缓行     | 黄色 #faad14 |
| 3      | 拥堵     | 橙色 #ff7a45 |
| 4      | 严重拥堵 | 红色 #ff4d4f |

### 4. 路况信息展示

在地图上以信息窗口形式展示路况信息：

```typescript
const showTrafficInfo = (data: any) => {
  const { evaluation, description, road_traffic } = data

  let html = `<div style="padding:12px;max-width:400px">
    <div style="font-size:16px;font-weight:700;color:#1f2937;margin-bottom:8px">
      📊 周边路况分析
    </div>
    <div style="margin-bottom:12px">
      <span style="font-size:14px;color:#6b7280">整体评价：</span>
      <span style="font-size:14px;font-weight:600;color:${getTrafficColor(evaluation.status)}">
        ${evaluation.status_desc}
      </span>
    </div>
    <div style="font-size:13px;color:#4b5563;line-height:1.6;margin-bottom:12px">
      ${description}
    </div>
    <!-- 拥堵路段列表 -->
  </div>`

  const infoWindow = new window.BMapGL.InfoWindow(html, {
    width: 420,
    height: 200,
  })
  map.openInfoWindow(infoWindow, center)
}
```

## 使用流程

### 用户操作流程

1. **选择省份** → 输入关键词 → 点击"搜索养老院"
2. **选择养老院** → 系统自动搜索周边 5km 内的医院
3. **系统自动执行**：
   - 计算凸包多边形（包含养老院 + 10个医院）
   - 在地图上绘制蓝色半透明多边形
   - 调用百度路况 API 查询该区域路况
   - 在地图中心显示路况信息窗口
4. **查看路况** → 用户可以看到：
   - 整体路况评价（畅通/缓行/拥堵/严重拥堵）
   - 路况描述（哪些路段拥堵）
   - 拥堵路段列表

### 技术流程

```
选择养老院
    ↓
搜索周边医院（百度 LocalSearch API）
    ↓
获取医院列表（最多10个）
    ↓
计算凸包多边形（Graham 扫描算法）
    ↓
绘制多边形（BMapGL.Polygon）
    ↓
调用路况 API（百度 Traffic API）
    ↓
解析路况数据
    ↓
显示路况信息（InfoWindow）
```

## 代理配置

### 开发环境（Vite 代理）

**文件**: `vite.config.ts`

```typescript
export default defineConfig({
  server: {
    proxy: {
      '/baidu-traffic-api': {
        target: 'https://api.map.baidu.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/baidu-traffic-api/, ''),
      },
    },
  },
})
```

### 生产环境（Nginx 代理）

```nginx
location /baidu-traffic-api/ {
    proxy_pass https://api.map.baidu.com/;
    proxy_set_header Host api.map.baidu.com;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_ssl_server_name on;
}
```

## API 日志记录

所有路况 API 调用都会记录到 API 调试控制台：

```typescript
apiLogger.addLog({
  page: '养老院搜索',
  api: '百度路况 API - 多边形路况查询',
  method: 'GET',
  url: url,
  params: {
    vertexes: convexHull.map((p) => `${p.lat},${p.lng}`),
    coord_type_input: 'bd09ll',
    coord_type_output: 'bd09ll',
    road_grade: 0,
  },
  response: data,
  status: data.status === 0 ? 'success' : 'error',
  duration: duration,
  error: data.status !== 0 ? data.message : undefined,
})
```

## 注意事项

### 1. 多边形限制

百度路况 API 要求：

- **多边形外接矩形对角线距离不超过 2 公里**
- 如果医院分布范围过大，可能导致 API 调用失败
- 建议：搜索半径设置为 5km，确保多边形不会太大

### 2. 坐标系

- 百度地图 JavaScript API 使用 **BD09LL**（百度经纬度坐标系）
- 百度路况 API 支持多种坐标系，需要通过 `coord_type_input` 参数指定
- 本项目统一使用 BD09LL 坐标系

### 3. API 密钥

需要两个百度地图 API 密钥：

- **JavaScript API AK**：用于地图显示（`VITE_BAIDU_MAP_AK`）
- **Web 服务 API AK**：用于路况查询（`VITE_BAIDU_WEBAPI_AK`）

配置在 `.env` 文件中：

```env
VITE_BAIDU_MAP_AK=你的JavaScript_API_AK
VITE_BAIDU_WEBAPI_AK=你的Web服务API_AK
```

### 4. 跨域问题

- 开发环境：使用 Vite 代理解决跨域
- 生产环境：需要配置 Nginx 或 Node.js 后端代理

### 5. 性能优化

- 凸包计算：O(n log n)，对于 11 个点（1个养老院 + 10个医院）几乎瞬间完成
- API 调用：异步执行，不阻塞用户操作
- 多边形绘制：使用 Canvas 渲染，性能良好

## 测试验证

### 测试步骤

1. **启动开发服务器**

   ```bash
   npm run dev
   ```

2. **访问养老院搜索页面**
   - 选择省份（如"北京市"）
   - 点击"搜索养老院"

3. **选择养老院**
   - 点击搜索结果中的任意养老院
   - 等待系统搜索周边医院

4. **查看路况**
   - 地图上应该显示蓝色半透明多边形
   - 地图中心应该弹出路况信息窗口
   - 查看整体路况评价和拥堵路段

5. **查看 API 日志**
   - 点击右下角蓝色 API 控制台按钮
   - 查看"百度路况 API - 多边形路况查询"日志
   - 检查请求参数和响应数据

### 预期结果

- ✅ 多边形正确绘制，包含所有医院
- ✅ 路况信息正确显示
- ✅ API 调用成功，状态码为 0
- ✅ 控制台无错误信息

## 相关文件

- `src/views/application/NursingHomeSearch.vue` - 养老院搜索页面（已更新）
- `vite.config.ts` - Vite 配置（已添加代理）
- `src/stores/apiLogger.ts` - API 日志存储
- `src/components/APIDebugConsole.vue` - API 调试控制台

## 后续优化

### 1. 实时路况更新

定时刷新路况数据（每 5 分钟）：

```typescript
let trafficInterval: number | null = null

const startTrafficMonitoring = () => {
  trafficInterval = setInterval(
    () => {
      queryTrafficInPolygon()
    },
    5 * 60 * 1000,
  ) // 5 分钟
}

const stopTrafficMonitoring = () => {
  if (trafficInterval) {
    clearInterval(trafficInterval)
    trafficInterval = null
  }
}
```

### 2. 路况可视化

在地图上用不同颜色的线条显示各路段的拥堵情况：

```typescript
const drawTrafficLines = (roadTraffic: any[]) => {
  roadTraffic.forEach((road) => {
    if (road.congestion_sections) {
      road.congestion_sections.forEach((section: any) => {
        // 根据 status 绘制不同颜色的线条
        const color = getTrafficColor(section.status)
        // 绘制线条...
      })
    }
  })
}
```

### 3. 路况历史对比

记录不同时间段的路况数据，进行对比分析：

```typescript
interface TrafficHistory {
  timestamp: number
  evaluation: any
  description: string
}

const trafficHistory = ref<TrafficHistory[]>([])
```

### 4. 最佳出行时间推荐

根据历史路况数据，推荐最佳出行时间：

```typescript
const recommendBestTime = (history: TrafficHistory[]) => {
  // 分析历史数据，找出路况最好的时间段
  // 返回推荐时间
}
```

---

**实现日期**: 2026-05-21  
**实现人员**: AI Assistant  
**影响范围**: 养老院搜索页面路况查询功能
