import { GraduationCap } from 'lucide-react'
import { cn } from '@/utils'

interface LogoProps {
  className?: string
  showSubtitle?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function Logo({ className, showSubtitle = false, size = 'md' }: LogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'
  const capSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div className={cn('flex items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm', iconSize)}>
        <GraduationCap className={capSize} />
      </div>
      <div className="flex flex-col leading-none">
        <span className={cn('font-bold tracking-tight text-[#171717]', textSize)}>
          Study<span className="text-[#15803D]">Vault</span>
        </span>
        {showSubtitle && (
          <span className="mt-1 text-[11px] font-medium text-[#737373]">
            Your Complete Study Notes Hub
          </span>
        )}
      </div>
    </div>
  )
}
