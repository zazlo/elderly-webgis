/**
 * 地理编码脚本：为缺失坐标的数据补充经纬度
 * 使用高德地图地理编码API
 * 运行：node scripts/geocode-missing.cjs
 */

const fs = require('fs')
const path = require('path')
const https = require('https')

// 高德地图API Keys（多个密钥并行使用）
const AMAP_KEYS = [
  '7768e49578c577824ad9e0a43c1f09f4',
  '9e33452e32cc71cce57da47ac9866ed1',
  '95d74788d05dae72e97e2e4dbc7107da',
  '606124be4f9a37c7b36699af123a458d',
]

const JSON_DIR = path.join(__dirname, '../public/data/json')

// 延迟函数（避免超过API限速）
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// 调用高德地图地理编码API（使用指定的key）
function geocode(address, apiKey) {
  return new Promise((resolve, reject) => {
    const url = `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(address)}&key=${apiKey}`

    https
      .get(url, (res) => {
        let data = ''
        res.on('data', (chunk) => (data += chunk))
        res.on('end', () => {
          try {
            const json = JSON.parse(data)
            if (json.status === '1' && json.geocodes && json.geocodes.length > 0) {
              const location = json.geocodes[0].location.split(',')
              resolve({
                lng: parseFloat(location[0]),
                lat: parseFloat(location[1]),
              })
            } else {
              resolve(null)
            }
          } catch (e) {
            reject(e)
          }
        })
      })
      .on('error', reject)
  })
}

// 获取所有需要处理的省份
function getProvincesToProcess() {
  // 读取所有机构数据文件
  const files = fs.readdirSync(JSON_DIR).filter((f) => f.startsWith('inst_') && f.endsWith('.json'))
  return files.map((f) => f.replace('inst_', '').replace('.json', ''))
}

// 处理单个省份文件（使用并行处理）
async function processProvince(province) {
  const filename = `inst_${province}.json`
  const filePath = path.join(JSON_DIR, filename)

  if (!fs.existsSync(filePath)) {
    console.log(`文件不存在: ${filename}`)
    return null
  }

  console.log(`\n处理 ${province}...`)
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'))

  // 统计
  const total = data.length
  const missing = data.filter((r) => r.lat === 0 && r.lng === 0)
  console.log(`总数: ${total}, 缺失坐标: ${missing.length}`)

  if (missing.length === 0) {
    console.log('✓ 无需处理')
    return { success: 0, failed: 0 }
  }

  // 并行地理编码（使用多个API密钥）
  let success = 0
  let failed = 0
  const batchSize = AMAP_KEYS.length // 每批并行处理的数量等于API密钥数量

  for (let i = 0; i < missing.length; i += batchSize) {
    const batch = missing.slice(i, i + batchSize)
    const promises = batch.map((record, idx) => {
      const address = `${record.p}${record.c}${record.a || record.da || record.n}`
      const apiKey = AMAP_KEYS[idx % AMAP_KEYS.length]
      return geocode(address, apiKey)
        .then((coord) => {
          if (coord) {
            record.lat = coord.lat
            record.lng = coord.lng
            return { success: true }
          }
          return { success: false }
        })
        .catch((e) => {
          console.error(`  ✗ 地理编码失败: ${address.substring(0, 30)}...`, e.message)
          return { success: false }
        })
    })

    const results = await Promise.all(promises)
    success += results.filter((r) => r.success).length
    failed += results.filter((r) => !r.success).length

    if (success % 50 === 0 || i + batchSize >= missing.length) {
      console.log(
        `  进度: ${success + failed}/${missing.length} (${(((success + failed) / missing.length) * 100).toFixed(1)}%)`,
      )
    }

    // 限速：每个API密钥每秒5次，4个密钥并行，所以每批次延迟200ms
    await delay(200)
  }

  console.log(`✓ 完成: 成功 ${success}, 失败 ${failed}`)

  // 写回文件
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8')
  console.log(`✓ 已更新: ${filename}`)

  return { success, failed }
}

// 主流程
async function main() {
  console.log('=== 地理编码脚本 ===')
  console.log(`使用 ${AMAP_KEYS.length} 个API密钥并行处理`)
  console.log(`预计速度: 每秒 ${AMAP_KEYS.length * 5} 次请求`)

  const provinces = getProvincesToProcess()
  console.log(`\n将处理 ${provinces.length} 个省份`)

  let totalSuccess = 0
  let totalFailed = 0
  let totalProcessed = 0
  const startTime = Date.now()

  for (let i = 0; i < provinces.length; i++) {
    const province = provinces[i]
    console.log(`\n[${i + 1}/${provinces.length}] ${province}`)

    const result = await processProvince(province)
    if (result) {
      totalSuccess += result.success
      totalFailed += result.failed
      totalProcessed += result.success + result.failed
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1)

  console.log('\n=== 完成 ===')
  console.log(`总计处理: ${totalProcessed} 条`)
  console.log(
    `成功: ${totalSuccess} 条 (${totalProcessed > 0 ? ((totalSuccess / totalProcessed) * 100).toFixed(1) : 0}%)`,
  )
  console.log(`失败: ${totalFailed} 条`)
  console.log(`耗时: ${elapsed} 分钟`)

  if (totalSuccess > 0) {
    console.log('\n✓ 数据已更新，请运行以下命令更新元数据：')
    console.log('  node scripts/build-meta.cjs')
  }
}

main().catch(console.error)
