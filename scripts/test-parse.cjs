const XLSX = require('../node_modules/xlsx/xlsx.js')
const fs = require('fs')
const path = require('path')

const INST_FILE = path.join(__dirname, '../public/data/机构养老服务.xlsx')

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

const buf = fs.readFileSync(INST_FILE)
const wb = XLSX.read(buf, { type: 'buffer', raw: false })
const ws = wb.Sheets[wb.SheetNames[0]]
const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false })

console.log('总行数:', rows.length)

const shandong = rows.filter((r) => {
  const g = (keys) => {
    for (const k of keys) {
      const found = Object.keys(r).find((rk) => rk.trim().toLowerCase() === k.toLowerCase())
      if (found && r[found] != null && r[found] !== '') return safeStr(r[found])
    }
    return ''
  }
  return g(['省份', 'province']) === '山东省'
})

console.log('山东省行数:', shandong.length)

const parsed = shandong.map((row, idx) => {
  const g = (keys) => {
    for (const k of keys) {
      const found = Object.keys(row).find((rk) => rk.trim().toLowerCase() === k.toLowerCase())
      if (found && row[found] != null && row[found] !== '') return safeStr(row[found])
    }
    return ''
  }
  const coordRaw = g(['坐标', 'coordinate', '经纬度'])
  const { lat, lng } = parseCoord(coordRaw)
  return {
    i: idx,
    n: g(['机构名称', '名称', 'name']),
    lat,
    lng,
  }
})

console.log('解析后:', parsed.length)

const withName = parsed.filter((r) => r.n)
console.log('有名称:', withName.length)

const withCoord = withName.filter((r) => r.lat !== 0 && r.lng !== 0)
console.log('有坐标:', withCoord.length)

const noCoord = withName.filter((r) => r.lat === 0 && r.lng === 0)
console.log('无坐标:', noCoord.length)

console.log('\n前3条无坐标数据:')
noCoord.slice(0, 3).forEach((r) => console.log(r))
