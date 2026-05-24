/**
 * 优化版数据构建脚本：拆分轻量包 + 详情包 + Gzip/Brotli 压缩
 * 运行：node scripts/build-json-optimized.cjs
 *
 * 输出策略：
 *   1. inst_xxx_lite.json     — 轻量包（地图必需字段，占总数据 ~30%）
 *   2. inst_xxx_detail.json   — 详情包（描述、床位详情等大字段，按需加载）
 *   3. *.json.gz              — Gzip 压缩版（减少 70-80%）
 *   4. *.json.br              — Brotli 压缩版（减少 75-85%，效果更好）
 */

const XLSX = require('../node_modules/xlsx/xlsx.js')
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const DATA_DIR = path.join(__dirname, '../public/data')
const OUTPUT_DIR = path.join(DATA_DIR, 'json-v2')
const INST_FILE = path.join(DATA_DIR, '机构养老服务.xlsx')
const COMM_FILE = path.join(DATA_DIR, '社区养老服务.xlsx')

// ── 工具函数 ──────────────────────────────────────────────
function safeStr(v) {
  if (v === null || v === undefined) return ''
  return String(v).trim()
}

function parseCoord(raw) {
  if (!raw) return { lat: 0, lng: 0 }
  const str = String(raw).trim()
  const parts = str
    .split(/[,，;\s]+/)
    .map((s) => parseFloat(s))
    .filter((n) => !isNaN(n))
  if (parts.length < 2) return { lat: 0, lng: 0 }
  const [a, b] = parts
  if (a >= 73 && a <= 135 && b >= 3 && b <= 55) return { lat: b, lng: a }
  if (b >= 73 && b <= 135 && a >= 3 && a <= 55) return { lat: a, lng: b }
  return { lat: b, lng: a }
}

function parseBeds(raw) {
  if (!raw) return 0
  const m = String(raw).match(/\d+/)
  return m ? parseInt(m[0], 10) : 0
}

function parseTags(raw) {
  if (!raw) return []
  return String(raw)
    .split(/[,，、;；\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
}

function readExcel(filePath) {
  console.log(`读取: ${path.basename(filePath)}`)
  const buf = fs.readFileSync(filePath)
  const wb = XLSX.read(buf, { type: 'buffer', raw: false, blankrows: false })
  const ws = wb.Sheets[wb.SheetNames[0]]
  return XLSX.utils.sheet_to_json(ws, { defval: '', raw: false, blankrows: false })
}

// ── 坐标精度优化：保留 6 位小数（精度约 11cm，地图够用）
function round6(n) {
  return Math.round(n * 1e6) / 1e6
}

// ── 解析机构数据（拆分为 lite + detail） ──────────────────
function parseInstitutions(rows) {
  const lite = []
  const detail = []
  let idx = 0

  for (const row of rows) {
    const g = (keys) => {
      for (const k of keys) {
        const found = Object.keys(row).find((rk) => rk.trim().toLowerCase() === k.toLowerCase())
        if (found && row[found] != null && row[found] !== '') return safeStr(row[found])
      }
      return ''
    }

    const name = g(['机构名称', '名称', 'name'])
    if (!name) continue // 跳过无名称的

    const coordRaw = g(['坐标', 'coordinate', '经纬度'])
    const { lat, lng } = parseCoord(coordRaw)
    const bedsInfo = g(['床位信息', '床位'])
    const tagsRaw = g(['标签', 'tags', '类型'])
    const tagList = parseTags(tagsRaw)

    // 轻量包：地图展示必需字段
    lite.push({
      i: idx,
      ds: 'I',
      p: g(['省份', 'province']),
      c: g(['地级市', '城市', '市', 'city']),
      d: g(['行政区', '行政区划']),
      n: name,
      a: g(['地址', 'address']),
      bc: parseBeds(bedsInfo),
      tl: tagList.slice(0, 5), // 标签最多保留 5 个
      lat: round6(lat),
      lng: round6(lng),
    })

    // 详情包：弹窗/详情页才需要的大字段
    const desc = g(['简介', '描述'])
    const services = g(['服务内容'])
    const da = g(['详细地址', '详址'])
    const sh = g(['服务时间', '营业时间'])
    const ss = g(['服务范围'])

    // 只有真正有详情数据时才存
    if (desc || services || bedsInfo || da || sh || ss) {
      detail.push({
        i: idx,
        desc,
        bi: bedsInfo,
        sv: services,
        da,
        sh,
        ss,
        t: tagsRaw,
      })
    }

    idx++
  }

  return { lite, detail }
}

// ── 解析社区数据（社区数据没有 desc，可整体作为 lite） ────
function parseCommunities(rows) {
  const lite = []
  const detail = []
  let idx = 0

  for (const row of rows) {
    const g = (keys) => {
      for (const k of keys) {
        const found = Object.keys(row).find((rk) => rk.trim().toLowerCase() === k.toLowerCase())
        if (found && row[found] != null && row[found] !== '') return safeStr(row[found])
      }
      return ''
    }

    const name = g(['机构名称', '名称', 'name'])
    if (!name) continue

    const coordRaw = g(['坐标', 'coordinate', '经纬度'])
    const { lat, lng } = parseCoord(coordRaw)
    const tagsRaw = g(['标签', 'tags', '类型'])
    const tagList = parseTags(tagsRaw)

    lite.push({
      i: idx,
      ds: 'C',
      p: g(['省份', 'province']),
      c: g(['地级市', '城市', '市', 'city']),
      ac: g(['行政区划代码']),
      n: name,
      a: g(['地址', 'address']),
      tl: tagList.slice(0, 5),
      lat: round6(lat),
      lng: round6(lng),
    })

    const da = g(['详细地址', '详址'])
    const sh = g(['服务时间', '营业时间'])
    const ss = g(['服务范围'])
    if (da || sh || ss || tagsRaw) {
      detail.push({
        i: idx,
        da,
        sh,
        ss,
        t: tagsRaw,
      })
    }

    idx++
  }

  return { lite, detail }
}

// ── 写入 JSON + Gzip + Brotli 三个版本 ─────────────────────
function writeWithCompression(filePath, content) {
  const json = JSON.stringify(content)
  // 原始 JSON
  fs.writeFileSync(filePath, json, 'utf8')
  const rawSize = fs.statSync(filePath).size

  // Gzip 压缩
  const gzipped = zlib.gzipSync(Buffer.from(json), { level: 9 })
  fs.writeFileSync(filePath + '.gz', gzipped)
  const gzSize = gzipped.length

  // Brotli 压缩（压缩率最高）
  const brotli = zlib.brotliCompressSync(Buffer.from(json), {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: json.length,
    },
  })
  fs.writeFileSync(filePath + '.br', brotli)
  const brSize = brotli.length

  return { rawSize, gzSize, brSize }
}

// ── 按省份分片写入（支持 lite + detail） ──────────────────
function writeByProvince(records, prefix, suffix, outputDir) {
  // 按省份分组
  const byProvince = {}
  for (const r of records) {
    const prov = r.p || '未知省份'
    if (!byProvince[prov]) byProvince[prov] = []
    byProvince[prov].push(r)
  }

  const files = {}
  for (const [prov, items] of Object.entries(byProvince)) {
    const filename = `${prefix}_${prov}_${suffix}.json`
    const filePath = path.join(outputDir, filename)
    const sizes = writeWithCompression(filePath, items)
    files[prov] = {
      file: filename,
      count: items.length,
      size: sizes.rawSize,
      gzSize: sizes.gzSize,
      brSize: sizes.brSize,
    }
    console.log(
      `  ${filename}: ${items.length} 条 | 原始 ${(sizes.rawSize / 1024).toFixed(0)}KB → gz ${(sizes.gzSize / 1024).toFixed(0)}KB → br ${(sizes.brSize / 1024).toFixed(0)}KB`,
    )
  }
  return files
}

// 详情包按 ID（不依赖省份）拆分写入
function writeDetailByProvince(detailRecords, liteRecords, prefix, outputDir) {
  // 用 lite 数据建立 id → province 映射
  const idToProv = {}
  for (const r of liteRecords) {
    idToProv[r.i] = r.p || '未知省份'
  }

  const byProvince = {}
  for (const r of detailRecords) {
    const prov = idToProv[r.i] || '未知省份'
    if (!byProvince[prov]) byProvince[prov] = []
    byProvince[prov].push(r)
  }

  const files = {}
  for (const [prov, items] of Object.entries(byProvince)) {
    if (items.length === 0) continue
    const filename = `${prefix}_${prov}_detail.json`
    const filePath = path.join(outputDir, filename)
    const sizes = writeWithCompression(filePath, items)
    files[prov] = {
      file: filename,
      count: items.length,
      size: sizes.rawSize,
      gzSize: sizes.gzSize,
      brSize: sizes.brSize,
    }
    console.log(
      `  ${filename}: ${items.length} 条 | 原始 ${(sizes.rawSize / 1024).toFixed(0)}KB → gz ${(sizes.gzSize / 1024).toFixed(0)}KB → br ${(sizes.brSize / 1024).toFixed(0)}KB`,
    )
  }
  return files
}

// ── 主流程 ────────────────────────────────────────────────
async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true })

  console.log('\n=== 处理机构养老服务数据 ===')
  const instRows = readExcel(INST_FILE)
  console.log(`原始行数: ${instRows.length}`)
  const { lite: instLite, detail: instDetail } = parseInstitutions(instRows)
  console.log(`轻量包: ${instLite.length} 条 / 详情包: ${instDetail.length} 条`)
  console.log('\n  写入轻量包（lite）:')
  const instLiteFiles = writeByProvince(instLite, 'inst', 'lite', OUTPUT_DIR)
  console.log('\n  写入详情包（detail）:')
  const instDetailFiles = writeDetailByProvince(instDetail, instLite, 'inst', OUTPUT_DIR)

  console.log('\n=== 处理社区养老服务数据 ===')
  const commRows = readExcel(COMM_FILE)
  console.log(`原始行数: ${commRows.length}`)
  const { lite: commLite, detail: commDetail } = parseCommunities(commRows)
  console.log(`轻量包: ${commLite.length} 条 / 详情包: ${commDetail.length} 条`)
  console.log('\n  写入轻量包（lite）:')
  const commLiteFiles = writeByProvince(commLite, 'comm', 'lite', OUTPUT_DIR)
  console.log('\n  写入详情包（detail）:')
  const commDetailFiles = writeDetailByProvince(commDetail, commLite, 'comm', OUTPUT_DIR)

  // 写入元数据
  const meta = {
    version: '2.0.0',
    buildTime: new Date().toISOString(),
    instTotal: instLite.length,
    commTotal: commLite.length,
    provinces: [...new Set([...Object.keys(instLiteFiles), ...Object.keys(commLiteFiles)])].sort(
      (a, b) => a.localeCompare(b, 'zh'),
    ),
    instLiteFiles,
    instDetailFiles,
    commLiteFiles,
    commDetailFiles,
    fieldMap: {
      i: 'index',
      ds: 'dataSource(I=机构/C=社区)',
      p: 'province',
      c: 'city',
      d: 'adminDistrict',
      n: 'name',
      a: 'address',
      bc: 'bedsCount',
      tl: 'tagList',
      ac: 'adminCode',
      lat: 'lat',
      lng: 'lng',
      // 详情包字段
      desc: 'description',
      bi: 'bedsInfo',
      sv: 'services',
      da: 'detailAddress',
      sh: 'serviceHours',
      ss: 'serviceScope',
      t: 'tags',
    },
  }

  const metaPath = path.join(OUTPUT_DIR, 'meta.json')
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8')
  // meta.json 也压缩（很小，但保持一致）
  zlib.gzipSync(Buffer.from(JSON.stringify(meta)), { level: 9 })

  // 统计总大小
  const allFiles = [
    ...Object.values(instLiteFiles),
    ...Object.values(instDetailFiles),
    ...Object.values(commLiteFiles),
    ...Object.values(commDetailFiles),
  ]
  const totalRaw = allFiles.reduce((s, f) => s + f.size, 0)
  const totalGz = allFiles.reduce((s, f) => s + f.gzSize, 0)
  const totalBr = allFiles.reduce((s, f) => s + f.brSize, 0)
  const liteOnly = [...Object.values(instLiteFiles), ...Object.values(commLiteFiles)]
  const liteRaw = liteOnly.reduce((s, f) => s + f.size, 0)
  const liteGz = liteOnly.reduce((s, f) => s + f.gzSize, 0)
  const liteBr = liteOnly.reduce((s, f) => s + f.brSize, 0)

  console.log('\n=== 完成 ===')
  console.log(`输出目录: ${OUTPUT_DIR}`)
  console.log(`\n📦 仅加载轻量包（地图展示）:`)
  console.log(`  原始 ${(liteRaw / 1024 / 1024).toFixed(1)} MB`)
  console.log(
    `  Gzip ${(liteGz / 1024 / 1024).toFixed(1)} MB (压缩率 ${(((liteRaw - liteGz) / liteRaw) * 100).toFixed(0)}%)`,
  )
  console.log(
    `  Brotli ${(liteBr / 1024 / 1024).toFixed(1)} MB (压缩率 ${(((liteRaw - liteBr) / liteRaw) * 100).toFixed(0)}%)`,
  )
  console.log(`\n📦 全部数据（lite + detail）:`)
  console.log(`  原始 ${(totalRaw / 1024 / 1024).toFixed(1)} MB`)
  console.log(`  Gzip ${(totalGz / 1024 / 1024).toFixed(1)} MB`)
  console.log(`  Brotli ${(totalBr / 1024 / 1024).toFixed(1)} MB`)
  console.log(`\n💡 推荐：网页只加载 lite，detail 在用户点击查看详情时才请求`)
}

main().catch(console.error)
