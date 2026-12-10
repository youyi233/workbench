import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { WorkbenchError, clip, isoNow, newId, pathKey } from './util.js'

export const PRIORITIES = ['low', 'normal', 'high']
export const STATUSES = ['active', 'paused', 'done']

const MAX_TITLE = 200
const MAX_NOTE = 4000
const MAX_NAME = 120
const MAX_DESCRIPTION = 2000
const MAX_WORKSPACES = 20

export const DEFAULT_DATA_PATH = join(homedir(), '.dsh-workbench', 'data.json')

function emptyData() {
  return { version: 1, todos: [], projects: [], updatedAt: '' }
}

function asDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''
}

function asIso(value) {
  return typeof value === 'string' && value ? value : isoNow()
}

function normalizeWorkspace(raw) {
  const entry = typeof raw === 'string' ? { path: raw } : raw
  if (!entry || typeof entry !== 'object') return null
  const path = typeof entry.path === 'string' ? entry.path.trim() : ''
  if (!path || !isAbsolute(path)) return null
  const title = typeof entry.title === 'string' ? entry.title.trim() : ''
  const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : path
  return {
    id,
    title: clip(title || basename(path) || path, MAX_NAME),
    path: clip(path, 400),
  }
}

function dedupeWorkspaces(list) {
  const seen = new Set()
  const result = []
  for (const raw of Array.isArray(list) ? list : []) {
    const entry = normalizeWorkspace(raw)
    if (!entry) continue
    const key = pathKey(entry.path)
    if (seen.has(key)) continue
    seen.add(key)
    result.push(entry)
    if (result.length >= MAX_WORKSPACES) break
  }
  return result
}

function normalizeTodo(raw) {
  if (!raw || typeof raw !== 'object') return null
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId('t'),
    title: clip(title, MAX_TITLE),
    note: typeof raw.note === 'string' ? clip(raw.note, MAX_NOTE) : '',
    priority: PRIORITIES.includes(raw.priority) ? raw.priority : 'normal',
    due: asDateKey(raw.due),
    projectId: typeof raw.projectId === 'string' ? raw.projectId : '',
    done: raw.done === true,
    doneAt: raw.done === true ? asIso(raw.doneAt) : '',
    createdAt: asIso(raw.createdAt),
    updatedAt: asIso(raw.updatedAt),
  }
}

function normalizeProject(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (!name) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId('p'),
    name: clip(name, MAX_NAME),
    description: typeof raw.description === 'string' ? clip(raw.description, MAX_DESCRIPTION) : '',
    status: STATUSES.includes(raw.status) ? raw.status : 'active',
    workspaces: dedupeWorkspaces(raw.workspaces),
    createdAt: asIso(raw.createdAt),
    updatedAt: asIso(raw.updatedAt),
  }
}

function normalize(input) {
  const data = emptyData()
  if (!input || typeof input !== 'object') return data

  const projectIds = new Set()
  for (const raw of Array.isArray(input.projects) ? input.projects : []) {
    const project = normalizeProject(raw)
    if (!project) continue
    if (projectIds.has(project.id)) project.id = newId('p')
    projectIds.add(project.id)
    data.projects.push(project)
  }

  const todoIds = new Set()
  for (const raw of Array.isArray(input.todos) ? input.todos : []) {
    const todo = normalizeTodo(raw)
    if (!todo) continue
    if (todoIds.has(todo.id)) todo.id = newId('t')
    todoIds.add(todo.id)
    // A dangling project link would silently hide the todo behind a filter that
    // can never be cleared, so it is dropped on read.
    if (todo.projectId && !projectIds.has(todo.projectId)) todo.projectId = ''
    data.todos.push(todo)
  }

  data.updatedAt = typeof input.updatedAt === 'string' ? input.updatedAt : ''
  return data
}

export function createStore(options = {}) {
  const filePath = options.filePath
    || process.env.DSH_WORKBENCH_DATA
    || DEFAULT_DATA_PATH

  let cache = null
  let queue = Promise.resolve()

  async function readFromDisk() {
    let text
    try {
      text = await readFile(filePath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return emptyData()
      throw new WorkbenchError(`无法读取工作台数据：${error.message}`, 'STORE_READ_FAILED', 500)
    }
    if (!text.trim()) return emptyData()
    try {
      return normalize(JSON.parse(text))
    } catch {
      // Never destroy a hand-edited file we failed to parse: keep a copy so the
      // user can recover it, then continue with an empty workbench.
      const backup = `${filePath}.corrupt-${Date.now()}.json`
      await writeFile(backup, text, 'utf8').catch(() => {})
      return emptyData()
    }
  }

  async function persist(data) {
    await mkdir(dirname(filePath), { recursive: true })
    const temp = `${filePath}.${process.pid}.tmp`
    await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
    await rename(temp, filePath)
  }

  async function read() {
    if (!cache) cache = await readFromDisk()
    return cache
  }

  // Every mutation runs through one queue, so two clicks in the same second
  // cannot read the same snapshot and drop each other's write.
  async function mutate(handler) {
    const task = queue.then(async () => {
      const data = await read()
      const result = await handler(data)
      data.updatedAt = isoNow()
      await persist(data)
      return result
    })
    queue = task.then(() => undefined, () => undefined)
    return task
  }

  return {
    filePath,
    read,
    mutate,
    async reload() {
      cache = null
      return read()
    },
  }
}

export { normalize as normalizeData }
