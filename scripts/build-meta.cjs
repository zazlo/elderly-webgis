/**
 * 扫描已生成的 JSON 文件，重新生成 meta.json
 */
const fs   = require('fs')
const path = require('path')

const OUTPUT_DIR = path.join(__dirname, '../public/data/json')

const files = fs.readdirSync(OUTPUT_DIR).filter(f => f.endsWith('.json') && f !== 'meta.json')

const instFiles = {}
const commFiles = {}
const provinces = new Set()

for (const file of files) {
  const filePath = path.join(OUTPUT_DIR, file)
  const size     = fs.statSync(filePath).size
  const content  = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  const count    = content.length

  if (file.startsWith('inst_')) {
    const prov = file.replace('inst_', '').replace('.json', '')
    instFiles[prov] = { file, count, size }
    provinces.add(prov)
  } else if (file.startsWith('comm_')) {
    const prov = file.replace('comm_', '').replace('.json', '')
    commFiles[prov] = { file, count, size }
    provinces.add(prov)
  }
}

const instTotal = Object.values(instFiles).reduce((s, f) => s + f.count, 0)
const commTotal = Object.values(commFiles).reduce((s, f) => s + f.count, 0)
const totalSize = [...Object.values(instFiles), ...Object.values(commFiles)]
  .reduce((s, f) => s + f.size, 0)

const meta = {
  version:   '1.0.0',
  buildTime: new Date().toISOString(),
  instTotal,
  commTotal,
  provinces: [...provinces].sort((a, b) => a.localeCompare(b, 'zh')),
  instFiles,
  commFiles,
  fieldMap: {
    i: 'index', ds: 'dataSource(I=机构/C=社区)',
    p: 'province', c: 'city', d: 'adminDistrict',
    n: 'name', a: 'address', da: 'detailAddress',
    desc: 'description', bi: 'bedsInfo', bc: 'bedsCount',
    t: 'tags', tl: 'tagList', sh: 'serviceHours',
    ss: 'serviceScope', sv: 'services',
    ac: 'adminCode', lat: 'lat', lng: 'lng',
  }
}

fs.writeFileSync(path.join(OUTPUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8')

console.log(`✅ meta.json 已更新`)
console.log(`   机构: ${instTotal} 条，${Object.keys(instFiles).length} 个省份`)
console.log(`   社区: ${commTotal} 条，${Object.keys(commFiles).length} 个省份`)
console.log(`   总大小: ${(totalSize / 1024 / 1024).toFixed(1)} MB`)
console.log(`   省份列表: ${meta.provinces.join('、')}`)
