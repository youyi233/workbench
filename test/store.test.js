import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { createStore, normalizeData } from '../lib/store.js'

async function tempFile(name = 'data.json') {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-workbench-'))
  return join(dir, name)
}

test('空文件按空工作台处理', () => {
  const data = normalizeData(null)
  assert.deepEqual(data.todos, [])
  assert.deepEqual(data.projects, [])
})

test('丢弃没有标题的待办和没有名称的项目', () => {
  const data = normalizeData({
    todos: [{ title: '   ' }, { title: '有效待办' }, null, { note: '只有备注' }],
    projects: [{ name: '' }, { name: '有效项目' }],
  })
  assert.equal(data.todos.length, 1)
  assert.equal(data.todos[0].title, '有效待办')
  assert.equal(data.projects.length, 1)
  assert.equal(data.projects[0].name, '有效项目')
})

test('待办指向不存在的项目时清空关联', () => {
  const data = normalizeData({
    todos: [{ title: '孤儿待办', projectId: 'gone' }],
    projects: [],
  })
  assert.equal(data.todos[0].projectId, '')
})

test('坏字段回落到默认值', () => {
  const data = normalizeData({
    todos: [{ title: '待办', priority: 'urgent', due: '2026/01/01', done: 'yes' }],
    projects: [{ name: '项目', status: 'unknown' }],
  })
  assert.equal(data.todos[0].priority, 'normal')
  assert.equal(data.todos[0].due, '')
  assert.equal(data.todos[0].done, false)
  assert.equal(data.projects[0].status, 'active')
})

test('工作区去重并补齐标题', () => {
  const data = normalizeData({
    projects: [{
      name: '项目',
      workspaces: [
        { path: 'D:\\proj\\demo' },
        { path: 'D:\\proj\\demo\\' },
        { path: 'relative/path' },
      ],
    }],
  })
  assert.equal(data.projects[0].workspaces.length, 1)
  assert.equal(data.projects[0].workspaces[0].title, 'demo')
  assert.equal(data.projects[0].workspaces[0].path, 'D:\\proj\\demo')
})

test('写入后可以重新读回，且是格式化 JSON', async () => {
  const filePath = await tempFile()
  const store = createStore({ filePath })
  await store.mutate(data => {
    data.projects.push({ id: 'p1', name: '项目', workspaces: [], status: 'active' })
    data.todos.push({ id: 't1', title: '待办', projectId: 'p1' })
  })
  const raw = await readFile(filePath, 'utf8')
  assert.match(raw, /\n  "todos"/)
  const reloaded = createStore({ filePath })
  const data = await reloaded.read()
  assert.equal(data.todos[0].title, '待办')
  assert.equal(data.todos[0].projectId, 'p1')
})

test('并发写入不会互相覆盖', async () => {
  const filePath = await tempFile()
  const store = createStore({ filePath })
  await Promise.all([
    store.mutate(data => { data.todos.push({ title: 'a' }) }),
    store.mutate(data => { data.todos.push({ title: 'b' }) }),
    store.mutate(data => { data.todos.push({ title: 'c' }) }),
  ])
  const data = await createStore({ filePath }).read()
  assert.deepEqual(data.todos.map(todo => todo.title).sort(), ['a', 'b', 'c'])
})

test('损坏的数据文件会被备份而不是覆盖', async () => {
  const filePath = await tempFile()
  await writeFile(filePath, '{ not json', 'utf8')
  const store = createStore({ filePath })
  const data = await store.read()
  assert.deepEqual(data.todos, [])
  const { readdir } = await import('node:fs/promises')
  const files = await readdir(dirname(filePath))
  assert.ok(files.some(name => name.includes('.corrupt-')), files.join(','))
})
