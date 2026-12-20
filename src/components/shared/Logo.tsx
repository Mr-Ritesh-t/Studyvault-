import { cn } from '@/utils'

interface LogoProps {
  className?: string
  showSubtitle?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function Logo({ className, showSubtitle = false, size = 'md' }: LogoProps) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10'
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <img
        src="/logo.jpg"
        alt="StudyVault"
        className={cn('rounded-lg object-cover bg-white shrink-0', iconSize)}
      />
      <div className="flex flex-col leading-none">
        <span className={cn('font-bold tracking-tight text-[#0F172A]', textSize)}>
          Study<span className="text-[#0EA5E9]">Vault</span>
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
