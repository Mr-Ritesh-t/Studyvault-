export interface NormalizedPdfRect {
  rect_x: number
  rect_y: number
  rect_width: number
  rect_height: number
}

export function normalizePdfRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): NormalizedPdfRect {
  const clamp = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
  const left = clamp(Math.min(x1, x2))
  const top = clamp(Math.min(y1, y2))
  const right = clamp(Math.max(x1, x2))
  const bottom = clamp(Math.max(y1, y2))

  return {
    rect_x: left,
    rect_y: top,
    rect_width: right - left,
    rect_height: bottom - top,
  }
}
