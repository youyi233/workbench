import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchService } from '../lib/service.js'

async function setup(initialData) {
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-workbench-p1-'))
  const dataFile = join(workDir, 'data.json')
  if (initialData) await writeFile(dataFile, JSON.stringify(initialData), 'utf8')
  const ctx = {
    get: name => (name === 'workspaceRegistry' ? { list: () => [] } : undefined),
  }
  const service = createWorkbenchService({
    ctx,
    options: { filePath: dataFile, settingsPath: join(workDir, 'config.json') },
  })
  return { service, dataFile }
}

async function create(service, title, patch = {}) {
  const state = await service.createTodo({ title, ...patch })
  return state.todo
}

async function p1Queue(service) {
  const view = await service.view()
  return view.todos
    .filter(todo => !todo.done && todo.priority === 'p1')
    .map(todo => [todo.title, todo.p1Order])
}

test('未完成的 P1 自动获得连续的 1..N 序号，P2 不编号', async () => {
  const { service } = await setup()
  await create(service, '普通待办', { priority: 'p2' })
  await create(service, 'P1-甲', { priority: 'p1' })
  await create(service, 'P1-乙', { priority: 'p1' })
  await create(service, 'P1-丙', { priority: 'p1' })

  assert.deepEqual(await p1Queue(service), [['P1-甲', 1], ['P1-乙', 2], ['P1-丙', 3]])
  const view = await service.view()
  const p2 = view.todos.find(todo => todo.title === '普通待办')
  assert.equal(p2.p1Order, 0)
  // 列表里 P1 按序号正序排在前面。
  assert.deepEqual(view.todos.filter(t => !t.done).map(t => t.title),
    ['P1-甲', 'P1-乙', 'P1-丙', '普通待办'])
})

test('调整 p1Order 会插到指定位置并把其他 P1 顺延，始终连续', async () => {
  const { service } = await setup()
  const a = await create(service, 'A', { priority: 'p1' })
  const b = await create(service, 'B', { priority: 'p1' })
  const c = await create(service, 'C', { priority: 'p1' })

  await service.updateTodo({ id: b.id, p1Order: 1 })
  assert.deepEqual(await p1Queue(service), [['B', 1], ['A', 2], ['C', 3]])
  assert.deepEqual((await service.view()).todos.map(t => t.title), ['B', 'A', 'C'])

  await service.updateTodo({ id: a.id, p1Order: 3 })
  assert.deepEqual(await p1Queue(service), [['B', 1], ['C', 2], ['A', 3]])

  // 位置超过队列长度时夹到队尾，不会产生跳号。
  await service.updateTodo({ id: c.id, p1Order: 99 })
  assert.deepEqual(await p1Queue(service), [['B', 1], ['A', 2], ['C', 3]])

  // 队列只有 3 条时填 8 也只会落到第 3 位，不会写出「1、2、8」。
  await service.updateTodo({ id: b.id, p1Order: 8 })
  const queue = await p1Queue(service)
  assert.deepEqual(queue.map(([, order]) => order), [1, 2, 3])
  assert.deepEqual(queue.map(([title]) => title), ['A', 'C', 'B'])
})

test('非法 p1Order 会报错，不写入数据', async () => {
  const { service } = await setup()
  const a = await create(service, 'A', { priority: 'p1' })
  for (const bad of [0, -1, 1.5, 'abc', 1000]) {
    await assert.rejects(() => service.updateTodo({ id: a.id, p1Order: bad }), /P1 优先序号/)
  }
  assert.deepEqual(await p1Queue(service), [['A', 1]])
})

test('新建时也能指定 p1Order 插入位置', async () => {
  const { service } = await setup()
  await create(service, 'A', { priority: 'p1' })
  await create(service, 'B', { priority: 'p1' })
  await create(service, '插队', { priority: 'p1', p1Order: 1 })
  assert.deepEqual(await p1Queue(service), [['插队', 1], ['A', 2], ['B', 3]])
})

test('优先级变化 / 完成 / 取消完成 / 删除都会重排 P1 序号', async () => {
  const { service } = await setup()
  const a = await create(service, 'A', { priority: 'p1' })
  const b = await create(service, 'B', { priority: 'p1' })
  const c = await create(service, 'C', { priority: 'p2' })

  // P1 降成 P2：序号清空，剩下的 P1 重新连续。
  await service.updateTodo({ id: a.id, priority: 'p2' })
  assert.equal((await service.view()).todos.find(t => t.id === a.id).p1Order, 0)
  assert.deepEqual(await p1Queue(service), [['B', 1]])

  // P2 升成 P1：默认排到 P1 队尾。
  await service.updateTodo({ id: c.id, priority: 'p1' })
  assert.deepEqual(await p1Queue(service), [['B', 1], ['C', 2]])

  // 勾掉 B：退出 P1 队列，序号清空，C 补到 1。
  await service.updateTodo({ id: b.id, done: true })
  assert.equal((await service.view()).todos.find(t => t.id === b.id).p1Order, 0)
  assert.deepEqual(await p1Queue(service), [['C', 1]])

  // 取消完成：重新回到 P1 队尾。
  await service.updateTodo({ id: b.id, done: false })
  assert.deepEqual(await p1Queue(service), [['C', 1], ['B', 2]])

  // 删除 C：B 重新从 1 开始。
  await service.removeTodo({ id: c.id })
  assert.deepEqual(await p1Queue(service), [['B', 1]])
})

test('同一请求里把 P2 升成 P1 并指定序号也能落到指定位置', async () => {
  const { service } = await setup()
  await create(service, 'A', { priority: 'p1' })
  await create(service, 'B', { priority: 'p1' })
  const c = await create(service, 'C', { priority: 'p2' })
  await service.updateTodo({ id: c.id, priority: 'p1', p1Order: 1 })
  assert.deepEqual(await p1Queue(service), [['C', 1], ['A', 2], ['B', 3]])
})

test('读老数据时跳号 / 重复号 / 缺号会在视图里整理成连续的 1..N', async () => {
  const { service, dataFile } = await setup({
    version: 1,
    todos: [
      { id: 't1', title: '旧-8', category: 'maintenance', priority: 'p1', p1Order: 8, done: false },
      { id: 't2', title: '旧-3', category: 'maintenance', priority: 'p1', p1Order: 3, done: false },
      { id: 't3', title: '旧-1', category: 'maintenance', priority: 'p1', p1Order: 1, done: false },
      { id: 't4', title: '旧-没号', category: 'maintenance', priority: 'p1', done: false },
      { id: 't5', title: '旧-P2', category: 'maintenance', priority: 'p2', p1Order: 5, done: false },
      { id: 't6', title: '旧-已完成P1', category: 'maintenance', priority: 'p1', p1Order: 2, done: true, doneAt: '2026-12-17T01:00:00.000Z' },
    ],
    projects: [],
    tags: [],
  })

  const view = await service.view()
  const openP1 = view.todos.filter(todo => !todo.done && todo.priority === 'p1')
  assert.deepEqual(openP1.map(t => [t.title, t.p1Order]),
    [['旧-1', 1], ['旧-3', 2], ['旧-8', 3], ['旧-没号', 4]])
  // 非 P1 和已完成的 P1 不占序号。
  assert.equal(view.todos.find(t => t.id === 't5').p1Order, 0)
  assert.equal(view.todos.find(t => t.id === 't6').p1Order, 0)

  // 只读视图不改盘；一旦发生写操作，连续序号会落盘。
  const before = JSON.parse(await readFile(dataFile, 'utf8'))
  assert.equal(before.todos.find(t => t.id === 't1').p1Order, 8)
  await service.updateTodo({ id: 't4', title: '旧-没号（改）' })
  const after = JSON.parse(await readFile(dataFile, 'utf8'))
  assert.deepEqual(after.todos.filter(t => !t.done && t.priority === 'p1')
    .sort((l, r) => l.p1Order - r.p1Order)
    .map(t => [t.title, t.p1Order]),
  [['旧-1', 1], ['旧-3', 2], ['旧-8', 3], ['旧-没号（改）', 4]])
  assert.equal(after.todos.find(t => t.id === 't5').p1Order, 0)
  assert.equal(after.todos.find(t => t.id === 't6').p1Order, 0)
})

test('P1 序号不影响 P1 高于 P2 的总排序', async () => {
  const { service } = await setup()
  await create(service, 'P2-先建', { priority: 'p2' })
  await create(service, 'P1-后建', { priority: 'p1' })
  await create(service, 'P1-再建', { priority: 'p1' })
  const view = await service.view()
  assert.deepEqual(view.todos.map(t => t.title), ['P1-后建', 'P1-再建', 'P2-先建'])
})
