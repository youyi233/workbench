import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchService } from '../lib/service.js'
import { todayKey } from '../lib/util.js'

async function setup(options = {}) {
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-workbench-svc-'))
  const dataFile = join(workDir, 'data.json')
  const workspaceDir = await mkdtemp(join(tmpdir(), 'dsh-workbench-ws-'))
  const workspaces = options.workspaces ?? [
    { id: 'ws-1', title: 'githubPro', path: workspaceDir },
  ]
  const ctx = {
    get: name => (name === 'workspaceRegistry' ? { list: () => workspaces } : undefined),
  }
  const service = createWorkbenchService({ ctx, options: { filePath: dataFile } })
  return { service, workDir, workspaceDir, workspaces, dataFile }
}

async function addTodo(service, patch = {}) {
  const state = await service.createTodo({ title: '默认待办', ...patch })
  return state.todos.find(todo => todo.title === (patch.title || '默认待办'))
}

test('空工作台的视图结构', async () => {
  const { service, workspaceDir } = await setup()
  const view = await service.view()
  assert.deepEqual(view.todos, [])
  assert.deepEqual(view.projects, [])
  assert.equal(view.stats.openTodos, 0)
  assert.equal(view.workspaces.length, 1)
  assert.equal(view.workspaces[0].path, workspaceDir)
})

test('新增待办会补齐默认值', async () => {
  const { service } = await setup()
  const state = await service.createTodo({ title: '写 README' })
  assert.equal(state.todos.length, 1)
  const [todo] = state.todos
  assert.equal(todo.title, '写 README')
  assert.equal(todo.priority, 'normal')
  assert.equal(todo.due, '')
  assert.equal(todo.done, false)
  assert.equal(todo.projectId, '')
  assert.ok(todo.id)
  assert.equal(state.stats.openTodos, 1)
})

test('标题为空时报错', async () => {
  const { service } = await setup()
  await assert.rejects(() => service.createTodo({ title: '   ' }), /不能为空/)
})

test('非法优先级和日期被拒绝', async () => {
  const { service } = await setup()
  await assert.rejects(() => service.createTodo({ title: 'x', priority: 'urgent' }), /优先级/)
  await assert.rejects(() => service.createTodo({ title: 'x', due: '2026/01/01' }), /截止日期/)
})

test('关联不存在的项目会被拒绝', async () => {
  const { service } = await setup()
  await assert.rejects(() => service.createTodo({ title: 'x', projectId: 'nope' }), /项目不存在/)
})

test('勾选完成后写入完成时间，取消后清空', async () => {
  const { service } = await setup()
  const todo = await addTodo(service, { title: '收尾' })
  const done = await service.updateTodo({ id: todo.id, done: true })
  const finished = done.todos.find(item => item.id === todo.id)
  assert.equal(finished.done, true)
  assert.match(finished.doneAt, /^\d{4}-\d{2}-\d{2}T/)
  const reopened = await service.updateTodo({ id: todo.id, done: false })
  assert.equal(reopened.todos.find(item => item.id === todo.id).doneAt, '')
})

test('未完成的排在前面，并按截止日期升序', async () => {
  const { service } = await setup()
  await service.createTodo({ title: '没有日期' })
  await service.createTodo({ title: '明天', due: todayKey(new Date(Date.now() + 86400000)) })
  await service.createTodo({ title: '很久以前', due: '2020-01-01' })
  const todo = await service.createTodo({ title: '已完成' })
  await service.updateTodo({ id: todo.todo.id, done: true })

  const view = await service.view()
  assert.deepEqual(view.todos.map(item => item.title), ['很久以前', '明天', '没有日期', '已完成'])
})

test('优先级高的在同一个截止日期下排前面', async () => {
  const { service } = await setup()
  await service.createTodo({ title: '普通', due: '2026-01-01', priority: 'normal' })
  await service.createTodo({ title: '要紧', due: '2026-01-01', priority: 'high' })
  const view = await service.view()
  assert.deepEqual(view.todos.map(item => item.title), ['要紧', '普通'])
})

test('项目关联 DSH 工作区时标记已登记且存在', async () => {
  const { service, workspaceDir } = await setup()
  const state = await service.createProject({
    name: '退货流程',
    workspaces: [{ path: workspaceDir }],
  })
  assert.equal(state.projects.length, 1)
  const [project] = state.projects
  assert.equal(project.workspaces.length, 1)
  assert.equal(project.workspaces[0].registered, true)
  assert.equal(project.workspaces[0].exists, true)
  assert.equal(project.workspaces[0].title, workspaceDir.split(/[\\/]/).pop())
})

test('未登记或已删除的工作区会被标出来', async () => {
  const { service, workDir } = await setup()
  const state = await service.createProject({
    name: '外部目录',
    workspaces: [
      { path: join(workDir, 'not-exists') },
      { path: workDir },
    ],
  })
  const [first, second] = state.projects[0].workspaces
  assert.equal(first.exists, false)
  assert.equal(first.registered, false)
  assert.equal(second.registered, false)
  assert.equal(second.exists, true)
})

test('相对路径的工作区被拒绝', async () => {
  const { service } = await setup()
  await assert.rejects(() => service.createProject({ name: 'x', workspaces: ['relative/dir'] }), /绝对路径/)
})

test('删除项目会解除待办关联但保留待办', async () => {
  const { service } = await setup()
  const created = await service.createProject({ name: '临时项目' })
  const projectId = created.projects[0].id
  const todo = await addTodo(service, { title: '挂项目的待办', projectId })
  assert.equal(todo.projectId, projectId)

  const after = await service.removeProject({ id: projectId })
  assert.equal(after.unlinked, 1)
  assert.equal(after.projects.length, 0)
  assert.equal(after.todos.length, 1)
  assert.equal(after.todos[0].projectId, '')
})

test('删除待办后不可再更新', async () => {
  const { service } = await setup()
  const todo = await addTodo(service, { title: '要删掉' })
  await service.removeTodo({ id: todo.id })
  await assert.rejects(() => service.updateTodo({ id: todo.id, done: true }), /不存在/)
})

test('统计里能算出逾期和今天到期', async () => {
  const { service } = await setup()
  await service.createTodo({ title: '今天', due: todayKey() })
  await service.createTodo({ title: '昨天', due: '2020-01-01' })
  const view = await service.view()
  assert.equal(view.stats.dueToday, 1)
  assert.equal(view.stats.overdue, 1)
  assert.equal(view.stats.openTodos, 2)
  assert.equal(view.stats.noProject, 2)
})

test('项目卡片带自己的待办计数', async () => {
  const { service } = await setup()
  const created = await service.createProject({ name: '带待办的项目' })
  const projectId = created.projects[0].id
  const todo = await addTodo(service, { title: '第一条', projectId })
  await addTodo(service, { title: '第二条', projectId })
  await service.updateTodo({ id: todo.id, done: true })
  const view = await service.view()
  assert.deepEqual(view.projects[0].counts, { total: 2, open: 1, done: 1 })
})

test('数据写盘后新实例能读回', async () => {
  const { service, workDir, workspaces } = await setup()
  await service.createTodo({ title: '持久化' })
  const ctx = { get: name => (name === 'workspaceRegistry' ? { list: () => workspaces } : undefined) }
  const reopened = createWorkbenchService({ ctx, options: { filePath: join(workDir, 'data.json') } })
  const view = await reopened.view()
  assert.equal(view.todos.length, 1)
  assert.equal(view.todos[0].title, '持久化')
})

test('工作区注册表不可用时仍能读写待办', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-workbench-nows-'))
  const service = createWorkbenchService({
    ctx: { get: () => undefined },
    options: { filePath: join(dir, 'data.json') },
  })
  const state = await service.createTodo({ title: '没有工作区也能用' })
  assert.equal(state.todos.length, 1)
  assert.deepEqual(state.workspaces, [])
})
