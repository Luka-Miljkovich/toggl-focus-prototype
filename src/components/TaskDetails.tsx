import { useEffect, useState } from 'react'
import {
  ArrowRight, Calendar, CheckCircle2, ChevronDown, CircleCheck, Circle, Clock,
  DollarSign, Folder, Info, Lock, MoreVertical, Paperclip, Pencil, Play, Plus,
  SignalHigh, StickyNote, Star, Tag, Trash2, User, X,
} from 'lucide-react'
import type { Client, Entry, Project, TaskDef } from '../types'
import { fmtDur } from '../time'

interface Props {
  task: TaskDef
  project: Project | null
  client: Client | null
  entries: Entry[]
  nowMin: number
  onClose: () => void
  onUpdateTask: (id: string, patch: Partial<TaskDef>) => void
  onToggleSubtask: (taskId: string, subtaskId: string) => void
  onAddSubtask: (taskId: string, name: string) => void
  onRenameSubtask: (taskId: string, subtaskId: string, name: string) => void
  onDeleteSubtask: (taskId: string, subtaskId: string) => void
  onStartTimer: (task: TaskDef) => void
}

const DOT_COLORS: Record<string, string> = {
  pink: '#db7099',
  green: '#b6d372',
  amber: '#f3b255',
}

function Row({ icon, label, extra, children }: {
  icon: React.ReactNode
  label: string
  extra?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="text-zinc-500">{icon}</span>
      <span className="flex w-28 shrink-0 items-center gap-1.5 text-sm text-zinc-400">
        {label}
        {extra}
      </span>
      <div className="flex min-w-0 flex-1 items-center text-sm">
        {children ?? <span className="text-zinc-600">Empty</span>}
      </div>
    </div>
  )
}

/** The full task-details slide-in, opened from the entry popup's ↗ button. */
export default function TaskDetails({
  task, project, client, entries, nowMin,
  onClose, onUpdateTask, onToggleSubtask, onAddSubtask, onRenameSubtask, onDeleteSubtask,
  onStartTimer,
}: Props) {
  const [newSubtask, setNewSubtask] = useState('')
  const [subtasksOpen, setSubtasksOpen] = useState(true)
  const [timeOpen, setTimeOpen] = useState(true)
  const [editingSubtask, setEditingSubtask] = useState<string | null>(null)
  const [editText, setEditText] = useState('')

  const commitSubtaskEdit = () => {
    if (editingSubtask && editText.trim()) {
      onRenameSubtask(task.id, editingSubtask, editText.trim())
    }
    setEditingSubtask(null)
  }

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])

  const taskEntries = entries.filter(e => e.taskId === task.id)
  const logged = taskEntries.reduce(
    (acc, e) => acc + ((e.running ? Math.max(nowMin, e.start + 1) : e.end) - e.start), 0)
  const subtasks = task.subtasks ?? []
  const dot = DOT_COLORS[project?.color ?? 'pink']

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-[500px] flex-col border-l border-line bg-panel shadow-2xl shadow-black/60">
        {/* Header: project identity + lock / menu / close */}
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-4 rounded-full" style={{ background: dot }} />
            <span className="text-[15px] font-semibold">{project?.name ?? 'No project'}</span>
          </div>
          <div className="flex items-center gap-0.5">
            <button className="rounded-lg p-2 text-zinc-400 hover:bg-raised hover:text-white" title="Visibility (not part of this prototype)">
              <Lock size={15} />
            </button>
            <button className="rounded-lg p-2 text-zinc-400 hover:bg-raised hover:text-white" title="More (not part of this prototype)">
              <MoreVertical size={16} />
            </button>
            <button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-raised hover:text-white">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
          {/* Title + play */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <input
                value={task.name}
                onChange={e => onUpdateTask(task.id, { name: e.target.value })}
                placeholder="Task name"
                className="w-full bg-transparent text-[26px] font-semibold outline-none placeholder:text-zinc-500"
              />
              <textarea
                value={task.description ?? ''}
                onChange={e => onUpdateTask(task.id, { description: e.target.value })}
                placeholder="Add task description"
                rows={2}
                className="mt-1 w-full resize-none bg-transparent text-[15px] text-zinc-300 outline-none placeholder:text-zinc-500"
              />
            </div>
            <button
              onClick={() => onStartTimer(task)}
              className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-[#2a1030] hover:brightness-110"
              title="Start a timer for this task"
            >
              <Play size={18} fill="currentColor" className="ml-0.5" />
            </button>
          </div>

          {/* Property rows */}
          <div className="mt-4">
            <Row icon={<Folder size={16} />} label="Project">
              <span className="flex items-center gap-1.5 font-medium">
                <Lock size={12} className="text-work" />
                {project?.name ?? '—'}
                {client && <span className="text-zinc-400"> · {client.name}</span>}
              </span>
            </Row>
            <Row icon={<Calendar size={16} />} label="Dates" />
            <Row icon={<Clock size={16} />} label="Estimate">
              <span className="font-medium">0h</span>
              <button className="ml-6 flex items-center gap-1 text-zinc-400 hover:text-zinc-200">
                total <ChevronDown size={13} />
              </button>
            </Row>
            <Row icon={<SignalHigh size={16} />} label="Priority" />
            <Row icon={<Tag size={16} />} label="Tags" />
            <Row icon={<User size={16} />} label="Assignee">
              <span className="flex items-center gap-2 font-medium">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-raised text-[9px] font-bold text-zinc-300">LU</span>
                Lukambusinessmail
              </span>
              <button className="ml-auto rounded-lg p-1 text-zinc-500 hover:bg-raised hover:text-white" title="Add assignee (not part of this prototype)">
                <Plus size={15} />
              </button>
            </Row>
            <Row icon={<CheckCircle2 size={16} />} label="Status">
              <span className="flex items-center gap-2 font-medium">
                <span className="flex h-4 w-4 items-center justify-center rounded-[4px] border border-zinc-500 bg-white/90" />
                Todo
              </span>
            </Row>
            <Row
              icon={<DollarSign size={16} />}
              label="Billable"
              extra={<>
                <Info size={12} className="text-zinc-600" />
                <Star size={12} className="text-zinc-600" />
              </>}
            >
              <button
                onClick={() => onUpdateTask(task.id, { billable: !task.billable })}
                className={`relative h-5 w-9 rounded-full transition-colors ${task.billable ? 'bg-accent' : 'bg-raised'}`}
                title={task.billable ? 'Billable' : 'Non-billable'}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${task.billable ? 'left-[18px]' : 'left-0.5'}`}
                />
              </button>
            </Row>
          </div>

          {/* Subtasks */}
          <div className="mt-4 border-t border-line pt-4">
            <button
              onClick={() => setSubtasksOpen(o => !o)}
              className="flex items-center gap-2 text-[15px] font-semibold"
            >
              <ChevronDown size={16} className={`text-zinc-400 transition-transform ${subtasksOpen ? '' : '-rotate-90'}`} />
              Subtasks
              {subtasks.length > 0 && (
                <span className="rounded bg-raised px-1.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                  {subtasks.filter(s => s.done).length}/{subtasks.length}
                </span>
              )}
            </button>
            {subtasksOpen && (
              <div className="mt-2">
                {subtasks.map(s => (
                  <div
                    key={s.id}
                    className="group/st flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-sm hover:bg-raised"
                  >
                    <button onClick={() => onToggleSubtask(task.id, s.id)} className="shrink-0">
                      {s.done
                        ? <CircleCheck size={17} className="text-accent" />
                        : <Circle size={17} className="text-zinc-500" />}
                    </button>
                    {editingSubtask === s.id ? (
                      <input
                        autoFocus
                        value={editText}
                        onChange={e => setEditText(e.target.value)}
                        onKeyDown={e => {
                          e.stopPropagation()
                          if (e.key === 'Enter') commitSubtaskEdit()
                          if (e.key === 'Escape') setEditingSubtask(null)
                        }}
                        onBlur={commitSubtaskEdit}
                        className="w-full bg-transparent outline-none"
                      />
                    ) : (
                      <>
                        <button
                          onClick={() => onToggleSubtask(task.id, s.id)}
                          className={`min-w-0 flex-1 truncate text-left ${s.done ? 'text-zinc-500 line-through' : ''}`}
                        >
                          {s.name}
                        </button>
                        <span className="hidden shrink-0 items-center gap-0.5 group-hover/st:flex">
                          <button
                            onClick={() => { setEditingSubtask(s.id); setEditText(s.name) }}
                            className="rounded p-1 text-zinc-500 hover:bg-line/60 hover:text-white"
                            title="Edit subtask"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => onDeleteSubtask(task.id, s.id)}
                            className="rounded p-1 text-zinc-500 hover:bg-line/60 hover:text-[#e05252]"
                            title="Delete subtask"
                          >
                            <Trash2 size={13} />
                          </button>
                        </span>
                      </>
                    )}
                  </div>
                ))}
                <div className="flex items-center gap-2.5 px-1.5 py-1.5">
                  <Circle size={17} className="shrink-0 text-zinc-600" />
                  <input
                    value={newSubtask}
                    onChange={e => setNewSubtask(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && newSubtask.trim()) {
                        onAddSubtask(task.id, newSubtask.trim())
                        setNewSubtask('')
                      }
                    }}
                    placeholder="Break this task into smaller…"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-600"
                  />
                  <span className="shrink-0 whitespace-nowrap text-xs text-zinc-600">
                    ↵ to create, ⌘ + ↵ to open
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Time */}
          <div className="mt-4 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setTimeOpen(o => !o)}
                className="flex items-center gap-2 text-[15px] font-semibold"
              >
                <ChevronDown size={16} className={`text-zinc-400 transition-transform ${timeOpen ? '' : '-rotate-90'}`} />
                Time
              </button>
              <button className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200" title="View entries (not part of this prototype)">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-zinc-600 text-[11px] font-semibold">
                  {taskEntries.length}
                </span>
                View entries <ArrowRight size={14} />
              </button>
            </div>
            {timeOpen && (
              <div className="mt-3 grid grid-cols-3 divide-x divide-line rounded-xl border border-line">
                {[
                  { label: 'Logged', value: logged > 0 ? fmtDur(logged) : '—' },
                  { label: 'Planned', value: '—' },
                  { label: 'Estimate', value: '—' },
                ].map(cell => (
                  <div key={cell.label} className="px-4 py-3">
                    <span className="flex items-center gap-1.5 text-sm text-zinc-400">
                      {cell.label} <Info size={12} className="text-zinc-600" />
                    </span>
                    <span className="mt-1 block text-lg font-semibold">{cell.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t border-line px-5 py-4">
          <button className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-raised" title="Not part of this prototype">
            <Paperclip size={15} /> Add attachment
          </button>
          <button className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-raised" title="Not part of this prototype">
            <StickyNote size={15} /> Add notes
          </button>
        </div>
      </aside>
    </>
  )
}
