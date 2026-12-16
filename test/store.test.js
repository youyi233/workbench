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
    todos: [{ title: '待办', category: 'task', hours: 'abc', priority: 'urgent', due: '2026/01/01', done: 'yes' }],
    projects: [{ name: '项目', status: 'unknown' }],
  })
  assert.equal(data.todos[0].category, 'maintenance')
  assert.equal(data.todos[0].hours, 0)
  assert.equal(data.todos[0].priority, 'p5')
  assert.equal(data.todos[0].due, '')
  assert.equal(data.todos[0].done, false)
  assert.equal(data.projects[0].status, 'active')
})

test('旧的三档优先级读盘时换算成 p1 / p5 / p10', () => {
  const data = normalizeData({
    todos: [
      { title: '急', priority: 'high' },
      { title: '平', priority: 'normal' },
      { title: '缓', priority: 'low' },
      { title: '十档', priority: 'p7' },
    ],
  })
  assert.deepEqual(data.todos.map(todo => todo.priority), ['p1', 'p5', 'p10', 'p7'])
})

test('旧待办没有类型字段时补成日常维护', () => {
  const data = normalizeData({ todos: [{ title: '老待办' }] })
  assert.equal(data.todos[0].category, 'maintenance')
  assert.equal(data.todos[0].hours, 0)
})

test('工时容忍「8h」「8 小时」写法，负数与超限归零', () => {
  const data = normalizeData({
    todos: [
      { title: 'a', category: 'requirement', hours: '8h' },
      { title: 'b', category: 'requirement', hours: '4 小时' },
      { title: 'c', category: 'requirement', hours: -3 },
      { title: 'd', category: 'requirement', hours: 99999 },
    ],
  })
  assert.equal(data.todos[0].hours, 8)
  assert.equal(data.todos[1].hours, 4)
  assert.equal(data.todos[2].hours, 0)
  assert.equal(data.todos[3].hours, 0)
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

test('旧数据没有档案字段时补成空值', () => {
  const data = normalizeData({ projects: [{ name: '老项目' }] })
  const [project] = data.projects
  assert.equal(project.manager, '')
  assert.equal(project.code, '')
  assert.equal(project.amount, 0)
  assert.equal(project.kickoff, '')
  assert.equal(project.kickoffMail, '')
  assert.deepEqual(project.resources, [])
})

test('项目档案字段会去掉多余空白，金额容忍千分位', () => {
  const data = normalizeData({
    projects: [{
      name: '项目',
      manager: '  张伟 ',
      code: ' SH-2026-012 ',
      amount: '1,280,000',
      kickoff: '2026-03-01',
      kickoffMail: ' 关于商城立项的邮件 ',
    }],
  })
  const [project] = data.projects
  assert.equal(project.manager, '张伟')
  assert.equal(project.code, 'SH-2026-012')
  assert.equal(project.amount, 1280000)
  assert.equal(project.kickoff, '2026-03-01')
  assert.equal(project.kickoffMail, '关于商城立项的邮件')
})

test('资源清单丢弃空条目、未知类型回落为数据库', () => {
  const data = normalizeData({
    projects: [{
      name: '项目',
      resources: [
        { name: '', address: '', account: '' },
        { kind: 'server', name: '应用服务器', address: '10.0.0.21' },
        { kind: 'ftp', name: '奇怪类型', address: 'x' },
        { kind: 'db', name: '商城库', account: 'mall', secret: ' p@ss ', note: '只读' },
      ],
    }],
  })
  const list = data.projects[0].resources
  assert.equal(list.length, 3)
  assert.equal(list[0].kind, 'server')
  assert.equal(list[1].kind, 'db')
  assert.equal(list[2].secret, ' p@ss ')
  assert.ok(list.every(item => item.id))
  assert.notEqual(list[0].id, list[1].id)
})

test('坏金额和坏立项日期回落到空值', () => {
  const data = normalizeData({
    projects: [{ name: '项目', amount: 'abc', kickoff: '二〇二六年' }],
  })
  assert.equal(data.projects[0].amount, 0)
  assert.equal(data.projects[0].kickoff, '')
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
