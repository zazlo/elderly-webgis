# 山东省数据修复指南

## 问题确认 ✅

经过详细检查，确认了以下事实：

### 1. 数据文件严重缺失

**山东省机构数据只有 7 条记录**，而其他省份通常有数百到数千条：

| 省份   | 机构数据量 | 文件大小    | 状态    |
| ------ | ---------- | ----------- | ------- |
| 山东省 | **7 条**   | 10,392 字节 | ❌ 异常 |
| 河南省 | 3,238 条   | 4.5 MB      | ✅ 正常 |
| 江苏省 | 2,099 条   | 2.3 MB      | ✅ 正常 |
| 四川省 | 2,560 条   | 4.5 MB      | ✅ 正常 |
| 安徽省 | 2,340 条   | 3.9 MB      | ✅ 正常 |

### 2. 现有数据内容

当前 `inst_山东省.json` 只包含以下 7 个机构：

1. 烟台市 - 家和兴老年公寓（50 床位）
2. 潍坊市 - 高密市报春晖养老服务有限公司（30 床位）
3. 泰安市 - 肥城市精神卫生中心（240 床位）
4. 威海市 - 环翠区沐浴阳光塔中社区养老服务中心（12 床位）
5. 日照市 - 日照市救助管理和社会福利服务中心（60 床位）
6. 聊城市 - 山东友爱智能居家养老有限公司（100 床位）
7. 聊城市 - 莘县夕阳红老年公寓（96 床位）

**缺失的主要城市：**

- 济南市（省会）- 0 条数据 ❌
- 青岛市（副省级市）- 0 条数据 ❌
- 淄博市 - 0 条数据 ❌
- 枣庄市 - 0 条数据 ❌
- 东营市 - 0 条数据 ❌
- 临沂市 - 0 条数据 ❌
- 德州市 - 0 条数据 ❌
- 滨州市 - 0 条数据 ❌
- 菏泽市 - 0 条数据 ❌
- ...等其他城市

### 3. 数据质量

现有 7 条数据的质量是**正常的**：

- ✅ JSON 格式正确
- ✅ UTF-8 编码正确（无乱码）
- ✅ 坐标数据有效
- ✅ 字段完整

**问题不在于数据质量，而在于数据数量严重不足。**

---

## 修复方案

### 方案 1：从原始 Excel 文件重新生成（推荐）⭐

#### 步骤 1：检查原始数据源

项目中存在以下 Excel 文件：

```
public/data/机构养老服务.xlsx
```

**操作：**

1. 打开 Excel 文件
2. 筛选山东省的数据
3. 检查是否有完整的山东省机构数据

#### 步骤 2：创建数据转换脚本

如果 Excel 中有完整数据，需要创建一个 Python 或 Node.js 脚本来转换数据：

**Python 示例脚本：**

```python
import pandas as pd
import json

# 读取 Excel 文件
df = pd.read_excel('public/data/机构养老服务.xlsx')

# 筛选山东省数据
shandong_data = df[df['省份'] == '山东省']

print(f"山东省机构数据总数: {len(shandong_data)}")

# 转换为紧凑格式
institutions = []
for idx, row in shandong_data.iterrows():
    inst = {
        "i": idx,
        "ds": "I",
        "p": row['省份'],
        "c": row['城市'],
        "d": row['行政区划代码'],
        "n": row['机构名称'],
        "a": row['地址'],
        "da": row['详细地址'],
        "desc": row['描述'],
        "bi": row['床位信息'],
        "bc": int(row['床位数量']),
        "t": row['标签'],
        "tl": row['标签列表'].split(',') if pd.notna(row['标签列表']) else [],
        "sh": row['服务时间'],
        "ss": row['服务范围'],
        "sv": row['服务内容'],
        "lat": float(row['纬度']),
        "lng": float(row['经度'])
    }
    institutions.append(inst)

# 保存为 JSON
with open('public/data/json/inst_山东省.json', 'w', encoding='utf-8') as f:
    json.dump(institutions, f, ensure_ascii=False, separators=(',', ':'))

print(f"✅ 已生成 {len(institutions)} 条山东省机构数据")
```

**Node.js 示例脚本：**

```javascript
const XLSX = require('xlsx')
const fs = require('fs')

// 读取 Excel 文件
const workbook = XLSX.readFile('public/data/机构养老服务.xlsx')
const sheet = workbook.Sheets[workbook.SheetNames[0]]
const data = XLSX.utils.sheet_to_json(sheet)

// 筛选山东省数据
const shandongData = data.filter((row) => row['省份'] === '山东省')

console.log(`山东省机构数据总数: ${shandongData.length}`)

// 转换为紧凑格式
const institutions = shandongData.map((row, idx) => ({
  i: idx,
  ds: 'I',
  p: row['省份'],
  c: row['城市'],
  d: row['行政区划代码'],
  n: row['机构名称'],
  a: row['地址'],
  da: row['详细地址'],
  desc: row['描述'],
  bi: row['床位信息'],
  bc: parseInt(row['床位数量']) || 0,
  t: row['标签'],
  tl: row['标签列表'] ? row['标签列表'].split(',') : [],
  sh: row['服务时间'],
  ss: row['服务范围'],
  sv: row['服务内容'],
  lat: parseFloat(row['纬度']),
  lng: parseFloat(row['经度']),
}))

// 保存为 JSON
fs.writeFileSync('public/data/json/inst_山东省.json', JSON.stringify(institutions, null, 0), 'utf8')

console.log(`✅ 已生成 ${institutions.length} 条山东省机构数据`)
```

#### 步骤 3：更新 meta.json

生成新文件后，更新 `public/data/json/meta.json`：

```json
{
  "instFiles": {
    "山东省": {
      "file": "inst_山东省.json",
      "count": 1500, // 更新为实际数量
      "size": 2500000 // 更新为实际文件大小（字节）
    }
  }
}
```

#### 步骤 4：验证修复

1. 刷新浏览器缓存
2. 清除 IndexedDB 缓存（在浏览器开发者工具中）
3. 重新加载山东省数据
4. 检查地图上是否显示了大量点位

---

### 方案 2：从其他数据源获取（备选）

如果 Excel 文件中也没有完整数据，可以考虑：

#### 选项 A：从公开数据源获取

1. **民政部门公开数据**
   - 山东省民政厅官网
   - 各地市民政局网站
   - 养老服务机构公示信息

2. **第三方数据平台**
   - 高德地图 POI 数据
   - 百度地图 POI 数据
   - 天地图数据服务

#### 选项 B：使用社区数据临时替代

山东省的社区数据是完整的（9,986 条），可以临时使用：

**修改代码以同时显示社区数据：**

```typescript
// 在 src/stores/data.ts 中
const displayData = computed(() => {
  let result = [...institutions.value]

  // 如果是山东省且机构数据少于 50 条，添加社区数据
  if (filterProvince.value === '山东省' && institutions.value.length < 50) {
    result = [...result, ...communities.value]
  }

  return result
})
```

---

### 方案 3：手动补充数据（最后手段）

如果无法获取完整数据，可以手动添加主要城市的代表性机构：

1. 搜索济南市、青岛市等主要城市的养老机构
2. 收集基本信息（名称、地址、坐标、床位数等）
3. 按照现有格式手动添加到 JSON 文件中

**至少应补充的城市：**

- 济南市（省会）
- 青岛市（副省级市）
- 淄博市
- 临沂市
- 潍坊市（已有 1 条，需补充）
- 烟台市（已有 1 条，需补充）

---

## 河南省数据检查

河南省的数据量是正常的（3,238 条），但用户反映右下角区域（信阳、南阳等）点位缺失。

### 检查步骤：

1. **验证数据分布**

```javascript
// 在浏览器控制台运行
const henanData = await fetch('/data/json/inst_河南省.json').then((r) => r.json())
const cities = {}
henanData.forEach((item) => {
  cities[item.c] = (cities[item.c] || 0) + 1
})
console.table(cities)
```

2. **检查南部城市数据**

重点检查以下城市的数据量：

- 信阳市
- 南阳市
- 驻马店市

3. **检查坐标范围**

河南省南部区域的坐标范围：

- 纬度：约 31.5° - 33.5°
- 经度：约 110.5° - 115.5°

```javascript
// 检查南部区域数据
const southData = henanData.filter(
  (item) => item.lat >= 31.5 && item.lat <= 33.5 && item.lng >= 110.5 && item.lng <= 115.5,
)
console.log(`河南省南部区域数据: ${southData.length} 条`)
```

---

## 代码层面的改进（已完成）✅

虽然这是数据问题，但我们已经在代码中添加了更好的错误处理：

### 1. 数据质量检查

在 `src/utils/dataLoader.ts` 中添加了：

- ✅ 数据量异常警告（< 10 条）
- ✅ 坐标有效性检查
- ✅ HTTP 错误处理
- ✅ JSON 解析错误捕获

### 2. 控制台警告

当加载山东省数据时，会在控制台显示：

```
⚠️ 山东省 机构数据量异常: 仅 7 条（预期数百条）
```

---

## 验证修复成功的标准

修复完成后，应该满足以下条件：

### 山东省：

- ✅ 机构数据量 > 500 条（参考其他省份）
- ✅ 覆盖所有 16 个地级市
- ✅ 济南市、青岛市有充足的数据点
- ✅ 地图上显示密集的点位分布
- ✅ 无控制台警告信息

### 河南省：

- ✅ 南部区域（信阳、南阳、驻马店）有数据显示
- ✅ 点位分布均匀覆盖全省
- ✅ 右下角区域不再空白

---

## 临时解决方案（用于演示）

如果暂时无法修复数据文件，可以在前端添加提示：

```typescript
// 在 src/stores/data.ts 中添加
const dataQualityWarning = computed(() => {
  if (filterProvince.value === '山东省' && institutions.value.length < 50) {
    return '山东省机构数据正在更新中，当前显示数据较少'
  }
  return null
})

// 在界面上显示警告
if (dataQualityWarning.value) {
  ElMessage.warning(dataQualityWarning.value)
}
```

---

## 联系方式

如果需要帮助：

1. 检查 Excel 文件中的数据
2. 创建数据转换脚本
3. 从其他数据源获取数据

请提供以下信息：

- Excel 文件中山东省的数据行数
- 数据字段名称和格式
- 是否有其他可用的数据源

---

**最后更新：** 2026-05-14  
**问题状态：** 🔴 需要数据文件修复  
**代码状态：** ✅ 已优化错误处理  
**优先级：** 高（影响核心功能）
