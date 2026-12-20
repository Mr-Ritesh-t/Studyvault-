export const MIN_PDF_ZOOM = 50
export const MAX_PDF_ZOOM = 300

export function clampPdfZoom(zoom: number): number {
  return Math.min(MAX_PDF_ZOOM, Math.max(MIN_PDF_ZOOM, Math.round(zoom)))
}

export function getPinchZoom(startZoom: number, startDistance: number, currentDistance: number): number {
  if (startDistance <= 0) return clampPdfZoom(startZoom)
  return clampPdfZoom((startZoom * currentDistance) / startDistance)
}
