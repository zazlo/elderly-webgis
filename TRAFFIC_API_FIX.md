# 路况 API 错误修复

## 问题描述

错误信息：

```
APP不存在，AK有误请检查再重试
```

## 原因分析

代码中使用的环境变量名 `VITE_BAIDU_WEB_SERVICE_AK` 与 `.env` 文件中定义的 `VITE_BAIDU_WEBAPI_AK` 不一致。

## 修复方案

### 已修复的文件

1. **`src/views/application/NursingHomeSearch.vue`**

   ```typescript
   // 修改前
   const ak = import.meta.env.VITE_BAIDU_WEB_SERVICE_AK

   // 修改后
   const ak = import.meta.env.VITE_BAIDU_WEBAPI_AK
   ```

2. **`TRAFFIC_POLYGON_QUERY.md`**
   - 更新文档中的环境变量名称

## 验证步骤

1. **确认环境变量**

   检查 `.env` 文件中是否有正确的配置：

   ```env
   VITE_BAIDU_WEBAPI_AK=JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq
   ```

2. **重启开发服务器**

   修改环境变量后必须重启：

   ```bash
   # 停止当前服务器（Ctrl+C）
   # 重新启动
   npm run dev
   ```

3. **测试路况查询**
   - 访问养老院搜索页面
   - 选择省份并搜索养老院
   - 选择一个养老院
   - 等待系统搜索周边医院
   - 查看是否成功显示路况信息

4. **查看 API 日志**
   - 点击右下角蓝色 API 控制台按钮
   - 查看"百度路况 API"日志
   - 确认 `status` 为 `success`

## 预期结果

修复后，API 调用应该成功：

```javascript
{
  page: "养老院搜索",
  api: "百度路况 API - 多边形路况查询",
  method: "GET",
  status: "success",  // ✅ 成功
  response: {
    status: 0,
    message: "成功",
    evaluation: {
      status: 3,
      status_desc: "拥堵"
    },
    // ...
  }
}
```

## 注意事项

### 1. 环境变量命名规范

项目中使用的百度地图相关环境变量：

| 环境变量名             | 用途                             | 示例值                             |
| ---------------------- | -------------------------------- | ---------------------------------- |
| `VITE_BAIDU_MAP_AK`    | JavaScript API（地图显示）       | `GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK` |
| `VITE_BAIDU_WEBAPI_AK` | Web 服务 API（路况、地理编码等） | `JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq` |

### 2. AK 权限配置

确保 Web 服务 API 的 AK 已开通以下服务：

- ✅ 路况查询服务
- ✅ 地点检索服务
- ✅ 地理编码服务

在百度地图开放平台检查：

1. 登录 https://lbsyun.baidu.com/apiconsole/key
2. 找到对应的 AK
3. 点击"设置"
4. 确认"服务类型"中包含上述服务

### 3. IP 白名单

如果 AK 设置了 IP 白名单，需要添加：

- 开发环境：`127.0.0.1` 或 `localhost`
- 生产环境：服务器的公网 IP

### 4. 调用配额

百度地图 API 有调用次数限制：

- 免费版：每天 10,000 次
- 如果超出配额，会返回错误

可以在控制台查看使用情况：
https://lbsyun.baidu.com/apiconsole/quota

## 常见错误

### 错误 1：APP不存在，AK有误

**原因**：

- AK 不存在或已删除
- AK 输入错误（多余空格、换行等）
- 环境变量名错误

**解决**：

- 检查 `.env` 文件中的 AK 是否正确
- 确认环境变量名与代码中一致
- 重启开发服务器

### 错误 2：服务未开通

**原因**：

- AK 未开通路况查询服务

**解决**：

- 登录百度地图开放平台
- 在应用管理中找到对应 AK
- 开通"路况查询"服务

### 错误 3：IP校验失败

**原因**：

- AK 设置了 IP 白名单
- 当前请求 IP 不在白名单中

**解决**：

- 在 AK 设置中添加当前 IP
- 或者关闭 IP 白名单（不推荐）

### 错误 4：超出配额

**原因**：

- 当日调用次数超过限制

**解决**：

- 等待第二天配额重置
- 或者升级到付费版

## 测试命令

### 直接测试 API（使用 curl）

```bash
curl "https://api.map.baidu.com/traffic/v1/polygon?vertexes=39.910528,116.472926;39.918276,116.475442;39.916671,116.459056;39.912078,116.464303&coord_type_input=bd09ll&coord_type_output=bd09ll&road_grade=0&ak=YOUR_AK"
```

将 `YOUR_AK` 替换为实际的 AK，如果返回：

```json
{
  "status": 0,
  "message": "成功",
  ...
}
```

说明 AK 配置正确。

## 相关文件

- ✅ `src/views/application/NursingHomeSearch.vue` - 已修复
- ✅ `TRAFFIC_POLYGON_QUERY.md` - 已更新
- ✅ `.env` - 环境变量配置
- ✅ `vite.config.ts` - 代理配置

---

**修复日期**: 2026-05-21  
**问题类型**: 环境变量名称不一致  
**影响范围**: 养老院搜索页面路况查询功能
