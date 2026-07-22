import {
  BarChart3, CalendarRange, CheckCircle2, ChevronDown, Clock, Download,
  FolderKanban, LayoutList, Palmtree, Settings, Sparkles, Users,
} from 'lucide-react'

const groups: { label: string; items: { icon: React.ReactNode; name: string; active?: boolean }[] }[] = [
  {
    label: 'Track',
    items: [{ icon: <Clock size={16} />, name: 'Timer', active: true }],
  },
  {
    label: 'Analyze',
    items: [{ icon: <BarChart3 size={16} />, name: 'Reports' }],
  },
  {
    label: 'Plan',
    items: [
      { icon: <FolderKanban size={16} />, name: 'Projects' },
      { icon: <LayoutList size={16} />, name: 'Tasks' },
      { icon: <CalendarRange size={16} />, name: 'Timeline' },
    ],
  },
  {
    label: 'Manage',
    items: [
      { icon: <Users size={16} />, name: 'Members' },
      { icon: <CheckCircle2 size={16} />, name: 'Approvals' },
      { icon: <Palmtree size={16} />, name: 'Time off' },
    ],
  },
]

/** Static nav per the real product — Timer is the only working destination. */
export default function Sidebar() {
  return (
    <nav className="flex w-[260px] shrink-0 flex-col border-r border-line bg-panel">
      <button className="flex items-center gap-2.5 px-4 py-4 text-left">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-[#2a1030]">
          2.0
        </span>
        <span className="truncate text-[15px] font-semibold">Lukambusinessmail'…</span>
        <ChevronDown size={15} className="shrink-0 text-zinc-500" />
      </button>

      <div className="flex-1 overflow-y-auto px-3">
        {groups.map(g => (
          <div key={g.label} className="mt-4">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              {g.label}
            </p>
            {g.items.map(item => (
              <button
                key={item.name}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                  item.active
                    ? 'bg-accentdark text-white'
                    : 'text-zinc-400 hover:bg-raised hover:text-zinc-200'
                }`}
              >
                {item.icon}
                {item.name}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="border-t border-line px-3 py-3">
        <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-raised">
          <Sparkles size={16} className="text-accent" />
          Upgrade
          <span className="ml-auto rounded-full bg-accentdark px-2 py-0.5 text-[10px] font-bold text-accent">30 DAYS</span>
        </button>
        <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-raised">
          <Download size={16} /> Download apps
        </button>
        <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-raised">
          <Settings size={16} /> Settings
        </button>
      </div>
    </nav>
  )
}
