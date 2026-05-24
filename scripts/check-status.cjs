const fs = require('fs')
const path = require('path')

const sd = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../public/data/json/inst_山东省.json'), 'utf8'),
)
const hn = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../public/data/json/inst_河南省.json'), 'utf8'),
)

const sdWithCoord = sd.filter((r) => r.lat !== 0 || r.lng !== 0).length
const hnWithCoord = hn.filter((r) => r.lat !== 0 || r.lng !== 0).length

console.log('=== 数据状态检查 ===')
console.log(`山东省: 总数=${sd.length}, 有坐标=${sdWithCoord}, 无坐标=${sd.length - sdWithCoord}`)
console.log(`河南省: 总数=${hn.length}, 有坐标=${hnWithCoord}, 无坐标=${hn.length - hnWithCoord}`)
