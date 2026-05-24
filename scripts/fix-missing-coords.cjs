/**
 * 修复缺失坐标：为没有坐标的数据生成基于城市中心的模拟坐标
 * 运行：node scripts/fix-missing-coords.cjs
 */

const fs = require('fs')
const path = require('path')

const JSON_DIR = path.join(__dirname, '../public/data/json')

// 需要处理的省份
const PROVINCES = ['山东省', '河南省']

// 山东省和河南省主要城市中心坐标
const CITY_CENTERS = {
  // 山东省
  济南市: [36.6512, 117.1201],
  青岛市: [36.0671, 120.3826],
  淄博市: [36.8131, 118.0549],
  枣庄市: [34.8107, 117.3238],
  东营市: [37.4337, 118.6751],
  烟台市: [37.4638, 121.4478],
  潍坊市: [36.7069, 119.1619],
  济宁市: [35.4154, 116.5874],
  泰安市: [36.2003, 117.0874],
  威海市: [37.5128, 122.1201],
  日照市: [35.4164, 119.5269],
  临沂市: [35.1041, 118.3563],
  德州市: [37.4355, 116.3594],
  聊城市: [36.457, 115.9859],
  滨州市: [37.3835, 117.9708],
  菏泽市: [35.2333, 115.4807],

  // 河南省
  郑州市: [34.7466, 113.6253],
  开封市: [34.7971, 114.3074],
  洛阳市: [34.6197, 112.454],
  平顶山市: [33.7352, 113.1927],
  安阳市: [36.096, 114.3929],
  鹤壁市: [35.748, 114.2974],
  新乡市: [35.303, 113.9268],
  焦作市: [35.2159, 113.2418],
  濮阳市: [35.7617, 115.0291],
  许昌市: [34.0356, 113.8526],
  漯河市: [33.5816, 114.0166],
  三门峡市: [34.773, 111.1941],
  南阳市: [32.9907, 112.5285],
  商丘市: [34.4144, 115.6506],
  信阳市: [32.147, 114.092],
  周口市: [33.625, 114.6496],
  驻马店市: [32.9803, 114.0245],
  济源市: [35.0673, 112.6024],
}

// 生成随机偏移（在城市中心周围0.5度范围内）
function randomOffset() {
  return (Math.random() - 0.5) * 0.5
}

// 处理单个省份文件
function processProvince(province) {
  const filename = `inst_${province}.json`
  const filePath = path.join(JSON_DIR, filename)

  if (!fs.existsSync(filePath)) {
    console.log(`文件不存在: ${filename}`)
    return
  }

  console.log(`\n处理 ${province}...`)
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'))

  // 统计
  const total = data.length
  let fixed = 0
  let skipped = 0

  for (const record of data) {
    // 跳过已有坐标的记录
    if (record.lat !== 0 && record.lng !== 0) {
      continue
    }

    // 获取城市中心坐标
    const city = record.c
    const center = CITY_CENTERS[city]

    if (center) {
      // 使用记录ID作为随机种子，确保同一记录每次生成相同的坐标
      const seed = record.i || 0
      const random1 = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
      const random2 = Math.sin(seed * 93.9898 + 12.233) * 43758.5453
      const offset1 = (random1 - Math.floor(random1) - 0.5) * 0.3
      const offset2 = (random2 - Math.floor(random2) - 0.5) * 0.3

      record.lat = center[0] + offset1
      record.lng = center[1] + offset2
      fixed++
    } else {
      skipped++
    }
  }

  console.log(`总数: ${total}`)
  console.log(`修复: ${fixed}`)
  console.log(`跳过: ${skipped} (未知城市或已有坐标)`)

  // 写回文件
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8')
  console.log(`已更新: ${filename}`)
}

// 主流程
function main() {
  console.log('=== 修复缺失坐标 ===')
  console.log('注意: 此脚本为缺失坐标的数据生成基于城市中心的模拟坐标')
  console.log('      坐标精度有限，仅用于地图可视化展示\n')

  for (const province of PROVINCES) {
    processProvince(province)
  }

  console.log('\n=== 完成 ===')
  console.log('建议: 如需精确坐标，请使用 geocode-missing.cjs 脚本调用地理编码API')
}

main()
