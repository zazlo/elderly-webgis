/**
 * 将中文文件名转换为 URL 安全的英文文件名
 * 同时更新 meta.json 中的文件名引用
 *
 * 运行：node scripts/rename-for-github.cjs
 * 输出：public/data/json-release/ （可直接上传到 GitHub Releases）
 */

const fs   = require('fs')
const path = require('path')

const INPUT_DIR  = path.join(__dirname, '../public/data/json')
const OUTPUT_DIR = path.join(__dirname, '../public/data/json-release')

// 省份名 → 拼音/英文映射
const PROVINCE_MAP = {
  '北京市':         'beijing',
  '天津市':         'tianjin',
  '河北省':         'hebei',
  '山西省':         'shanxi',
  '内蒙古自治区':   'neimenggu',
  '辽宁省':         'liaoning',
  '吉林省':         'jilin',
  '黑龙江省':       'heilongjiang',
  '上海市':         'shanghai',
  '江苏省':         'jiangsu',
  '浙江省':         'zhejiang',
  '安徽省':         'anhui',
  '福建省':         'fujian',
  '江西省':         'jiangxi',
  '山东省':         'shandong',
  '河南省':         'henan',
  '湖北省':         'hubei',
  '湖南省':         'hunan',
  '广东省':         'guangdong',
  '广西壮族自治区': 'guangxi',
  '海南省':         'hainan',
  '重庆市':         'chongqing',
  '四川省':         'sichuan',
  '贵州省':         'guizhou',
  '云南省':         'yunnan',
  '西藏自治区':     'xizang',
  '陕西省':         'shaanxi',
  '甘肃省':         'gansu',
  '青海省':         'qinghai',
  '宁夏回族自治区': 'ningxia',
  '新疆维吾尔自治区': 'xinjiang',
  '新疆生产建设兵团': 'xinjiang-bingtuan',
}

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true })

// 读取 meta.json
const meta = JSON.parse(fs.readFileSync(path.join(INPUT_DIR, 'meta.json'), 'utf8'))

// 重命名并复制文件
const newInstFiles = {}
const newCommFiles = {}

for (const [prov, info] of Object.entries(meta.instFiles)) {
  const eng = PROVINCE_MAP[prov] || prov.replace(/[^\w]/g, '_')
  const newFile = `inst_${eng}.json`
  fs.copyFileSync(path.join(INPUT_DIR, info.file), path.join(OUTPUT_DIR, newFile))
  newInstFiles[prov] = { ...info, file: newFile }
  console.log(`inst: ${info.file} → ${newFile}`)
}

for (const [prov, info] of Object.entries(meta.commFiles)) {
  const eng = PROVINCE_MAP[prov] || prov.replace(/[^\w]/g, '_')
  const newFile = `comm_${eng}.json`
  fs.copyFileSync(path.join(INPUT_DIR, info.file), path.join(OUTPUT_DIR, newFile))
  newCommFiles[prov] = { ...info, file: newFile }
  console.log(`comm: ${info.file} → ${newFile}`)
}

// 写入新的 meta.json
const newMeta = { ...meta, instFiles: newInstFiles, commFiles: newCommFiles }
fs.writeFileSync(path.join(OUTPUT_DIR, 'meta.json'), JSON.stringify(newMeta, null, 2), 'utf8')

console.log(`\n✅ 完成！文件已输出到: ${OUTPUT_DIR}`)
console.log(`   共 ${Object.keys(newInstFiles).length + Object.keys(newCommFiles).length + 1} 个文件`)
console.log('\n📋 下一步：')
console.log('   1. 在 GitHub 创建仓库（如 elderly-data）')
console.log('   2. 创建 Release（如 v1.0.0）')
console.log('   3. 将 json-release/ 下所有文件上传到 Release Assets')
console.log('   4. 修改 .env.production 中的 VITE_DATA_CDN_URL')
console.log('   例如：VITE_DATA_CDN_URL=https://cdn.jsdelivr.net/gh/yourname/elderly-data@v1.0.0/')
