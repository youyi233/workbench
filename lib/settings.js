import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join } from 'node:path'
import { WorkbenchError } from './util.js'

export const MODES = ['local', 'git']
export const SYNC_MODES = ['idle', 'immediate']
export const DEFAULT_CONFIG_PATH = join(homedir(), '.dsh-workbench', 'config.json')
export const DEFAULT_REPO_DIR = join(homedir(), '.dsh-workbench', 'repo')
export const DEFAULT_FILE_NAME = 'data.json'
export const DEFAULT_IDLE_SECONDS = 30
export const DEFAULT_MAX_WAIT_SECONDS = 300

const MAX_REMOTE = 500
const MAX_BRANCH = 120
const MAX_AUTHOR = 100
const MAX_EMAIL = 200
const MAX_MESSAGE = 200
const MAX_IDLE_SECONDS = 3600

export function defaultSettings() {
  return {
    mode: 'local',
    git: {
      remote: '',
      dir: DEFAULT_REPO_DIR,
      branch: 'main',
      fileName: DEFAULT_FILE_NAME,
      authorName: 'DSH Workbench',
      authorEmail: 'workbench@localhost',
      autoPush: true,
      message: 'chore: update workbench data',
      // 自动同步时机：idle = 停手一段时间后再同步，immediate = 每次改动立刻同步
      syncMode: 'idle',
      idleSeconds: DEFAULT_IDLE_SECONDS,
      maxWaitSeconds: DEFAULT_MAX_WAIT_SECONDS,
    },
    lastSync: null,
  }
}

function text(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function expandHome(value) {
  const path = String(value || '').trim()
  if (!path) return ''
  if (path === '~') return homedir()
  if (path.startsWith('~/') || path.startsWith('~\\')) return join(homedir(), path.slice(2))
  return path
}

// 数据文件名只能是仓库根目录下的一个 .json，避免 " fileName: ../../etc/x " 这种越界写法。
function asFileName(value) {
  const name = text(value, 120)
  if (!name) return DEFAULT_FILE_NAME
  if (/[\\/:*?"<>|]/.test(name) || name === '.' || name === '..' || !/\.json$/i.test(name)) {
    throw new WorkbenchError('数据文件名必须是仓库根目录下的 .json 文件，例如 data.json。', 'INVALID_FILE_NAME')
  }
  return name
}

function asBranch(value) {
  const branch = text(value, MAX_BRANCH) || 'main'
  if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.startsWith('-') || branch.startsWith('/') || branch.endsWith('/')) {
    throw new WorkbenchError('分支名只能包含字母、数字、点、下划线、斜杠和短横线。', 'INVALID_BRANCH')
  }
  return branch
}

function asDir(value) {
  const dir = expandHome(value)
  if (!dir) return DEFAULT_REPO_DIR
  if (!isAbsolute(dir)) {
    throw new WorkbenchError('仓库目录必须是绝对路径，例如 D:\\workbench-repo 或 /home/me/workbench-repo。', 'INVALID_DIR')
  }
  return dir
}

function asSeconds(value, fallback, label) {
  if (value === undefined || value === null || value === '') return fallback
  const number = Number(value)
  if (!Number.isFinite(number) || number < 1 || number > MAX_IDLE_SECONDS) {
    throw new WorkbenchError(`${label}需要是 1 到 ${MAX_IDLE_SECONDS} 之间的秒数。`, 'INVALID_SECONDS')
  }
  return Math.round(number)
}

// 只做「这些值是否可用」的判断，不碰磁盘；真正 clone/init 在 lib/git.js 里做。
export function normalizeSettings(input = {}) {
  const settings = defaultSettings()
  const raw = input && typeof input === 'object' ? input : {}
  if (MODES.includes(raw.mode)) settings.mode = raw.mode

  const git = raw.git && typeof raw.git === 'object' ? raw.git : {}
  settings.git.remote = text(git.remote, MAX_REMOTE)
  settings.git.dir = asDir(git.dir)
  settings.git.branch = asBranch(git.branch)
  settings.git.fileName = asFileName(git.fileName)
  settings.git.authorName = text(git.authorName, MAX_AUTHOR) || 'DSH Workbench'
  settings.git.authorEmail = text(git.authorEmail, MAX_EMAIL) || 'workbench@localhost'
  settings.git.autoPush = git.autoPush !== false
  settings.git.message = text(git.message, MAX_MESSAGE) || 'chore: update workbench data'
  settings.git.syncMode = SYNC_MODES.includes(git.syncMode) ? git.syncMode : 'idle'
  settings.git.idleSeconds = asSeconds(git.idleSeconds, DEFAULT_IDLE_SECONDS, '空闲等待时间')
  settings.git.maxWaitSeconds = asSeconds(git.maxWaitSeconds, DEFAULT_MAX_WAIT_SECONDS, '最长等待时间')

  if (raw.lastSync && typeof raw.lastSync === 'object') {
    settings.lastSync = {
      at: typeof raw.lastSync.at === 'string' ? raw.lastSync.at : '',
      ok: raw.lastSync.ok === true,
      changed: raw.lastSync.changed === true,
      pushed: raw.lastSync.pushed === true,
      commit: typeof raw.lastSync.commit === 'string' ? raw.lastSync.commit : '',
      message: typeof raw.lastSync.message === 'string' ? raw.lastSync.message.slice(0, 500) : '',
    }
  }
  return settings
}

export function resolveDataPath(settings, localPath) {
  if (settings.mode === 'git') return join(settings.git.dir, settings.git.fileName)
  return localPath
}

export function createSettingsStore(options = {}) {
  const filePath = options.filePath || DEFAULT_CONFIG_PATH
  let cache = null
  let queue = Promise.resolve()

  async function readFromDisk() {
    let text
    try {
      text = await readFile(filePath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return defaultSettings()
      throw new WorkbenchError(`无法读取工作台配置：${error.message}`, 'SETTINGS_READ_FAILED', 500)
    }
    if (!text.trim()) return defaultSettings()
    try {
      return normalizeSettings(JSON.parse(text))
    } catch {
      // 配置坏了就回到默认（本地模式），数据文件本身不受影响。
      return defaultSettings()
    }
  }

  async function read() {
    if (!cache) cache = await readFromDisk()
    return cache
  }

  async function write(next) {
    const settings = normalizeSettings(next)
    const task = queue.then(async () => {
      await mkdir(dirname(filePath), { recursive: true })
      const temp = `${filePath}.${process.pid}.tmp`
      await writeFile(temp, `${JSON.stringify(settings, null, 2)}\n`, 'utf8')
      await rename(temp, filePath)
      cache = settings
      return settings
    })
    queue = task.then(() => undefined, () => undefined)
    return task
  }

  return {
    filePath,
    read,
    write,
    async reload() {
      cache = null
      return read()
    },
    async peek() {
      return cache || read()
    },
  }
}
