import { useEffect, useMemo, useState } from 'react'
import type { Entry, Project, TaskDef } from './types'
import { clients, seedEntries, seedProjects, seedTasks, todayIdx, weekStart } from './data'
import { dateForDayMin, demoNow, fmtDur } from './time'
import Sidebar from './components/Sidebar'
import TopBar, { WeekStrip, type StartExtras } from './components/TopBar'
import CalendarGrid from './components/CalendarGrid'
import EntryPanel, { type AnchorRect } from './components/EntryPanel'
import TaskDetails from './components/TaskDetails'

interface PanelState {
  draft: Entry
  isNew: boolean
  anchor?: AnchorRect
}

let uid = 0
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${uid++}`

export default function App() {
  const [entries, setEntries] = useState<Entry[]>(seedEntries)
  const [projects, setProjects] = useState<Project[]>(seedProjects)
  const [tasks, setTasks] = useState<TaskDef[]>(seedTasks)
  const [panel, setPanel] = useState<PanelState | null>(null)
  const [detailsTaskId, setDetailsTaskId] = useState<string | null>(null)
  const [now, setNow] = useState(() => demoNow())

  useEffect(() => {
    const t = setInterval(() => setNow(demoNow()), 1000)
    return () => clearInterval(t)
  }, [])

  const nowMin = now.getHours() * 60 + now.getMinutes()
  const runningEntry = entries.find(e => e.running) ?? null
  const detailsTask = detailsTaskId ? tasks.find(t => t.id === detailsTaskId) ?? null : null
  const runningSince = runningEntry
    ? dateForDayMin(weekStart, runningEntry.day, runningEntry.start)
    : null

  const totalLogged = useMemo(() => {
    const total = entries.reduce(
      (acc, e) => acc + ((e.running ? Math.max(nowMin, e.start) : e.end) - e.start), 0)
    return fmtDur(total)
  }, [entries, nowMin])

  const upsertEntry = (entry: Entry) => {
    setEntries(es => {
      const i = es.findIndex(e => e.id === entry.id)
      if (i === -1) return [...es, entry]
      const copy = [...es]
      copy[i] = entry
      return copy
    })
    setPanel(null)
  }

  const deleteEntry = (id: string) => {
    setEntries(es => es.filter(e => e.id !== id))
    setPanel(null)
  }

  const updateTask = (id: string, patch: Partial<TaskDef>) => {
    setTasks(ts => ts.map(t => t.id === id ? { ...t, ...patch } : t))
  }

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks(ts => ts.map(t => t.id !== taskId ? t : {
      ...t,
      subtasks: (t.subtasks ?? []).map(s => s.id === subtaskId ? { ...s, done: !s.done } : s),
    }))
  }

  const addSubtask = (taskId: string, name: string) => {
    setTasks(ts => ts.map(t => t.id !== taskId ? t : {
      ...t,
      subtasks: [...(t.subtasks ?? []), { id: nextId('st'), name, done: false }],
    }))
  }

  const renameSubtask = (taskId: string, subtaskId: string, name: string) => {
    setTasks(ts => ts.map(t => t.id !== taskId ? t : {
      ...t,
      subtasks: (t.subtasks ?? []).map(s => s.id === subtaskId ? { ...s, name } : s),
    }))
  }

  const deleteSubtask = (taskId: string, subtaskId: string) => {
    setTasks(ts => ts.map(t => t.id !== taskId ? t : {
      ...t,
      subtasks: (t.subtasks ?? []).filter(s => s.id !== subtaskId),
    }))
  }

  const openEdit = (entry: Entry, anchor?: AnchorRect) =>
    setPanel({ draft: { ...entry }, isNew: false, anchor })

  const openCreate = (day: number, start: number, end: number, anchor?: AnchorRect) => {
    setPanel({
      isNew: true,
      anchor,
      draft: {
        id: nextId('e'), description: '', projectId: null, taskId: null,
        tags: [], billable: false, day, start, end,
      },
    })
  }

  /** The popup's ↗ button: keep the edits, then slide in the task details. */
  const openDetails = (draft: Entry) => {
    upsertEntry(draft)
    setDetailsTaskId(draft.taskId)
  }

  /** Task-details play button: start a fresh timer logged against the task. */
  const startTimerForTask = (task: TaskDef) => {
    setEntries(es => {
      const stopped = es.map(e => e.running
        ? { ...e, running: false, end: Math.max(nowMin, e.start + 1) }
        : e)
      return [...stopped, {
        id: nextId('run'), description: '', projectId: task.projectId, taskId: task.id,
        tags: [], billable: !!task.billable, day: todayIdx,
        start: nowMin, end: nowMin + 1, running: true,
      }]
    })
  }

  /** Header play button on a logged entry: start a fresh timer for the same work. */
  const continueEntry = (src: Entry) => {
    setEntries(es => {
      const stopped = es.map(e => e.running
        ? { ...e, running: false, end: Math.max(nowMin, e.start + 1) }
        : e)
      return [...stopped, {
        id: nextId('run'), description: src.description, projectId: src.projectId,
        taskId: src.taskId, tags: [...src.tags], billable: src.billable,
        day: todayIdx, start: nowMin, end: nowMin + 1, running: true,
      }]
    })
    setPanel(null)
  }

  /** Top-bar "Started" editor (fix #2): move the running start; elapsed follows. */
  const editRunningStart = (min: number) => {
    setEntries(es => es.map(e => e.running
      ? { ...e, start: Math.max(0, Math.min(min, nowMin - 1)) }
      : e))
  }

  const startTimer = (description: string, extras?: StartExtras) => {
    if (entries.some(e => e.running)) return
    const entry: Entry = {
      id: nextId('run'), description,
      projectId: extras?.projectId ?? null, taskId: extras?.taskId ?? null,
      tags: extras?.tags ?? [], billable: extras?.billable ?? false,
      day: todayIdx, start: nowMin, end: nowMin + 1, running: true,
    }
    setEntries(es => [...es, entry])
  }

  const stopTimer = () => {
    setEntries(es => es.map(e => e.running
      ? { ...e, running: false, end: Math.max(nowMin, e.start + 1) }
      : e))
  }

  /** Top-bar chips while tracking: edit the running entry in place. */
  const updateRunning = (patch: Partial<Entry>) => {
    setEntries(es => es.map(e => e.running ? { ...e, ...patch } : e))
  }

  const createProject = (name: string): Project => {
    const p: Project = { id: nextId('p'), name, clientId: null, color: 'pink' }
    setProjects(ps => [...ps, p])
    return p
  }

  const createTask = (projectId: string, name: string): TaskDef => {
    const t: TaskDef = { id: nextId('tk'), projectId, name }
    setTasks(ts => [...ts, t])
    return t
  }

  return (
    <div className="flex h-full overflow-hidden bg-base text-white">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <TopBar
          runningEntry={runningEntry}
          runningSince={runningSince}
          now={now}
          clients={clients}
          projects={projects}
          tasks={tasks}
          onStart={startTimer}
          onStop={stopTimer}
          onOpenRunning={() => runningEntry && openEdit(runningEntry)}
          onEditRunningStart={editRunningStart}
          onUpdateRunning={updateRunning}
          onCreateProject={createProject}
          onCreateTask={createTask}
        />
        <WeekStrip weekStart={weekStart} totalLogged={totalLogged} />
        <CalendarGrid
          entries={entries}
          projects={projects}
          clients={clients}
          tasks={tasks}
          weekStart={weekStart}
          todayIdx={todayIdx}
          nowMin={nowMin}
          onEdit={openEdit}
          onCreateRange={openCreate}
          onToggleSubtask={toggleSubtask}
        />
      </main>
      {panel && (
        <EntryPanel
          key={panel.draft.id}
          draft={panel.draft}
          isNew={panel.isNew}
          anchor={panel.anchor}
          clients={clients}
          projects={projects}
          tasks={tasks}
          weekStart={weekStart}
          nowMin={nowMin}
          onSave={upsertEntry}
          onDelete={deleteEntry}
          onContinue={continueEntry}
          onOpenDetails={openDetails}
          onClose={() => setPanel(null)}
          onCreateProject={createProject}
          onCreateTask={createTask}
          onToggleTaskSubtask={toggleSubtask}
          onAddTaskSubtask={addSubtask}
          onRenameSubtask={renameSubtask}
          onDeleteSubtask={deleteSubtask}
        />
      )}
      {detailsTask && (
        <TaskDetails
          task={detailsTask}
          project={projects.find(p => p.id === detailsTask.projectId) ?? null}
          client={clients.find(c => c.id === projects.find(p => p.id === detailsTask.projectId)?.clientId) ?? null}
          entries={entries}
          nowMin={nowMin}
          onClose={() => setDetailsTaskId(null)}
          onUpdateTask={updateTask}
          onToggleSubtask={toggleSubtask}
          onAddSubtask={addSubtask}
          onRenameSubtask={renameSubtask}
          onDeleteSubtask={deleteSubtask}
          onStartTimer={startTimerForTask}
        />
      )}
    </div>
  )
}
