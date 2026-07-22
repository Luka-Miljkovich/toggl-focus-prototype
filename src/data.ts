import type { Client, Entry, Project, TaskDef } from './types'
import { demoNow, mondayOf } from './time'

export const clients: Client[] = [
  { id: 'c1', name: 'Client 1' },
  { id: 'c2', name: 'Client 2' },
  { id: 'luka', name: 'Luka' },
]

export const seedProjects: Project[] = [
  { id: 'p1', name: 'Project 1', clientId: 'c1', color: 'amber' },
  { id: 'p2', name: 'Project 2', clientId: 'c2', color: 'pink' },
  { id: 'personal', name: 'Personal', clientId: 'luka', color: 'green' },
  { id: 'admin', name: 'Admin & meetings', clientId: null, color: 'pink' },
  { id: 'clientwork', name: 'Client work', clientId: null, color: 'pink' },
  { id: 'internal', name: 'Internal projects', clientId: null, color: 'pink' },
]

export const seedTasks: TaskDef[] = [
  { id: 'tk-valprop', projectId: 'p1', name: 'Value prop submission', billable: true },
  { id: 'tk-dd', projectId: 'p1', name: 'Client due diligence' },
  { id: 'tk-kickoff', projectId: 'p1', name: 'Kickoff deck' },
  { id: 'tk-qbr', projectId: 'p1', name: 'QBR prep' },

  { id: 'tk-discovery', projectId: 'p2', name: 'Discovery', billable: true },
  { id: 'tk-competitors', projectId: 'p2', name: 'Competitor research', billable: true },
  { id: 'tk-market', projectId: 'p2', name: 'Market share comparison' },
  {
    id: 'tk-bizmodel', projectId: 'p2', name: 'Business model', billable: true,
    subtasks: [
      { id: 'st-r1', name: 'Re-read discovery notes', done: true },
      { id: 'st-r2', name: 'Write recommendation', done: false },
    ],
  },
  {
    id: 'tk-pivot', projectId: 'p2', name: 'Pivoting',
    subtasks: [
      { id: 'st-w1', name: 'Collect open questions', done: true },
      { id: 'st-w2', name: 'Draft proposal one-pager', done: false },
    ],
  },
  { id: 'tk-restruct', projectId: 'p2', name: 'Restructuring' },
  {
    id: 'tk-present', projectId: 'p2', name: 'Presentation', billable: true,
    description: 'Present the pivot roadmap to the client stakeholders.',
    subtasks: [
      { id: 'st-t1', name: 'Outline the storyline', done: true },
      { id: 'st-t2', name: 'Build the slides', done: false },
      { id: 'st-t3', name: 'Dry run with notes', done: false },
    ],
  },
  { id: 'tk-sync', projectId: 'p2', name: 'Stakeholder sync' },

  { id: 'tk-lunch', projectId: 'personal', name: 'Lunch break' },
  { id: 'tk-errands', projectId: 'personal', name: 'Errands' },

  { id: 'tk-email', projectId: 'admin', name: 'Email & Slack' },
  { id: 'tk-planning', projectId: 'admin', name: 'Weekly planning' },
]

export const weekStart = mondayOf(demoNow())

const h = (hh: number, mm = 0) => hh * 60 + mm

/** Index of "today" within the Mon–Fri grid, clamped onto the grid on weekends. */
export const todayIdx = Math.min((demoNow().getDay() + 6) % 7, 4)

function runningStart(): number {
  const now = demoNow()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  // Started 47 minutes ago, but never earlier than 8:15 AM so it stays on the grid.
  return Math.max(h(8, 15), nowMin - 47)
}

export function seedEntries(): Entry[] {
  const entries: Entry[] = [
    // ---- Monday ----
    {
      id: 'e-mon-1', description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. In ornare ultrices facilisis. Cras quis tellus id quam hendrerit placerat at quis leo. Pellentesque lorem mi, feugiat quis tempor tincidunt, sodales laoreet purus. Integer tempor consectetur turpis, vel ultrices neque egestas laoreet. Donec non metus a magna vehicula gravida. Sed sed pulvinar turpis.', projectId: 'p2', taskId: 'tk-discovery',
      tags: ['deep work'], billable: true, day: 0, start: h(9), end: h(13),
    },
    {
      id: 'e-mon-2', description: '', projectId: 'personal', taskId: 'tk-lunch',
      tags: [], billable: false, day: 0, start: h(13), end: h(14),
    },
    {
      id: 'e-mon-3', description: 'Research competitors for the pivot', projectId: 'p2', taskId: 'tk-competitors',
      tags: [], billable: true, day: 0, start: h(14), end: h(16, 45),
    },
    {
      id: 'e-mon-4', description: 'Segment the competition', projectId: 'p2', taskId: 'tk-competitors',
      tags: [], billable: true, day: 0, start: h(17), end: h(18),
    },

    // ---- Tuesday ----
    {
      id: 'e-tue-1', description: "Explore competitor's product portfolio", projectId: 'p2', taskId: 'tk-competitors',
      tags: ['deep work'], billable: true, day: 1, start: h(9), end: h(11),
    },
    {
      id: 'e-tue-2', description: 'Compare market shares', projectId: 'p2', taskId: 'tk-market',
      tags: [], billable: true, day: 1, start: h(11), end: h(12),
    },
    {
      id: 'e-tue-3', description: '', projectId: 'personal', taskId: 'tk-lunch',
      tags: [], billable: false, day: 1, start: h(12), end: h(13),
    },
    {
      id: 'e-tue-4', description: 'Roadmap restructuring', projectId: 'p2', taskId: 'tk-restruct',
      tags: [], billable: true, day: 1, start: h(13), end: h(14),
    },
    {
      id: 'e-tue-5', description: 'Roadmap presentation for stakeholders', projectId: 'p2', taskId: 'tk-present',
      tags: ['deep work'], billable: true, day: 1, start: h(14), end: h(16),
    },
    {
      id: 'e-tue-6', description: 'Submitting the value proposition', projectId: 'p1', taskId: 'tk-valprop',
      tags: ['review'], billable: true, day: 1, start: h(16, 15), end: h(18),
    },

    // ---- Wednesday ----
    {
      id: 'e-wed-1', description: 'Polish the synthesis on competitors', projectId: 'p2', taskId: 'tk-competitors',
      tags: [], billable: true, day: 2, start: h(9), end: h(10),
    },
    {
      id: 'e-wed-2', description: 'Update the stakeholders on key findings', projectId: 'p2', taskId: 'tk-sync',
      tags: ['meeting'], billable: true, day: 2, start: h(10), end: h(12),
    },
    {
      id: 'e-wed-3', description: '', projectId: 'personal', taskId: 'tk-lunch',
      tags: [], billable: false, day: 2, start: h(12), end: h(13),
    },
    {
      id: 'e-wed-4', description: 'Reevaluate upcoming features and roadmap', projectId: 'p2', taskId: 'tk-restruct',
      tags: [], billable: true, day: 2, start: h(13), end: h(15),
    },
    {
      id: 'e-wed-5', description: 'Pivot proposal overview', projectId: 'p2', taskId: 'tk-pivot',
      tags: [], billable: true, day: 2, start: h(15), end: h(16, 30),
    },

    // ---- Thursday is "today" (10 AM): only the in-progress entry below ----

    // ---- Friday ----
    {
      id: 'e-fri-1', description: 'Go back on the value prop', projectId: 'personal', taskId: null,
      tags: [], billable: false, day: 4, start: h(9), end: h(10),
    },
    {
      id: 'e-fri-2', description: 'Weekly planning & inbox zero', projectId: 'admin', taskId: 'tk-planning',
      tags: ['admin'], billable: false, day: 4, start: h(10), end: h(11),
    },

    // ---- In-progress entry (today) — demo for editing the start time retroactively ----
    {
      id: 'e-running', description: 'Drafting the pivot recommendation', projectId: 'p2', taskId: 'tk-bizmodel',
      tags: ['deep work'], billable: true, day: todayIdx, start: runningStart(), end: runningStart() + 1,
      running: true,
    },
  ]
  // Today's column can't contain entries logged after "now" — drop seeds that
  // would sit in the future (they'd also collide with the running entry).
  const rs = runningStart()
  return entries.filter(e => e.day !== todayIdx || e.running || e.end <= rs - 5)
}

export const presetTags = ['deep work', 'meeting', 'review', 'admin']
