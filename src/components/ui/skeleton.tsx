import { cn } from '@/utils'

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-[#E5E7EB]/60', className)}
      {...props}
    />
  )
}

export { Skeleton }
