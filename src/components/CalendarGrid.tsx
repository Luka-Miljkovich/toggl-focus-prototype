import { useCallback, useRef, useState } from 'react'
import type { Client, Entry, Project, TaskDef } from '../types'
import { dateForDay, fmtDur } from '../time'
import EntryCard from './EntryCard'
import type { AnchorRect } from './EntryPanel'

const START_HOUR = 8
const END_HOUR = 19
const ROW_H = 64 // px per hour
const PX_PER_MIN = ROW_H / 60
const SNAP = 15

interface Props {
  entries: Entry[]
  projects: Project[]
  clients: Client[]
  tasks: TaskDef[]
  weekStart: Date
  todayIdx: number
  nowMin: number
  onEdit: (entry: Entry, anchor: AnchorRect) => void
  onCreateRange: (day: number, start: number, end: number, anchor: AnchorRect) => void
  onToggleSubtask: (taskId: string, subtaskId: string) => void
}

interface DragState {
  day: number
  anchor: number
  cursor: number
}

export default function CalendarGrid({
  entries, projects, clients, tasks, weekStart, todayIdx, nowMin,
  onEdit, onCreateRange, onToggleSubtask,
}: Props) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i)
  const gridMinutes = (END_HOUR - START_HOUR) * 60

  const minuteFromY = useCallback((colEl: HTMLElement, clientY: number) => {
    const rect = colEl.getBoundingClientRect()
    const raw = START_HOUR * 60 + (clientY - rect.top) / PX_PER_MIN
    const snapped = Math.round(raw / SNAP) * SNAP
    return Math.max(START_HOUR * 60, Math.min(END_HOUR * 60, snapped))
  }, [])

  const startDrag = (day: number) => (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const colEl = e.currentTarget
    const anchor = minuteFromY(colEl, e.clientY)
    setDrag({ day, anchor, cursor: anchor })

    const move = (ev: MouseEvent) => {
      setDrag({ day, anchor, cursor: minuteFromY(colEl, ev.clientY) })
    }
    const up = (ev: MouseEvent) => {
      document.removeEventListener('mousemove', move)
      document.removeEventListener('mouseup', up)
      setDrag(null)
      const cursor = minuteFromY(colEl, ev.clientY)
      const lo = Math.min(anchor, cursor)
      const hi = Math.max(anchor, cursor)
      const end = hi - lo >= SNAP ? hi : Math.min(END_HOUR * 60, lo + 60) // plain click -> 1h draft
      const rect = colEl.getBoundingClientRect()
      onCreateRange(day, lo, end, {
        left: rect.left,
        right: rect.right,
        top: rect.top + (lo - START_HOUR * 60) * PX_PER_MIN,
        bottom: rect.top + (end - START_HOUR * 60) * PX_PER_MIN,
      })
    }
    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', up)
  }

  const dayLogged = (day: number) =>
    entries
      .filter(e => e.day === day)
      .reduce((acc, e) => acc + ((e.running ? Math.max(nowMin, e.start + 1) : e.end) - e.start), 0)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Day headers */}
      <div className="flex border-b border-line pr-2">
        <div className="w-16 shrink-0" />
        {[0, 1, 2, 3, 4].map(day => {
          const date = dateForDay(weekStart, day)
          const logged = dayLogged(day)
          const isToday = day === todayIdx
          return (
            <div key={day} className="flex flex-1 items-baseline gap-2 border-l border-line px-3 py-2.5">
              <span className={`text-xl font-semibold ${isToday ? 'text-accent' : 'text-zinc-300'}`}>
                {date.getDate()}
              </span>
              <div className="leading-tight">
                <span className={`block text-sm font-semibold ${isToday ? 'text-accent' : ''}`}>
                  {date.toLocaleDateString('en-US', { weekday: 'short' })}
                </span>
                <span className="block text-[11px] text-zinc-500">
                  {logged > 0 ? fmtDur(logged) : '—'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Scrollable grid body */}
      <div ref={bodyRef} className="flex-1 overflow-y-auto">
        <div className="flex" style={{ height: gridMinutes * PX_PER_MIN }}>
          {/* Hour gutter */}
          <div className="relative w-16 shrink-0">
            {hours.map((hh, i) => (
              <span
                key={hh}
                className="absolute right-2 -translate-y-1/2 text-[11px] text-zinc-500"
                style={{ top: i * ROW_H }}
              >
                {i === 0 ? '' : `${((hh + 11) % 12) + 1}:00 ${hh < 12 ? 'AM' : 'PM'}`}
              </span>
            ))}
          </div>

          {/* Day columns */}
          {[0, 1, 2, 3, 4].map(day => (
            <div
              key={day}
              onMouseDown={startDrag(day)}
              className="relative flex-1 cursor-crosshair border-l border-line"
            >
              {hours.map((hh, i) => i > 0 && (
                <div key={hh} className="absolute left-0 right-0 border-t border-line/60" style={{ top: i * ROW_H }} />
              ))}

              {/* Now line on today's column */}
              {day === todayIdx && nowMin >= START_HOUR * 60 && nowMin <= END_HOUR * 60 && (
                <div
                  className="pointer-events-none absolute left-0 right-0 z-20 border-t-2 border-accent/80"
                  style={{ top: (nowMin - START_HOUR * 60) * PX_PER_MIN }}
                >
                  <span className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-accent" />
                </div>
              )}

              {/* Drag ghost */}
              {drag && drag.day === day && Math.abs(drag.cursor - drag.anchor) >= SNAP && (
                <div
                  className="pointer-events-none absolute left-0.5 right-1 z-10 rounded-lg border-2 border-dashed border-accent/70 bg-accent/10 px-2 py-1 text-[11px] font-medium text-accent"
                  style={{
                    top: (Math.min(drag.anchor, drag.cursor) - START_HOUR * 60) * PX_PER_MIN,
                    height: Math.abs(drag.cursor - drag.anchor) * PX_PER_MIN,
                  }}
                >
                  {fmtDur(Math.abs(drag.cursor - drag.anchor))}
                </div>
              )}

              {entries.filter(e => e.day === day).map(entry => {
                const end = entry.running ? Math.max(nowMin, entry.start + 20) : entry.end
                const top = (entry.start - START_HOUR * 60) * PX_PER_MIN
                const height = Math.max(22, (end - entry.start) * PX_PER_MIN - 2)
                const project = projects.find(p => p.id === entry.projectId) ?? null
                return (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    project={project}
                    client={clients.find(c => c.id === project?.clientId) ?? null}
                    task={tasks.find(t => t.id === entry.taskId) ?? null}
                    top={top}
                    height={height}
                    nowMin={nowMin}
                    onEdit={rect => onEdit(entry, rect)}
                    onToggleSubtask={id => entry.taskId && onToggleSubtask(entry.taskId, id)}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
