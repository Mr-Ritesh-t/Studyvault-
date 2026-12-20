import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useSpring } from 'motion/react'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { Capacitor } from '@capacitor/core'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils'

export interface BottomNavItem {
  label: string
  to: string
  icon: LucideIcon
}

interface AnimatedBottomNavProps {
  items: BottomNavItem[]
}

const BAR_HEIGHT = 64
const NOTCH_HALF_WIDTH = 44
const NOTCH_DEPTH = 30
const CIRCLE_SIZE = 52

function buildCurvedPath(width: number, centerX: number, height: number): string {
  const safeX = Math.max(NOTCH_HALF_WIDTH, Math.min(width - NOTCH_HALF_WIDTH, centerX))
  const left = safeX - NOTCH_HALF_WIDTH
  const right = safeX + NOTCH_HALF_WIDTH
  const cpOffset = 18

  return [
    `M 0 0`,
    `L ${left} 0`,
    `C ${left + cpOffset} 0, ${safeX - 24} ${NOTCH_DEPTH}, ${safeX} ${NOTCH_DEPTH}`,
    `C ${safeX + 24} ${NOTCH_DEPTH}, ${right - cpOffset} 0, ${right} 0`,
    `L ${width} 0`,
    `L ${width} ${height}`,
    `L 0 ${height}`,
    `Z`,
  ].join(' ')
}

/**
 * Spring-animated CurvedNavigationBar recreated natively in React using
 * SVG dynamic concave notch + Motion for React + Capacitor Haptics.
 */
export function AnimatedBottomNav({ items }: AnimatedBottomNavProps) {
  const location = useLocation()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [barWidth, setBarWidth] = useState(390)

  const activeIndex = useMemo(() => {
    const idx = items.findIndex(
      (item) =>
        location.pathname === item.to ||
        (item.to !== '/admin/dashboard' &&
          item.to !== '/student/dashboard' &&
          location.pathname.startsWith(item.to + '/'))
    )
    return idx >= 0 ? idx : 0
  }, [items, location.pathname])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateWidth = () => {
      if (el.clientWidth > 0) setBarWidth(el.clientWidth)
    }
    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const slotWidth = barWidth / items.length
  const targetX = slotWidth * activeIndex + slotWidth / 2

  const animatedX = useSpring(targetX, {
    stiffness: 420,
    damping: 32,
    mass: 0.75,
  })

  const [notchCenterX, setNotchCenterX] = useState(targetX)

  useEffect(() => {
    animatedX.set(targetX)
  }, [targetX, animatedX])

  useEffect(() => {
    const unsubscribe = animatedX.on('change', (latest) => {
      setNotchCenterX(latest)
    })
    return unsubscribe
  }, [animatedX])

  const svgPath = useMemo(
    () => buildCurvedPath(barWidth, notchCenterX, BAR_HEIGHT),
    [barWidth, notchCenterX]
  )

  const ActiveIcon = items[activeIndex].icon

  const triggerHaptic = () => {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: ImpactStyle.Light })
    }
  }

  return (
    <div
      ref={containerRef}
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden select-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* Solid white safe-area fill below SVG */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 bg-white"
        style={{ height: 'env(safe-area-inset-bottom)' }}
      />

      <div className="relative w-full" style={{ height: BAR_HEIGHT }}>
        {/* Dynamic SVG Curved White Surface */}
        <svg
          width={barWidth}
          height={BAR_HEIGHT}
          viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
          className="absolute inset-0 h-full w-full drop-shadow-[0_-6px_18px_rgba(7,89,133,0.12)]"
          aria-hidden="true"
        >
          <path d={svgPath} fill="#FFFFFF" />
        </svg>

        {/* Elevated Floating Active Circle Button */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 flex items-center justify-center rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#075985] text-white shadow-[0_8px_22px_-4px_rgba(14,165,233,0.6)] ring-4 ring-[#E0F2FE]/80"
          style={{
            width: CIRCLE_SIZE,
            height: CIRCLE_SIZE,
            top: -CIRCLE_SIZE / 2 + 2,
            x: notchCenterX - CIRCLE_SIZE / 2,
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={items[activeIndex].to}
              initial={{ scale: 0.65, y: 6, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.65, y: -4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 28 }}
            >
              <ActiveIcon className="h-5 w-5 stroke-[2.25]" />
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Navigation Links */}
        <nav aria-label="Bottom navigation" className="relative z-10 flex h-full w-full items-center">
          {items.map(({ label, to, icon: Icon }, idx) => {
            const active = idx === activeIndex
            return (
              <Link
                key={to}
                to={to}
                onClick={triggerHaptic}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className="flex h-full flex-1 flex-col items-center justify-end pb-2 active:scale-95 transition-transform"
              >
                <motion.div
                  animate={
                    active
                      ? { y: 8, scale: 0.4, opacity: 0 }
                      : { y: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.2 }}
                  className="mb-0.5 text-[#64748B]"
                >
                  <Icon className="h-5 w-5 stroke-[1.9]" />
                </motion.div>
                <span
                  className={cn(
                    'text-[10px] font-semibold tracking-tight transition-colors duration-200',
                    active ? 'text-[#075985]' : 'text-[#64748B]'
                  )}
                >
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
