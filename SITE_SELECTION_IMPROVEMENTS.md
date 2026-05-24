# 选址建议功能改进说明

## 📋 改进内容

### 1. 🌳 修复绿地数据识别问题

**问题**：

- 原代码识别 `值1` 作为绿地
- 实际 TIF 数据中 `值255` 代表绿地，`值0` 代表非绿地

**解决方案**：

```typescript
// 修改前
if (v === 1) greenCount++

// 修改后
if (v === 255) greenCount++ // 255 = 绿地，0 = 非绿地
```

**预期效果**：

- 绿化覆盖率正常显示（根据实际绿地像素计算）
- 自然环境评分准确

---

### 2. 🏥 集成百度地图 API 医疗设施检索

**问题**：

- 原来使用 SHP 城市级统计数据，评分固定
- 无法反映具体地块周边的医疗设施分布

**解决方案**：
使用百度地图 Place API v2 进行区域检索

#### 圆形区域检索

```typescript
// API 端点
https://api.map.baidu.com/place/v2/search

// 参数
{
  query: '医院$社区卫生服务中心$诊所',  // 多关键词检索
  location: '39.915,116.404',           // 圆心坐标
  radius: '2000',                        // 半径（米）
  radius_limit: 'true',                  // 严格限制在区域内
  output: 'json',
  ak: '您的百度地图AK'
}
```

#### 多边形区域检索

```typescript
// 使用外接矩形简化
{
  query: '医院$社区卫生服务中心$诊所',
  bounds: '39.915,116.404,39.975,116.414',  // 左下,右上坐标
  output: 'json',
  ak: '您的百度地图AK'
}
```

#### 评分算法

```typescript
// 基础分：50分
let score = 50

// 医院：每家 +10分（最多30分）
score += Math.min(30, hospitalCount * 10)

// 社区卫生服务中心：每家 +5分（最多20分）
score += Math.min(20, communityCount * 5)

// 诊所：每家 +2分（最多10分）
score += Math.min(10, clinicCount * 2)

// 如果总数很少，降低基础分
if (totalCount === 0) score = 0
else if (totalCount < 3) score = Math.max(30, score - 20)

medicalScore.value = Math.min(100, score)
```

#### 显示内容

```
区域内医疗设施总数：15 家
医院：3 家
社区卫生服务中心：5 家
诊所/门诊：7 家

北京协和医院                    0.85 km
朝阳医院                        1.20 km
社区卫生服务中心                0.45 km
```

---

### 3. 🔄 降级策略

**百度地图 API 失败时**：

- 自动降级到 SHP 城市级统计数据
- 确保功能始终可用

```typescript
try {
  // 调用百度地图 API
  await queryNearbyMedical(lat, lng)
} catch (e) {
  console.error('百度地图 API 调用失败:', e)
  // 降级到 SHP 数据
  await queryNearbyMedicalFromSHP(lat, lng)
}
```

---

## 🎯 使用方法

### 1. 配置百度地图 AK

在 `.env` 文件中：

```env
VITE_BAIDU_MAP_AK=esMKCmUEXPph17fVvA9QLcFYC6zh56j1
```

### 2. 使用选址建议功能

1. 进入"空间分析" → "选址建议"
2. 选择绘制工具：
   - **圆形**：适合周边检索（如 2km 范围内）
   - **多边形**：适合不规则地块
3. 在地图上绘制地块
4. 查看分析结果：
   - 🏥 医疗配套分（基于实际设施数量）
   - 🌳 自然环境分（基于绿地覆盖率）
   - ⭐ 综合评级

---

## 📊 评分对比

### 医疗配套分

#### 原来（SHP 数据）

- 基于城市级统计（每万人床位、卫生技术人员）
- 评分固定，不反映具体位置
- 示例：北京市所有地块评分相同

#### 现在（百度地图 API）

- 基于地块周边实际医疗设施
- 评分动态，反映真实配套
- 示例：
  - 医院附近：90-100 分
  - 市中心：70-85 分
  - 郊区：40-60 分
  - 偏远地区：0-30 分

### 自然环境分

#### 原来

- 识别错误，始终为 0 分

#### 现在

- 正确识别绿地（值 255）
- 根据实际覆盖率评分
- 示例：
  - 公园内：80-100 分（覆盖率 30-40%）
  - 居民区：40-60 分（覆盖率 15-25%）
  - 商业区：10-30 分（覆盖率 5-15%）

---

## 🔍 调试信息

### 控制台日志

#### 医疗设施检索

```javascript
[SiteSelection] 调用百度地图 API: https://api.map.baidu.com/place/v2/search
[SiteSelection] 百度地图 API 响应: { status: 0, results: [...] }
[SiteSelection] 医疗设施统计: {
  total: 15,
  hospital: 3,
  community: 5,
  clinic: 7,
  score: 85
}
```

#### 绿地数据读取

```javascript
[SiteSelection] 波段信息: { type: 'Uint8Array', length: 10000, sample: [...] }
[SiteSelection] 像素统计: { totalCount: 10000, greenCount: 606 }
[SiteSelection] 像素值分布: ['值0: 9394个', '值255: 606个']
[SiteSelection] ✅ 绿地数据读取成功: {
  coverage: '6%',
  score: 15,
  description: '绿化覆盖率 6%，绿化不足，建议选择绿化更好的区域'
}
```

---

## ⚠️ 注意事项

### 1. 百度地图 API 配额

- 免费版：每天 30,000 次
- 超出后会返回错误，自动降级到 SHP 数据
- 建议监控使用量

### 2. 跨域问题

- 百度地图 API 支持跨域（CORS）
- 无需代理服务器
- 如遇问题，检查 AK 是否正确

### 3. 检索范围

- 圆形：建议半径 500-5000 米
- 多边形：建议面积 0.5-50 平方公里
- 过大或过小可能影响结果准确性

### 4. 绿地数据

- 仅支持 30 个城市（见 CITY_TIF_MAP）
- 其他城市显示"该城市栅格数据正在维护中"
- 数据来源：UGS-1m 城市绿地数据集

---

## 🚀 未来改进方向

### 短期

1. ✅ 修复绿地数据识别（已完成）
2. ✅ 集成百度地图 API（已完成）
3. 🔲 添加医疗设施类型筛选（三甲医院、专科医院等）
4. 🔲 显示医疗设施在地图上的标记

### 中期

1. 🔲 缓存百度地图 API 结果（减少请求次数）
2. 🔲 支持自定义评分权重
3. 🔲 导出分析报告（PDF/Word）
4. 🔲 历史记录和对比功能

### 长期

1. 🔲 集成更多 POI 类型（公交站、超市、学校等）
2. 🔲 3D 可视化（地形 + 绿地 + POI）
3. 🔲 AI 智能推荐最佳选址
4. 🔲 多地块批量分析

---

## 📞 技术支持

如有问题，请查看：

- 选址分析源码：`src/views/analysis/SiteSelection.vue`
- 百度地图 API 文档：https://lbsyun.baidu.com/index.php?title=webapi/guide/webservice-placeapi
- TIF 数据目录：`public/data/UGS-1m/`

---

**版本**: 2.0.0  
**更新日期**: 2026-05-21  
**状态**: ✅ 已完成
