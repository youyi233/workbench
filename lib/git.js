import { execFile } from 'node:child_process'
import { mkdir, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { WorkbenchError } from './util.js'

// push 走网络，慢的时候比本地 git 命令久得多；超过这个时间就认为卡住了。
const GIT_TIMEOUT = 120000

function run(args, cwd) {
  return new Promise((resolve, reject) => {
    execFile('git', args, {
      cwd,
      timeout: GIT_TIMEOUT,
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      // 没有终端可交互：私有仓库缺凭据时直接失败，而不是挂在这里等输入。
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }, (error, stdout, stderr) => {
      if (error) {
        const detail = String(stderr || stdout || error.message || '').trim()
        reject(new WorkbenchError(detail || 'git 命令执行失败。', 'GIT_FAILED', 502))
        return
      }
      resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') })
    })
  })
}

async function pathExists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

async function isRepo(dir) {
  return pathExists(join(dir, '.git'))
}

async function isEmptyDir(dir) {
  try {
    const entries = await readdir(dir)
    return entries.length === 0
  } catch (error) {
    if (error?.code === 'ENOENT') return true
    throw error
  }
}

async function currentBranch(dir) {
  const { stdout } = await run(['rev-parse', '--abbrev-ref', 'HEAD'], dir)
  return stdout.trim()
}

async function hasCommit(dir) {
  try {
    await run(['rev-parse', '--verify', 'HEAD'], dir)
    return true
  } catch {
    return false
  }
}

async function branchExists(dir, branch) {
  try {
    await run(['rev-parse', '--verify', `refs/heads/${branch}`], dir)
    return true
  } catch {
    return false
  }
}

async function remoteHasHeads(remote) {
  const { stdout } = await run(['ls-remote', '--heads', remote])
  return stdout.trim().length > 0
}

async function ensureRemote(dir, remote) {
  if (!remote) return
  const { stdout } = await run(['remote'], dir)
  const names = stdout.split('\n').map(item => item.trim()).filter(Boolean)
  if (names.includes('origin')) {
    const { stdout: current } = await run(['remote', 'get-url', 'origin'], dir)
    if (current.trim() !== remote) await run(['remote', 'set-url', 'origin', remote], dir)
    return
  }
  await run(['remote', 'add', 'origin', remote], dir)
}

/**
 * 确保目录是一个能用分支工作的 git 仓库：
 * - 新目录：远端有提交就 clone，否则 init（远端为空仓库也走 init）
 * - 已有仓库：沿用当前分支，不强切，避免把用户 checkout 的分支切走
 * 返回实际使用的分支名，后续 commit / push 都以它为准。
 */
export async function ensureRepo(settings) {
  const { dir, branch, remote } = settings.git
  await mkdir(dir, { recursive: true })

  let created = ''
  if (!(await isRepo(dir))) {
    if (!(await isEmptyDir(dir))) {
      throw new WorkbenchError(
        `目录 ${dir} 里已有文件但不是 git 仓库。请换一个空目录，或先把这个目录变成仓库。`,
        'DIR_NOT_EMPTY',
      )
    }
    let hasHeads = false
    if (remote) {
      try {
        hasHeads = await remoteHasHeads(remote)
      } catch (error) {
        throw new WorkbenchError(`无法访问远端仓库：${error.message}`, 'REMOTE_UNREACHABLE', 502)
      }
    }
    if (hasHeads) {
      await run(['clone', remote, dir])
      created = 'clone'
    } else {
      await run(['init'], dir)
      created = 'init'
    }
  }

  await ensureRemote(dir, remote)

  let actual = 'HEAD'
  if (!(await hasCommit(dir))) {
    // 空仓库：第一次提交前先把默认分支名改好。
    await run(['symbolic-ref', 'HEAD', `refs/heads/${branch}`], dir)
    actual = branch
  } else {
    actual = await currentBranch(dir)
    if (created === 'clone' && actual !== branch && actual !== 'HEAD') {
      // clone 下来通常是远端默认分支（master / main），按用户配置对齐一次。
      if (await branchExists(dir, branch)) await run(['checkout', branch], dir)
      else await run(['checkout', '-b', branch], dir)
      actual = branch
    }
  }

  return { dir, branch: actual, created }
}

export async function gitVersion() {
  const { stdout } = await run(['--version'])
  return stdout.trim()
}

/**
 * 把数据文件提交并（可选）推送。commit 用 -c 临时指定身份，
 * 不写进仓库配置，也不依赖这台机器是否配过 git user。
 */
export async function syncRepo(settings, message) {
  const repo = await ensureRepo(settings)
  const { dir, branch } = repo
  const git = settings.git

  await run(['add', '-A'], dir)
  const { stdout: status } = await run(['status', '--porcelain'], dir)
  if (!status.trim()) {
    return { ok: true, changed: false, pushed: false, commit: '', branch, message: '数据没有变化，跳过提交' }
  }

  await run([
    '-c', `user.name=${git.authorName}`,
    '-c', `user.email=${git.authorEmail}`,
    'commit', '-m', message || git.message,
  ], dir)

  const { stdout: sha } = await run(['rev-parse', '--short', 'HEAD'], dir)
  const commit = sha.trim()

  if (!git.autoPush) {
    return { ok: true, changed: true, pushed: false, commit, branch, message: '已提交到本地仓库（自动推送已关闭）' }
  }
  if (!git.remote) {
    return { ok: true, changed: true, pushed: false, commit, branch, message: '已提交到本地仓库（未配置远端地址，跳过推送）' }
  }

  await run(['push', '-u', 'origin', branch], dir)
  return { ok: true, changed: true, pushed: true, commit, branch, message: '已提交并推送' }
}

/**
 * 仓库里有没有还没提交的改动。用于「上次会话没来得及同步就退出了」的补同步，
 * 只读判断，不动文件。
 */
export async function hasPendingChanges(settings) {
  const dir = settings.git.dir
  try {
    if (!await isRepo(dir)) return false
    const { stdout } = await run(['status', '--porcelain'], dir)
    return Boolean(stdout.trim())
  } catch {
    return false
  }
}

/**
 * 只做检查，不改动目录内容：git 是否可用、目录能否用、远端能否访问。
 * 不 clone、不 init，避免用户点一下「测试」就在磁盘上留下仓库。
 */
export async function testConnection(settings) {
  const version = await gitVersion()
  const { dir, remote, branch } = settings.git
  const result = {
    ok: true,
    gitVersion: version,
    dir,
    branch,
    isRepo: await isRepo(dir),
    remoteOk: null,
    message: '',
  }
  if (remote) {
    try {
      const heads = await run(['ls-remote', '--heads', remote])
      result.remoteOk = true
      const count = heads.stdout.split('\n').filter(Boolean).length
      result.message = count > 0 ? `远端可访问，有 ${count} 个分支` : '远端可访问，还是空仓库'
    } catch (error) {
      result.ok = false
      result.remoteOk = false
      result.message = `远端不可访问：${error.message}`
    }
  } else {
    result.message = '未配置远端地址，只会创建本地仓库'
  }
  return result
}
