import { useEffect, useRef } from 'react'

interface SubjectChartDatum {
  name: string
  notes: number
  chapters: number
}

interface Particle {
  x: number
  y: number
  vy: number
  r: number
  targetY: number
  color: string
  settled: boolean
}

const BLUE_SHADES = ['#2563EB', '#0EA5E9', '#38BDF8', '#60A5FA', '#1D4ED8']

/**
 * Glass-tube particle bar chart inspired by React Bits Pro's Particle Chart.
 * Renders animated blue particles pouring into glass tubes proportional to notes per subject.
 */
export function ParticleSubjectChart({ data }: { data: SubjectChartDatum[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.clientWidth || 500
    const height = canvas.clientHeight || 240
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    const items = data.length > 0 ? data : [{ name: 'No data', notes: 0, chapters: 0 }]
    const maxVal = Math.max(1, ...items.map((d) => d.notes + d.chapters))

    const padX = 24
    const padTop = 22
    const padBottom = 38
    const chartH = height - padTop - padBottom
    const slotW = (width - padX * 2) / items.length
    const tubeW = Math.min(48, Math.max(22, slotW * 0.56))

    const particles: Particle[] = []

    items.forEach((item, i) => {
      const total = item.notes + item.chapters
      const fillRatio = total / maxVal
      const fillH = Math.max(total > 0 ? 14 : 0, fillRatio * (chartH - 8))
      const tubeX = padX + i * slotW + (slotW - tubeW) / 2
      const count = total === 0 ? 0 : Math.min(90, Math.max(18, Math.round(fillRatio * 85)))

      for (let p = 0; p < count; p++) {
        particles.push({
          x: tubeX + 5 + Math.random() * (tubeW - 10),
          y: padTop - Math.random() * 140 - p * 1.6,
          vy: 1.8 + Math.random() * 2.2,
          r: 1.8 + Math.random() * 1.8,
          targetY: padTop + chartH - 4 - Math.random() * Math.max(4, fillH - 6),
          color: BLUE_SHADES[p % BLUE_SHADES.length],
          settled: false,
        })
      }
    })

    let rafId = 0
    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      // Draw glass tubes & labels
      items.forEach((item, i) => {
        const tubeX = padX + i * slotW + (slotW - tubeW) / 2
        const radius = 10

        // Tube background glass
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(tubeX, padTop, tubeW, chartH, radius)
        ctx.fillStyle = '#EFF6FF'
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = '#BFDBFE'
        ctx.stroke()

        // Glass specular highlight strip
        ctx.beginPath()
        ctx.roundRect(tubeX + 4, padTop + 6, 4, chartH - 12, 2)
        ctx.fillStyle = 'rgba(255,255,255,0.65)'
        ctx.fill()
        ctx.restore()

        // Value label above tube
        const total = item.notes + item.chapters
        ctx.fillStyle = '#1D4ED8'
        ctx.font = '600 11px Inter, system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(String(total), tubeX + tubeW / 2, padTop - 7)

        // Subject label below tube
        ctx.fillStyle = '#737373'
        ctx.font = '500 11px Inter, system-ui, sans-serif'
        ctx.fillText(item.name.slice(0, 10), tubeX + tubeW / 2, height - 16)
      })

      // Update & draw particles
      let moving = false
      for (const p of particles) {
        if (!p.settled) {
          p.vy += 0.24
          p.y += p.vy
          if (p.y >= p.targetY) {
            p.y = p.targetY
            p.settled = true
          } else {
            moving = true
          }
        }
        if (p.y >= padTop && p.y <= padTop + chartH) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fillStyle = p.color
          ctx.fill()
        }
      }

      if (moving) {
        rafId = requestAnimationFrame(draw)
      }
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [data])

  return (
    <div className="h-64 w-full">
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  )
}
