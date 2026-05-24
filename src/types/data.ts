// ============================================================
// 统一数据类型定义
// ============================================================

/** 解析后的坐标 */
export interface Coordinate {
  lat: number
  lng: number
}

/** 机构养老服务（数据源 A） */
export interface InstitutionRecord {
  id: string                  // 自动生成
  dataSource: 'institution'   // 数据来源标识
  // 原始字段
  adminDistrict: string       // 行政区
  province: string            // 省份
  city: string                // 地级市
  description: string         // 简介
  createdAt: string           // 创建时间
  address: string             // 地址
  coordRaw: string            // 坐标原始字符串
  bedsInfo: string            // 床位信息
  services: string            // 服务内容
  team: string                // 服务团队
  serviceHours: string        // 服务时间
  serviceScope: string        // 服务范围
  serviceNote: string         // 服务说明
  name: string                // 机构名称
  tags: string                // 标签
  detailAddress: string       // 详细地址
  // 解析后字段
  lat: number
  lng: number
  bedsCount: number           // 从 bedsInfo 解析出的床位数
  tagList: string[]           // 标签数组
}

/** 社区养老服务（数据源 B） */
export interface CommunityRecord {
  id: string                  // 自动生成
  dataSource: 'community'     // 数据来源标识
  // 原始字段
  adminCode: string           // 行政区划代码
  province: string            // 省份
  city: string                // 地级市
  coordRaw: string            // 坐标原始字符串
  createdAt: string           // 创建时间
  address: string             // 地址
  serviceHours: string        // 服务时间
  serviceScope: string        // 服务范围
  name: string                // 机构名称
  tags: string                // 标签
  detailAddress: string       // 详细地址
  // 解析后字段
  lat: number
  lng: number
  tagList: string[]           // 标签数组
}

/** 统一记录类型（用于地图渲染等通用场景） */
export type AnyRecord = InstitutionRecord | CommunityRecord

/** 地区树节点（省 > 市 > 区） */
export interface RegionNode {
  label: string
  value: string
  children?: RegionNode[]
}

/** 城市选择器选项（扁平化，用于下拉） */
export interface CityOption {
  province: string
  city: string
  cityKey: string   // 唯一标识，如 "广东省-广州市"
}
