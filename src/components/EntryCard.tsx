import { useState } from 'react'
import { ChevronDown, ChevronUp, DollarSign, Square, SquareCheck, Timer } from 'lucide-react'
import type { Client, Entry, Project, TaskDef } from '../types'
import { fmtDur } from '../time'

interface Props {
  entry: Entry
  project: Project | null
  client: Client | null
  task: TaskDef | null
  top: number
  height: number
  nowMin: number
  onEdit: (anchor: DOMRect) => void
  onToggleSubtask: (subtaskId: string) => void
}

const COLOR_STYLES: Record<string, string> = {
  pink: 'bg-work border-workborder',
  green: 'bg-personal border-personalborder',
  amber: 'bg-flag border-flagborder',
}

/**
 * Calendar entry card. Structure: task name headline, project · client under
 * it, description filling the rest, duration always pinned bottom-right.
 * Fix #3: the task's subtask progress is a chip on the card and the card
 * expands in place to check items off — no drilling into panels.
 */
export default function EntryCard({
  entry, project, client, task, top, height, nowMin, onEdit, onToggleSubtask,
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const color = COLOR_STYLES[project?.color ?? 'pink']
  const subtasks = task?.subtasks ?? []
  const doneCount = subtasks.filter(s => s.done).length
  const duration = (entry.running ? Math.max(nowMin, entry.start + 1) : entry.end) - entry.start
  const compact = height < 46

  const title = task?.name || entry.description || 'Time entry'
  const description = task ? entry.description : ''

  return (
    <div
      onMouseDown={e => e.stopPropagation()}
      onClick={e => { e.stopPropagation(); onEdit(e.currentTarget.getBoundingClientRect()) }}
      className={`group absolute left-0.5 right-1 flex cursor-pointer flex-col overflow-hidden rounded-lg border ${color} px-2 py-1 text-[#26121c] shadow-sm ${expanded ? 'z-30 overflow-visible shadow-xl shadow-black/50' : ''}`}
      style={{ top, height: expanded ? 'auto' : height, minHeight: expanded ? height : undefined }}
    >
      {/* Headline: structured task name (fix #5) */}
      <div className="flex items-start justify-between gap-1">
        <p className={`truncate font-bold leading-snug ${compact ? 'text-[11px]' : 'text-[12.5px]'}`}>
          {title}
        </p>
        {entry.running && (
          <span className="pulse-dot mt-1 h-2 w-2 shrink-0 rounded-full bg-[#8c2f5a]" title="In progress" />
        )}
        {compact && (
          <span className="ml-auto flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[#26121c]/80">
            <Timer size={10} />
            {fmtDur(duration)}
            {entry.billable && <span title="Billable"><DollarSign size={10} strokeWidth={2.5} /></span>}
          </span>
        )}
      </div>

      {!compact && (
        <>
          <p className="truncate text-[11px] font-medium text-[#26121c]/70">
            {project?.name}
            {client ? ` · ${client.name}` : ''}
          </p>
          {description && (
            <p className="mt-0.5 min-h-0 flex-1 overflow-hidden text-[11px] leading-snug text-[#26121c]/80">
              {description}
            </p>
          )}

          {expanded && subtasks.length > 0 && (
            <div className="mb-1 mt-1 rounded-md bg-[#26121c]/10 p-1">
              {subtasks.map(s => (
                <button
                  key={s.id}
                  onClick={e => { e.stopPropagation(); onToggleSubtask(s.id) }}
                  className="flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left text-[11px] font-medium hover:bg-[#26121c]/10"
                >
                  {s.done
                    ? <SquareCheck size={13} className="shrink-0" />
                    : <Square size={13} className="shrink-0 opacity-60" />}
                  <span className={s.done ? 'line-through opacity-60' : ''}>{s.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Bottom row: subtask chip left, duration always bottom-right */}
          <div className="mt-auto flex items-end justify-between gap-1 pt-0.5">
            {subtasks.length > 0 ? (
              <button
                onClick={e => { e.stopPropagation(); setExpanded(x => !x) }}
                className="flex items-center gap-1 rounded bg-[#26121c]/15 px-1.5 py-0.5 text-[11px] font-semibold hover:bg-[#26121c]/25"
                title={expanded ? 'Collapse subtasks' : 'Expand subtasks'}
              >
                <SquareCheck size={11} />
                {doneCount}/{subtasks.length}
                {expanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              </button>
            ) : <span />}
            <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#26121c]/80">
              <Timer size={11} />
              {entry.running ? `${fmtDur(duration)} · running` : fmtDur(duration)}
              {entry.billable && <span title="Billable"><DollarSign size={11} strokeWidth={2.5} /></span>}
            </span>
          </div>
        </>
      )}
    </div>
  )
}
