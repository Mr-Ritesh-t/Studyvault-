import {
  BookOpen,
  Code2,
  Coffee,
  Cpu,
  Database,
  FileCode2,
  Globe,
  Layers,
  Network,
  Shield,
  Terminal,
} from 'lucide-react'
import { cn } from '@/utils'

const ICON_MAP = {
  Cpu,
  Code2,
  Database,
  Network,
  Layers,
  Coffee,
  BookOpen,
  FileCode2,
  Globe,
  Shield,
  Terminal,
}

const COLOR_MAP: Record<string, string> = {
  Cpu: 'bg-green-50 text-[#15803D]',
  Code2: 'bg-emerald-50 text-emerald-700',
  Database: 'bg-teal-50 text-teal-700',
  Network: 'bg-sky-50 text-sky-700',
  Layers: 'bg-amber-50 text-amber-700',
  Coffee: 'bg-orange-50 text-orange-700',
  BookOpen: 'bg-[#F3F7F4] text-[#15803D]',
  FileCode2: 'bg-indigo-50 text-indigo-700',
  Globe: 'bg-cyan-50 text-cyan-700',
  Shield: 'bg-slate-100 text-slate-700',
  Terminal: 'bg-zinc-100 text-zinc-700',
}

export const SUBJECT_ICON_OPTIONS = Object.keys(ICON_MAP)

interface SubjectIconProps {
  name?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function SubjectIcon({ name = 'BookOpen', size = 'md', className }: SubjectIconProps) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? BookOpen
  const color = COLOR_MAP[name] ?? 'bg-[#F3F7F4] text-[#15803D]'
  const box = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11'
  const icon = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'

  return (
    <div className={cn('flex shrink-0 items-center justify-center rounded-xl', box, color, className)}>
      <Icon className={icon} />
    </div>
  )
}
