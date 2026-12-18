import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { parseResourcesWithAi } from './ai.js'
import { ensureRepo, hasPendingChanges, syncRepo, testConnection } from './git.js'
import {
  DEFAULT_TEMPLATE,
  TEMPLATE_VARIABLES,
  buildWeekPlan,
  exportFileName,
  normalizeTemplate,
} from './report.js'
import { createSettingsStore, defaultSettings, normalizeSettings, resolveDataPath } from './settings.js'
import {
  createStore,
  CATEGORIES,
  DEFAULT_DATA_PATH,
  DEFAULT_PRIORITY,
  MAX_P1_ORDER,
  PRIORITIES,
  RESOURCE_KINDS,
  STATUSES,
  TAG_COLORS,
  resolvePriority,
} from './store.js'
import { WorkbenchError, clip, isoNow, newId, pathKey, todayKey } from './util.js'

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

const PRIORITY_RANK = Object.fromEntries(PRIORITIES.map((id, index) => [id, index]))
const DEFAULT_PRIORITY_RANK = PRIORITY_RANK[DEFAULT_PRIORITY]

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

function asShortName(value) {
  const text = optionalText(value, '项目简称', 20)
  return Array.from(text).slice(0, MAX_SHORT_NAME).join('')
}

function asPriority(value) {
  if (value == null || value === '') return DEFAULT_PRIORITY
  const id = resolvePriority(value)
  if (!id) {
    throw new WorkbenchError('优先级只能是 p1 到 p10（p1 最高、p10 最低），也兼容旧值 low、normal、high。', 'INVALID_PRIORITY')
  }
  return id
}

// P1 优先序号：用户点的位置（1..N）；超出范围的位置在 syncP1Orders 里夹到队尾，
// 保证最终永远是 1..N 连续编号，不会出现 1、3、8 这种跳号。
function asP1Order(value) {
  if (value == null || value === '') return 0
  const number = typeof value === 'number' ? value : Number(String(value).trim())
  if (!Number.isInteger(number) || number < 1 || number > MAX_P1_ORDER) {
    throw new WorkbenchError(`P1 优先序号必须是 1 到 ${MAX_P1_ORDER} 之间的整数。`, 'INVALID_P1_ORDER')
  }
  return number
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

function asTagColor(value) {
  if (value == null || value === '') return 'blue'
  if (!TAG_COLORS.includes(value)) {
    throw new WorkbenchError('标签颜色只能是 ' + TAG_COLORS.join('、') + '。', 'INVALID_TAG_COLOR')
  }
  return value
}

function assertTagNameFree(data, name, exceptId = '') {
  const taken = data.tags.some(tag => tag.name === name && tag.id !== exceptId)
  if (taken) throw new WorkbenchError(`已经有「${name}」这个标签了。`, 'TAG_EXISTS', 409)
}

// 标签既可以传 ID 也可以传名字：Agent 从 state 里拿到的是 ID，
// 而人写指令时说的是「自测中」，两种都要能认。
function resolveTagIds(data, value) {
  if (value == null) return []
  if (!Array.isArray(value)) throw new WorkbenchError('标签要传数组。', 'INVALID_TAGS')
  const byId = new Map(data.tags.map(tag => [tag.id, tag]))
  const byName = new Map(data.tags.map(tag => [tag.name, tag]))
  const result = []
  for (const raw of value) {
    if (typeof raw !== 'string') throw new WorkbenchError('标签只能传字符串。', 'INVALID_TAGS')
    const key = raw.trim()
    if (!key) continue
    const tag = byId.get(key) || byName.get(key)
    if (!tag) {
      throw new WorkbenchError(`没有「${key}」这个标签，先建一个再勾。`, 'TAG_NOT_FOUND', 404)
    }
    if (!result.includes(tag.id)) result.push(tag.id)
  }
  if (result.length > MAX_TODO_TAGS) {
    throw new WorkbenchError(`一条待办最多挂 ${MAX_TODO_TAGS} 个标签。`, 'TOO_MANY_TAGS')
  }
  return result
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
  const leftRank = PRIORITY_RANK[resolvePriority(left.priority)] ?? DEFAULT_PRIORITY_RANK
  const rightRank = PRIORITY_RANK[resolvePriority(right.priority)] ?? DEFAULT_PRIORITY_RANK
  if (leftRank !== rightRank) return leftRank - rightRank
  // P1 之间按优先序号正序：1 最先处理。没序号的老数据排到有号的后面。
  if (leftRank === 0) {
    const leftOrder = left.p1Order > 0 ? left.p1Order : Number.MAX_SAFE_INTEGER
    const rightOrder = right.p1Order > 0 ? right.p1Order : Number.MAX_SAFE_INTEGER
    if (leftOrder !== rightOrder) return leftOrder - rightOrder
  }
  // 优先级是第一排序键：需求必填到期日，而其他类型大多不填，
  // 以前按到期日先排会把带日期的需求全顶到最前面，看起来像需求自带最高优先级。
  const leftDue = left.due || '9999-12-31'
  const rightDue = right.due || '9999-12-31'
  if (leftDue !== rightDue) return leftDue.localeCompare(rightDue)
  return String(left.createdAt || '').localeCompare(String(right.createdAt || ''))
}

// 只给「未完成的 P1」编优先序号：始终是连续的 1..N。
// 传入 move 时表示把那条待办插到 position 这个位置，其余条目自动顺延，
// 保证不管怎么点都不会出现 1、3、8 这种跳号。
function syncP1Orders(todos, move = null) {
  const queue = []
  for (const todo of todos) {
    if (todo.done || resolvePriority(todo.priority) !== 'p1') {
      todo.p1Order = 0
      continue
    }
    queue.push(todo)
  }
  queue.sort((left, right) => {
    const leftOrder = left.p1Order > 0 ? left.p1Order : Number.MAX_SAFE_INTEGER
    const rightOrder = right.p1Order > 0 ? right.p1Order : Number.MAX_SAFE_INTEGER
    if (leftOrder !== rightOrder) return leftOrder - rightOrder
    return compareTodos(left, right)
  })
  if (move && move.id) {
    const index = queue.findIndex(todo => todo.id === move.id)
    if (index >= 0) {
      const [moved] = queue.splice(index, 1)
      const raw = Number.isInteger(move.position) ? move.position : queue.length + 1
      const target = Math.min(Math.max(raw, 1), queue.length + 1)
      queue.splice(target - 1, 0, moved)
    }
  }
  queue.forEach((todo, index) => { todo.p1Order = index + 1 })
  return queue
}

const STATUS_RANK = { active: 0, paused: 1, done: 2 }

export function createWorkbenchService({ ctx, options = {} } = {}) {
  const store = createStore({ filePath: options.filePath })
  // 本地模式的固定路径。git 模式下 store 会切到仓库里的数据文件，
  // 但切回本地时要知道回哪个文件，所以单独记一份。
  const localPath = options.filePath
    || process.env.DSH_WORKBENCH_DATA
    || DEFAULT_DATA_PATH
  const settingsStore = createSettingsStore({ filePath: options.settingsPath })

  let activeSettings = defaultSettings()
  let lastSync = null
  let readyPromise = null
  let syncQueue = Promise.resolve()
  // 攒起来的改动：合并成一次 commit，避免每点一下就来一次 git 操作。
  let pendingChanges = null
  let idleTimer = null
  let nextSyncAtMs = 0

  async function boot() {
    const settings = await settingsStore.read()
    activeSettings = settings
    lastSync = settings.lastSync
    store.setFilePath(resolveDataPath(settings, localPath))
    // 上次会话可能在等待空闲时被关掉了：启动时把没提交的改动补上。
    if (settings.mode === 'git') {
      hasPendingChanges(settings).then(pending => {
        if (!pending || pendingChanges || activeSettings.mode !== 'git') return
        pendingChanges = { count: 1, since: isoNow(), sinceMs: Date.now(), reason: '上次退出前的改动' }
        runSync('启动补同步').catch(() => {})
      }).catch(() => {})
    }
    return settings
  }

  function ready() {
    if (!readyPromise) readyPromise = boot()
    return readyPromise
  }

  function clearIdleTimer() {
    if (idleTimer) {
      clearTimeout(idleTimer)
      idleTimer = null
    }
    nextSyncAtMs = 0
  }

  function nextSyncTime() {
    return nextSyncAtMs ? new Date(nextSyncAtMs).toISOString() : ''
  }

  // 停手 idleSeconds 后再同步；但从第一笔改动算起最多等 maxWaitSeconds，
  // 免得用户一直在改、永远等不到一次提交。
  function armIdleTimer() {
    clearIdleTimer()
    if (!pendingChanges) return
    const git = activeSettings.git
    const idleMs = Math.max(1, git.idleSeconds) * 1000
    const maxMs = Math.max(idleMs, git.maxWaitSeconds * 1000)
    const waited = Date.now() - pendingChanges.sinceMs
    const delay = Math.max(0, Math.min(idleMs, maxMs - waited))
    nextSyncAtMs = Date.now() + delay
    idleTimer = setTimeout(() => {
      idleTimer = null
      nextSyncAtMs = 0
      runSync('空闲自动同步').catch(() => {})
    }, delay)
    // 别为了「等 30 秒」把宿主进程钉住。
    idleTimer.unref?.()
  }

  function publicSettings() {
    return {
      mode: activeSettings.mode,
      git: { ...activeSettings.git },
      localPath,
      dataPath: store.getFilePath(),
      configPath: settingsStore.filePath,
      lastSync,
      defaults: defaultSettings().git,
    }
  }

  function syncState() {
    if (activeSettings.mode !== 'git') return null
    const pending = Boolean(pendingChanges)
    const base = lastSync || {
      at: '', ok: true, changed: false, pushed: false, commit: '', branch: activeSettings.git.branch, message: '',
    }
    return {
      ...base,
      pending,
      pendingCount: pendingChanges?.count || 0,
      pendingSince: pendingChanges?.since || '',
      nextSyncAt: pending ? nextSyncTime() : '',
      syncMode: activeSettings.git.syncMode,
      idleSeconds: activeSettings.git.idleSeconds,
      maxWaitSeconds: activeSettings.git.maxWaitSeconds,
    }
  }

  // 写数据后只记账，不立刻碰 git；真正的提交由空闲计时器或手动同步触发。
  function markDirty(reason) {
    if (activeSettings.mode !== 'git') return false
    if (pendingChanges) {
      pendingChanges.count += 1
      if (reason) pendingChanges.reason = reason
    } else {
      pendingChanges = { count: 1, since: isoNow(), sinceMs: Date.now(), reason: reason || '' }
    }
    if (activeSettings.git.syncMode !== 'immediate') armIdleTimer()
    return true
  }

  // 写完数据后的收尾。idle 模式只记账，立刻把「待同步」状态返回给界面；
  // immediate 模式等这次提交做完再返回，保持旧版「点完就知道推送结果」的语义。
  async function finish(state, reason) {
    if (activeSettings.mode === 'git' && activeSettings.git.syncMode === 'immediate') {
      markDirty(reason)
      await runSync(reason)
      return { ...state, sync: syncState(), settings: publicSettings() }
    }
    markDirty(reason)
    return { ...state, sync: syncState(), settings: publicSettings() }
  }
  // 真正执行一次 add/commit/push。失败不抛给调用方：数据本身已经落盘，
  // 把「推送失败」当成状态返回，前端提示即可。
  function runSync(reason) {
    if (activeSettings.mode !== 'git') return Promise.resolve(null)
    clearIdleTimer()
    const change = pendingChanges
    pendingChanges = null
    const task = syncQueue.then(async () => {
      const settings = activeSettings
      // 空闲/手动这类「调度原因」本身没信息量，换成最近一次改动的描述，
      // 提交历史里才看得出这次同步的是什么。
      const useDetail = change?.reason && (reason === '空闲自动同步' || reason === '手动同步')
      const detail = useDetail ? change.reason : reason
      const suffix = change && change.count > 1 ? `${detail} · ${change.count} 处改动` : detail
      const message = suffix ? `${settings.git.message} · ${suffix}` : settings.git.message
      let record
      try {
        const result = await syncRepo(settings, clip(message, 200))
        record = {
          at: isoNow(),
          ok: true,
          changed: Boolean(result.changed),
          pushed: Boolean(result.pushed),
          commit: result.commit || '',
          branch: result.branch || settings.git.branch,
          message: result.message || '',
        }
      } catch (error) {
        // 失败了就把未同步标记挂回去，让界面继续显示「待同步」，
        // 下次改东西或手动同步时再试。
        if (!pendingChanges && change) pendingChanges = { ...change }
        record = {
          at: isoNow(),
          ok: false,
          changed: false,
          pushed: false,
          commit: '',
          branch: settings.git.branch,
          message: error?.message || '同步失败',
        }
      }
      lastSync = record
      activeSettings = { ...activeSettings, lastSync: record }
      await settingsStore.write(activeSettings).catch(() => {})
      return record
    })
    syncQueue = task.then(() => undefined, () => undefined)
    return task
  }

  async function fileExists(path) {
    try {
      await stat(path)
      return true
    } catch {
      return false
    }
  }

  async function readUpdatedAt(path) {
    try {
      const parsed = JSON.parse(await readFile(path, 'utf8'))
      return typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : ''
    } catch {
      return ''
    }
  }

  /**
   * 切换存储位置时决定谁的数据更新：两个文件都在，就按 updatedAt 取新的那个，
   * 另一个留一份备份。这样来回切模式不会把最近编辑的数据丢掉。
   */
  async function migrateData(from, to) {
    if (!from || !to || from === to) return { migrated: false }
    const fromExists = await fileExists(from)
    const toExists = await fileExists(to)
    if (!fromExists) return { migrated: false }
    await mkdir(dirname(to), { recursive: true })
    if (!toExists) {
      await copyFile(from, to)
      return { migrated: true, direction: 'copy', backup: '' }
    }
    const fromAt = await readUpdatedAt(from)
    const toAt = await readUpdatedAt(to)
    if (toAt >= fromAt) {
      const backup = `${from}.superseded-${Date.now()}.json`
      await copyFile(from, backup).catch(() => {})
      return { migrated: false, direction: 'target-newer', backup }
    }
    const backup = `${to}.superseded-${Date.now()}.json`
    await copyFile(to, backup).catch(() => {})
    await copyFile(from, to)
    return { migrated: true, direction: 'source-newer', backup }
  }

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
  // 模型服务由 DSH 注入：用法与 dsh-codecommit 的 AI 功能一致（ctx.get('llm') +
  // agentDefaultModel.currentSelection()），拿不到时由 ai.js 给出明确错误。
  const getLlm = () => (typeof ctx.get === 'function' ? ctx.get('llm') : ctx.llm)
  const getDefaultModel = () => {
    const model = typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : ctx.agentDefaultModel
    return model?.currentSelection?.()
  }

  async function aiParseResources(input = {}, signal) {
    return parseResourcesWithAi({
      getLlm,
      getModel: getDefaultModel,
      text: input.text,
      signal,
    })
  }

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
    const completedToday = todos.filter(todo => todo.done && String(todo.doneAt).slice(0, 10) === today).length
    // 未完成的 P1（立刻做）默认今天要做，计入「今天到期」；已经到期日是今天的 P1 不重复计。
    const p1Open = open.filter(todo => resolvePriority(todo.priority) === 'p1').length
    const dueTodayNatural = open.filter(todo => todo.due === today).length
    const p1ExtraToday = open.filter(todo => resolvePriority(todo.priority) === 'p1' && todo.due !== today).length
    return {
      todos: todos.length,
      openTodos: open.length,
      doneTodos: todos.length - open.length,
      doneToday: completedToday,
      completedToday,
      p1Open,
      p1ExtraToday,
      dueToday: dueTodayNatural + p1ExtraToday,
      dueTodayNatural,
      overdue: open.filter(todo => todo.due && todo.due < today).length,
      noProject: open.filter(todo => !todo.projectId).length,
      projects: projects.length,
      activeProjects: projects.filter(project => project.status === 'active').length,
      linkedProjects: projects.filter(project => project.workspaces.length > 0).length,
      today,
    }
  }

  async function view() {
    await ready()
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
    // 视图也顺手重排一遍 P1 序号：手改过数据文件或老数据缺号时，
    // 界面照样显示连续的 1..N，绝不把 1、3、8 这种跳号摆出来。
    syncP1Orders(todos)
    todos.sort(compareTodos)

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
        // 项目按待办数量排序：未完成多的排前，其次总条数多的，再按状态和更新时间。
        const openDiff = (right.counts.open || 0) - (left.counts.open || 0)
        if (openDiff !== 0) return openDiff
        const totalDiff = (right.counts.total || 0) - (left.counts.total || 0)
        if (totalDiff !== 0) return totalDiff
        const rank = (STATUS_RANK[left.status] ?? 1) - (STATUS_RANK[right.status] ?? 1)
        if (rank !== 0) return rank
        return String(right.updatedAt || '').localeCompare(String(left.updatedAt || ''))
      })

    return {
      todos,
      projects,
      tags: data.tags.map(tag => ({ ...tag })),
      // 周报模板和参数说明一起下发：界面上的「可用参数」表不需要在前端再抄一份，
      // 免得代码认的变量和文档写的变量各说一套。
      report: {
        template: data.template,
        defaultTemplate: DEFAULT_TEMPLATE,
        variables: TEMPLATE_VARIABLES,
        filesDir: join(dirname(store.getFilePath()), 'reports'),
      },
      workspaces,
      stats: stats(data.todos, data.projects),
      dataPath: store.getFilePath(),
      settings: publicSettings(),
      // 本地模式下没有「同步」这回事，别把上一次 git 的结果挂在这里误导界面。
      sync: syncState(),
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
    await ready()
    const title = requireText(input.title, '待办标题', MAX_TITLE)
    const wantedOrder = 'p1Order' in input ? asP1Order(input.p1Order) : 0
    const patch = {
      id: newId('t'),
      title,
      note: optionalText(input.note, '备注', MAX_NOTE),
      link: optionalText(input.link, '待办链接', MAX_LINK),
      p1Order: 0,
      category: asCategory(input.category),
      priority: asPriority(input.priority),
      hours: asHours(input.hours),
      due: asDue(input.due),
      projectId: '',
      tags: [],
      done: input.done === true,
      doneAt: '',
      createdAt: isoNow(),
      updatedAt: isoNow(),
    }
    await store.mutate(data => {
      patch.projectId = resolveProjectId(data, input.projectId)
      if (input.tags !== undefined) patch.tags = resolveTagIds(data, input.tags)
      assertRequirement(patch)
      if (patch.done) patch.doneAt = isoNow()
      data.todos.push(patch)
      // 新建的 P1 默认排在 P1 队尾；显式给了 p1Order 就插到那个位置，其他顺延。
      syncP1Orders(data.todos, wantedOrder > 0 ? { id: patch.id, position: wantedOrder } : null)
    })
    const state = await view()
    return finish({ todo: state.todos.find(todo => todo.id === patch.id) ?? null, ...state }, `新增待办 ${title}`)
  }

  async function updateTodo(input = {}) {
    await ready()
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少待办 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const todo = findTodo(data, id)
      const wantedOrder = 'p1Order' in input ? asP1Order(input.p1Order) : 0
      if ('title' in input) todo.title = requireText(input.title, '待办标题', MAX_TITLE)
      if ('note' in input) todo.note = optionalText(input.note, '备注', MAX_NOTE)
      if ('link' in input) todo.link = optionalText(input.link, '待办链接', MAX_LINK)
      if ('category' in input) todo.category = asCategory(input.category)
      if ('priority' in input) todo.priority = asPriority(input.priority)
      if ('hours' in input) todo.hours = asHours(input.hours)
      if ('due' in input) todo.due = asDue(input.due)
      if ('projectId' in input) todo.projectId = resolveProjectId(data, input.projectId)
      if ('tags' in input) todo.tags = resolveTagIds(data, input.tags)
      if ('done' in input) {
        todo.done = input.done === true
        todo.doneAt = todo.done ? isoNow() : ''
      }
      // 顺序很重要：必须在所有字段写完之后再校验，否则改成「需求」时
      // 同一请求里带上的工时和到期时间还没落进 todo。
      assertRequirement(todo)
      todo.updatedAt = isoNow()
      // p1Order 必须在 priority / done 改完之后才重排：同一次请求里
      // 把 p2 升成 P1 再指定序号，也能落到正确的位置。
      syncP1Orders(data.todos, wantedOrder > 0 ? { id: todo.id, position: wantedOrder } : null)
    })
    return finish(await view(), '更新待办')
  }

  async function removeTodo(input = {}) {
    await ready()
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少待办 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const index = data.todos.findIndex(todo => todo.id === id)
      if (index < 0) throw new WorkbenchError('这条待办不存在，可能已被删除。', 'TODO_NOT_FOUND', 404)
      data.todos.splice(index, 1)
      // 删掉一条 P1 后，剩下的重新从 1 连续编号。
      syncP1Orders(data.todos)
    })
    return finish(await view(), '删除待办')
  }

  function findTag(data, id) {
    const tag = data.tags.find(item => item.id === id)
    if (!tag) throw new WorkbenchError('这个标签不存在，可能已被删除。', 'TAG_NOT_FOUND', 404)
    return tag
  }

  async function createTag(input = {}) {
    await ready()
    const name = requireText(input.name, '标签名称', MAX_TAG_NAME)
    const color = asTagColor(input.color)
    let created = null
    await store.mutate(data => {
      if (data.tags.length >= MAX_TAGS) {
        throw new WorkbenchError(`标签最多 ${MAX_TAGS} 个，先删掉不用的。`, 'TAG_LIMIT')
      }
      assertTagNameFree(data, name)
      created = { id: newId('g'), name, color, createdAt: isoNow() }
      data.tags.push(created)
    })
    const state = await view()
    return finish({ tag: created, ...state }, `新增标签 ${name}`)
  }

  async function updateTag(input = {}) {
    await ready()
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少标签 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const tag = findTag(data, id)
      if ('name' in input) {
        const name = requireText(input.name, '标签名称', MAX_TAG_NAME)
        assertTagNameFree(data, name, id)
        tag.name = name
      }
      if ('color' in input) tag.color = asTagColor(input.color)
    })
    return finish(await view(), '更新标签')
  }

  async function removeTag(input = {}) {
    await ready()
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少标签 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const index = data.tags.findIndex(tag => tag.id === id)
      if (index < 0) throw new WorkbenchError('这个标签不存在，可能已被删除。', 'TAG_NOT_FOUND', 404)
      data.tags.splice(index, 1)
      // 标签定义没了，待办上的引用也要一起摘掉，否则卡片上会留一个无主的色点。
      for (const todo of data.todos) {
        if (todo.tags.includes(id)) todo.tags = todo.tags.filter(item => item !== id)
      }
    })
    return finish(await view(), '删除标签')
  }

  async function createProject(input = {}) {
    await ready()
    const name = requireText(input.name, '项目名称', MAX_NAME)
    const patch = {
      id: newId('p'),
      name,
      shortName: asShortName(input.shortName),
      description: optionalText(input.description, '项目描述', MAX_DESCRIPTION),
      note: optionalText(input.note, '项目笔记', MAX_PROJECT_NOTE),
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
    return finish({ project: state.projects.find(project => project.id === patch.id) ?? null, ...state }, `新增项目 ${name}`)
  }

  async function updateProject(input = {}) {
    await ready()
    const id = typeof input.id === 'string' ? input.id : ''
    if (!id) throw new WorkbenchError('缺少项目 ID。', 'MISSING_ID')
    await store.mutate(data => {
      const project = findProject(data, id)
      if ('name' in input) project.name = requireText(input.name, '项目名称', MAX_NAME)
      if ('shortName' in input) project.shortName = asShortName(input.shortName)
      if ('description' in input) project.description = optionalText(input.description, '项目描述', MAX_DESCRIPTION)
      if ('note' in input) project.note = optionalText(input.note, '项目笔记', MAX_PROJECT_NOTE)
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
    return finish(await view(), '更新项目')
  }

  async function removeProject(input = {}) {
    await ready()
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
    return finish({ unlinked, ...await view() }, '删除项目')
  }

  async function previewReport(input = {}) {
    await ready()
    const data = await store.read()
    const plan = buildWeekPlan({
      todos: data.todos,
      projects: data.projects,
      tags: data.tags,
      template: data.template,
      weekOffset: input.weekOffset,
    })
    // 变量声明和这份模板对不上时提示一下：多半是打错字，不打断导出。
    return plan
  }

  /**
   * 导出落到数据文件旁边的 reports/ 目录：git 模式下这份周报会跟着数据一起提交，
   * 换机器也能拿到历史周报。文件名固定按周，重复导出覆盖当周那份。
   */
  async function exportReport(input = {}) {
    await ready()
    const data = await store.read()
    const plan = buildWeekPlan({
      todos: data.todos,
      projects: data.projects,
      tags: data.tags,
      template: data.template,
      weekOffset: input.weekOffset,
    })
    const dir = join(dirname(store.getFilePath()), 'reports')
    await mkdir(dir, { recursive: true })
    const path = join(dir, exportFileName(plan.week))
    await writeFile(path, plan.markdown.endsWith('\n') ? plan.markdown : `${plan.markdown}\n`, 'utf8')
    markDirty(`导出周报 ${plan.week.label}`)
    return { ...plan, path, sync: syncState() }
  }

  async function saveTemplate(input = {}) {
    await ready()
    const body = input.reset === true ? DEFAULT_TEMPLATE : normalizeTemplate(input.body)
    await store.mutate(data => {
      data.template = body
    })
    return finish({ template: body, ...await view() }, input.reset === true ? '恢复默认周报模板' : '更新周报模板')
  }

  async function getSettings() {
    await ready()
    return { settings: publicSettings(), sync: syncState() }
  }

  /**
   * 保存存储配置。切到 git 时先 ensureRepo：目录不可用 / 远端不可达就在
   * 落盘前抛错，用户改坏的配置不会把工作台锁在打不开的状态。
   */
  async function saveSettings(input = {}) {
    await ready()
    const merged = {
      ...activeSettings,
      ...input,
      git: {
        ...activeSettings.git,
        ...(input.git && typeof input.git === 'object' ? input.git : {}),
      },
      lastSync: activeSettings.lastSync,
    }
    const next = normalizeSettings(merged)
    if (next.mode === 'git') await ensureRepo(next)

    const previousPath = store.getFilePath()
    const wasMode = activeSettings.mode
    const nextPath = resolveDataPath(next, localPath)
    let migration = { migrated: false }
    if (nextPath !== previousPath) migration = await migrateData(previousPath, nextPath)

    activeSettings = next
    await settingsStore.write(next)
    store.setFilePath(nextPath)
    await store.reload()
    lastSync = next.lastSync ?? null

    if (next.mode === 'git') {
      // 换目录、刚切到 git、或者本来就有待同步改动：立刻落成一次提交。
      // 只是改了「空闲秒数」这类参数时不要顺手 flush，否则 pendingChanges
      // 会被清掉，攒着的改动就永远等不到提交了。
      if (nextPath !== previousPath || wasMode !== 'git') {
        await runSync('切换数据仓库')
        return { ...await view(), migration, settings: publicSettings() }
      }
      // 只是改了同步参数：保留待同步标记，按新参数重新计时。
      armIdleTimer()
      return { ...await view(), migration, sync: syncState(), settings: publicSettings() }
    }

    // 切回本地：之前攒的 git 改动已经不归这里管了，清掉计时器别再触发。
    clearIdleTimer()
    pendingChanges = null
    return { ...await view(), migration, sync: null, settings: publicSettings() }
  }

  async function testGit(input = {}) {
    await ready()
    const merged = {
      ...activeSettings,
      ...input,
      git: {
        ...activeSettings.git,
        ...(input.git && typeof input.git === 'object' ? input.git : {}),
      },
    }
    return testConnection(normalizeSettings(merged))
  }

  async function syncNow() {
    await ready()
    if (activeSettings.mode !== 'git') {
      throw new WorkbenchError('当前是本地模式，先把数据存储切到 Git 仓库。', 'NOT_GIT_MODE', 400)
    }
    await runSync('手动同步')
    // view() 里的 sync 已经是 syncState()，带上最新的 ok / pending，别再覆盖成裸记录。
    return view()
  }

  return {
    view,
    listWorkspaces,
    createTodo,
    updateTodo,
    removeTodo,
    createTag,
    updateTag,
    removeTag,
    createProject,
    updateProject,
    removeProject,
    getSettings,
    saveSettings,
    testGit,
    syncNow,
    previewReport,
    exportReport,
    saveTemplate,
    aiParseResources,
    get dataPath() {
      return store.getFilePath()
    },
  }
}
