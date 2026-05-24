# 百度地图 API Key 自动切换管理器

> 🚀 当一个 API Key 失败时，自动尝试下一个，直到所有 Key 都失败才显示错误

## 📖 概述

这是一个为百度地图 API 设计的智能 Key 管理系统，提供自动切换和重试功能，大大提高了系统的可用性和稳定性。

### 核心特性

- ✅ **多 Key 支持** - 配置多个 API Key，自动轮换使用
- ✅ **自动重试** - 失败时自动切换到下一个可用 Key
- ✅ **失败记录** - 智能记录已失败的 Key，避免重复尝试
- ✅ **透明使用** - 开发者无需关心切换细节
- ✅ **详细日志** - 完整的调试和监控信息
- ✅ **易于集成** - 简单的 API，快速集成到现有代码

## 🎯 配置的 API Keys

### 浏览器端（3个）

用于地图显示和前端 JavaScript API

### 服务端（4个）

用于 Web 服务接口（Place API、路况 API、地理编码等）

## 📚 文档导航

### 快速开始

- **[快速参考](BAIDU_API_KEY_QUICK_REFERENCE.md)** ⭐ 推荐新手阅读
  - 常用函数速查
  - 使用模式
  - 调试命令
  - 常见错误

### 详细文档

- **[完整功能文档](BAIDU_API_KEY_MANAGER.md)**
  - 功能特性详解
  - API 参考
  - 工作原理
  - 配置指南
  - 最佳实践

- **[使用示例](BAIDU_API_KEY_USAGE_EXAMPLE.md)**
  - 实际代码示例
  - 控制台输出示例
  - 常见问题解答
  - 性能优化建议

### 项目信息

- **[实现总结](BAIDU_API_KEY_IMPLEMENTATION_SUMMARY.md)**
  - 实现概述
  - 代码变更统计
  - 测试建议
  - 后续优化计划

- **[更新日志](CHANGELOG_BAIDU_API_KEY.md)**
  - 版本历史
  - 功能变更
  - 已知问题
  - 待办事项

## 🚀 快速开始

### 1. 导入管理器

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'
```

### 2. 调用 API

```typescript
try {
  const data = await fetchWithApiKeyRetry((ak) => {
    return `/api/endpoint?param=value&ak=${ak}`
  })
  console.log('成功:', data)
} catch (error) {
  console.error('所有 Key 都失败:', error)
  ElMessage.error(`API 调用失败：${error.message}`)
}
```

### 3. 查看状态（可选）

```typescript
import { getApiKeyStatus } from '@/utils/baiduApiKeyManager'
console.log(getApiKeyStatus())
```

就这么简单！🎉

## 📁 文件结构

```
vue-project/
├── src/
│   └── utils/
│       └── baiduApiKeyManager.ts          # 核心管理器
├── .env                                    # 开发环境配置
├── .env.production                         # 生产环境配置
├── BAIDU_API_KEY_README.md                # 本文档（总览）
├── BAIDU_API_KEY_QUICK_REFERENCE.md       # 快速参考 ⭐
├── BAIDU_API_KEY_MANAGER.md               # 完整文档
├── BAIDU_API_KEY_USAGE_EXAMPLE.md         # 使用示例
├── BAIDU_API_KEY_IMPLEMENTATION_SUMMARY.md # 实现总结
└── CHANGELOG_BAIDU_API_KEY.md             # 更新日志
```

## 🎯 已集成功能

### 养老院搜索 (NursingHomeSearch.vue)

- ✅ 多边形路况查询
- ✅ 矩形范围路况查询

### 选址分析 (SiteSelection.vue)

- ✅ 圆形区域医疗设施检索
- ✅ 矩形区域医疗设施检索

## 💡 使用场景

### 场景 1：路况查询

```typescript
const data = await fetchWithApiKeyRetry((ak) => {
  return `/baidu-traffic-api/traffic/v1/polygon?vertexes=${vertexes}&ak=${ak}`
})
```

### 场景 2：地点检索

```typescript
const data = await fetchWithApiKeyRetry((ak) => {
  const params = new URLSearchParams({ query: '医院', location: '39.915,116.404', ak })
  return `/api/baidu/place/v2/search?${params}`
})
```

### 场景 3：地理编码

```typescript
const data = await fetchWithApiKeyRetry((ak) => {
  const params = new URLSearchParams({ address: '北京市朝阳区', ak })
  return `/api/baidu/geocoding/v3/?${params}`
})
```

## 🔍 工作原理

```
尝试 Key 1 → 失败 → 尝试 Key 2 → 失败 → 尝试 Key 3 → 成功 ✅
                                                    ↓
                                              返回数据
```

如果所有 Key 都失败：

```
尝试 Key 1 → 失败 → 尝试 Key 2 → 失败 → ... → 尝试 Key N → 失败 ❌
                                                           ↓
                                                      抛出错误
```

## 📊 日志示例

### 成功（第一个 Key）

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API 调用成功
```

### 重试后成功

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API Key JWShhw3Y... 调用失败: API 错误 (status: 2)
[百度地图] 切换到服务端 API Key: UrnUHBuk...
[百度地图] 尝试使用 API Key: UrnUHBuk... (第 2/4 次)
[百度地图] API 调用成功
```

## ⚠️ 常见问题

### Q: 为什么第一次就失败了？

A: 可能是配额用完、权限不足或 IP 限制。查看控制台的详细错误信息。

### Q: 所有 Key 都失败了怎么办？

A: 检查网络连接、配额使用情况、服务状态和代理配置。

### Q: 如何添加更多 Key？

A: 在 `.env` 文件和 `baiduApiKeyManager.ts` 中添加新的 Key。

### Q: 浏览器端地图加载支持自动重试吗？

A: 目前不支持，计划在未来版本中添加。

## 🔗 相关链接

- [百度地图开放平台](https://lbsyun.baidu.com/)
- [API 配额说明](https://lbsyun.baidu.com/index.php?title=webapi/guide/quota)
- [错误码对照表](https://lbsyun.baidu.com/index.php?title=webapi/guide/webservice-geocoding)

## 📞 获取帮助

1. **查看文档** - 先阅读相关文档
2. **检查日志** - 查看控制台的详细日志
3. **查询状态** - 使用 `getApiKeyStatus()` 查看当前状态
4. **重置记录** - 必要时使用 `resetFailedKeys()` 重置

## 🎉 总结

百度地图 API Key 自动切换管理器让你的应用更加稳定可靠：

- 🚀 **高可用** - 单个 Key 失败不影响服务
- 🎯 **易使用** - 简单的 API，快速集成
- 🔧 **易维护** - 集中管理，便于扩展
- 📊 **可监控** - 详细日志，状态查询

开始使用吧！查看 [快速参考](BAIDU_API_KEY_QUICK_REFERENCE.md) 了解更多。

---

**版本：** 1.0.0  
**日期：** 2026-05-23  
**状态：** ✅ 已完成

**推荐阅读顺序：**

1. 本文档（总览）
2. [快速参考](BAIDU_API_KEY_QUICK_REFERENCE.md)
3. [使用示例](BAIDU_API_KEY_USAGE_EXAMPLE.md)
4. [完整文档](BAIDU_API_KEY_MANAGER.md)
