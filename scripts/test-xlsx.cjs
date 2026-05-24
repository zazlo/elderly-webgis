const XLSX = require('../node_modules/xlsx/xlsx.js')
const fs   = require('fs')
const path = require('path')

function testFile(filename) {
  const filePath = path.join(__dirname, '../public/data', filename)
  console.log('\n=== 测试文件:', filename, '===')

  if (!fs.existsSync(filePath)) {
    console.error('❌ 文件不存在:', filePath)
    return
  }

  try {
    const buf = fs.readFileSync(filePath)
    const wb  = XLSX.read(buf, { type: 'buffer', raw: false })

    console.log('✅ 文件读取成功')
    console.log('Sheet 列表:', wb.SheetNames)

    const ws   = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false, blankrows: false })

    console.log('总行数:', rows.length)

    if (rows.length > 0) {
      const cols = Object.keys(rows[0])
      console.log('列名 (' + cols.length + '):', cols.join(' | '))
      console.log('\n第1行数据:')
      for (const [k, v] of Object.entries(rows[0])) {
        if (v !== '') console.log(`  ${k}: ${String(v).slice(0, 80)}`)
      }
    } else {
      console.warn('⚠️  数据为空')
    }
  } catch (e) {
    console.error('❌ 解析失败:', e.message)
  }
}

testFile('机构养老服务.xlsx')
testFile('社区养老服务.xlsx')
