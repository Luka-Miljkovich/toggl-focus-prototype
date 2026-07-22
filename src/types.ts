export type ProjectColor = 'pink' | 'green' | 'amber'

export interface Client {
  id: string
  name: string
}

export interface Project {
  id: string
  name: string
  clientId: string | null
  color: ProjectColor
}

export interface TaskDef {
  id: string
  projectId: string
  name: string
  description?: string
  billable?: boolean
  /** Subtasks live on the task (as in the real product) and are surfaced on
      every calendar card logged against it. */
  subtasks?: Subtask[]
}

export interface Subtask {
  id: string
  name: string
  done: boolean
}

export interface Entry {
  id: string
  description: string
  projectId: string | null
  taskId: string | null
  tags: string[]
  billable: boolean
  /** 0–4, Monday–Friday of the displayed week */
  day: number
  /** minutes from midnight */
  start: number
  /** minutes from midnight; ignored while running (computed from "now") */
  end: number
  running?: boolean
}
