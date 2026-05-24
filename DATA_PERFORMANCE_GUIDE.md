# 数据加载性能优化指南

## 问题背景

加载非北京省份数据时缓慢或失败：

- 湖南/江西/广东等省份原始 JSON 文件 5-7 MB
- jsDelivr CDN 国内访问可能 100-500 KB/s
- 单省加载耗时 10-60 秒

## 已实施的优化

### 1. 数据拆分：lite + detail 双包

**轻量包（lite）**：地图必需字段（坐标、名称、地址、类型标签、床位数）

- 全国总大小：**54 MB → Brotli 压缩后 3.2 MB**
- 单省最大约 800 KB，压缩后 90 KB
- 立即可用于地图渲染、列表展示、统计

**详情包（detail）**：仅查看详情时才需要的大字段（描述、床位详情、服务内容）

- 全国总大小 76 MB → Brotli 9.2 MB
- 仅在用户点击查看详情时按需加载

### 2. 压缩格式：Gzip + Brotli

| 数据        | 原始    | Gzip    | Brotli     | 节省     |
| ----------- | ------- | ------- | ---------- | -------- |
| Lite 全国   | 54.1 MB | 4.2 MB  | **3.2 MB** | **-94%** |
| Detail 全国 | 76.4 MB | 13.3 MB | 9.2 MB     | -88%     |

### 3. 浏览器原生 DecompressionStream

零依赖、原生 API 解压 .gz 文件，性能比 pako 等纯 JS 库快数倍。

### 4. IndexedDB 持久化缓存

省份数据加载一次后存到本地 IDB，7 天内不重复请求。

### 5. 并发加载

每批 6 个省份并发请求（浏览器允许的最大同源连接数）。

## 使用方式

### 生成优化数据

```bash
npm run build:data-v2
```

会生成 `public/data/json-v2/` 目录，包含：

- `*_lite.json` 轻量包（原始）
- `*_lite.json.gz` Gzip 压缩
- `*_lite.json.br` Brotli 压缩
- `*_detail.json` + `.gz` + `.br` 详情包
- `meta.json` 元数据

### 上传到 GitHub Release

1. 创建新 Release（如 `v2.0.0`）
2. **只需要上传 `.json.gz` 和 `meta.json`**（jsDelivr 直连这些更快）
3. 修改 `.env.production`：
   ```
   VITE_DATA_CDN_URL_V2=https://cdn.jsdelivr.net/gh/yourname/elderly-data@v2.0.0/
   ```

### 开发模式

`.env` 中默认指向本地：

```
VITE_DATA_CDN_URL_V2=/data/json-v2/
VITE_DATA_USE_V2=true
```

### 切换回 V1

如需对比，临时设置 `VITE_DATA_USE_V2=false`。

## 进一步优化建议

如果还需要更快，可以考虑：

### A. 多 CDN 智能选择

- 主：jsDelivr（CN 节点）
- 备：unpkg、Statically、cdn.staticfile.org
- 检测哪个最快后用之

### B. Service Worker 离线缓存

- 数据加载后存入 SW Cache
- 第二次访问直接走缓存（毫秒级）

### C. Web Worker 解析

- 大 JSON 解析放到 worker 中
- 主线程不阻塞，UI 流畅

### D. 国内 CDN

- 国内 CDN（七牛、又拍、阿里、腾讯）速度最快
- 但需要域名备案
- 适合正式上线场景

### E. 自建对象存储

- 阿里 OSS、腾讯 COS
- 配合 CDN 加速
- 月费几元钱

### F. 矢量瓦片（vector tile）

- 数据量极大时（百万点）的终极方案
- 按地图缩放级别返回不同精度数据
- 需服务端支持
