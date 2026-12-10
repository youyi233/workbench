import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSettings, normalizeSettings, resolveDataPath } from '../lib/settings.js'

test('默认是本地模式，git 配置有一份可用的初始值', () => {
  const settings = defaultSettings()
  assert.equal(settings.mode, 'local')
  assert.equal(settings.git.branch, 'main')
  assert.equal(settings.git.fileName, 'data.json')
  assert.equal(settings.git.autoPush, true)
  assert.equal(settings.git.authorName, 'DSH Workbench')
  assert.ok(settings.git.dir.includes('dsh-workbench'))
})

test('未知模式回落为本地模式', () => {
  const settings = normalizeSettings({ mode: 'cloud' })
  assert.equal(settings.mode, 'local')
})

test('git 模式保留用户填的每一项', () => {
  const settings = normalizeSettings({
    mode: 'git',
    git: {
      remote: 'git@github.com:youyi233/workbench-data.git',
      dir: 'D:\\workbench-repo',
      branch: 'workbench',
      fileName: 'store.json',
      authorName: '张三',
      authorEmail: 'zhangsan@example.com',
      autoPush: false,
      message: 'chore: sync',
    },
  })
  assert.equal(settings.mode, 'git')
  assert.equal(settings.git.remote, 'git@github.com:youyi233/workbench-data.git')
  assert.equal(settings.git.dir, 'D:\\workbench-repo')
  assert.equal(settings.git.branch, 'workbench')
  assert.equal(settings.git.fileName, 'store.json')
  assert.equal(settings.git.authorName, '张三')
  assert.equal(settings.git.autoPush, false)
  assert.equal(settings.git.message, 'chore: sync')
})

test('目录必须是绝对路径', () => {
  assert.throws(() => normalizeSettings({ git: { dir: 'relative/repo' } }), /绝对路径/)
})

test('数据文件名不允许越界或非 json', () => {
  assert.throws(() => normalizeSettings({ git: { fileName: '../data.json' } }), /数据文件名/)
  assert.throws(() => normalizeSettings({ git: { fileName: 'data.txt' } }), /数据文件名/)
  assert.equal(normalizeSettings({ git: { fileName: 'my-data.json' } }).git.fileName, 'my-data.json')
})

test('分支名过滤非法字符与前置短横线', () => {
  assert.throws(() => normalizeSettings({ git: { branch: '-oops' } }), /分支名/)
  assert.throws(() => normalizeSettings({ git: { branch: 'bad branch' } }), /分支名/)
  assert.equal(normalizeSettings({ git: { branch: 'feature/data-v2' } }).git.branch, 'feature/data-v2')
})

test('路径支持 ~ 展开', () => {
  const dir = normalizeSettings({ git: { dir: '~/workbench-data' } }).git.dir
  assert.ok(!dir.startsWith('~'), dir)
  assert.ok(dir.endsWith('workbench-data'), dir)
})

test('本地模式的数据路径是本地文件，git 模式落在仓库目录里', () => {
  const local = defaultSettings()
  assert.equal(resolveDataPath(local, 'C:\\Users\\me\\.dsh-workbench\\data.json'), 'C:\\Users\\me\\.dsh-workbench\\data.json')
  const git = normalizeSettings({ mode: 'git', git: { dir: 'D:\\repo', fileName: 'workbench.json' } })
  assert.equal(resolveDataPath(git, 'C:\\Users\\me\\.dsh-workbench\\data.json'), 'D:\\repo\\workbench.json')
})

test('lastSync 记录会被保留', () => {
  const settings = normalizeSettings({
    lastSync: { at: '2026-12-10T07:00:00.000Z', ok: true, changed: true, pushed: true, commit: 'abc1234', message: '已提交并推送' },
  })
  assert.equal(settings.lastSync.commit, 'abc1234')
  assert.equal(settings.lastSync.pushed, true)
  assert.equal(normalizeSettings({ lastSync: null }).lastSync, null)
})

test('同步时机默认是停手后，秒数有默认值', () => {
  const settings = defaultSettings()
  assert.equal(settings.git.syncMode, 'idle')
  assert.equal(settings.git.idleSeconds, 30)
  assert.equal(settings.git.maxWaitSeconds, 300)
})

test('未知的同步时机回落为停手后同步', () => {
  assert.equal(normalizeSettings({ git: { syncMode: 'sometimes' } }).git.syncMode, 'idle')
  assert.equal(normalizeSettings({ git: { syncMode: 'immediate' } }).git.syncMode, 'immediate')
})

test('同步秒数支持字符串输入，并拒绝越界', () => {
  const settings = normalizeSettings({ git: { idleSeconds: '45', maxWaitSeconds: '600' } })
  assert.equal(settings.git.idleSeconds, 45)
  assert.equal(settings.git.maxWaitSeconds, 600)
  assert.throws(() => normalizeSettings({ git: { idleSeconds: 0 } }), /空闲等待时间/)
  assert.throws(() => normalizeSettings({ git: { idleSeconds: 7200 } }), /空闲等待时间/)
  assert.throws(() => normalizeSettings({ git: { maxWaitSeconds: -5 } }), /最长等待时间/)
  // 留空回落到默认值，不会把旧配置改坏
  assert.equal(normalizeSettings({ git: { idleSeconds: '' } }).git.idleSeconds, 30)
})
