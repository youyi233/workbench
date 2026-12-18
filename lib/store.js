import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { DEFAULT_TEMPLATE, normalizeTemplate } from './report.js'
import { WorkbenchError, clip, isoNow, newId, pathKey } from './util.js'

// 10 档优先级：p1 最高 … p10 最低，p5 是中位默认值。
// 旧的 high/normal/low 读盘或入参时按锚点换算成 p1/p5/p10，老数据不用手改。
export const PRIORITIES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10']
export const DEFAULT_PRIORITY = 'p5'
// P1 优先序号的上限：序号只在未完成的 P1 待办内部连续编号（1..N），
// 正常用法远达不到这个值，留个上限防止手改数据写坏。
export const MAX_P1_ORDER = 999
const LEGACY_PRIORITIES = { high: 'p1', normal: 'p5', low: 'p10' }

// 认 p1~p10 和三个旧值；其他一律返回空串，让调用方决定是回默认还是报错。
export function resolvePriority(value) {
  const text = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (PRIORITIES.includes(text)) return text
  return LEGACY_PRIORITIES[text] || ''
}
// 需求 / BUG / 日常维护。只影响展示和「需求要不要填工时」这条规则。
export const CATEGORIES = ['requirement', 'bug', 'maintenance']
export const STATUSES = ['active', 'paused', 'done']
// 数据库 / 服务器 / 系统地址 / 相关账号 share one shape: a label, an address,
// a login and a secret. Four lists would need four forms for no real gain.
export const RESOURCE_KINDS = ['db', 'server', 'url', 'account']

// 标签是「这条待办走到哪一步了」，跟类型/优先级是两个维度：
// 类型说这是什么活，标签说它现在卡在谁手里。颜色只给客户端挑样式，
// 服务端只管存一个白名单里的名字。
export const TAG_COLORS = ['blue', 'green', 'amber', 'violet', 'teal', 'red', 'gray']

export const DEFAULT_TAGS = [
  { id: 'tag-1', name: '初版代码上线', color: 'blue' },
  { id: 'tag-2', name: '等待交付确认', color: 'amber' },
  { id: 'tag-3', name: '自测中', color: 'violet' },
  { id: 'tag-4', name: '已更新测试', color: 'teal' },
  { id: 'tag-5', name: '已更新正式', color: 'green' },
]

const MAX_TITLE = 200
const MAX_NOTE = 4000
const MAX_LINK = 500
const MAX_NAME = 120
const MAX_SHORT_NAME = 2
const MAX_DESCRIPTION = 2000
const MAX_PROJECT_NOTE = 20000
const MAX_WORKSPACES = 20
const MAX_MANAGER = 60
const MAX_CODE = 40
const MAX_MAIL = 200
const MAX_RESOURCES = 50
const MAX_RESOURCE_TEXT = 200
const MAX_RESOURCE_NOTE = 1000
const MAX_AMOUNT = 1e12
const MAX_HOURS = 9999
const MAX_TAG_NAME = 24
const MAX_TAGS = 30
const MAX_TODO_TAGS = 8

export const DEFAULT_DATA_PATH = join(homedir(), '.dsh-workbench', 'data.json')

function defaultTags() {
  return DEFAULT_TAGS.map(tag => ({ ...tag, createdAt: '' }))
}

function emptyData() {
  return { version: 1, todos: [], projects: [], tags: defaultTags(), template: DEFAULT_TEMPLATE, updatedAt: '' }
}

function asDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''
}

function asIso(value) {
  return typeof value === 'string' && value ? value : isoNow()
}

// Money is kept in yuan as a plain number so totals stay addable; anything the
// user typed that is not a sane non-negative number becomes "not filled in".
function asAmount(value) {
  if (value == null || value === '') return 0
  const number = typeof value === 'number' ? value : Number(String(value).replace(/[,\s¥￥]/g, ''))
  if (!Number.isFinite(number) || number < 0 || number > MAX_AMOUNT) return 0
  return Math.round(number * 100) / 100
}

function normalizeResource(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  const address = typeof raw.address === 'string' ? raw.address.trim() : ''
  const account = typeof raw.account === 'string' ? raw.account.trim() : ''
  if (!name && !address && !account) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId('r'),
    kind: RESOURCE_KINDS.includes(raw.kind) ? raw.kind : 'db',
    name: clip(name, MAX_RESOURCE_TEXT),
    address: clip(address, MAX_RESOURCE_TEXT),
    account: clip(account, MAX_RESOURCE_TEXT),
    // Passwords are stored verbatim: trimming would silently break a secret
    // that legitimately ends with a space typed by the user.
    secret: typeof raw.secret === 'string' ? clip(raw.secret, MAX_RESOURCE_TEXT) : '',
    note: typeof raw.note === 'string' ? clip(raw.note, MAX_RESOURCE_NOTE) : '',
  }
}

function dedupeResources(list) {
  const seen = new Set()
  const result = []
  for (const raw of Array.isArray(list) ? list : []) {
    const entry = normalizeResource(raw)
    if (!entry) continue
    if (seen.has(entry.id)) entry.id = newId('r')
    seen.add(entry.id)
    result.push(entry)
    if (result.length >= MAX_RESOURCES) break
  }
  return result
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

// Hours are person-hours on a requirement. Stored as a number; 0 means "not
// filled in", which is also what old records and non-requirement todos carry.
function asHours(value) {
  if (value == null || value === '') return 0
  const number = typeof value === 'number' ? value : Number(String(value).replace(/[,\s小时hH]/g, ''))
  if (!Number.isFinite(number) || number < 0 || number > MAX_HOURS) return 0
  return Math.round(number * 100) / 100
}

// P1 优先序号：正整数；0 表示没设过（老数据 / 刚升成 P1），
// 服务层会按队列自动补齐成连续的 1..N。读盘遇到脏值一律当没设，不抛错。
function asP1Order(value) {
  if (value == null || value === '') return 0
  const number = typeof value === 'number' ? value : Number(String(value).trim())
  if (!Number.isInteger(number) || number < 1 || number > MAX_P1_ORDER) return 0
  return number
}

function normalizeTodo(raw) {
  if (!raw || typeof raw !== 'object') return null
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId('t'),
    title: clip(title, MAX_TITLE),
    note: typeof raw.note === 'string' ? clip(raw.note, MAX_NOTE) : '',
    link: typeof raw.link === 'string' ? clip(raw.link.trim(), MAX_LINK) : '',
    // P1 优先序号：只有未完成的 P1 待办才有，1 表示最先处理。
    p1Order: asP1Order(raw.p1Order),
    category: CATEGORIES.includes(raw.category) ? raw.category : 'maintenance',
    priority: resolvePriority(raw.priority) || DEFAULT_PRIORITY,
    hours: asHours(raw.hours),
    due: asDateKey(raw.due),
    projectId: typeof raw.projectId === 'string' ? raw.projectId : '',
    tags: dedupeTagIds(raw.tags),
    done: raw.done === true,
    // 老数据里 done=true 但没有 doneAt：不要补成「今天完成」，那会把它算进本周。
    // 留空字符串，界面上显示「完成时间未记录」，导出时也如实标注。
    doneAt: raw.done === true && typeof raw.doneAt === 'string' ? raw.doneAt : '',
    createdAt: asIso(raw.createdAt),
    updatedAt: asIso(raw.updatedAt),
  }
}

function dedupeTagIds(list) {
  const result = []
  for (const raw of Array.isArray(list) ? list : []) {
    if (typeof raw !== 'string') continue
    const id = raw.trim()
    if (!id || result.includes(id)) continue
    result.push(id)
    if (result.length >= MAX_TODO_TAGS) break
  }
  return result
}

function normalizeTag(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (!name) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId('g'),
    name: clip(name, MAX_TAG_NAME),
    color: TAG_COLORS.includes(raw.color) ? raw.color : 'blue',
    createdAt: asIso(raw.createdAt),
  }
}

// 同名标签会让人分不清「自测中」到底是哪个，所以名字也去重。
function dedupeTags(list) {
  const ids = new Set()
  const names = new Set()
  const result = []
  for (const raw of Array.isArray(list) ? list : []) {
    const entry = normalizeTag(raw)
    if (!entry) continue
    if (ids.has(entry.id)) entry.id = newId('g')
    if (names.has(entry.name)) continue
    ids.add(entry.id)
    names.add(entry.name)
    result.push(entry)
    if (result.length >= MAX_TAGS) break
  }
  return result
}

function normalizeProject(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (!name) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId('p'),
    name: clip(name, MAX_NAME),
    // 简称最多两个字，按字符（码点）截，不会把中文或 emoji 截半。
    shortName: typeof raw.shortName === 'string' ? Array.from(raw.shortName.trim()).slice(0, MAX_SHORT_NAME).join('') : '',
    description: typeof raw.description === 'string' ? clip(raw.description, MAX_DESCRIPTION) : '',
    // 项目笔记：自由 Markdown，零散信息原样保留（只会在弹窗「笔记」页签里显示，不参与卡片搜索）。
    note: typeof raw.note === 'string' ? clip(raw.note, MAX_PROJECT_NOTE) : '',
    status: STATUSES.includes(raw.status) ? raw.status : 'active',
    manager: typeof raw.manager === 'string' ? clip(raw.manager.trim(), MAX_MANAGER) : '',
    code: typeof raw.code === 'string' ? clip(raw.code.trim(), MAX_CODE) : '',
    amount: asAmount(raw.amount),
    kickoff: asDateKey(raw.kickoff),
    kickoffMail: typeof raw.kickoffMail === 'string' ? clip(raw.kickoffMail.trim(), MAX_MAIL) : '',
    workspaces: dedupeWorkspaces(raw.workspaces),
    resources: dedupeResources(raw.resources),
    createdAt: asIso(raw.createdAt),
    updatedAt: asIso(raw.updatedAt),
  }
}

function normalize(input) {
  const data = emptyData()
  if (!input || typeof input !== 'object') return data

  // 老数据没有 tags 字段 → 种上默认那套；用户把标签全删了（tags: []）要保住空数组，
  // 否则下次读文件默认标签又长回来，等于删不掉。
  if (Array.isArray(input.tags)) data.tags = dedupeTags(input.tags)
  const tagIds = new Set(data.tags.map(tag => tag.id))
  // 模板跟着数据走：git 模式下换机器也带着自己那套格式。缺失或空串都回默认模板。
  data.template = normalizeTemplate(input.template)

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
    // 同理，删掉的标签不能留在待办上，否则卡片会显示一个点不出来源的灰点。
    todo.tags = todo.tags.filter(id => tagIds.has(id))
    data.todos.push(todo)
  }

  data.updatedAt = typeof input.updatedAt === 'string' ? input.updatedAt : ''
  return data
}

export function createStore(options = {}) {
  let filePath = options.filePath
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
    get filePath() {
      return filePath
    },
    getFilePath() {
      return filePath
    },
    // 切换「本地 / git 仓库」时数据文件换位置，缓存必须一起清掉，
    // 否则新路径会读到旧模式的内存快照。
    setFilePath(next) {
      if (!next || next === filePath) return filePath
      filePath = next
      cache = null
      return filePath
    },
    read,
    mutate,
    async reload() {
      cache = null
      return read()
    },
  }
}

export { normalize as normalizeData }
