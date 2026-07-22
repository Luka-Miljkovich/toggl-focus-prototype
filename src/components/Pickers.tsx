import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronUp, Folder, List, Plus, Search } from 'lucide-react'
import type { Client, Project, TaskDef } from '../types'

/* Shared popover shell for the project / task dropdowns.
   Styling matches the real product: dark card, search on top, pinned create button. */
function Popover({ children, onClose, align = 'left' }: {
  children: React.ReactNode
  onClose: () => void
  align?: 'left' | 'right'
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', esc)
    }
  }, [onClose])
  return (
    <div
      ref={ref}
      className={`absolute ${align === 'left' ? 'left-0' : 'right-0'} top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-line bg-panel2 shadow-2xl shadow-black/60`}
    >
      {children}
    </div>
  )
}

function SearchBox({ value, onChange, onEnter, placeholder }: {
  value: string; onChange: (v: string) => void; onEnter?: () => void; placeholder: string
}) {
  return (
    <div className="p-2.5">
      <div className="flex items-center gap-2 rounded-lg border border-accent/70 bg-base px-2.5 py-1.5">
        <Search size={14} className="shrink-0 text-zinc-500" />
        <input
          autoFocus
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            // Keep Enter inside the picker — the popup's root handler would
            // otherwise treat it as "save & close".
            if (e.key === 'Enter') {
              e.preventDefault()
              e.stopPropagation()
              onEnter?.()
            }
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500"
        />
      </div>
    </div>
  )
}

interface ProjectPickerProps {
  clients: Client[]
  projects: Project[]
  hint?: string
  align?: 'left' | 'right'
  onSelect: (projectId: string) => void
  onCreate: (name: string) => void
  onClose: () => void
}

/** Project dropdown, grouped by client with counts — mirrors the real product's picker. */
export function ProjectPicker({ clients, projects, hint, align, onSelect, onCreate, onClose }: ProjectPickerProps) {
  const [q, setQ] = useState('')

  const groups = useMemo(() => {
    const match = (p: Project) => p.name.toLowerCase().includes(q.trim().toLowerCase())
    const named = clients
      .map(c => ({ key: c.id, label: c.name, items: projects.filter(p => p.clientId === c.id && match(p)) }))
      .filter(g => g.items.length > 0)
    const none = projects.filter(p => p.clientId === null && match(p))
    if (none.length > 0) named.push({ key: 'none', label: 'No client', items: none })
    return named
  }, [clients, projects, q])

  const submit = () => {
    const first = groups[0]?.items[0]
    if (first) onSelect(first.id)
    else if (q.trim()) onCreate(q.trim())
  }

  return (
    <Popover onClose={onClose} align={align}>
      {hint && (
        <p className="border-b border-line bg-accentdark/60 px-3.5 py-2 text-xs font-medium text-accent">
          {hint}
        </p>
      )}
      <SearchBox value={q} onChange={setQ} onEnter={submit} placeholder="Find projects..." />
      <div className="max-h-72 overflow-y-auto pb-1">
        {groups.length === 0 && (
          <div className="px-4 py-3 text-sm text-zinc-500">No matching projects</div>
        )}
        {groups.map(g => (
          <div key={g.key}>
            <div className="flex items-center justify-between bg-raised/60 px-3.5 py-1.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-300">{g.label}</span>
              <span className="flex items-center gap-1 text-xs text-zinc-500">
                {g.items.length} project{g.items.length === 1 ? '' : 's'}
                <ChevronUp size={12} />
              </span>
            </div>
            {g.items.map(p => (
              <button
                key={p.id}
                onClick={() => onSelect(p.id)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-raised"
              >
                <Folder size={15} className={
                  p.color === 'green' ? 'text-personal' : p.color === 'amber' ? 'text-flag' : 'text-work'
                } />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-line p-2">
        <button
          onClick={() => onCreate(q.trim() || 'New project')}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium text-zinc-200 hover:bg-raised"
        >
          <Plus size={15} /> Create a project{q.trim() ? ` “${q.trim()}”` : ''}
        </button>
      </div>
    </Popover>
  )
}

interface TaskPickerProps {
  project: Project
  tasks: TaskDef[] // already filtered to the selected project
  align?: 'left' | 'right'
  onSelect: (taskId: string | null) => void
  onCreate: (name: string) => void
  onClose: () => void
}

/** Task dropdown: selected project as header, flat filtered task list below. */
export function TaskPicker({ project, tasks, align, onSelect, onCreate, onClose }: TaskPickerProps) {
  const [q, setQ] = useState('')
  const filtered = tasks.filter(t => t.name.toLowerCase().includes(q.trim().toLowerCase()))

  // Enter = find or create: exact match selects it, anything else creates it.
  const submit = () => {
    const query = q.trim()
    const exact = tasks.find(t => t.name.toLowerCase() === query.toLowerCase())
    if (exact) onSelect(exact.id)
    else if (query) onCreate(query)
    else if (filtered.length > 0) onSelect(filtered[0].id)
  }

  return (
    <Popover onClose={onClose} align={align}>
      <SearchBox value={q} onChange={setQ} onEnter={submit} placeholder="Find or create a task" />
      <div className="flex items-center justify-between bg-raised/60 px-3.5 py-1.5">
        <span className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
          <Folder size={13} className="text-work" /> {project.name}
        </span>
        <span className="flex items-center gap-1 text-xs text-zinc-500">
          {tasks.length} task{tasks.length === 1 ? '' : 's'}
          <ChevronUp size={12} />
        </span>
      </div>
      <div className="max-h-64 overflow-y-auto pb-1">
        {filtered.length === 0 && (
          <div className="px-4 py-3 text-sm text-zinc-500">No matching tasks</div>
        )}
        {filtered.map(t => (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-raised"
          >
            <List size={15} className="text-zinc-400" />
            <span>{t.name}</span>
          </button>
        ))}
      </div>
      <div className="border-t border-line p-2">
        <button
          onClick={() => onCreate(q.trim() || 'New task')}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium text-zinc-200 hover:bg-raised"
        >
          <Plus size={15} /> Create task{q.trim() ? ` “${q.trim()}”` : ''}
        </button>
      </div>
    </Popover>
  )
}
