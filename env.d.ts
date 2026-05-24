/// <reference types="vite/client" />

declare module 'shapefile' {
  interface Feature {
    type: string
    geometry: {
      type: string
      coordinates: number[] | number[][] | number[][][]
    } | null
    properties: Record<string, unknown>
  }
  interface Source {
    read(): Promise<{ done: boolean; value?: Feature }>
  }
  export function open(
    shp: string | ArrayBuffer,
    dbf?: string | ArrayBuffer,
    options?: { encoding?: string },
  ): Promise<Source>
}
