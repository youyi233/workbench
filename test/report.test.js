import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { DEFAULT_TEMPLATE, buildWeekPlan, weekRange } from '../lib/report.js'
import { createWorkbenchService } from '../lib/service.js'

const DAY = 86400000

function mondayOf(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

async function setup() {
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-workbench-report-'))
  const dataFile = join(workDir, 'data.json')
  const service = createWorkbenchService({
    ctx: { get: () => undefined },
    options: { filePath: dataFile, settingsPath: join(workDir, 'config.json') },
  })
  return { service, workDir, dataFile }
}

// 直接写数据文件，才能把 doneAt 放到指定的那一周里。
async function seed(dataFile, todos, projects = []) {
  await writeFile(dataFile, JSON.stringify({
    version: 1,
    todos,
    projects,
    tags: [
      { id: 'tag-1', name: '初版代码上线', color: 'blue' },
      { id: 'tag-2', name: '已更新测试', color: 'teal' },
    ],
  }, null, 2), 'utf8')
}

test('周区间从周一算到周日', () => {
  const week = weekRange(0, new Date(2026, 11, 11, 15, 0))
  assert.equal(week.start, '2026-12-07')
  assert.equal(week.end, '2026-12-13')
  assert.equal(week.weekNumber, '50')
  assert.equal(week.year, '2026')
  assert.equal(week.label, '12/07 - 12/13')
})

test('周区间支持前后偏移', () => {
  const now = new Date(2026, 11, 11, 15, 0)
  assert.equal(weekRange(-1, now).start, '2026-11-30')
  assert.equal(weekRange(-1, now).end, '2026-12-06')
  assert.equal(weekRange(1, now).start, '2026-12-14')
})

test('跨年那周的周序号按 ISO 周算', () => {
  // 2027-01-01 是周五，属于 2026 年第 53 周。
  const week = weekRange(0, new Date(2027, 0, 1, 9, 0))
  assert.equal(week.start, '2026-12-28')
  assert.equal(week.weekNumber, '53')
})

test('默认模板渲染出各小节和统计数字', async () => {
  const { service, dataFile } = await setup()
  const monday = mondayOf(new Date())
  const doneAt = new Date(monday.getTime() + 10 * 3600000).toISOString()
  await seed(dataFile, [
    {
      id: 't-1', title: '退货流程改造', category: 'requirement', hours: 8, priority: 'high',
      due: dateKey(new Date(monday.getTime() + 2 * DAY)), done: true, doneAt,
      projectId: 'p-1', tags: ['tag-1'], createdAt: doneAt,
    },
    {
      id: 't-2', title: '对账报表口径', category: 'bug', hours: 0, priority: 'normal',
      due: '2000-01-01', done: false, projectId: 'p-1', tags: ['tag-2'], createdAt: doneAt,
    },
    {
      id: 't-3', title: '清理临时任务', category: 'maintenance', hours: 0, priority: 'low',
      due: '', done: false, projectId: '', tags: [], createdAt: doneAt,
    },
  ], [{ id: 'p-1', name: '退货流程改造', status: 'active' }])

  const plan = await service.previewReport({ weekOffset: 0 })
  assert.equal(plan.week.start, dateKey(monday))
  assert.equal(plan.summary.done, 1)
  assert.equal(plan.summary.open, 2)
  assert.equal(plan.summary.overdue, 1)
  assert.equal(plan.summary.doneHours, 8)
  assert.equal(plan.summary.openHours, 0)
  assert.equal(plan.summary.donePercent, 33)
  assert.deepEqual(plan.unknown, [])

  assert.match(plan.markdown, /# 周计划与周报/)
  assert.match(plan.markdown, /退货流程改造/)
  assert.match(plan.markdown, /## 二、本周完成/)
  assert.match(plan.markdown, /## 三、未完成事项/)
  assert.match(plan.markdown, /8 小时/)
  assert.match(plan.markdown, /逾期 7300 天|逾期 \d+ 天/)
  assert.match(plan.markdown, /初版代码上线/)
  // 默认模板不用表格：贴进 Word / 企微不会散列。
  assert.doesNotMatch(plan.markdown, /^\|/m)
  // 项目是一级序号，待办是二级序号，项目不再塞进括号里。
  assert.match(plan.markdown, /^1\. 退货流程改造（1 条 · 8 小时）$/m)
  assert.match(plan.markdown, /^   （1）【需求】退货流程改造 · 完成 \d{2}\/\d{2} \d{2}:\d{2} · 8 小时 · 标签：初版代码上线$/m)
})

test('只有本周完成的待办进周报，上周完成的不算', async () => {
  const { service, dataFile } = await setup()
  const monday = mondayOf(new Date())
  const lastSunday = new Date(monday.getTime() - 60000).toISOString()
  const thisMonday = new Date(monday.getTime() + 60000).toISOString()
  await seed(dataFile, [
    { id: 't-old', title: '上周收尾的事', done: true, doneAt: lastSunday, createdAt: lastSunday },
    { id: 't-new', title: '本周开头的事', done: true, doneAt: thisMonday, createdAt: thisMonday },
  ])

  const plan = await service.previewReport({ weekOffset: 0 })
  assert.equal(plan.summary.done, 1)
  assert.match(plan.markdown, /本周开头的事/)
  assert.doesNotMatch(plan.markdown, /上周收尾的事/)

  const previous = await service.previewReport({ weekOffset: -1 })
  assert.equal(previous.summary.done, 1)
  assert.match(previous.markdown, /上周收尾的事/)
  assert.doesNotMatch(previous.markdown, /本周开头的事/)
})

test('未完成不受周区间限制，逾期单独列一块', async () => {
  const { service, dataFile } = await setup()
  await seed(dataFile, [
    { id: 't-1', title: '很早建的单子', done: false, due: '2020-01-01', createdAt: '2020-01-01T00:00:00.000Z' },
  ])
  const plan = await service.previewReport({ weekOffset: 0 })
  assert.equal(plan.summary.open, 1)
  assert.equal(plan.summary.overdue, 1)
  assert.match(plan.markdown, /很早建的单子/)
  assert.match(plan.markdown, /应 01\/01 完成/)
})

test('没有数据时各块给占位文案，不留空表头', async () => {
  const { service } = await setup()
  const plan = await service.previewReport({ weekOffset: 0 })
  assert.match(plan.markdown, /_本周没有完成记录。_/)
  assert.match(plan.markdown, /_没有未完成的待办。_/)
  assert.match(plan.markdown, /_本周没有新增待办。_/)
  assert.match(plan.markdown, /_没有逾期事项。_/)
  // 空块不能只留一个表头：明细表的表头行一个字都不该出现。
  assert.doesNotMatch(plan.markdown, /\| 完成时间 \|/)
  assert.doesNotMatch(plan.markdown, /\| 到期 \| 类型 \|/)
})

test('标题里的竖线在序号版里保持原样，换行被压平', async () => {
  const { service, dataFile } = await setup()
  await seed(dataFile, [
    { id: 't-1', title: 'A|B 两段\n第二行', done: true, doneAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  ])
  const plan = await service.previewReport({ weekOffset: 0 })
  assert.match(plan.markdown, /A\|B 两段 第二行/)
  // 序号列表不需要转义竖线，转义了会原样显示成 \|。
  assert.doesNotMatch(plan.markdown, /A\\\|B/)
})

test('表格版变量仍然自己转义竖线，不会冲散列', async () => {
  const { service, dataFile } = await setup()
  // 先写数据再改模板：seed 会整份覆盖数据文件。
  await seed(dataFile, [
    { id: 't-1', title: 'A|B 两段', done: true, doneAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  ])
  await service.saveTemplate({ body: '{{doneTable}}' })
  const plan = await service.previewReport({ weekOffset: 0 })
  assert.match(plan.markdown, /A\\\|B 两段/)
})

test('老出厂模板（整篇表格）读盘时换成序号版', async () => {
  const { service, dataFile } = await setup()
  // 夹具是 1.11.0 的出厂模板：内容逐字一致才算「用户从没改过」。
  const legacy = await readFile(new URL('./fixtures/legacy-default-template.md', import.meta.url), 'utf8')
  await writeFile(dataFile, JSON.stringify({ version: 1, todos: [], projects: [], template: legacy }), 'utf8')
  const view = await service.view()
  assert.equal(view.report.template, DEFAULT_TEMPLATE)
  assert.match(view.report.template, /\{\{doneNumbered\}\}/)
})

test('用户自己写的模板（哪怕很短）不会被当成出厂模板覆盖', async () => {
  const { service, dataFile } = await setup()
  const custom = '| 指标 | 数值 |\n|:--|--:|\n| 本周完成 | {{doneCount}} 条 |'
  await writeFile(dataFile, JSON.stringify({ version: 1, todos: [], projects: [], template: custom }), 'utf8')
  const view = await service.view()
  assert.equal(view.report.template, custom)
})

test('未知变量原样保留，并回报给界面', async () => {
  const { service } = await setup()
  await service.saveTemplate({ body: '# {{weekLabel}}\n\n{{notAVariable}}' })
  const plan = await service.previewReport({ weekOffset: 0 })
  assert.match(plan.markdown, /^# \d{2}\/\d{2} - \d{2}\/\d{2}/)
  assert.match(plan.markdown, /\{\{notAVariable\}\}/)
  assert.deepEqual(plan.unknown, ['notAVariable'])
})

test('空模板退回默认模板，超长模板被裁剪', async () => {
  const { service } = await setup()
  const blank = await service.saveTemplate({ body: '   ' })
  assert.equal(blank.template, DEFAULT_TEMPLATE)

  const long = await service.saveTemplate({ body: 'x'.repeat(30000) })
  assert.equal(long.template.length, 20000)
})

test('模板存进数据文件，重启后还在', async () => {
  const { service, workDir, dataFile } = await setup()
  await service.saveTemplate({ body: '# 我自己的周报 {{weekLabel}}' })
  const raw = JSON.parse(await readFile(dataFile, 'utf8'))
  assert.equal(raw.template, '# 我自己的周报 {{weekLabel}}')

  const again = createWorkbenchService({
    ctx: { get: () => undefined },
    options: { filePath: dataFile, settingsPath: join(workDir, 'config.json') },
  })
  const view = await again.view()
  assert.equal(view.report.template, '# 我自己的周报 {{weekLabel}}')
})

test('恢复默认模板', async () => {
  const { service } = await setup()
  await service.saveTemplate({ body: '# 临时'} )
  const state = await service.saveTemplate({ reset: true })
  assert.equal(state.template, DEFAULT_TEMPLATE)
  assert.equal(state.report.template, DEFAULT_TEMPLATE)
})

test('导出写到数据目录下的 reports/', async () => {
  const { service, workDir } = await setup()
  await service.createTodo({ title: '导出用的待办' })
  const plan = await service.exportReport({ weekOffset: 0 })
  assert.equal(plan.path, join(workDir, 'reports', `weekly-${plan.week.year}-W${plan.week.weekNumber.padStart(2, '0')}.md`))
  const text = await readFile(plan.path, 'utf8')
  assert.match(text, /导出用的待办/)
  assert.ok(text.endsWith('\n'))
})

test('周次偏移非法时报错', async () => {
  const { service } = await setup()
  await assert.rejects(() => service.previewReport({ weekOffset: 'abc' }), /周次偏移必须是整数/)
  await assert.rejects(() => service.previewReport({ weekOffset: 99 }), /周次偏移只能在/)
})

test('老数据 done=true 但没有 doneAt 时留空，不伪造完成时间', async () => {
  const { service, dataFile } = await setup()
  await seed(dataFile, [{ id: 't-1', title: '多年前勾掉的事', done: true, createdAt: '2020-01-01T00:00:00.000Z' }])
  const view = await service.view()
  const todo = view.todos.find(item => item.id === 't-1')
  assert.equal(todo.doneAt, '')
  // 也不会被算进「本周完成」。
  const plan = await service.previewReport({ weekOffset: 0 })
  assert.equal(plan.summary.done, 0)
  assert.equal(plan.summary.doneUndated, 1)
})

test('勾选完成会写入完成时间，取消完成会清空', async () => {
  const { service } = await setup()
  const state = await service.createTodo({ title: '待勾选的活' })
  const created = state.todos.find(todo => todo.title === '待勾选的活')
  assert.equal(created.doneAt, '')

  const doneState = await service.updateTodo({ id: created.id, done: true })
  const done = doneState.todos.find(todo => todo.id === created.id)
  assert.ok(done.doneAt)
  assert.ok(Math.abs(new Date(done.doneAt).getTime() - Date.now()) < 5000)

  const undone = await service.updateTodo({ id: created.id, done: false })
  assert.equal(undone.todos.find(todo => todo.id === created.id).doneAt, '')
})

test('buildWeekPlan 可直接用固定时间渲染', () => {
  const plan = buildWeekPlan({
    todos: [{
      id: 't-1', title: '固定时间', category: 'requirement', hours: 4, due: '2026-12-09',
      done: true, doneAt: '2026-12-09T02:00:00.000Z', createdAt: '2026-12-08T01:00:00.000Z',
    }],
    projects: [],
    tags: [],
    template: '{{weekLabel}}|{{doneCount}}|{{doneHours}}|{{openCount}}',
    weekOffset: 0,
    now: new Date(2026, 11, 11, 15, 0),
  })
  assert.equal(plan.markdown, '12/07 - 12/13|1|4|0')
})
