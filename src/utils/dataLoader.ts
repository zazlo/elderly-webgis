// ============================================================
// 数据加载器 — 支持本地 JSON 和远程 CDN 两种模式
//
// 优先级：
//   1. IndexedDB 缓存（持久化，跨会话）
//   2. 远程 CDN JSON（GitHub Releases）
//   3. 本地 public/data/json/（开发环境回退）
// ============================================================

import type { InstitutionRecord, CommunityRecord } from '@/types/data'
import { parseCoord, parseBeds, parseTags } from './dataParser'

// ── CDN 配置 ──────────────────────────────────────────────
// 将 JSON 文件上传到 GitHub Releases 后，修改此 URL
// 格式：https://github.com/{用户名}/{仓库名}/releases/download/{tag}/
// 示例：https://github.com/myuser/elderly-data/releases/download/v1.0.0/
const CDN_BASE_URL = import.meta.env.VITE_DATA_CDN_URL || '/data/json/'

// ── IndexedDB 缓存配置 ────────────────────────────────────
const DB_NAME = 'elderly_data_v1'
const DB_VERSION = 1
const STORE_NAME = 'province_data'
// 缓存有效期：7天
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000

// ── 紧凑格式 → 标准格式转换 ──────────────────────────────
interface CompactInst {
  i: number
  ds: 'I'
  p: string
  c: string
  d: string
  n: string
  a: string
  da: string
  desc: string
  bi: string
  bc: number
  t: string
  tl: string[]
  sh: string
  ss: string
  sv: string
  lat: number
  lng: number
}

interface CompactComm {
  i: number
  ds: 'C'
  p: string
  c: string
  ac: string
  n: string
  a: string
  da: string
  t: string
  tl: string[]
  sh: string
  ss: string
  lat: number
  lng: number
}

function expandInst(r: CompactInst, province: string): InstitutionRecord {
  return {
    id: `I_${province}_${r.i}`,
    dataSource: 'institution',
    adminDistrict: r.d || '',
    province: r.p || province,
    city: r.c || '',
    description: r.desc || '',
    createdAt: '',
    address: r.a || '',
    coordRaw: `${r.lng},${r.lat}`,
    bedsInfo: r.bi || '',
    services: r.sv || '',
    team: '',
    serviceHours: r.sh || '',
    serviceScope: r.ss || '',
    serviceNote: '',
    name: r.n,
    tags: r.t || '',
    detailAddress: r.da || '',
    lat: r.lat,
    lng: r.lng,
    bedsCount: r.bc || 0,
    tagList: r.tl || [],
  }
}

function expandComm(r: CompactComm, province: string): CommunityRecord {
  return {
    id: `C_${province}_${r.i}`,
    dataSource: 'community',
    adminCode: r.ac || '',
    province: r.p || province,
    city: r.c || '',
    coordRaw: `${r.lng},${r.lat}`,
    createdAt: '',
    address: r.a || '',
    serviceHours: r.sh || '',
    serviceScope: r.ss || '',
    name: r.n,
    tags: r.t || '',
    detailAddress: r.da || '',
    lat: r.lat,
    lng: r.lng,
    tagList: r.tl || [],
  }
}

// ── IndexedDB 操作 ────────────────────────────────────────
let db: IDBDatabase | null = null

async function openDB(): Promise<IDBDatabase> {
  if (db) return db
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const database = (e.target as IDBOpenDBRequest).result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'key' })
      }
    }
    req.onsuccess = (e) => {
      db = (e.target as IDBOpenDBRequest).result
      resolve(db)
    }
    req.onerror = () => reject(req.error)
  })
}

async function idbGet(key: string): Promise<{ data: unknown; timestamp: number } | null> {
  try {
    const database = await openDB()
    return new Promise((resolve) => {
      const tx = database.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(key)
      req.onsuccess = () => resolve(req.result ?? null)
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

async function idbSet(key: string, data: unknown): Promise<void> {
  try {
    const database = await openDB()
    return new Promise((resolve) => {
      const tx = database.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put({ key, data, timestamp: Date.now() })
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
  } catch {}
}

// ── 加载元数据 ────────────────────────────────────────────
export interface DataMeta {
  version: string
  buildTime: string
  instTotal: number
  commTotal: number
  provinces: string[]
  instFiles: Record<string, { file: string; count: number; size: number }>
  commFiles: Record<string, { file: string; count: number; size: number }>
}

let metaCache: DataMeta | null = null

export async function loadMeta(): Promise<DataMeta> {
  if (metaCache) return metaCache

  // 先查 IndexedDB
  const cached = await idbGet('meta')
  if (cached && Date.now() - (cached as any).timestamp < CACHE_TTL) {
    metaCache = (cached as any).data as DataMeta
    return metaCache
  }

  const res = await fetch(`${CDN_BASE_URL}meta.json`)
  if (!res.ok) throw new Error(`meta.json 加载失败: ${res.status}`)
  const meta = (await res.json()) as DataMeta
  metaCache = meta
  await idbSet('meta', meta)
  return meta
}

// ── 加载单个省份数据 ──────────────────────────────────────
export async function loadProvinceData(province: string): Promise<{
  institutions: InstitutionRecord[]
  communities: CommunityRecord[]
}> {
  const cacheKey = `province_${province}`

  // 查 IndexedDB 缓存
  const cached = await idbGet(cacheKey)
  if (cached && Date.now() - (cached as any).timestamp < CACHE_TTL) {
    return (cached as any).data
  }

  const meta = await loadMeta()
  const results = { institutions: [] as InstitutionRecord[], communities: [] as CommunityRecord[] }

  // 并行加载机构和社区数据
  const tasks: Promise<void>[] = []

  if (meta.instFiles[province]) {
    tasks.push(
      fetch(`${CDN_BASE_URL}${meta.instFiles[province].file}`)
        .then(async (r) => {
          if (!r.ok) {
            console.error(`[DataLoader] ${province} 机构数据加载失败: HTTP ${r.status}`)
            return
          }
          try {
            const rows: CompactInst[] = await r.json()
            results.institutions = rows.map((r) => expandInst(r, province))

            // 数据质量检查
            if (results.institutions.length < 10) {
              console.warn(
                `[DataLoader] ⚠️ ${province} 机构数据量异常: 仅 ${results.institutions.length} 条（预期数百条）`,
              )
            }
            const validCoords = results.institutions.filter(
              (i) => i.lat !== 0 && i.lng !== 0,
            ).length
            if (validCoords < results.institutions.length * 0.5) {
              console.warn(
                `[DataLoader] ⚠️ ${province} 有 ${results.institutions.length - validCoords} 条数据缺少有效坐标`,
              )
            }
          } catch (e) {
            console.error(`[DataLoader] ${province} 机构数据解析失败:`, e)
          }
        })
        .catch((e) => console.warn(`机构数据加载失败 [${province}]:`, e)),
    )
  }

  if (meta.commFiles[province]) {
    tasks.push(
      fetch(`${CDN_BASE_URL}${meta.commFiles[province].file}`)
        .then(async (r) => {
          if (!r.ok) {
            console.error(`[DataLoader] ${province} 社区数据加载失败: HTTP ${r.status}`)
            return
          }
          try {
            const rows: CompactComm[] = await r.json()
            results.communities = rows.map((r) => expandComm(r, province))
          } catch (e) {
            console.error(`[DataLoader] ${province} 社区数据解析失败:`, e)
          }
        })
        .catch((e) => console.warn(`社区数据加载失败 [${province}]:`, e)),
    )
  }

  await Promise.all(tasks)

  // 写入 IndexedDB
  await idbSet(cacheKey, results)

  return results
}

// ── 加载全部省份（用于全国视图，按需分批） ───────────────
export async function loadAllProvinces(
  onProgress?: (loaded: number, total: number, province: string) => void,
): Promise<{ institutions: InstitutionRecord[]; communities: CommunityRecord[] }> {
  const meta = await loadMeta()
  const allInst: InstitutionRecord[] = []
  const allComm: CommunityRecord[] = []

  const provinces = meta.provinces
  let loaded = 0

  console.log(`[DataLoader] 开始加载全国数据，共 ${provinces.length} 个省份`)

  // 并发加载，每批 3 个省份
  const BATCH = 3
  for (let i = 0; i < provinces.length; i += BATCH) {
    const batch = provinces.slice(i, i + BATCH)
    console.log(
      `[DataLoader] 加载批次 ${Math.floor(i / BATCH) + 1}/${Math.ceil(provinces.length / BATCH)}:`,
      batch.join(', '),
    )

    const results = await Promise.all(batch.map((p) => loadProvinceData(p)))

    for (let j = 0; j < results.length; j++) {
      const r = results[j]
      allInst.push(...r.institutions)
      allComm.push(...r.communities)
      loaded++

      // 每加载完一个省份就报告进度
      const currentProvince = batch[j]
      console.log(`[DataLoader] ${currentProvince} 加载完成 (${loaded}/${provinces.length})`)
      onProgress?.(loaded, provinces.length, currentProvince)
    }
  }

  console.log(`[DataLoader] 全国数据加载完成：机构 ${allInst.length} 条，社区 ${allComm.length} 条`)
  return { institutions: allInst, communities: allComm }
}

// ── 清除所有缓存 ──────────────────────────────────────────
export async function clearAllCache(): Promise<void> {
  try {
    const database = await openDB()
    const tx = database.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).clear()
    metaCache = null
    console.log('[DataLoader] 缓存已清除')
  } catch {}
}
