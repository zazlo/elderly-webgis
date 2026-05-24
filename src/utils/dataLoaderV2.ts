// ============================================================
// 数据加载器 V2 — 优化版
// - 支持 lite（轻量包）+ detail（详情包，按需）双模式
// - 优先加载 .br/.gz 压缩版（节省 90% 带宽）
// - 浏览器原生 DecompressionStream 解压（零依赖、快速）
// - IndexedDB 持久化缓存
// ============================================================

import type { InstitutionRecord, CommunityRecord } from '@/types/data'

// ── 配置 ──────────────────────────────────────────────────
const CDN_BASE_URL = import.meta.env.VITE_DATA_CDN_URL_V2 || '/data/json-v2/'
const DB_NAME = 'elderly_data_v2'
const DB_VERSION = 1
const STORE_NAME = 'province_data'
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000 // 7 天

// 优先尝试的压缩格式（按性能从优到劣）
const COMPRESSION_FORMATS: Array<{ ext: string; format: 'gzip' | 'deflate' | 'none' }> = [
  { ext: '.br', format: 'deflate' }, // 占位：浏览器 DecompressionStream 不直接支持 brotli
  { ext: '.gz', format: 'gzip' },
  { ext: '', format: 'none' },
]

// ── 紧凑格式定义 ─────────────────────────────────────────
interface CompactInstLite {
  i: number
  ds: 'I'
  p: string
  c: string
  d: string
  n: string
  a: string
  bc: number
  tl: string[]
  lat: number
  lng: number
}

interface CompactCommLite {
  i: number
  ds: 'C'
  p: string
  c: string
  ac: string
  n: string
  a: string
  tl: string[]
  lat: number
  lng: number
}

interface CompactDetail {
  i: number
  desc?: string
  bi?: string
  sv?: string
  da?: string
  sh?: string
  ss?: string
  t?: string
}

// ── 转换为标准格式 ────────────────────────────────────────
function expandInst(r: CompactInstLite, province: string): InstitutionRecord {
  return {
    id: `I_${province}_${r.i}`,
    dataSource: 'institution',
    adminDistrict: r.d || '',
    province: r.p || province,
    city: r.c || '',
    description: '',
    createdAt: '',
    address: r.a || '',
    coordRaw: `${r.lng},${r.lat}`,
    bedsInfo: '',
    services: '',
    team: '',
    serviceHours: '',
    serviceScope: '',
    serviceNote: '',
    name: r.n,
    tags: '',
    detailAddress: '',
    lat: r.lat,
    lng: r.lng,
    bedsCount: r.bc || 0,
    tagList: r.tl || [],
  }
}

function expandComm(r: CompactCommLite, province: string): CommunityRecord {
  return {
    id: `C_${province}_${r.i}`,
    dataSource: 'community',
    adminCode: r.ac || '',
    province: r.p || province,
    city: r.c || '',
    coordRaw: `${r.lng},${r.lat}`,
    createdAt: '',
    address: r.a || '',
    serviceHours: '',
    serviceScope: '',
    name: r.n,
    tags: '',
    detailAddress: '',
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
  } catch {
    // 静默失败
  }
}

// ── 用 DecompressionStream 解压（gzip）──────────────────
async function decompressGzip(buf: ArrayBuffer): Promise<string> {
  // 浏览器原生支持，性能比 pako 等纯 JS 库快数倍
  const stream = new Response(buf).body!.pipeThrough(
    new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>,
  )
  const text = await new Response(stream).text()
  return text
}

// ── 智能 fetch：优先尝试压缩版 ────────────────────────────
// 注意：CDN（jsDelivr 等）会自动 gzip transport encoding，
// 所以 .json 实际传输也是压缩的。这里手动 .gz 主要是为了
// 在 CDN 不自动压缩时也能压缩传输。
async function smartFetch(filename: string): Promise<string> {
  // 优先尝试 .gz 文件（手动解压）
  // 仅在生产环境或非 localhost 尝试，开发时直接走原始 JSON
  const isDev = CDN_BASE_URL.startsWith('/') || CDN_BASE_URL.includes('localhost')

  if (!isDev) {
    try {
      const gzUrl = `${CDN_BASE_URL}${filename}.gz`
      const res = await fetch(gzUrl)
      if (res.ok) {
        const buf = await res.arrayBuffer()
        // 检查内容是否还是 gzip 格式（魔数 1f 8b）
        const view = new Uint8Array(buf)
        if (view[0] === 0x1f && view[1] === 0x8b) {
          // 还是压缩状态，需要手动解压
          return await decompressGzip(buf)
        } else {
          // 已被自动解压
          return new TextDecoder('utf-8').decode(buf)
        }
      }
    } catch {
      // 失败则降级到原始 JSON
    }
  }

  // 降级到原始 JSON（CDN 通常会自动 gzip 传输）
  const res = await fetch(`${CDN_BASE_URL}${filename}`)
  if (!res.ok) throw new Error(`${filename} 加载失败: ${res.status}`)
  return await res.text()
}

// ── 加载元数据 ────────────────────────────────────────────
export interface DataMetaV2 {
  version: string
  buildTime: string
  instTotal: number
  commTotal: number
  provinces: string[]
  instLiteFiles: Record<string, { file: string; count: number; size: number }>
  instDetailFiles: Record<string, { file: string; count: number; size: number }>
  commLiteFiles: Record<string, { file: string; count: number; size: number }>
  commDetailFiles: Record<string, { file: string; count: number; size: number }>
}

let metaCache: DataMetaV2 | null = null

export async function loadMetaV2(): Promise<DataMetaV2> {
  if (metaCache) return metaCache
  const cached = await idbGet('meta')
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    metaCache = cached.data as DataMetaV2
    return metaCache
  }

  const text = await smartFetch('meta.json')
  const meta = JSON.parse(text) as DataMetaV2
  metaCache = meta
  await idbSet('meta', meta)
  return meta
}

// ── 加载单个省份轻量数据 ──────────────────────────────────
export async function loadProvinceLite(province: string): Promise<{
  institutions: InstitutionRecord[]
  communities: CommunityRecord[]
}> {
  const cacheKey = `lite_${province}`
  const cached = await idbGet(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as { institutions: InstitutionRecord[]; communities: CommunityRecord[] }
  }

  const meta = await loadMetaV2()
  const result = {
    institutions: [] as InstitutionRecord[],
    communities: [] as CommunityRecord[],
  }

  const tasks: Promise<void>[] = []

  if (meta.instLiteFiles[province]) {
    tasks.push(
      smartFetch(meta.instLiteFiles[province].file)
        .then((text) => {
          const rows: CompactInstLite[] = JSON.parse(text)
          result.institutions = rows.map((r) => expandInst(r, province))
        })
        .catch((e) => console.warn(`机构 lite 加载失败 [${province}]:`, e)),
    )
  }

  if (meta.commLiteFiles[province]) {
    tasks.push(
      smartFetch(meta.commLiteFiles[province].file)
        .then((text) => {
          const rows: CompactCommLite[] = JSON.parse(text)
          result.communities = rows.map((r) => expandComm(r, province))
        })
        .catch((e) => console.warn(`社区 lite 加载失败 [${province}]:`, e)),
    )
  }

  await Promise.all(tasks)
  await idbSet(cacheKey, result)
  return result
}

// ── 加载所有省份轻量数据（带进度回调） ────────────────────
export async function loadAllProvincesLite(
  onProgress?: (loaded: number, total: number, province: string) => void,
): Promise<{ institutions: InstitutionRecord[]; communities: CommunityRecord[] }> {
  const meta = await loadMetaV2()
  const allInst: InstitutionRecord[] = []
  const allComm: CommunityRecord[] = []
  const provinces = meta.provinces
  let loaded = 0

  console.log(`[DataLoaderV2] 开始加载全国 lite 数据，${provinces.length} 个省份`)

  // 并发加载，每批 6 个省份（浏览器允许同域并发 6 个连接）
  const BATCH = 6
  for (let i = 0; i < provinces.length; i += BATCH) {
    const batch = provinces.slice(i, i + BATCH)
    const results = await Promise.all(batch.map((p) => loadProvinceLite(p)))
    for (let j = 0; j < results.length; j++) {
      const r = results[j]
      allInst.push(...r.institutions)
      allComm.push(...r.communities)
      loaded++
      onProgress?.(loaded, provinces.length, batch[j])
    }
  }

  console.log(
    `[DataLoaderV2] 全量 lite 加载完成：机构 ${allInst.length} 条，社区 ${allComm.length} 条`,
  )
  return { institutions: allInst, communities: allComm }
}

// ── 加载省份详情包（按需调用） ────────────────────────────
export async function loadProvinceDetail(province: string): Promise<{
  instDetails: Map<number, CompactDetail>
  commDetails: Map<number, CompactDetail>
}> {
  const cacheKey = `detail_${province}`
  const cached = await idbGet(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    const data = cached.data as { instDetails: CompactDetail[]; commDetails: CompactDetail[] }
    return {
      instDetails: new Map(data.instDetails.map((d) => [d.i, d])),
      commDetails: new Map(data.commDetails.map((d) => [d.i, d])),
    }
  }

  const meta = await loadMetaV2()
  const result = {
    instDetails: [] as CompactDetail[],
    commDetails: [] as CompactDetail[],
  }

  const tasks: Promise<void>[] = []
  if (meta.instDetailFiles[province]) {
    tasks.push(
      smartFetch(meta.instDetailFiles[province].file)
        .then((text) => {
          result.instDetails = JSON.parse(text)
        })
        .catch((e) => console.warn(`机构 detail 加载失败 [${province}]:`, e)),
    )
  }
  if (meta.commDetailFiles[province]) {
    tasks.push(
      smartFetch(meta.commDetailFiles[province].file)
        .then((text) => {
          result.commDetails = JSON.parse(text)
        })
        .catch((e) => console.warn(`社区 detail 加载失败 [${province}]:`, e)),
    )
  }
  await Promise.all(tasks)
  await idbSet(cacheKey, result)
  return {
    instDetails: new Map(result.instDetails.map((d) => [d.i, d])),
    commDetails: new Map(result.commDetails.map((d) => [d.i, d])),
  }
}

// ── 清除缓存 ──────────────────────────────────────────────
export async function clearAllCacheV2(): Promise<void> {
  try {
    const database = await openDB()
    const tx = database.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).clear()
    metaCache = null
    console.log('[DataLoaderV2] 缓存已清除')
  } catch {
    // 静默失败
  }
}
