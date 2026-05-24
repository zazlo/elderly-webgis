// ============================================================
// 数据缓存工具 — 将解析后的数据缓存到 sessionStorage
// 避免每次刷新都重新解析 23 万条 Excel 数据
// ============================================================

import type { InstitutionRecord, CommunityRecord } from '@/types/data'

const CACHE_KEY_INST = 'elderly_inst_cache_v1'
const CACHE_KEY_COMM = 'elderly_comm_cache_v1'
// 缓存有效期：24小时（毫秒）
const CACHE_TTL = 24 * 60 * 60 * 1000

interface CacheEntry<T> {
  data: T[]
  timestamp: number
}

function saveCache<T>(key: string, data: T[]): void {
  try {
    const entry: CacheEntry<T> = { data, timestamp: Date.now() }
    // 分块存储，避免超出 sessionStorage 5MB 限制
    const json = JSON.stringify(entry)
    if (json.length < 4 * 1024 * 1024) {
      sessionStorage.setItem(key, json)
    }
  } catch {
    // 存储失败（超出限制）时静默忽略
  }
}

function loadCache<T>(key: string): T[] | null {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const entry: CacheEntry<T> = JSON.parse(raw)
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      sessionStorage.removeItem(key)
      return null
    }
    return entry.data
  } catch {
    return null
  }
}

export function saveInstCache(data: InstitutionRecord[]): void {
  saveCache(CACHE_KEY_INST, data)
}

export function loadInstCache(): InstitutionRecord[] | null {
  return loadCache<InstitutionRecord>(CACHE_KEY_INST)
}

export function saveCommCache(data: CommunityRecord[]): void {
  saveCache(CACHE_KEY_COMM, data)
}

export function loadCommCache(): CommunityRecord[] | null {
  return loadCache<CommunityRecord>(CACHE_KEY_COMM)
}

export function clearCache(): void {
  sessionStorage.removeItem(CACHE_KEY_INST)
  sessionStorage.removeItem(CACHE_KEY_COMM)
}
