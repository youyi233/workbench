import { stat } from 'node:fs/promises'
import { basename, isAbsolute } from 'node:path'
import { createStore, CATEGORIES, PRIORITIES, RESOURCE_KINDS, STATUSES } from './store.js'
import { WorkbenchError, clip, isoNow, newId, pathKey, todayKey } from './util.js'

const MAX_TITLE = 200
const MAX_NOTE = 4000
const MAX_NAME = 120
const MAX_DESCRIPTION = 2000
const MAX_WORKSPACES = 20
const MAX_MANAGER = 60
const MAX_CODE = 40
const MAX_MAIL = 200
const MAX_RESOURCES = 50
const MAX_RESOURCE_TEXT = 200
const MAX_RESOURCE_NOTE = 1000
const MAX_AMOUNT = 1e12
const MAX_HOURS = 9999

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 }

function requireText(value, label, max) {
  if (typeof value !== 'string') throw new WorkbenchError(`${label}必须是文本。`, 'INVALID_INPUT')
  const text = clip(value.trim(), max)
  if (!text) throw new WorkbenchError(`${label}不能为空。`, 'INVALID_INPUT')
  return text
}

function optionalText(value, label, max) {
  if (value == null) return ''
  if (typeof value !== 'string') throw new WorkbenchError(`${label}必须是文本。`, 'INVALID_INPUT')
  return clip(value.trim(), max)
}

function asPriority(value) {
  if (value == null || value === '') return 'normal'
  if (!PRIORITIES.includes(value)) {
    throw new WorkbenchError('优先级只能是 low、normal 或 high。', 'INVALID_PRIORITY')
  }
  return value
}

function asCategory(value) {
  if (value == null || value === '') return 'maintenance'
  if (!CATEGORIES.includes(value)) {
    throw new WorkbenchError('待办类型只能是 requirement、bug 或 maintenance。', 'INVALID_CATEGORY')
  }
  return value
}

// 需求要能排期，所以工时必须是正数；其他类型忽略这个字段。
function asHours(value) {
  if (value == null || value === '') return 0
  const number = typeof value === 'number' ? value : Number(String(value).replace(/[,\s小时hH]/g, ''))
  if (!Number.isFinite(number) || number < 0 || number > MAX_HOURS) {
    throw new WorkbenchError(`工时必须是 0 到 ${MAX_HOURS} 之间的数字（单位：小时）。`, 'INVALID_HOURS')
  }
  return Math.round(number * 100) / 100
}

// 「需求」标签的硬规则：必须有工时和到期时间，否则排不了期。
function assertRequirement(todo) {
  if (todo.category !== 'requirement') return
  if (!(todo.hours > 0)) {
    throw new WorkbenchError('需求类待办必须填写工时（小时）。', 'MISSING_HOURS')
  }
  if (!todo.due) {
    throw new WorkbenchError('需求类待办必须填写到期时间。', 'MISSING_DUE')
  }
}

function asStatus(value) {
  if (value == null || value === '') return 'active'
  if (!STATUSES.includes(value)) {
    throw new WorkbenchError('项目状态只能是 active、paused 或 done。', 'INVALID_STATUS')
  }
  return value
}

function asDue(value) {
  if (value == null || value === '') return ''
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw new WorkbenchError('截止日期必须是 YYYY-MM-DD。', 'INVALID_DUE')
  }
  return value.trim()
}

function asWorkspaceList(value) {
  if (value == null) return []
  if (!Array.isArray(value)) throw new WorkbenchError('关联工作区必须是数组。', 'INVALID_WORKSPACES')
  const seen = new Set()
  const result = []
  for (const raw of value) {
    const entry = typeof raw === 'string' ? { path: raw } : raw
    const path = typeof entry?.path === 'string' ? entry.path.trim() : ''
    if (!path) continue
    if (!isAbsolute(path)) {
      throw new WorkbenchError(`关联工作区需要绝对路径：${path}`, 'INVALID_WORKSPACES')
    }
    const key = pathKey(path)
    if (seen.has(key)) continue
    seen.add(key)
    const title = typeof entry.title === 'string' && entry.title.trim()
      ? entry.title.trim()
      : (basename(path.replace(/[\\/]+$/, '')) || path)
    const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : path
    result.push({ id, title: clip(title, MAX_NAME), path: clip(path, 400) })
    if (result.length >= MAX_WORKSPACES) break
  }
  return result
}

function asAmount(value) {
  if (value == null || value === '') return 0
  const number = typeof value === 'number' ? value : Number(String(value).trim().replace(/[,\s¥￥]/g, ''))
  if (!Number.isFinite(number)) {
    throw new WorkbenchError('项目金额必须是数字。', 'INVALID_AMOUNT')
  }
  if (number < 0) {
    throw new WorkbenchError('项目金额不能是负数。', 'INVALID_AMOUNT')
  }
  if (number > MAX_AMOUNT) {
    throw new WorkbenchError('项目金额过大。', 'INVALID_AMOUNT')
  }
  return Math.round(number * 100) / 100
}

function asKickoff(value) {
  if (value == null || value === '') return ''
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw new WorkbenchError('立项时间必须是 YYYY-MM-DD。', 'INVALID_KICKOFF')
  }
  return value.trim()
}

function asResourceList(value) {
  if (value == null) return []
  if (!Array.isArray(value)) throw new WorkbenchError('资源清单必须是数组。', 'INVALID_RESOURCES')
  const seen = new Set()
  const result = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const name = optionalText(raw.name, '资源名称', MAX_RESOURCE_TEXT)
    const address = optionalText(raw.address, '资源地址', MAX_RESOURCE_TEXT)
    const account = optionalText(raw.account, '资源账号', MAX_RESOURCE_TEXT)
    if (!name && !address && !account) continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : newId('r')
    if (seen.has(id)) id = newId('r')
    seen.add(id)
    if (raw.kind != null && raw.kind !== '' && !RESOURCE_KINDS.includes(raw.kind)) {
      throw new WorkbenchError(`资源类型只能是 ${RESOURCE_KINDS.join('、')}。`, 'INVALID_RESOURCES')
    }
    result.push({
      id,
      kind: RESOURCE_KINDS.includes(raw.kind) ? raw.kind : 'db',
      name,
      address,
      account,
      secret: typeof raw.secret === 'string' ? clip(raw.secret, MAX_RESOURCE_TEXT) : '',
      note: optionalText(raw.note, '资源备注', MAX_RESOURCE_NOTE),
    })
    if (result.length >= MAX_RESOURCES) break
  }
  return result
}

async function isDirectory(path) {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

function compareTodos(left, right) {
  if (left.done !== right.done) return left.done ? 1 : -1
  if (left.done) return String(right.doneAt || '').localeCompare(String(left.doneAt || ''))
  const leftDue = left.due || '9999-12-31'
  const rightDue = right.due || '9999-12-31'
  if (leftDue !== rightDue) return leftDue.localeCompare(rightDue)
  const leftRank = PRIORITY_RANK[left.priority] ?? 1
  const rightRank = PRIORITY_RANK[right.priority] ?? 1
  if (leftRank !== rightRank) return leftRank - rightRank
  return String(left.createdAt || '').localeCompare(String(right.createdAt || ''))
}

const STATUS_RANK = { active: 0, paused: 1, done: 2 }

export function createWorkbenchService({ ctx, options = {} } = {}) {
  const store = createStore({ filePath: options.filePath })

  function registryEntries() {
    try {
      const registry = typeof ctx?.get === 'function' ? ctx.get('workspaceRegistry') : ctx?.workspaceRegistry
      const entries = registry?.list?.()
      return Array.isArray(entries) ? entries : []
    } catch {
      return []
    }
  }

  // DSH workspaces are the only thing a project can be linked to, so the list
  // comes from the host registry; a stale directory is reported, not silently kept.
  async function listWorkspaces() {
    const result = []
    for (const entry of registryEntries()) {
      const path = typeof entry?.path === 'string' ? entry.path : ''
      if (!path) continue
      if (!(await isDirectory(path))) continue
      result.push({
        id: String(entry.id ?? path),
        title: String(entry.title || basename(path) || path),
        path,
      })
    }
    result.sort((left, right) => left.title.localeCompare(right.title, 'zh-CN'))
    return result
  }

  function projectCounts(todos, projectId) {
    const owned = todos.filter(todo => todo.projectId === projectId)
    return {
      total: owned.length,
      open: owned.filter(todo => !todo.done).length,
      done: owned.filter(todo => todo.done).length,
    }
  }

  function stats(todos, projects) {
    const today = todayKey()
    const open = todos.filter(todo => !todo.done)
    return {
      todos: todos.length,
      openTodos: open.length,
      doneTodos: todos.length - open.length,
      doneToday: todos.filter(todo => todo.done && String(todo.doneAt).slice(0, 10) === today).length,
      dueToday: open.filter(todo => todo.due === today).length,
      overdue: open.filter(todo => todo.due && todo.due < today).length,
      noProject: open.filter(todo => !todo.projectId).length,
      projects: projects.length,
      activeProjects: projects.filter(project => project.status === 'active').length,
      linkedProjects: projects.filter(project => project.workspaces.length > 0).length,
      today,
    }
  }

  async function view() {
    const data = await store.read()
    const workspaces = await listWorkspaces()
    const known = new Map(workspaces.map(workspace => [pathKey(workspace.path), workspace]))

    const paths = new Set()
    for (const project of data.projects) {
      for (const workspace of project.workspaces) paths.add(workspace.path)
    }
    const exists = new Map()
    for (const path of paths) exists.set(pathKey(path), await isDirectory(path))

    const todos = [...data.todos]
      .map(todo => ({ ...todo }))
      .sort(compareTodos)

    const projects = [...data.projects]
      .map(project => ({
        ...project,
        workspaces: project.workspaces.map(workspace => {
          const key = pathKey(workspace.path)
          const match = known.get(key)
          return {
            ...workspace,
            id: match?.id ?? workspace.id,
            title: workspace.title || match?.title || basename(workspace.path) || workspace.path,
            registered: Boolean(match),
            exists: exists.get(key) === true,
          }
        }),
        counts: projectCounts(data.todos, project.id),
        resources: project.resources.map(resource => ({ ...resource })),
      }))
      .sort((left, right) => {
        const rank = (STATUS_RANK[left.status] ?? 1) - (STATUS_RANK[right.status] ?? 1)
        if (rank !== 0) return rank
        return String(right.updatedAt || '').localeCompare(String(left.updatedAt || ''))
      })

    return {
      todos,
      projects,
      workspaces,
      stats: stats(data.todos, data.projects),
      dataPath: store.filePath,
      updatedAt: data.updatedAt,
    }
  }

  function findTodo(data, id) {
    const todo = data.todos.find(item => item.id === id)
    if (!todo) throw new WorkbenchError('这条待办不存在，可能已被删除。', 'TODO_NOT_FOUND', 404)
    return todo
  }

  function findProject(data, id) {
    const project = data.projects.find(item => item.id === id)
    if (!project) throw new WorkbenchError('这个项目不存在，可能已被删除。', 'PROJECT_NOT_FOUND', 404)
    return project
  }

  function resolveProjectId(data, value) {
    if (value == null || value === '') return ''
    if (typeof value !== 'string') throw new WorkbenchError('项目 ID 必须是文本。', 'INVALID_INPUT')
    findProject(data, value)
    return value
  }

  async function createTodo(input = {}) {
    const title = requireText(input.title, '待办标题', MAX_TITLE)
    const patch = {
      id: newId('t'),
      title,
      note: optionalText(input.note, '备注', MAX_NOTE),
      category: asCategory(input.category),
      priority: asPriority(input.priority),
      hours: asHours(input.hours),
      due: asDue(input.due),
      projectId: '',
      done: input.done === true,
      doneAt: '',
      createdAt: isoNow(),
      updatedAt: isoNow(),
    }
    await store.mutate(data => {
      patch.projectId = resolveProjectId(data, input.projectId)
      assertRequirement(patch)
      if (patch.done) patch.doneAt = isoNow()
      data.todos.push(patch)
    })
    const state = await view()
    return { todo: state.todos.find(todo => todo.id === patch.id) ?? null, ...state }
  }

  async function updateTodo(input = {}) {
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少待办 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const todo = findTodo(data, id)
      if ('title' in input) todo.title = requireText(input.title, '待办标题', MAX_TITLE)
      if ('note' in input) todo.note = optionalText(input.note, '备注', MAX_NOTE)
      if ('category' in input) todo.category = asCategory(input.category)
      if ('priority' in input) todo.priority = asPriority(input.priority)
      if ('hours' in input) todo.hours = asHours(input.hours)
      if ('due' in input) todo.due = asDue(input.due)
      if ('projectId' in input) todo.projectId = resolveProjectId(data, input.projectId)
      if ('done' in input) {
        todo.done = input.done === true
        todo.doneAt = todo.done ? isoNow() : ''
      }
      // 顺序很重要：必须在所有字段写完之后再校验，否则改成「需求」时
      // 同一请求里带上的工时和到期时间还没落进 todo。
      assertRequirement(todo)
      todo.updatedAt = isoNow()
    })
    return view()
  }

  async function removeTodo(input = {}) {
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少待办 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const index = data.todos.findIndex(todo => todo.id === id)
      if (index < 0) throw new WorkbenchError('这条待办不存在，可能已被删除。', 'TODO_NOT_FOUND', 404)
      data.todos.splice(index, 1)
    })
    return view()
  }

  async function createProject(input = {}) {
    const name = requireText(input.name, '项目名称', MAX_NAME)
    const patch = {
      id: newId('p'),
      name,
      description: optionalText(input.description, '项目描述', MAX_DESCRIPTION),
      status: asStatus(input.status),
      manager: optionalText(input.manager, '项目经理', MAX_MANAGER),
      code: optionalText(input.code, '项目编码', MAX_CODE),
      amount: asAmount(input.amount),
      kickoff: asKickoff(input.kickoff),
      kickoffMail: optionalText(input.kickoffMail, '立项邮件', MAX_MAIL),
      workspaces: asWorkspaceList(input.workspaces),
      resources: asResourceList(input.resources),
      createdAt: isoNow(),
      updatedAt: isoNow(),
    }
    await store.mutate(data => {
      data.projects.push(patch)
    })
    const state = await view()
    return { project: state.projects.find(project => project.id === patch.id) ?? null, ...state }
  }

  async function updateProject(input = {}) {
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少项目 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const project = findProject(data, id)
      if ('name' in input) project.name = requireText(input.name, '项目名称', MAX_NAME)
      if ('description' in input) project.description = optionalText(input.description, '项目描述', MAX_DESCRIPTION)
      if ('status' in input) project.status = asStatus(input.status)
      if ('manager' in input) project.manager = optionalText(input.manager, '项目经理', MAX_MANAGER)
      if ('code' in input) project.code = optionalText(input.code, '项目编码', MAX_CODE)
      if ('amount' in input) project.amount = asAmount(input.amount)
      if ('kickoff' in input) project.kickoff = asKickoff(input.kickoff)
      if ('kickoffMail' in input) project.kickoffMail = optionalText(input.kickoffMail, '立项邮件', MAX_MAIL)
      if ('workspaces' in input) project.workspaces = asWorkspaceList(input.workspaces)
      if ('resources' in input) project.resources = asResourceList(input.resources)
      project.updatedAt = isoNow()
    })
    return view()
  }

  async function removeProject(input = {}) {
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少项目 ID。', 'MISSING_ID')
    let unlinked = 0
    await store.mutate(data => {
      const index = data.projects.findIndex(project => project.id === id)
      if (index < 0) throw new WorkbenchError('这个项目不存在，可能已被删除。', 'PROJECT_NOT_FOUND', 404)
      data.projects.splice(index, 1)
      // Todos outlive their project; only the link is cleared so nothing the
      // user typed disappears without them asking for it.
      for (const todo of data.todos) {
        if (todo.projectId === id) {
          todo.projectId = ''
          todo.updatedAt = isoNow()
          unlinked += 1
        }
      }
    })
    return { unlinked, ...await view() }
  }

  return {
    view,
    listWorkspaces,
    createTodo,
    updateTodo,
    removeTodo,
    createProject,
    updateProject,
    removeProject,
    dataPath: store.filePath,
  }
}
