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
    get: name => {
      if (name === 'workspaceRegistry') return { list: () => workspaces }
      if (name === 'llm') return options.llm
      if (name === 'agentDefaultModel') return options.model
      return undefined
    },
  }
  const service = createWorkbenchService({
    ctx,
    // settingsPath 必须隔离：否则会读到本机真实的 ~/.dsh-workbench/config.json，
    // 一旦用户切到 git 模式，测试就会读到真实仓库里的数据。
    options: { filePath: dataFile, settingsPath: join(workDir, 'config.json') },
  })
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
  assert.equal(todo.category, 'maintenance')
  assert.equal(todo.hours, 0)
  assert.equal(todo.priority, 'p5')
  assert.equal(todo.due, '')
  assert.equal(todo.done, false)
  assert.equal(todo.projectId, '')
  assert.ok(todo.id)
  assert.equal(state.stats.openTodos, 1)
})

test('需求类待办必须同时有工时和到期时间', async () => {
  const { service } = await setup()
  await assert.rejects(
    () => service.createTodo({ title: '退货流程改造', category: 'requirement' }),
    /工时/,
  )
  await assert.rejects(
    () => service.createTodo({ title: '退货流程改造', category: 'requirement', hours: 8 }),
    /到期时间/,
  )
  await assert.rejects(
    () => service.createTodo({ title: '退货流程改造', category: 'requirement', hours: 0, due: '2026-12-20' }),
    /工时/,
  )
  const state = await service.createTodo({
    title: '退货流程改造',
    category: 'requirement',
    hours: 8,
    due: '2026-12-20',
  })
  const todo = state.todos.find(item => item.title === '退货流程改造')
  assert.equal(todo.category, 'requirement')
  assert.equal(todo.hours, 8)
  assert.equal(todo.due, '2026-12-20')
})

test('BUG 与日常维护不需要工时，工时也不会阻塞保存', async () => {
  const { service } = await setup()
  const state = await service.createTodo({ title: '线上 500 报错', category: 'bug' })
  const todo = state.todos.find(item => item.title === '线上 500 报错')
  assert.equal(todo.category, 'bug')
  assert.equal(todo.hours, 0)
})

test('非法类型与非法工时被拒绝', async () => {
  const { service } = await setup()
  await assert.rejects(() => service.createTodo({ title: 'x', category: 'task' }), /类型/)
  await assert.rejects(
    () => service.createTodo({ title: 'x', category: 'requirement', hours: 'abc', due: '2026-12-20' }),
    /工时/,
  )
  await assert.rejects(
    () => service.createTodo({ title: 'x', category: 'requirement', hours: -2, due: '2026-12-20' }),
    /工时/,
  )
})

test('把已有待办改成需求时，缺工时或到期时间会被拒绝', async () => {
  const { service } = await setup()
  const todo = await addTodo(service, { title: '改造一下' })
  await assert.rejects(
    () => service.updateTodo({ id: todo.id, category: 'requirement' }),
    /工时/,
  )
  await assert.rejects(
    () => service.updateTodo({ id: todo.id, category: 'requirement', hours: 4 }),
    /到期时间/,
  )
  const state = await service.updateTodo({
    id: todo.id,
    category: 'requirement',
    hours: 4,
    due: '2026-12-24',
  })
  const updated = state.todos.find(item => item.id === todo.id)
  assert.equal(updated.category, 'requirement')
  assert.equal(updated.hours, 4)
})

test('需求改回日常维护后不再被工时规则约束', async () => {
  const { service } = await setup()
  const todo = await addTodo(service, {
    title: '先做需求',
    category: 'requirement',
    hours: 6,
    due: '2026-12-30',
  })
  const state = await service.updateTodo({ id: todo.id, category: 'maintenance', due: '' })
  const updated = state.todos.find(item => item.id === todo.id)
  assert.equal(updated.category, 'maintenance')
  assert.equal(updated.due, '')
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

test('排序先看优先级再看截止日期，需求不会因为带了到期日就排最前', async () => {
  const { service } = await setup()
  await service.createTodo({ title: '低优需求', category: 'requirement', hours: 4, due: '2020-01-01', priority: 'p10' })
  await service.createTodo({ title: '高优维护', category: 'maintenance', priority: 'p1' })
  await service.createTodo({ title: '中优需求', category: 'requirement', hours: 2, due: '2026-12-30', priority: 'p5' })
  const view = await service.view()
  assert.deepEqual(view.todos.map(item => item.title), ['高优维护', '中优需求', '低优需求'])
})

test('十档优先级按 p1→p10 排序，旧值按锚点换算', async () => {
  const { service } = await setup()
  await service.createTodo({ title: '最低', due: '2026-01-01', priority: 'p10' })
  await service.createTodo({ title: '中位', due: '2026-01-01', priority: 'p5' })
  await service.createTodo({ title: '最高', due: '2026-01-01', priority: 'p1' })
  await service.createTodo({ title: '旧高', due: '2026-01-01', priority: 'high' })
  await service.createTodo({ title: '旧低', due: '2026-01-01', priority: 'low' })
  const view = await service.view()
  // p1 最高排最前；p10 最低排最后；旧值 high→p1、low→p10（同档按创建先后）。
  assert.deepEqual(view.todos.map(item => item.title), ['最高', '旧高', '中位', '最低', '旧低'])
  assert.deepEqual(view.todos.map(item => item.priority), ['p1', 'p1', 'p5', 'p10', 'p10'])
  assert.equal(view.stats && view.todos.length, 5)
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

test('项目列表按待办数量排序，未完成多的排前', async () => {
  const { service } = await setup()
  const idOf = async (name, extra = {}) => {
    const state = await service.createProject({ name, ...extra })
    return state.projects.find(project => project.name === name).id
  }
  const empty = await idOf('暂无待办')
  const one = await idOf('一条未完成')
  const two = await idOf('一条未完成一条完成')
  const three = await idOf('三条未完成', { status: 'paused' })
  await addTodo(service, { title: 'A-1', projectId: one })
  const doneOne = await addTodo(service, { title: 'B-1', projectId: two })
  await addTodo(service, { title: 'B-2', projectId: two })
  await service.updateTodo({ id: doneOne.id, done: true })
  for (let index = 0; index < 3; index += 1) {
    await addTodo(service, { title: 'C-' + index, projectId: three })
  }
  const view = await service.view()
  assert.deepEqual(view.projects.map(project => project.name),
    ['三条未完成', '一条未完成一条完成', '一条未完成', '暂无待办'])
  assert.equal(view.projects[0].id, three)
  assert.equal(view.projects[3].id, empty)
})

test('未完成的 P1 计入今天到期，不重复计；今日完成只算今天勾掉的', async () => {
  const { service } = await setup()
  const today = todayKey()
  const done = await addTodo(service, { title: '今天完成的' })
  await service.updateTodo({ id: done.id, done: true })
  await addTodo(service, { title: 'P1 立刻做', priority: 'p1' })
  await addTodo(service, { title: 'P1 另一条', priority: 'p1' })
  await addTodo(service, { title: '普通待办', priority: 'p5' })
  // 旧值 high 归一成 P1，同样要计入
  await service.createTodo({ title: '旧高优先级', priority: 'high' })
  // 本身就是今天到期、且也是 P1 的待办只能算一条
  await service.createTodo({ title: 'P1 今天到期', category: 'requirement', priority: 'p1', hours: 2, due: today })
  const view = await service.view()
  assert.equal(view.stats.completedToday, 1)
  assert.equal(view.stats.doneToday, 1)
  assert.equal(view.stats.p1Open, 4)
  assert.equal(view.stats.dueTodayNatural, 1)
  assert.equal(view.stats.p1ExtraToday, 3)
  assert.equal(view.stats.dueToday, 4)
  await service.updateTodo({ id: done.id, done: false })
  const after = await service.view()
  assert.equal(after.stats.completedToday, 0)
  assert.equal(after.stats.doneToday, 0)
  assert.equal(after.stats.dueToday, 4)
})

test('待办支持链接：新增/编辑/清空，缺省为空', async () => {
  const { service } = await setup()
  const todo = await addTodo(service, { title: '带链接的待办', link: '  https://example.com/ticket/1  ' })
  assert.equal(todo.link, 'https://example.com/ticket/1')
  const updated = await service.updateTodo({ id: todo.id, link: 'http://61.53.229.118:8080/admin' })
  assert.equal(updated.todos.find(item => item.id === todo.id).link, 'http://61.53.229.118:8080/admin')
  const cleared = await service.updateTodo({ id: todo.id, link: '' })
  assert.equal(cleared.todos.find(item => item.id === todo.id).link, '')
  const plain = await addTodo(service, { title: '没链接的待办' })
  assert.equal(plain.link, '')
  const long = await addTodo(service, { title: '超长链接', link: 'https://example.com/' + 'a'.repeat(600) })
  assert.equal(long.link.length, 500)
})

test('项目简称最多两个字，可改可清空', async () => {
  const { service } = await setup()
  const created = await service.createProject({ name: '电子商城二期', shortName: '  电子商城  ' })
  const project = created.project
  assert.equal(project.shortName, '电子')
  const updated = await service.updateProject({ id: project.id, shortName: '商城' })
  assert.equal(updated.projects.find(item => item.id === project.id).shortName, '商城')
  const cleared = await service.updateProject({ id: project.id, shortName: '' })
  assert.equal(cleared.projects.find(item => item.id === project.id).shortName, '')
  const plain = await service.createProject({ name: '没填简称的项目' })
  assert.equal(plain.project.shortName, '')
})

test('项目笔记支持 Markdown 文本，可保存/修改/清空并截断到 20000 字', async () => {
  const { service } = await setup()
  const note = '# 标题\n\n- 一条\n**粗体** `code`'
  const created = await service.createProject({ name: '有笔记的项目', note })
  assert.equal(created.project.note, note)
  const updated = await service.updateProject({ id: created.project.id, note: '更新后的笔记' })
  assert.equal(updated.projects.find(project => project.id === created.project.id).note, '更新后的笔记')
  const cleared = await service.updateProject({ id: created.project.id, note: '' })
  assert.equal(cleared.projects.find(project => project.id === created.project.id).note, '')
  const plain = await service.createProject({ name: '无笔记项目' })
  assert.equal(plain.project.note, '')
  const long = await service.createProject({ name: '长笔记', note: 'x'.repeat(20050) })
  assert.equal(long.project.note.length, 20000)
  // 没传 note 的更新不应把原有笔记冲掉
  await service.updateProject({ id: created.project.id, note: '保留的笔记' })
  const kept = await service.updateProject({ id: created.project.id, name: '改了名字' })
  assert.equal(kept.projects.find(project => project.id === created.project.id).note, '保留的笔记')
})

test('数据写盘后新实例能读回', async () => {
  const { service, workDir, workspaces } = await setup()
  await service.createTodo({ title: '持久化' })
  const ctx = { get: name => (name === 'workspaceRegistry' ? { list: () => workspaces } : undefined) }
  const reopened = createWorkbenchService({ ctx, options: { filePath: join(workDir, 'data.json'), settingsPath: join(workDir, 'config.json') } })
  const view = await reopened.view()
  assert.equal(view.todos.length, 1)
  assert.equal(view.todos[0].title, '持久化')
})

test('项目档案字段能存能改，未提交的字段保持原样', async () => {
  const { service } = await setup()
  const created = await service.createProject({
    name: '商城改造',
    manager: '张伟',
    code: 'SH-2026-012',
    amount: '1280000',
    kickoff: '2026-03-01',
    kickoffMail: '关于商城立项的邮件',
  })
  const project = created.projects[0]
  assert.equal(project.manager, '张伟')
  assert.equal(project.code, 'SH-2026-012')
  assert.equal(project.amount, 1280000)
  assert.equal(project.kickoff, '2026-03-01')
  assert.equal(project.kickoffMail, '关于商城立项的邮件')

  // Only the description is submitted; the rest must survive untouched.
  const updated = await service.updateProject({ id: project.id, description: '换了描述' })
  const after = updated.projects[0]
  assert.equal(after.description, '换了描述')
  assert.equal(after.manager, '张伟')
  assert.equal(after.amount, 1280000)
  assert.equal(after.kickoff, '2026-03-01')
})

test('金额清空和非法金额的处理', async () => {
  const { service } = await setup()
  const created = await service.createProject({ name: '金额项目', amount: 100 })
  const id = created.projects[0].id
  await assert.rejects(() => service.updateProject({ id, amount: 'abc' }), /金额必须是数字/)
  await assert.rejects(() => service.updateProject({ id, amount: -1 }), /不能是负数/)
  const cleared = await service.updateProject({ id, amount: '' })
  assert.equal(cleared.projects[0].amount, 0)
})

test('立项时间必须是 YYYY-MM-DD', async () => {
  const { service } = await setup()
  await assert.rejects(
    () => service.createProject({ name: '项目', kickoff: '2026/03/01' }),
    /立项时间/,
  )
})

test('资源清单按类型保存，取消整份清单也能清空', async () => {
  const { service } = await setup()
  const created = await service.createProject({
    name: '带资源的项目',
    resources: [
      { kind: 'db', name: '商城生产库', address: '10.0.0.12:5432/sh_emall', account: 'mall_reader', secret: 'p@ss word', note: '只读' },
      { kind: 'server', name: '应用服务器 A', address: '10.0.0.21' },
      { kind: 'url', name: '测试环境', address: 'http://61.53.229.118:8080/rest' },
      { kind: 'account', name: '浪潮接口', account: 'lc_api', secret: 's3cret' },
    ],
  })
  const [project] = created.projects
  assert.equal(project.resources.length, 4)
  assert.deepEqual(project.resources.map(item => item.kind), ['db', 'server', 'url', 'account'])
  assert.equal(project.resources[0].secret, 'p@ss word')

  const emptied = await service.updateProject({ id: project.id, resources: [] })
  assert.deepEqual(emptied.projects[0].resources, [])
})

test('非法资源类型被拒绝，空条目被忽略', async () => {
  const { service } = await setup()
  await assert.rejects(
    () => service.createProject({ name: '项目', resources: [{ kind: 'ftp', name: 'x' }] }),
    /资源类型/,
  )
  const created = await service.createProject({
    name: '项目',
    resources: [{ name: '   ' }, { name: '有效资源', kind: 'server' }],
  })
  assert.equal(created.projects[0].resources.length, 1)
  assert.equal(created.projects[0].resources[0].name, '有效资源')
})

test('项目档案写入后新实例能读回', async () => {
  const { service, workDir, workspaces } = await setup()
  await service.createProject({
    name: '持久化项目',
    manager: '李雷',
    amount: 88.5,
    resources: [{ kind: 'server', name: '跳板机', address: '10.0.0.9', secret: 'keep-me' }],
  })
  const ctx = { get: name => (name === 'workspaceRegistry' ? { list: () => workspaces } : undefined) }
  const reopened = createWorkbenchService({ ctx, options: { filePath: join(workDir, 'data.json'), settingsPath: join(workDir, 'config.json') } })
  const view = await reopened.view()
  assert.equal(view.projects[0].manager, '李雷')
  assert.equal(view.projects[0].amount, 88.5)
  assert.equal(view.projects[0].resources[0].secret, 'keep-me')
})

test('工作区注册表不可用时仍能读写待办', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-workbench-nows-'))
  const service = createWorkbenchService({
    ctx: { get: () => undefined },
    options: { filePath: join(dir, 'data.json'), settingsPath: join(dir, 'config.json') },
  })
  const state = await service.createTodo({ title: '没有工作区也能用' })
  assert.equal(state.todos.length, 1)
  assert.deepEqual(state.workspaces, [])
})

test('AI 识别资源通过服务调用当前模型并返回条目', async () => {
  const request = []
  const llm = {
    stream: async function* (input) {
      request.push(input)
      yield { type: 'text-delta', text: '{"resources":[{"kind":"db","name":"商城测试库","address":"10.0.0.12:5432/sh_emall","account":"mall_reader","secret":"pw","note":"只读"}]}' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    },
  }
  const { service } = await setup({ llm, model: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) } })
  const result = await service.aiParseResources({ text: '测试库 10.0.0.12:5432/sh_emall 账号 mall_reader 密码 pw 只读' })
  assert.equal(result.resources.length, 1)
  assert.equal(result.resources[0].kind, 'db')
  assert.equal(result.resources[0].name, '商城测试库')
  assert.equal(request.length, 1)
  assert.equal(request[0].provider, 'deepseek')
})
