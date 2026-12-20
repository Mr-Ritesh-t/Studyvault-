import * as React from 'react'
import { cn } from '@/utils'

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        'flex min-h-[90px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#171717] placeholder:text-[#737373] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]/30 focus-visible:border-[#15803D] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      ref={ref}
      {...props}
    />
  )
)
Textarea.displayName = 'Textarea'

export { Textarea }
