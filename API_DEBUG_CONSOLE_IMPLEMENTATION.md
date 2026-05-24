# API 调试控制台实现完成报告

## 概述

成功实现了 API 调试控制台功能，用户可以从系统配置页面打开控制台，查看选址建议、养老院搜索和成果展示三个页面的 API 调用日志。

## 实现的功能

### 1. API 日志存储 (src/stores/apiLogger.ts)

- ✅ 创建了全局 API 日志存储
- ✅ 提供 `addLog()` 方法记录 API 调用
- ✅ 提供 `clearLogs()` 方法清空日志
- ✅ 提供 `getLogsByPage()` 方法按页面筛选日志
- ✅ 自动限制日志数量（最多 100 条）
- ✅ 同时输出到浏览器控制台

### 2. API 调试控制台组件 (src/components/APIDebugConsole.vue)

- ✅ 创建了独立的调试控制台对话框组件
- ✅ 支持按页面筛选（选址建议、养老院搜索、成果展示）
- ✅ 支持按状态筛选（成功、失败）
- ✅ 显示日志列表，包含时间、状态、API 名称、耗时等信息
- ✅ 点击日志可查看详细信息（请求参数、响应数据、完整信息）
- ✅ 支持清空日志功能
- ✅ 支持导出日志为 JSON 文件
- ✅ 美观的 UI 设计，使用 Element Plus 组件

### 3. 系统配置页面集成 (src/views/admin/Config.vue)

- ✅ 在功能开关列表中添加了"API 调试控制台"选项
- ✅ 实现了 `goToFeature()` 函数中的特殊处理逻辑
- ✅ 点击"跳转"按钮时打开 API 调试控制台对话框
- ✅ 在模板中添加了 `<APIDebugConsole>` 组件

### 4. 选址建议页面集成 (src/views/analysis/SiteSelection.vue)

- ✅ 导入 `useAPILoggerStore`
- ✅ 在 `queryNearbyMedical()` 函数中集成 API 日志记录
- ✅ 记录百度地图 Place API 的调用（圆形检索和矩形检索）
- ✅ 记录成功的 API 调用（包含检索结果统计）
- ✅ 记录失败的 API 调用（包含错误信息）
- ✅ 记录 API 调用耗时

### 5. 养老院搜索页面集成 (src/views/application/NursingHomeSearch.vue)

- ✅ 导入 `useAPILoggerStore`
- ✅ 在 `localSearch.onSearchComplete()` 回调中集成 API 日志记录
- ✅ 记录百度地图 LocalSearch SDK 的调用
- ✅ 记录搜索关键词和省份
- ✅ 记录搜索结果数量（总数和过滤后数量）
- ✅ 记录成功和失败的搜索
- ✅ 记录 API 调用耗时

### 6. 成果展示页面集成 (src/views/application/Showcase.vue)

- ✅ 导入 `useAPILoggerStore`
- ✅ 在 `init3DTour()` 函数中集成 API 日志记录
- ✅ 记录百度地图 3D 环绕地图的初始化
- ✅ 记录地图中心点、缩放级别、倾斜角度等参数
- ✅ 记录动画配置信息
- ✅ 记录成功和失败的初始化
- ✅ 记录 API 调用耗时

## 使用方法

### 打开 API 调试控制台

1. 进入系统配置页面（路由：`/admin/config`）
2. 在"系统参数"部分找到"功能开关"
3. 找到"API 调试控制台"选项
4. 点击右侧的"跳转 →"按钮
5. API 调试控制台对话框将弹出

### 查看 API 日志

1. 在控制台中可以看到所有 API 调用日志
2. 使用顶部的筛选器按页面或状态筛选日志
3. 点击任意日志条目查看详细信息
4. 切换"请求参数"、"响应数据"、"完整信息"标签页查看不同内容

### 导出日志

1. 点击控制台顶部的"导出日志"按钮
2. 日志将以 JSON 格式下载到本地

### 清空日志

1. 点击控制台顶部的"清空日志"按钮
2. 所有日志将被清除

## 技术细节

### API 日志数据结构

```typescript
interface APILog {
  id: string // 唯一标识
  timestamp: string // 时间戳（格式化）
  page: string // 页面名称
  api: string // API 名称
  method: string // 请求方法（GET/POST/SDK）
  url: string // 请求 URL
  params: Record<string, unknown> // 请求参数
  response: unknown // 响应数据
  status: 'success' | 'error' // 状态
  duration: number // 耗时（毫秒）
  error?: string // 错误信息（可选）
}
```

### 记录的 API 类型

#### 1. 选址建议 - 百度地图 Place API

- **API 名称**: 百度地图 Place API - 医疗设施检索
- **请求方法**: GET
- **请求 URL**: `/api/baidu/place/v2/search` (开发环境通过 Vite 代理)
- **记录内容**:
  - 请求参数（query, location/bounds, radius, ak 等）
  - 响应数据（总数、医院数、社区卫生服务中心数、诊所数、评分）
  - 错误信息（如果失败）

#### 2. 养老院搜索 - 百度地图 LocalSearch SDK

- **API 名称**: 百度地图 LocalSearch - 养老院检索
- **请求方法**: SDK
- **请求 URL**: `BMapGL.LocalSearch.search("关键词", "省份")`
- **记录内容**:
  - 请求参数（keyword, province）
  - 响应数据（总结果数、过滤后结果数、前 5 个结果）
  - 错误信息（如果失败）

#### 3. 成果展示 - 百度地图 3D 环绕

- **API 名称**: 百度地图 3D 环绕 - 地图初始化
- **请求方法**: SDK
- **请求 URL**: `BMapGL.Map + ViewAnimation`
- **记录内容**:
  - 请求参数（institution, center, zoom, tilt, animationDuration）
  - 响应数据（success, mapInitialized, animationStarted）
  - 错误信息（如果失败）

## 测试建议

### 1. 测试选址建议 API 日志

1. 进入选址建议页面
2. 在地图上绘制圆形或多边形
3. 查看医疗设施检索结果
4. 打开 API 调试控制台
5. 筛选"选址建议"页面
6. 查看百度地图 Place API 的调用日志

### 2. 测试养老院搜索 API 日志

1. 进入养老院搜索页面
2. 选择省份并输入关键词
3. 点击"搜索养老院"按钮
4. 打开 API 调试控制台
5. 筛选"养老院搜索"页面
6. 查看百度地图 LocalSearch 的调用日志

### 3. 测试成果展示 API 日志

1. 进入成果展示页面
2. 点击任意养老院的"3D 环绕"按钮
3. 等待 3D 地图初始化完成
4. 打开 API 调试控制台
5. 筛选"成果展示"页面
6. 查看百度地图 3D 环绕的初始化日志

## 注意事项

1. **日志数量限制**: 系统最多保存 100 条日志，超过后会自动删除最旧的日志
2. **浏览器控制台**: 所有 API 日志也会同时输出到浏览器控制台，方便开发调试
3. **百度地图 SDK**: 养老院搜索和成果展示使用的是百度地图 JavaScript SDK，不是 HTTP 请求，因此记录的是 SDK 方法调用
4. **开发环境代理**: 选址建议的百度地图 Place API 在开发环境使用 Vite 代理（`/api/baidu/*`），生产环境需要配置后端代理
5. **性能影响**: API 日志记录对性能影响很小，但建议在生产环境中根据需要调整日志数量限制

## 文件清单

### 新增文件

- `src/stores/apiLogger.ts` - API 日志存储
- `src/components/APIDebugConsole.vue` - API 调试控制台组件

### 修改文件

- `src/views/admin/Config.vue` - 添加 API 调试控制台入口
- `src/views/analysis/SiteSelection.vue` - 集成 API 日志记录
- `src/views/application/NursingHomeSearch.vue` - 集成 API 日志记录
- `src/views/application/Showcase.vue` - 集成 API 日志记录

## 完成状态

✅ **所有功能已完成并集成**

- ✅ API 日志存储创建完成
- ✅ API 调试控制台组件创建完成
- ✅ 系统配置页面集成完成
- ✅ 选址建议页面 API 日志记录完成
- ✅ 养老院搜索页面 API 日志记录完成
- ✅ 成果展示页面 API 日志记录完成
- ✅ 无编译错误
- ✅ 无 TypeScript 类型错误

## 下一步建议

1. 测试所有三个页面的 API 日志记录功能
2. 验证日志筛选和导出功能
3. 根据实际使用情况调整日志数量限制
4. 考虑添加更多 API 调用的日志记录（如果有其他 API）
5. 考虑添加日志搜索功能（按关键词搜索）
6. 考虑添加日志时间范围筛选功能
