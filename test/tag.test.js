import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchService } from '../lib/service.js'
import { DEFAULT_TAGS, normalizeData } from '../lib/store.js'

async function setup() {
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-workbench-tag-'))
  const dataFile = join(workDir, 'data.json')
  const service = createWorkbenchService({
    ctx: { get: () => ({ list: () => [] }) },
    options: { filePath: dataFile, settingsPath: join(workDir, 'config.json') },
  })
  return { service, dataFile, workDir }
}

test('老数据没有 tags 字段时种上默认那套标签', () => {
  const data = normalizeData({ todos: [], projects: [] })
  assert.deepEqual(data.tags.map(tag => tag.name), DEFAULT_TAGS.map(tag => tag.name))
  assert.deepEqual(data.tags.map(tag => tag.color), DEFAULT_TAGS.map(tag => tag.color))
})

test('用户把标签全删了（tags: []）不会被默认标签顶回来', () => {
  const data = normalizeData({ todos: [], projects: [], tags: [] })
  assert.deepEqual(data.tags, [])
})

test('待办上的未知标签在读取时被摘掉', () => {
  const data = normalizeData({
    tags: [{ id: 'g1', name: '自测中', color: 'violet' }],
    todos: [{ title: '一条待办', tags: ['g1', 'g-missing'] }],
    projects: [],
  })
  assert.deepEqual(data.todos[0].tags, ['g1'])
})

test('同名标签与重复引用只保留一个', () => {
  const data = normalizeData({
    tags: [
      { id: 'g1', name: '自测中', color: 'violet' },
      { id: 'g2', name: '自测中', color: 'blue' },
    ],
    todos: [{ title: '一条待办', tags: ['g1', 'g1', 'g2'] }],
    projects: [],
  })
  assert.equal(data.tags.length, 1)
  assert.deepEqual(data.todos[0].tags, ['g1'])
})

test('默认五个标签开箱可用', async () => {
  const { service } = await setup()
  const view = await service.view()
  assert.deepEqual(view.tags.map(tag => tag.name), [
    '初版代码上线', '等待交付确认', '自测中', '已更新测试', '已更新正式',
  ])
})

test('给待办挂标签：ID 和名字都能用', async () => {
  const { service } = await setup()
  const view = await service.view()
  const selfTest = view.tags.find(tag => tag.name === '自测中')

  const created = await service.createTodo({ title: '接口联调', tags: ['自测中', selfTest.id] })
  const todo = created.todos.find(item => item.title === '接口联调')
  assert.deepEqual(todo.tags, [selfTest.id], '同一个标签按 ID 和名字各传一次只算一个')

  const updated = await service.updateTodo({ id: todo.id, tags: ['已更新测试'] })
  const after = updated.todos.find(item => item.id === todo.id)
  assert.equal(after.tags.length, 1)
  assert.equal(updated.tags.find(tag => tag.id === after.tags[0]).name, '已更新测试')

  const cleared = await service.updateTodo({ id: todo.id, tags: [] })
  assert.deepEqual(cleared.todos.find(item => item.id === todo.id).tags, [])
})

test('不传 tags 时更新待办不会清掉已有标签', async () => {
  const { service } = await setup()
  const created = await service.createTodo({ title: '改标题不动标签', tags: ['初版代码上线'] })
  const todo = created.todos.find(item => item.title === '改标题不动标签')
  const next = await service.updateTodo({ id: todo.id, title: '改过的标题' })
  assert.equal(next.todos.find(item => item.id === todo.id).tags.length, 1)
})

test('挂不存在的标签会被拒绝', async () => {
  const { service } = await setup()
  await assert.rejects(
    () => service.createTodo({ title: '瞎挂标签', tags: ['不存在的标签'] }),
    error => error.code === 'TAG_NOT_FOUND',
  )
  await assert.rejects(
    () => service.createTodo({ title: '类型不对', tags: '自测中' }),
    error => error.code === 'INVALID_TAGS',
  )
})

test('新增标签：名称必填、不能重名、颜色要在白名单里', async () => {
  const { service } = await setup()
  const created = await service.createTag({ name: '等测试提测', color: 'red' })
  const tag = created.tags.find(item => item.name === '等测试提测')
  assert.ok(tag)
  assert.equal(tag.color, 'red')

  await assert.rejects(() => service.createTag({ name: '  ' }), error => error.code === 'INVALID_INPUT')
  await assert.rejects(() => service.createTag({ name: '自测中' }), error => error.code === 'TAG_EXISTS')
  await assert.rejects(
    () => service.createTag({ name: '随便', color: 'rainbow' }),
    error => error.code === 'INVALID_TAG_COLOR',
  )
})

test('重命名与改色，但不许改成已存在的名字', async () => {
  const { service } = await setup()
  const view = await service.view()
  const target = view.tags.find(tag => tag.name === '自测中')

  const renamed = await service.updateTag({ id: target.id, name: '本地自测中', color: 'amber' })
  const after = renamed.tags.find(tag => tag.id === target.id)
  assert.equal(after.name, '本地自测中')
  assert.equal(after.color, 'amber')

  await assert.rejects(
    () => service.updateTag({ id: target.id, name: '已更新测试' }),
    error => error.code === 'TAG_EXISTS',
  )
  await assert.rejects(() => service.updateTag({ id: 'g-missing', name: 'x' }), error => error.code === 'TAG_NOT_FOUND')
})

test('重命名不影响已经挂上去的待办', async () => {
  const { service } = await setup()
  const view = await service.view()
  const tag = view.tags.find(item => item.name === '等待交付确认')
  const created = await service.createTodo({ title: '等客户验收', tags: [tag.id] })
  const todoId = created.todos.find(item => item.title === '等客户验收').id

  const renamed = await service.updateTag({ id: tag.id, name: '等待客户验收' })
  const todo = renamed.todos.find(item => item.id === todoId)
  assert.deepEqual(todo.tags, [tag.id])
  assert.equal(renamed.tags.find(item => item.id === tag.id).name, '等待客户验收')
})

test('删除标签会把待办上的引用一起摘掉', async () => {
  const { service, dataFile } = await setup()
  const view = await service.view()
  const keep = view.tags.find(tag => tag.name === '自测中')
  const drop = view.tags.find(tag => tag.name === '已更新正式')
  const created = await service.createTodo({ title: '一起摘掉', tags: [keep.id, drop.id] })
  const todoId = created.todos.find(item => item.title === '一起摘掉').id

  const after = await service.removeTag({ id: drop.id })
  assert.equal(after.tags.some(tag => tag.id === drop.id), false)
  assert.deepEqual(after.todos.find(item => item.id === todoId).tags, [keep.id])

  // 落盘的数据里也不能留残影，否则重新读文件又长回来。
  const saved = JSON.parse(await readFile(dataFile, 'utf8'))
  assert.deepEqual(saved.todos.find(item => item.id === todoId).tags, [keep.id])
})

test('标签顺序按创建顺序返回，前端据此渲染', async () => {
  const { service } = await setup()
  await service.createTag({ name: '新加的标签', color: 'gray' })
  const view = await service.view()
  assert.equal(view.tags[view.tags.length - 1].name, '新加的标签')
})

test('读旧文件时默认标签不会写坏已有待办', async () => {
  const { service, dataFile, workDir } = await setup()
  await writeFile(join(workDir, 'seed.json'), '', 'utf8')
  await service.createTodo({ title: '先有一条' })
  const saved = JSON.parse(await readFile(dataFile, 'utf8'))
  assert.equal(saved.todos[0].tags.length, 0)
  assert.equal(saved.tags.length, 5)
})
