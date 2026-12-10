import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchService } from '../lib/service.js'

const gitReady = (() => {
  try {
    execFileSync('git', ['--version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
})()

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
}

async function setup(options = {}) {
  const base = await mkdtemp(join(tmpdir(), 'dsh-wb-git-'))
  const remote = join(base, 'remote.git')
  if (options.bare !== false) execFileSync('git', ['init', '--bare', remote], { stdio: 'ignore' })
  const repoDir = join(base, 'repo')
  const service = createWorkbenchService({
    ctx: { get: () => undefined },
    options: {
      filePath: join(base, 'local', 'data.json'),
      settingsPath: join(base, 'config.json'),
    },
  })
  return { base, remote, repoDir, service }
}

// git 操作耗时不稳定（Windows + 杀软下能到几秒），等条件成立而不是等固定时间。
async function waitFor(check, timeout = 20000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    // 仓库可能还没有第一个提交，git log 会直接报错，当成「还没就绪」。
    try {
      if (await check()) return true
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  return false
}

function gitSettings(repoDir, remote, extra = {}) {
  return {
    mode: 'git',
    git: {
      remote,
      dir: repoDir,
      branch: 'main',
      fileName: 'data.json',
      authorName: '测试',
      authorEmail: 'test@example.com',
      autoPush: true,
      message: 'chore: update workbench data',
      // 这些用例验证的是「git 本身做得对不对」，所以固定成立刻同步；
      // 空闲合并的时机在下面单独测。
      syncMode: 'immediate',
      ...extra,
    },
  }
}

test('切到 git 模式：建仓库、数据写进仓库、提交并推送', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  const state = await service.saveSettings(gitSettings(repoDir, remote))
  assert.equal(state.settings.mode, 'git')
  assert.equal(state.dataPath, join(repoDir, 'data.json'))
  assert.equal(state.settings.git.dir, repoDir)

  const created = await service.createTodo({ title: '写 README' })
  assert.equal(created.sync.ok, true, created.sync.message)
  assert.equal(created.sync.changed, true)
  assert.equal(created.sync.pushed, true)
  assert.match(created.sync.commit, /^[0-9a-f]{4,}$/)

  const data = JSON.parse(await readFile(join(repoDir, 'data.json'), 'utf8'))
  assert.equal(data.todos.length, 1)
  assert.equal(data.todos[0].title, '写 README')

  assert.match(git(repoDir, ['log', '--oneline']), /新增待办/)
  assert.match(git(remote, ['log', '--oneline', 'main']), /新增待办/)
})

test('没有变更时跳过提交', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  await service.saveSettings(gitSettings(repoDir, remote))
  await service.createTodo({ title: '一条待办' })
  const before = git(repoDir, ['rev-parse', 'HEAD'])

  const state = await service.syncNow()
  assert.equal(state.sync.ok, true)
  assert.equal(state.sync.changed, false)
  assert.equal(git(repoDir, ['rev-parse', 'HEAD']), before)
})

test('关闭自动推送时只提交到本地', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  await service.saveSettings(gitSettings(repoDir, remote, { autoPush: false }))
  const created = await service.createTodo({ title: '本地提交' })
  assert.equal(created.sync.ok, true)
  assert.equal(created.sync.changed, true)
  assert.equal(created.sync.pushed, false)
  assert.match(created.sync.message, /自动推送已关闭/)
  // 本地有提交，远端还是空的
  assert.match(git(repoDir, ['log', '--oneline']), /新增待办/)
  assert.throws(() => git(remote, ['log', '--oneline', 'main']))
})

test('不配远端时只建本地仓库', { skip: !gitReady }, async () => {
  const { repoDir, service } = await setup({ bare: false })
  const state = await service.saveSettings(gitSettings(repoDir, ''))
  assert.equal(state.settings.mode, 'git')
  const created = await service.createTodo({ title: '离线仓库' })
  assert.equal(created.sync.ok, true)
  assert.equal(created.sync.pushed, false)
  assert.match(created.sync.message, /未配置远端地址/)
  assert.match(git(repoDir, ['log', '--oneline']), /新增待办/)
})

test('切回本地模式会把数据带回本地文件', { skip: !gitReady }, async () => {
  const { base, remote, repoDir, service } = await setup()
  await service.saveSettings(gitSettings(repoDir, remote))
  await service.createTodo({ title: '仓库里的待办' })

  const back = await service.saveSettings({ mode: 'local' })
  assert.equal(back.settings.mode, 'local')
  const localFile = join(base, 'local', 'data.json')
  assert.equal(back.dataPath, localFile)
  const data = JSON.parse(await readFile(localFile, 'utf8'))
  assert.equal(data.todos[0].title, '仓库里的待办')

  const created = await service.createTodo({ title: '本地待办' })
  assert.equal(created.sync, null)
  assert.equal(created.settings.mode, 'local')
})

test('远端不可达时保存失败，模式仍是本地', { skip: !gitReady }, async () => {
  const { base, repoDir, service } = await setup({ bare: false })
  await assert.rejects(
    () => service.saveSettings(gitSettings(repoDir, join(base, 'missing.git'))),
    /无法访问远端仓库/,
  )
  const state = await service.getSettings()
  assert.equal(state.settings.mode, 'local')
})

test('目录里已有非仓库文件时拒绝切换', { skip: !gitReady }, async () => {
  const { base, repoDir, service } = await setup({ bare: false })
  const fs = await import('node:fs/promises')
  await fs.mkdir(repoDir, { recursive: true })
  await fs.writeFile(join(repoDir, 'random.txt'), 'x', 'utf8')
  await assert.rejects(() => service.saveSettings(gitSettings(repoDir, '')), /不是 git 仓库/)
})

test('测试连接会报告 git 版本与远端状态', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  const result = await service.testGit(gitSettings(repoDir, remote))
  assert.equal(result.ok, true)
  assert.match(result.gitVersion, /^git version/)
  assert.equal(result.remoteOk, true)
  assert.match(result.message, /空仓库|个分支/)
})

test('空闲模式下多次改动合并成一次提交', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  // 先在本地有一条数据，切过去时迁移并提交一次，后面才好数提交次数
  await service.createTodo({ title: '本地先有一条' })
  await service.saveSettings(gitSettings(repoDir, remote, {
    syncMode: 'idle', idleSeconds: 1, maxWaitSeconds: 5,
  }))

  const created = await service.createTodo({ title: '第一条' })
  assert.equal(created.sync.pending, true, '写完应该挂着待同步')
  assert.equal(created.sync.pendingCount, 1)
  assert.ok(created.sync.nextSyncAt, '应给出预计同步时间')

  // 还没到空闲时间，仓库里只有切换数据仓库那一次提交
  assert.equal(git(repoDir, ['log', '--oneline']).split('\n').length, 1)

  await service.createTodo({ title: '第二条' })
  await service.createTodo({ title: '第三条' })
  const dirty = await service.view()
  assert.equal(dirty.sync.pending, true)
  assert.equal(dirty.sync.pendingCount, 3)

  const committed = await waitFor(() => git(repoDir, ['log', '--oneline']).split('\n').length >= 2)
  assert.ok(committed, '空闲计时器应该触发一次同步')

  const subjects = git(repoDir, ['log', '--oneline']).split('\n')
  assert.equal(subjects.length, 2, '三次改动应只产生一次提交')
  assert.match(git(repoDir, ['log', '-1', '--pretty=%s']), /3 处改动/)

  // commit 先于 push，远端要多等一会儿
  const pushed = await waitFor(() => git(remote, ['log', '--oneline', 'main']).includes('3 处改动'))
  assert.ok(pushed, '空闲同步应该把提交推到远端')

  const settled = await waitFor(async () => /已提交并推送/.test((await service.view()).sync.message))
  assert.ok(settled, '同步完成后状态应变成已提交并推送')
  const after = await service.view()
  assert.equal(after.sync.pending, false)
  assert.equal(after.sync.ok, true)
  assert.equal(after.sync.pushed, true)
})

test('手动同步会立刻提交攒下的改动', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  await service.saveSettings(gitSettings(repoDir, remote, {
    syncMode: 'idle', idleSeconds: 3600, maxWaitSeconds: 3600,
  }))
  const created = await service.createTodo({ title: '等不及空闲' })
  assert.equal(created.sync.pending, true)

  const state = await service.syncNow()
  assert.equal(state.sync.pending, false)
  assert.equal(state.sync.ok, true)
  assert.equal(state.sync.pushed, true)
  assert.match(git(repoDir, ['log', '-1', '--pretty=%s']), /新增待办/)
  assert.match(git(remote, ['log', '--oneline', 'main']), /新增待办/)
})

test('重启后会把上次没来得及同步的改动补上', { skip: !gitReady }, async () => {
  const { base, remote, repoDir, service } = await setup()
  await service.saveSettings(gitSettings(repoDir, remote, {
    syncMode: 'idle', idleSeconds: 3600, maxWaitSeconds: 3600,
  }))
  await service.createTodo({ title: '退出前没同步' })
  // 模拟进程退出：换一个实例读同一份配置和仓库
  const reopened = createWorkbenchService({
    ctx: { get: () => undefined },
    options: {
      filePath: join(base, 'local', 'data.json'),
      settingsPath: join(base, 'config.json'),
    },
  })
  await reopened.view()
  const synced = await waitFor(() => git(repoDir, ['log', '-1', '--pretty=%s']).includes('启动补同步'))
  assert.ok(synced, '重启后应该把没提交的改动补上')
  const pushed = await waitFor(() => git(remote, ['log', '--oneline', 'main']).includes('启动补同步'))
  assert.ok(pushed, '补同步也要推到远端')
})

test('只改同步参数不会把攒着的改动弄丢', { skip: !gitReady }, async () => {
  const { remote, repoDir, service } = await setup()
  await service.saveSettings(gitSettings(repoDir, remote, {
    syncMode: 'idle', idleSeconds: 3600, maxWaitSeconds: 3600,
  }))
  await service.createTodo({ title: '先攒着' })

  // 把空闲时间改短，路径没变、也没换仓库
  const saved = await service.saveSettings(gitSettings(repoDir, remote, {
    syncMode: 'idle', idleSeconds: 2, maxWaitSeconds: 3600,
  }))
  assert.equal(saved.sync.pending, true, '待同步标记不能被配置变更清掉')

  const flushed = await waitFor(() => git(repoDir, ['log', '-1', '--pretty=%s']).includes('新增待办'))
  assert.ok(flushed, '按新的空闲时间应该完成同步')
  assert.match(git(repoDir, ['log', '-1', '--pretty=%s']), /新增待办/)
})
