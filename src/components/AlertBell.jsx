import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'

export default function AlertBell({ to, count }) {
  if (!to) return null
  return <Link to={to} aria-label={count == null ? 'Security alerts' : count + ' open security alerts'}
    className="flex h-10 min-w-10 items-center justify-center gap-1 rounded-full bg-cream-50 px-2 shadow-card dark:bg-[#1a1815]">
    <Bell className="size-4" aria-hidden="true" />
    {count > 0 && <span className="rounded-full bg-roast-600 px-1.5 text-xs font-semibold text-white">{count > 99 ? '99+' : count}</span>}
  </Link>
}
