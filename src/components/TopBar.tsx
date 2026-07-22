import { useMemo, useState } from 'react'
import {
  AtSign, Check, ChevronLeft, ChevronRight, DollarSign, Folder, Hash, List,
  Play, Plus, Square,
} from 'lucide-react'
import type { Client, Entry, Project, TaskDef } from '../types'
import { fmtElapsed } from '../time'
import TimeInput from './TimeInput'
import { ProjectPicker, TaskPicker } from './Pickers'
import { presetTags } from '../data'

export interface StartExtras {
  projectId: string | null
  taskId: string | null
  tags: string[]
  billable: boolean
}

const EMPTY_EXTRAS: StartExtras = { projectId: null, taskId: null, tags: [], billable: false }

interface Props {
  runningEntry: Entry | null
  runningSince: Date | null
  now: Date
  clients: Client[]
  projects: Project[]
  tasks: TaskDef[]
  onStart: (description: string, extras: StartExtras) => void
  onStop: () => void
  onOpenRunning: () => void
  onEditRunningStart: (min: number) => void
  onUpdateRunning: (patch: Partial<Entry>) => void
  onCreateProject: (name: string) => Project
  onCreateTask: (projectId: string, name: string) => TaskDef
}

/**
 * Timer bar. The Task / Project / Tags / $ chips are live: before pressing
 * play they stage what the new entry will be logged against; while a timer is
 * running they edit the running entry directly.
 */
export default function TopBar({
  runningEntry, runningSince, now, clients, projects, tasks,
  onStart, onStop, onOpenRunning, onEditRunningStart, onUpdateRunning,
  onCreateProject, onCreateTask,
}: Props) {
  const [text, setText] = useState('')
  const [picker, setPicker] = useState<'project' | 'task' | 'tags' | null>(null)
  const [projectFirstHint, setProjectFirstHint] = useState(false)
  const [pending, setPending] = useState<StartExtras>(EMPTY_EXTRAS)

  const cur: StartExtras = runningEntry
    ? {
        projectId: runningEntry.projectId, taskId: runningEntry.taskId,
        tags: runningEntry.tags, billable: runningEntry.billable,
      }
    : pending

  const apply = (patch: Partial<StartExtras>) => {
    if (runningEntry) onUpdateRunning(patch)
    else setPending(p => ({ ...p, ...patch }))
  }

  const project = projects.find(p => p.id === cur.projectId) ?? null
  const task = tasks.find(t => t.id === cur.taskId) ?? null
  const projectTasks = useMemo(
    () => tasks.filter(t => t.projectId === cur.projectId),
    [tasks, cur.projectId],
  )

  const selectProject = (id: string) => {
    const keepTask = tasks.some(t => t.id === cur.taskId && t.projectId === id)
    apply({ projectId: id, taskId: keepTask ? cur.taskId : null })
    setProjectFirstHint(false)
    setPicker('task')
  }

  const openTaskPicker = () => {
    if (!cur.projectId) {
      setProjectFirstHint(true)
      setPicker('project')
    } else {
      setPicker('task')
    }
  }

  const start = () => {
    onStart(text.trim(), pending)
    setText('')
    setPending(EMPTY_EXTRAS)
    setPicker(null)
  }

  const elapsed = runningEntry && runningSince ? now.getTime() - runningSince.getTime() : 0

  const chipOn = 'flex items-center gap-1.5 rounded-lg border border-line bg-raised px-3 py-1.5 text-sm font-medium text-white hover:border-zinc-500'
  const chipOff = 'flex items-center gap-1.5 rounded-lg border border-dashed border-zinc-600 px-3 py-1.5 text-sm text-zinc-400 hover:border-zinc-400'

  return (
    <div className="border-b border-line bg-panel2">
      <div className="flex items-center gap-3 px-5 py-3">
        <input
          value={runningEntry ? runningEntry.description || 'Working…' : text}
          onChange={e => setText(e.target.value)}
          readOnly={!!runningEntry}
          onClick={() => runningEntry && onOpenRunning()}
          onKeyDown={e => { if (e.key === 'Enter' && !runningEntry) start() }}
          placeholder="What are you working on?"
          className="min-w-0 flex-1 bg-transparent text-xl font-medium outline-none placeholder:text-zinc-500"
        />

        <div className="hidden items-center gap-2 sm:flex">
          <div className="relative">
            <button
              onClick={() => (picker === 'task' ? setPicker(null) : openTaskPicker())}
              className={task ? chipOn : chipOff}
            >
              {task ? <List size={14} /> : <AtSign size={14} />}
              {task ? task.name : 'Task'}
            </button>
            {picker === 'task' && project && (
              <TaskPicker
                align="right"
                project={project}
                tasks={projectTasks}
                onSelect={id => { apply({ taskId: id }); setPicker(null) }}
                onCreate={name => {
                  const t = onCreateTask(project.id, name)
                  apply({ taskId: t.id })
                  setPicker(null)
                }}
                onClose={() => setPicker(null)}
              />
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setPicker(picker === 'project' ? null : 'project')}
              className={project ? chipOn : chipOff}
            >
              {project
                ? <Folder size={14} className={
                    project.color === 'green' ? 'text-personal' : project.color === 'amber' ? 'text-flag' : 'text-work'
                  } />
                : <Plus size={14} />}
              {project ? (
                <span>
                  {project.name}
                  {project.clientId && (
                    <span className="font-normal text-zinc-400"> · {clients.find(c => c.id === project.clientId)?.name}</span>
                  )}
                </span>
              ) : 'Project'}
            </button>
            {picker === 'project' && (
              <ProjectPicker
                align="right"
                clients={clients}
                projects={projects}
                hint={projectFirstHint ? 'Pick a project first — the task list filters to it.' : undefined}
                onSelect={selectProject}
                onCreate={name => selectProject(onCreateProject(name).id)}
                onClose={() => { setPicker(null); setProjectFirstHint(false) }}
              />
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setPicker(picker === 'tags' ? null : 'tags')}
              className={cur.tags.length ? chipOn : chipOff}
            >
              <Hash size={14} />
              {cur.tags.length ? cur.tags.join(', ') : 'Tags'}
            </button>
            {picker === 'tags' && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-line bg-panel2 p-1.5 shadow-2xl shadow-black/60">
                {presetTags.map(t => {
                  const on = cur.tags.includes(t)
                  return (
                    <button
                      key={t}
                      onClick={() => apply({ tags: on ? cur.tags.filter(x => x !== t) : [...cur.tags, t] })}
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

          <button
            onClick={() => apply({ billable: !cur.billable })}
            className={`rounded-lg p-1.5 ${
              cur.billable
                ? 'bg-accentdark text-accent'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title={cur.billable ? 'Billable' : 'Non-billable'}
          >
            <DollarSign size={16} />
          </button>
        </div>

        {runningEntry && (
          <div className="flex items-center gap-1.5" title="Started at — edit to fix the start; the counter follows">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Started</span>
            <TimeInput value={runningEntry.start} onChange={onEditRunningStart} />
          </div>
        )}
        <span className="w-24 text-right text-xl font-semibold tabular-nums">
          {fmtElapsed(elapsed)}
        </span>
        {runningEntry ? (
          <button
            onClick={onStop}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e05252] text-white hover:brightness-110"
            title="Stop timer"
          >
            <Square size={16} fill="currentColor" />
          </button>
        ) : (
          <button
            onClick={start}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-[#2a1030] hover:brightness-110"
            title="Start timer"
          >
            <Play size={18} fill="currentColor" className="ml-0.5" />
          </button>
        )}
      </div>
    </div>
  )
}

export function WeekStrip({ weekStart, totalLogged }: { weekStart: Date; totalLogged: string }) {
  const weekNo = getWeekNumber(weekStart)
  return (
    <div className="flex items-center gap-3 border-b border-line px-5 py-2.5">
      <div className="flex items-center gap-1 rounded-full border border-line px-1.5 py-1">
        <button className="rounded-full p-1 text-zinc-400 hover:bg-raised"><ChevronLeft size={15} /></button>
        <span className="whitespace-nowrap px-2 text-sm font-medium">This week · W{weekNo}</span>
        <button className="rounded-full p-1 text-zinc-400 hover:bg-raised"><ChevronRight size={15} /></button>
      </div>
      <button className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-raised">Today</button>
      <div className="ml-auto flex items-center gap-3 text-sm text-zinc-400">
        <span className="text-xs uppercase tracking-wide text-zinc-500">Logged</span>
        <div className="h-2 w-40 overflow-hidden rounded-full bg-raised">
          <div className="h-full w-3/4 rounded-full bg-work" />
        </div>
        <span className="whitespace-nowrap font-semibold text-white">{totalLogged}</span>
      </div>
    </div>
  )
}

function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}
