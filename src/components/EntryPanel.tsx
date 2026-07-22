import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Check, ChevronDown, CornerDownLeft, DollarSign, ExternalLink, Folder, List,
  MoreVertical, Pencil, Play, Plus, Square, SquareCheck, Tag, Trash2, X,
} from 'lucide-react'
import type { Client, Entry, Project, TaskDef } from '../types'
import { dateForDay, fmtDur } from '../time'
import TimeInput from './TimeInput'
import { ProjectPicker, TaskPicker } from './Pickers'
import { presetTags } from '../data'

export interface AnchorRect {
  left: number
  right: number
  top: number
  bottom: number
}

interface Props {
  draft: Entry
  isNew: boolean
  anchor?: AnchorRect
  clients: Client[]
  projects: Project[]
  tasks: TaskDef[]
  weekStart: Date
  nowMin: number
  onSave: (e: Entry) => void
  onDelete: (id: string) => void
  onContinue: (e: Entry) => void
  onOpenDetails: (e: Entry) => void
  onClose: () => void
  onCreateProject: (name: string) => Project
  onCreateTask: (projectId: string, name: string) => TaskDef
  onToggleTaskSubtask: (taskId: string, subtaskId: string) => void
  onAddTaskSubtask: (taskId: string, name: string) => void
  onRenameSubtask: (taskId: string, subtaskId: string, name: string) => void
  onDeleteSubtask: (taskId: string, subtaskId: string) => void
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

/**
 * The redesigned log-time popup: one compact surface, anchored next to the
 * clicked card, used for both creating and editing (the real product ships two
 * inconsistent surfaces). Layout per wireframe: Task name pill leads (fix #5),
 * Project beside it (project still gates the task list, fix #4), description
 * demoted to a secondary box, dark time strip with masked inputs (fix #1) and
 * an always-editable start — including while running (fix #2).
 */
export default function EntryPanel({
  draft: initial, isNew, anchor, clients, projects, tasks, weekStart, nowMin,
  onSave, onDelete, onContinue, onOpenDetails, onClose, onCreateProject, onCreateTask,
  onToggleTaskSubtask, onAddTaskSubtask, onRenameSubtask, onDeleteSubtask,
}: Props) {
  const [draft, setDraft] = useState<Entry>(initial)
  const [picker, setPicker] = useState<'project' | 'task' | 'tags' | 'menu' | null>(null)
  const [projectFirstHint, setProjectFirstHint] = useState(false)
  const [newSubtask, setNewSubtask] = useState('')
  const [editingSubtask, setEditingSubtask] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const popupRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)

  const patch = (p: Partial<Entry>) => setDraft(d => ({ ...d, ...p }))

  const project = projects.find(p => p.id === draft.projectId) ?? null
  const task = tasks.find(t => t.id === draft.taskId) ?? null
  const projectTasks = useMemo(
    () => tasks.filter(t => t.projectId === draft.projectId),
    [tasks, draft.projectId],
  )

  const effectiveEnd = draft.running ? Math.max(nowMin, draft.start + 1) : draft.end
  const duration = Math.max(0, effectiveEnd - draft.start)

  // Place next to the anchor card: right of it if there's room, else left,
  // clamped into the viewport. No anchor (top-bar timer) -> centered.
  useLayoutEffect(() => {
    const el = popupRef.current
    if (!el) return
    const w = el.offsetWidth
    const h = el.offsetHeight
    const vw = window.innerWidth
    const vh = window.innerHeight
    let left: number
    let top: number
    if (anchor) {
      left = anchor.right + 12
      if (left + w > vw - 12) left = anchor.left - w - 12
      if (left < 12) left = Math.max(12, Math.min((vw - w) / 2, vw - w - 12))
      top = Math.max(12, Math.min(anchor.top, vh - h - 12))
    } else {
      left = (vw - w) / 2
      top = Math.max(12, (vh - h) / 3)
    }
    setPos({ left, top })
  }, [anchor])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])

  const selectProject = (id: string) => {
    const keepTask = tasks.some(t => t.id === draft.taskId && t.projectId === id)
    patch({ projectId: id, taskId: keepTask ? draft.taskId : null })
    setProjectFirstHint(false)
    setPicker('task') // project chosen -> flow straight into the filtered task list
  }

  const openTaskPicker = () => {
    if (!draft.projectId) {
      // Fix #4: project comes first — steer to the project picker instead.
      setProjectFirstHint(true)
      setPicker('project')
    } else {
      setPicker('task')
    }
  }

  const setStart = (min: number) => {
    if (draft.running) {
      // Fix #2: a running entry's start is editable; just keep it before "now".
      patch({ start: Math.min(min, nowMin - 1) })
    } else {
      const dur = draft.end - draft.start
      patch({ start: min, end: Math.min(1439, min + Math.max(15, dur)) })
    }
  }

  const setEnd = (min: number) => {
    patch({ end: Math.max(min, draft.start + 15) })
  }

  const save = () => {
    const clean: Entry = draft.running ? { ...draft, end: effectiveEnd } : draft
    onSave(clean)
  }

  const handleRootKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return
    if (picker) return // Enter belongs to the open picker, not "save & close"
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'TEXTAREA') return
    e.preventDefault()
    save()
  }

  const commitSubtaskEdit = () => {
    if (task && editingSubtask && editText.trim()) {
      onRenameSubtask(task.id, editingSubtask, editText.trim())
    }
    setEditingSubtask(null)
  }

  const iconBtn = 'rounded-lg p-1.5 text-zinc-400 hover:bg-raised hover:text-white'

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        ref={popupRef}
        onKeyDown={handleRootKeyDown}
        className="fixed z-50 flex max-h-[calc(100vh-24px)] w-[460px] flex-col overflow-hidden rounded-2xl border border-line bg-panel2 shadow-2xl shadow-black/70"
        style={{ left: pos?.left ?? -9999, top: pos?.top ?? 0 }}
      >
        {/* Header: LOGGED / LOG TIME + play · open · menu · close */}
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              {isNew ? 'Log time' : 'Logged'}
            </span>
            {draft.running && (
              <span className="flex items-center gap-1.5 rounded-full bg-accentdark px-2 py-0.5 text-[11px] font-medium text-accent">
                <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent" /> In progress
              </span>
            )}
          </div>
          <div className="relative flex items-center gap-0.5">
            {draft.running ? (
              <button
                onClick={() => patch({ running: false, end: effectiveEnd })}
                className="mr-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#e05252] text-white hover:brightness-110"
                title={`Stop timer at ${fmtDur(duration)}`}
              >
                <Square size={12} fill="currentColor" />
              </button>
            ) : (
              <button
                onClick={() => onContinue(draft)}
                className="mr-1 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[#2a1030] hover:brightness-110"
                title="Continue this entry — starts a new timer now"
              >
                <Play size={13} fill="currentColor" className="ml-0.5" />
              </button>
            )}
            <button
              className={`${iconBtn} disabled:cursor-not-allowed disabled:opacity-40`}
              disabled={!draft.taskId}
              onClick={() => onOpenDetails(draft)}
              title={draft.taskId ? 'Open task details' : 'Pick a task to open its details'}
            >
              <ExternalLink size={16} />
            </button>
            <button
              className={iconBtn}
              onClick={() => setPicker(picker === 'menu' ? null : 'menu')}
              title="More"
            >
              <MoreVertical size={16} />
            </button>
            {picker === 'menu' && (
              <div className="absolute right-8 top-full z-50 mt-1 w-44 rounded-xl border border-line bg-panel2 p-1.5 shadow-2xl shadow-black/60">
                <button
                  onClick={() => onDelete(draft.id)}
                  disabled={isNew}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-[#e05252] hover:bg-raised disabled:opacity-40"
                >
                  <Trash2 size={14} /> Delete entry
                </button>
              </div>
            )}
            <button onClick={onClose} className={iconBtn}>
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-2">
          {/* Fix #5 + #4: structured Task/Project pills lead; both pickers
              anchor to this row so they stay inside the viewport. */}
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => (picker === 'task' ? setPicker(null) : openTaskPicker())}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
                  task
                    ? 'border-line bg-raised text-white hover:border-zinc-500'
                    : 'border-dashed border-zinc-600 text-zinc-400 hover:border-accent hover:text-accent'
                }`}
              >
                <List size={15} />
                {task ? task.name : 'Task name'}
                <ChevronDown size={14} className="text-zinc-500" />
              </button>

              <button
                onClick={() => setPicker(picker === 'project' ? null : 'project')}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
                  project
                    ? 'border-line bg-raised text-white hover:border-zinc-500'
                    : 'border-dashed border-zinc-600 text-zinc-400 hover:border-accent hover:text-accent'
                }`}
              >
                <Folder size={15} className={
                  project
                    ? project.color === 'green' ? 'text-personal' : project.color === 'amber' ? 'text-flag' : 'text-work'
                    : undefined
                } />
                {project ? (
                  <span>
                    {project.name}
                    {project.clientId && (
                      <span className="font-normal text-zinc-400"> · {clients.find(c => c.id === project.clientId)?.name}</span>
                    )}
                  </span>
                ) : 'Project'}
                <ChevronDown size={14} className="text-zinc-500" />
              </button>

              <button
                onClick={() => patch({ billable: !draft.billable })}
                className={`flex items-center justify-center rounded-lg border p-2.5 ${
                  draft.billable
                    ? 'border-accentdeep bg-accentdark text-accent'
                    : 'border-dashed border-zinc-600 text-zinc-400 hover:border-zinc-400'
                }`}
                title={draft.billable ? 'Billable' : 'Non-billable'}
              >
                <DollarSign size={15} />
              </button>

              <button
                onClick={() => setPicker(picker === 'tags' ? null : 'tags')}
                className={`flex items-center gap-1.5 rounded-lg border p-2.5 ${
                  draft.tags.length
                    ? 'border-line bg-raised text-white'
                    : 'border-dashed border-zinc-600 text-zinc-400 hover:border-zinc-400'
                }`}
                title={draft.tags.length ? draft.tags.join(', ') : 'Tags'}
              >
                <Tag size={15} />
                {draft.tags.length > 0 && <span className="text-xs font-semibold">{draft.tags.length}</span>}
              </button>
            </div>

            {picker === 'project' && (
              <ProjectPicker
                clients={clients}
                projects={projects}
                hint={projectFirstHint ? 'Pick a project first — the task list filters to it.' : undefined}
                onSelect={selectProject}
                onCreate={name => selectProject(onCreateProject(name).id)}
                onClose={() => { setPicker(null); setProjectFirstHint(false) }}
              />
            )}
            {picker === 'task' && project && (
              <TaskPicker
                project={project}
                tasks={projectTasks}
                onSelect={id => { patch({ taskId: id }); setPicker(null) }}
                onCreate={name => {
                  const t = onCreateTask(project.id, name)
                  patch({ taskId: t.id })
                  setPicker(null)
                }}
                onClose={() => setPicker(null)}
              />
            )}
            {picker === 'tags' && (
              <div className="absolute left-0 top-full z-50 mt-2 w-52 rounded-xl border border-line bg-panel2 p-1.5 shadow-2xl shadow-black/60">
                {presetTags.map(t => {
                  const on = draft.tags.includes(t)
                  return (
                    <button
                      key={t}
                      onClick={() => patch({ tags: on ? draft.tags.filter(x => x !== t) : [...draft.tags, t] })}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-raised"
                    >
                      <span>{t}</span>
                      {on && <Check size={14} className="text-accent" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Fix #5: description demoted to a clearly secondary, full-width box. */}
          <textarea
            value={draft.description}
            onChange={e => patch({ description: e.target.value })}
            placeholder="Add description"
            rows={3}
            className="mt-3 w-full resize-none rounded-xl border border-line bg-base px-3.5 py-3 text-[15px] text-zinc-200 outline-none placeholder:text-zinc-500 focus:border-accent"
          />

          {/* Subtasks live on the task (fix #3 lives mainly on the card). */}
          {task && (
            <div className="mt-2">
              {(task.subtasks?.length ?? 0) > 0 && (
                <span className="mb-1 flex items-center gap-2 text-xs font-medium text-zinc-500">
                  Subtasks
                  <span className="rounded bg-raised px-1.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                    {task.subtasks!.filter(s => s.done).length}/{task.subtasks!.length}
                  </span>
                </span>
              )}
              {(task.subtasks ?? []).map(s => (
                <div
                  key={s.id}
                  className="group/st flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-sm hover:bg-raised"
                >
                  <button onClick={() => onToggleTaskSubtask(task.id, s.id)} className="shrink-0">
                    {s.done
                      ? <SquareCheck size={16} className="text-accent" />
                      : <Square size={16} className="text-zinc-500" />}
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
                        onClick={() => onToggleTaskSubtask(task.id, s.id)}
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
                          <Pencil size={12} />
                        </button>
                        <button
                          onClick={() => onDeleteSubtask(task.id, s.id)}
                          className="rounded p-1 text-zinc-500 hover:bg-line/60 hover:text-[#e05252]"
                          title="Delete subtask"
                        >
                          <Trash2 size={12} />
                        </button>
                      </span>
                    </>
                  )}
                </div>
              ))}
              <div className="flex items-center gap-2 px-1.5">
                <Plus size={14} className="text-zinc-600" />
                <input
                  value={newSubtask}
                  onChange={e => setNewSubtask(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.stopPropagation()
                      e.preventDefault()
                      if (newSubtask.trim()) {
                        onAddTaskSubtask(task.id, newSubtask.trim())
                        setNewSubtask('')
                      }
                    }
                  }}
                  placeholder="Add subtask"
                  className="w-full bg-transparent py-1 text-sm outline-none placeholder:text-zinc-600"
                />
              </div>
            </div>
          )}
        </div>

        {/* Time strip + save, per wireframe. Masked inputs (fix #1);
            start stays editable while running (fix #2). */}
        <div className="border-t border-line bg-base/60 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                value={draft.day}
                onChange={e => patch({ day: Number(e.target.value) })}
                className="appearance-none rounded-lg bg-raised py-2 pl-3 pr-7 text-sm font-medium outline-none hover:bg-line/60"
              >
                {DAY_LABELS.map((d, i) => {
                  const date = dateForDay(weekStart, i)
                  return (
                    <option key={d} value={i}>
                      {d}, {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </option>
                  )
                })}
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500" />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-raised px-1.5 py-0.5">
              <TimeInput value={draft.start} onChange={setStart} bare />
              <span className="text-zinc-500">→</span>
              {draft.running ? (
                <span className="flex items-center gap-1.5 px-2 py-1.5 text-sm text-zinc-400">
                  <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent" /> now
                </span>
              ) : (
                <TimeInput value={draft.end} onChange={setEnd} bare />
              )}
            </div>

            <span className="flex items-center gap-1.5 rounded-lg bg-raised px-2.5 py-2 text-sm font-semibold tabular-nums">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-400">
                <circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M9 2h6" />
              </svg>
              {fmtDur(duration)}
            </span>
          </div>

          {draft.running && (
            <p className="mt-2 text-xs text-zinc-500">
              Timer is running — adjust the start time if you began earlier; the counter follows.
            </p>
          )}

          <div className="mt-3 flex justify-end">
            <button
              onClick={save}
              className="flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-[#2a1030] hover:brightness-110"
            >
              {isNew ? `Log time · ${fmtDur(duration)}` : 'Save'}
              <CornerDownLeft size={14} className="opacity-70" />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
