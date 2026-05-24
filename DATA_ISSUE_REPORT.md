# 数据问题诊断报告

## 问题描述

河南省和山东省的点位显示不正常，山东省只显示4个点位。

## 根本原因

### 1. 山东省机构数据严重缺失

根据 `meta.json` 文件：

- **山东省机构数据只有 7 条**（`inst_山东省.json`）
- 山东省社区数据有 9986 条（`comm_山东省.json`）

这解释了为什么山东省只有几个点位显示。

### 2. JSON 文件编码问题

尝试读取 `inst_山东省.json` 时发现：

- 文件中的中文字符被错误编码为乱码
- 例如："山东省" 显示为 "灞变笢鐪"
- 这表明文件可能使用了错误的字符编码（可能是 GBK 被当作 UTF-8 读取）

### 3. 河南省数据完整但可能有编码问题

- 河南省机构数据有 3238 条（数据量正常）
- 河南省社区数据有 6730 条
- 但可能也存在编码问题导致部分数据无法正确解析

## 数据统计对比

| 省份   | 机构数据    | 社区数据   | 状态             |
| ------ | ----------- | ---------- | ---------------- |
| 山东省 | **7 条** ❌ | 9986 条 ✅ | 机构数据严重缺失 |
| 河南省 | 3238 条 ✅  | 6730 条 ✅ | 数据量正常       |
| 江苏省 | 2099 条 ✅  | 36 条 ⚠️   | 对比参考         |
| 四川省 | 2560 条 ✅  | 5492 条 ✅ | 对比参考         |

## 解决方案

### 方案 1：重新生成数据文件（推荐）

如果有原始数据源，需要：

1. **检查原始数据**
   - 确认山东省的原始机构数据是否完整
   - 检查数据导出/转换过程

2. **重新生成 JSON 文件**

   ```bash
   # 确保使用 UTF-8 编码
   # 重新运行数据转换脚本
   ```

3. **验证生成的文件**
   - 检查文件编码是否为 UTF-8
   - 验证 JSON 格式是否正确
   - 确认数据量是否合理

### 方案 2：修复现有文件

如果无法重新生成，可以尝试：

1. **转换文件编码**

   ```powershell
   # 使用 PowerShell 转换编码
   $content = Get-Content -Path "inst_山东省.json" -Encoding Default
   $content | Set-Content -Path "inst_山东省_fixed.json" -Encoding UTF8
   ```

2. **验证 JSON 格式**
   ```javascript
   // 使用 Node.js 验证
   const fs = require('fs')
   const data = JSON.parse(fs.readFileSync('inst_山东省.json', 'utf8'))
   console.log(`数据条数: ${data.length}`)
   ```

### 方案 3：临时解决方案（仅用于演示）

如果暂时无法修复数据文件，可以：

1. **在前端添加数据缺失提示**

   ```typescript
   // 在数据加载后检查
   if (institutions.value.length < 50 && currentProvince === '山东省') {
     ElMessage.warning('山东省机构数据正在更新中，当前显示数据较少')
   }
   ```

2. **使用社区数据补充显示**
   - 山东省有 9986 条社区数据
   - 可以在地图上同时显示社区服务点

## 数据文件检查清单

### 必须检查的文件

- [ ] `public/data/json/inst_山东省.json` - **优先级最高**
- [ ] `public/data/json/inst_河南省.json`
- [ ] `public/data/json/comm_山东省.json`
- [ ] `public/data/json/comm_河南省.json`
- [ ] `public/data/json/meta.json`

### 检查项目

- [ ] 文件编码是否为 UTF-8（无 BOM）
- [ ] JSON 格式是否正确（可以被解析）
- [ ] 中文字符是否正常显示
- [ ] 数据条数是否与 meta.json 一致
- [ ] 坐标数据（lat/lng）是否有效（非 0）

## 代码层面的改进

虽然这是数据问题，但我们可以在代码中添加更好的错误处理：

### 1. 添加数据加载错误提示

```typescript
// 在 dataLoader.ts 中
export async function loadProvinceData(province: string) {
  try {
    const result = await fetch(`${CDN_BASE_URL}${meta.instFiles[province].file}`)
    if (!result.ok) {
      console.error(`[DataLoader] ${province} 数据加载失败: HTTP ${result.status}`)
      ElMessage.error(`${province}数据加载失败，请稍后重试`)
      return { institutions: [], communities: [] }
    }

    const data = await result.json()

    // 检查数据量
    if (data.length < 10) {
      console.warn(`[DataLoader] ${province} 数据量异常: 仅 ${data.length} 条`)
    }

    return { institutions: data, communities: [] }
  } catch (error) {
    console.error(`[DataLoader] ${province} 解析失败:`, error)
    return { institutions: [], communities: [] }
  }
}
```

### 2. 添加数据质量监控

```typescript
// 在 data.ts store 中
const dataQualityCheck = computed(() => {
  const issues: string[] = []

  if (filterProvince.value === '山东省' && institutions.value.length < 50) {
    issues.push('山东省机构数据较少，可能存在数据缺失')
  }

  const invalidCoords = institutions.value.filter((i) => i.lat === 0 || i.lng === 0).length
  if (invalidCoords > institutions.value.length * 0.1) {
    issues.push(`${invalidCoords} 条数据缺少有效坐标`)
  }

  return issues
})
```

## 建议的数据修复流程

1. **立即行动**：检查原始数据源，确认山东省机构数据是否完整
2. **短期方案**：修复 JSON 文件编码，重新生成 `inst_山东省.json`
3. **长期方案**：建立数据质量检查流程，在数据生成时自动验证

## 预期结果

修复后：

- ✅ 山东省应该显示 **数百到数千个**机构点位（参考其他省份）
- ✅ 河南省所有区域的点位都能正常显示
- ✅ 中文字符正常显示，无乱码
- ✅ 所有坐标数据有效，点位分布合理

---

**报告生成时间：** 2026-05-14
**问题严重程度：** 🔴 高（影响核心功能）
**需要的操作：** 数据文件修复（非代码问题）
