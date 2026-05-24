/**
 * 预处理脚本：Excel → 分片 JSON
 * 运行：node scripts/build-json.cjs
 *
 * 输出目录：public/data/json/
 *   ├── meta.json          — 元数据（省份列表、每片文件名、总数）
 *   ├── inst_北京市.json   — 北京机构数据
 *   ├── inst_上海市.json   — 上海机构数据
 *   ├── comm_北京市.json   — 北京社区数据
 *   └── ...
 */

const XLSX = require('../node_modules/xlsx/xlsx.js')
const fs = require('fs')
const path = require('path')

const DATA_DIR = path.join(__dirname, '../public/data')
const OUTPUT_DIR = path.join(DATA_DIR, 'json')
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

// ── 解析机构数据 ──────────────────────────────────────────
function parseInstitutions(rows) {
  return rows
    .map((row, idx) => {
      const g = (keys) => {
        for (const k of keys) {
          const found = Object.keys(row).find((rk) => rk.trim().toLowerCase() === k.toLowerCase())
          if (found && row[found] != null && row[found] !== '') return safeStr(row[found])
        }
        return ''
      }
      const coordRaw = g(['坐标', 'coordinate', '经纬度'])
      const { lat, lng } = parseCoord(coordRaw)
      const bedsInfo = g(['床位信息', '床位'])
      const tagsRaw = g(['标签', 'tags', '类型'])
      return {
        i: idx, // id（紧凑）
        ds: 'I', // dataSource: Institution
        p: g(['省份', 'province']), // province
        c: g(['地级市', '城市', '市', 'city']), // city
        d: g(['行政区', '行政区划']), // adminDistrict
        n: g(['机构名称', '名称', 'name']), // name
        a: g(['地址', 'address']), // address
        da: g(['详细地址', '详址']), // detailAddress
        desc: g(['简介', '描述']), // description
        bi: bedsInfo, // bedsInfo
        bc: parseBeds(bedsInfo), // bedsCount
        t: tagsRaw, // tags raw
        tl: parseTags(tagsRaw), // tagList
        sh: g(['服务时间', '营业时间']), // serviceHours
        ss: g(['服务范围']), // serviceScope
        sv: g(['服务内容']), // services
        lat,
        lng,
      }
    })
    .filter((r) => r.n) // 只过滤无名称的数据，保留无坐标数据
}

// ── 解析社区数据 ──────────────────────────────────────────
function parseCommunities(rows) {
  return rows
    .map((row, idx) => {
      const g = (keys) => {
        for (const k of keys) {
          const found = Object.keys(row).find((rk) => rk.trim().toLowerCase() === k.toLowerCase())
          if (found && row[found] != null && row[found] !== '') return safeStr(row[found])
        }
        return ''
      }
      const coordRaw = g(['坐标', 'coordinate', '经纬度'])
      const { lat, lng } = parseCoord(coordRaw)
      const tagsRaw = g(['标签', 'tags', '类型'])
      return {
        i: idx,
        ds: 'C', // dataSource: Community
        p: g(['省份', 'province']),
        c: g(['地级市', '城市', '市', 'city']),
        ac: g(['行政区划代码']), // adminCode
        n: g(['机构名称', '名称', 'name']),
        a: g(['地址', 'address']),
        da: g(['详细地址', '详址']),
        t: tagsRaw,
        tl: parseTags(tagsRaw),
        sh: g(['服务时间', '营业时间']),
        ss: g(['服务范围']),
        lat,
        lng,
      }
    })
    .filter((r) => r.n) // 只过滤无名称的数据，保留无坐标数据
}

// ── 按省份分片写入 ────────────────────────────────────────
function writeByProvince(records, prefix, outputDir) {
  const byProvince = {}
  for (const r of records) {
    const prov = r.p || '未知省份'
    if (!byProvince[prov]) byProvince[prov] = []
    byProvince[prov].push(r)
  }

  const files = {}
  for (const [prov, items] of Object.entries(byProvince)) {
    const filename = `${prefix}_${prov}.json`
    const filePath = path.join(outputDir, filename)
    fs.writeFileSync(filePath, JSON.stringify(items), 'utf8')
    const size = fs.statSync(filePath).size
    files[prov] = { file: filename, count: items.length, size }
    console.log(`  写入 ${filename}: ${items.length} 条, ${(size / 1024).toFixed(0)} KB`)
  }
  return files
}

// ── 主流程 ────────────────────────────────────────────────
async function main() {
  // 创建输出目录
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true })

  console.log('\n=== 处理机构养老服务数据 ===')
  const instRows = readExcel(INST_FILE)
  console.log(`原始行数: ${instRows.length}`)
  const instRecords = parseInstitutions(instRows)
  console.log(`有效记录: ${instRecords.length}`)
  const instFiles = writeByProvince(instRecords, 'inst', OUTPUT_DIR)

  console.log('\n=== 处理社区养老服务数据 ===')
  const commRows = readExcel(COMM_FILE)
  console.log(`原始行数: ${commRows.length}`)
  const commRecords = parseCommunities(commRows)
  console.log(`有效记录: ${commRecords.length}`)
  const commFiles = writeByProvince(commRecords, 'comm', OUTPUT_DIR)

  // 写入元数据
  const meta = {
    version: '1.0.0',
    buildTime: new Date().toISOString(),
    instTotal: instRecords.length,
    commTotal: commRecords.length,
    provinces: [...new Set([...Object.keys(instFiles), ...Object.keys(commFiles)])].sort((a, b) =>
      a.localeCompare(b, 'zh'),
    ),
    instFiles,
    commFiles,
    // 字段说明（紧凑格式映射）
    fieldMap: {
      i: 'index',
      ds: 'dataSource(I=机构/C=社区)',
      p: 'province',
      c: 'city',
      d: 'adminDistrict',
      n: 'name',
      a: 'address',
      da: 'detailAddress',
      desc: 'description',
      bi: 'bedsInfo',
      bc: 'bedsCount',
      t: 'tags',
      tl: 'tagList',
      sh: 'serviceHours',
      ss: 'serviceScope',
      sv: 'services',
      ac: 'adminCode',
      lat: 'lat',
      lng: 'lng',
    },
  }

  const metaPath = path.join(OUTPUT_DIR, 'meta.json')
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8')

  // 统计总大小
  const totalSize = [...Object.values(instFiles), ...Object.values(commFiles)].reduce(
    (s, f) => s + f.size,
    0,
  )

  console.log('\n=== 完成 ===')
  console.log(`输出目录: ${OUTPUT_DIR}`)
  console.log(`机构文件: ${Object.keys(instFiles).length} 个省份`)
  console.log(`社区文件: ${Object.keys(commFiles).length} 个省份`)
  console.log(`总大小: ${(totalSize / 1024 / 1024).toFixed(1)} MB`)
  console.log(`元数据: ${metaPath}`)
}

main().catch(console.error)
