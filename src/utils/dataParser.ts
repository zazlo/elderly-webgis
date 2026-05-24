// ============================================================
// Excel 数据解析工具
// 使用 xlsx 库解析 public/data/ 下的两份 Excel 文件
// ============================================================

import type { InstitutionRecord, CommunityRecord } from '@/types/data'

// ── 坐标解析 ──────────────────────────────────────────────
/**
 * 解析坐标字符串，支持多种格式：
 * "116.39,39.91" / "116.39, 39.91" / "39.91,116.39"（自动判断经纬度顺序）
 */
export function parseCoord(raw: string | undefined | null): { lat: number; lng: number } {
  const fallback = { lat: 0, lng: 0 }
  if (raw === null || raw === undefined || raw === '') return fallback

  // 统一转为字符串
  const str = String(raw).trim()
  if (!str) return fallback

  // 支持多种分隔符：逗号、中文逗号、空格、分号
  const parts = str.split(/[,，;\s]+/).map(s => parseFloat(s.trim())).filter(n => !isNaN(n))
  if (parts.length < 2) return fallback

  const [a, b] = parts
  // 中国经度范围 73-135，纬度范围 3-55
  // 如果第一个数在经度范围内，则 a=lng, b=lat；否则 a=lat, b=lng
  if (a >= 73 && a <= 135 && b >= 3 && b <= 55) {
    return { lat: b, lng: a }
  } else if (b >= 73 && b <= 135 && a >= 3 && a <= 55) {
    return { lat: a, lng: b }
  } else if (a >= 3 && a <= 55 && b >= 73 && b <= 135) {
    // 明确是 lat, lng 顺序
    return { lat: a, lng: b }
  }
  // 无法判断，按 lng, lat 顺序尝试
  return { lat: b, lng: a }
}

// ── 床位数解析 ────────────────────────────────────────────
/**
 * 从床位信息字符串中提取数字，如 "床位：120张" → 120
 */
export function parseBeds(raw: string | undefined | null): number {
  if (!raw) return 0
  const match = String(raw).match(/\d+/)
  return match ? parseInt(match[0], 10) : 0
}

// ── 标签解析 ──────────────────────────────────────────────
/**
 * 将标签字符串拆分为数组，支持逗号、顿号、分号分隔
 */
export function parseTags(raw: string | undefined | null): string[] {
  if (!raw) return []
  return String(raw)
    .split(/[,，、;；\s]+/)
    .map(t => t.trim())
    .filter(Boolean)
}

// ── 字段安全读取 ──────────────────────────────────────────
function safeStr(val: unknown): string {
  if (val === null || val === undefined) return ''
  return String(val).trim()
}

// ── 解析机构养老数据（数据源 A） ──────────────────────────
/**
 * 将 xlsx 读取的原始行数组转换为 InstitutionRecord[]
 * 支持字段名称的模糊匹配（兼容列名有空格/大小写差异）
 */
export function parseInstitutions(rows: Record<string, unknown>[]): InstitutionRecord[] {
  return rows
    .filter(row => row && typeof row === 'object')
    .map((row, idx) => {
      // 字段映射（兼容中英文列名）
      const get = (keys: string[]): string => {
        for (const k of keys) {
          const found = Object.keys(row).find(
            rk => rk.trim().toLowerCase() === k.toLowerCase()
          )
          if (found && row[found] !== undefined && row[found] !== null) {
            return safeStr(row[found])
          }
        }
        return ''
      }

      const coordRaw = get(['坐标', 'coordinate', 'coord', '经纬度', 'location'])
      const { lat, lng } = parseCoord(coordRaw)
      const bedsInfo = get(['床位信息', '床位', 'beds', 'bed_info'])
      const tagsRaw  = get(['标签', 'tags', 'tag', '类型'])

      return {
        id:            `inst_${idx}_${Date.now()}`,
        dataSource:    'institution' as const,
        adminDistrict: get(['行政区', '行政区划', 'district']),
        province:      get(['省份', '省', 'province']),
        city:          get(['地级市', '城市', '市', 'city']),
        description:   get(['简介', '描述', 'description', 'intro']),
        createdAt:     get(['创建时间', '时间', 'created_at', 'createTime']),
        address:       get(['地址', 'address']),
        coordRaw,
        bedsInfo,
        services:      get(['服务内容', '服务', 'services', 'service_content']),
        team:          get(['服务团队', '团队', 'team']),
        serviceHours:  get(['服务时间', '营业时间', 'service_hours', 'serviceTime']),
        serviceScope:  get(['服务范围', 'service_scope', 'serviceScope']),
        serviceNote:   get(['服务说明', '说明', 'service_note', 'remark']),
        name:          get(['机构名称', '名称', '名字', 'name', 'title']),
        tags:          tagsRaw,
        detailAddress: get(['详细地址', '详址', 'detail_address', 'detailAddress']),
        lat,
        lng,
        bedsCount:     parseBeds(bedsInfo),
        tagList:       parseTags(tagsRaw),
      } satisfies InstitutionRecord
    })
    .filter(r => r.name)  // 过滤掉没有名称的空行
}

// ── 解析社区养老数据（数据源 B） ──────────────────────────
export function parseCommunities(rows: Record<string, unknown>[]): CommunityRecord[] {
  return rows
    .filter(row => row && typeof row === 'object')
    .map((row, idx) => {
      const get = (keys: string[]): string => {
        for (const k of keys) {
          const found = Object.keys(row).find(
            rk => rk.trim().toLowerCase() === k.toLowerCase()
          )
          if (found && row[found] !== undefined && row[found] !== null) {
            return safeStr(row[found])
          }
        }
        return ''
      }

      const coordRaw = get(['坐标', 'coordinate', 'coord', '经纬度', 'location'])
      const { lat, lng } = parseCoord(coordRaw)
      const tagsRaw  = get(['标签', 'tags', 'tag', '类型'])

      return {
        id:           `comm_${idx}_${Date.now()}`,
        dataSource:   'community' as const,
        adminCode:    get(['行政区划代码', '行政区划', '区划代码', 'admin_code', 'adminCode']),
        province:     get(['省份', '省', 'province']),
        city:         get(['地级市', '城市', '市', 'city']),
        coordRaw,
        createdAt:    get(['创建时间', '时间', 'created_at', 'createTime']),
        address:      get(['地址', 'address']),
        serviceHours: get(['服务时间', '营业时间', 'service_hours', 'serviceTime']),
        serviceScope: get(['服务范围', 'service_scope', 'serviceScope']),
        name:         get(['机构名称', '名称', '名字', 'name', 'title']),
        tags:         tagsRaw,
        detailAddress:get(['详细地址', '详址', 'detail_address', 'detailAddress']),
        lat,
        lng,
        tagList:      parseTags(tagsRaw),
      } satisfies CommunityRecord
    })
    .filter(r => r.name)
}

// ── 从 fetch 加载并解析 Excel ─────────────────────────────
/**
 * 通用 Excel 加载函数，从 public/data/ 目录加载文件
 * 返回第一个 Sheet 的行数据
 */
export async function loadExcelSheet(filename: string): Promise<Record<string, unknown>[]> {
  try {
    // 动态导入 xlsx
    const xlsxModule = await import('xlsx')
    // 兼容 ESM default export 和 CJS module.exports 两种格式
    const XLSX = (xlsxModule.default ?? xlsxModule) as typeof import('xlsx')

    const response = await fetch(`/data/${filename}`)
    if (!response.ok) {
      console.warn(`[dataParser] 文件加载失败: ${filename} (${response.status})`)
      return []
    }

    const arrayBuffer = await response.arrayBuffer()
    // 使用 Uint8Array 而非 'array' 类型，兼容性更好
    const data = new Uint8Array(arrayBuffer)
    const workbook = XLSX.read(data, { type: 'array', cellDates: false })

    const firstSheetName = workbook.SheetNames[0]
    if (!firstSheetName) {
      console.warn(`[dataParser] ${filename} 没有 Sheet`)
      return []
    }

    const worksheet = workbook.Sheets[firstSheetName]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: '',
      raw: false,   // 全部转字符串，避免数字/日期类型问题
      blankrows: false,
    })

    console.log(`[dataParser] ${filename} 解析完成，共 ${rows.length} 行，列名：`, rows[0] ? Object.keys(rows[0]) : [])
    return rows
  } catch (err) {
    console.error(`[dataParser] 解析 ${filename} 失败:`, err)
    return []
  }
}
