import { WorkbenchError, clip, isoNow, todayKey } from './util.js'

// 模板是纯占位符替换，不做条件与循环：用户改的时候不该先学一门语言。
// 多行块（表格、清单）由后端生成，模板里只放一个 {{doneTable}}。
export const MAX_TEMPLATE_LENGTH = 20000
export const MAX_WEEK_OFFSET = 52

const DAY_MS = 86400000

export const DEFAULT_TEMPLATE = `# 周计划与周报 · {{weekLabel}}

> 统计区间：{{weekStart}} ~ {{weekEnd}}（第 {{weekNumber}} 周） · 导出于 {{generatedAt}}

## 一、本周概览

| 指标 | 数值 |
|:--|--:|
| 本周完成 | {{doneCount}} 条 · {{doneHours}} 小时 |
| 尚未完成 | {{openCount}} 条 · 待做 {{openHours}} 小时 |
| 其中逾期 | {{overdueCount}} 条 · {{overdueHours}} 小时 |
| 完成占比 | {{donePercent}}% |
| 涉及项目 | {{projectCount}} 个进行中 · {{doneProjectCount}} 个本周有产出 |

## 二、本周完成

{{doneTable}}

## 三、未完成事项（按到期日排序）

{{openTable}}

## 四、按项目分布

{{projectSummaryTable}}

## 五、按类型

{{categorySummary}}

## 六、本周新增待办

{{createdList}}

## 七、风险与下周计划

逾期未处理：

{{overdueList}}

下周重点：

- 
- 

---

<sub>由 DSH 工作台按模板生成 · 可在「导出周报 → 维护模板」里调整格式</sub>
`

// 变量清单是「模板参数说明书」的唯一来源：界面上的速查表和后端校验都读它，
// 免得文档写一套、代码认另一套。
export const TEMPLATE_VARIABLES = [
  { group: '时间段', items: [
    { key: 'weekStart', desc: '本周起始日（周一），YYYY-MM-DD', sample: '2026-12-07' },
    { key: 'weekEnd', desc: '本周结束日（周日），YYYY-MM-DD', sample: '2026-12-13' },
    { key: 'weekLabel', desc: '区间的短格式，适合放标题', sample: '12/07 - 12/13' },
    { key: 'weekNumber', desc: 'ISO 周序号', sample: '50' },
    { key: 'year', desc: '本周所属年份', sample: '2026' },
    { key: 'generatedAt', desc: '导出时间（本地时间）', sample: '2026/12/11 14:20' },
    { key: 'today', desc: '今天（本地日期）', sample: '2026-12-11' },
  ] },
  { group: '统计数字', items: [
    { key: 'doneCount', desc: '本周完成的条数', sample: '6' },
    { key: 'doneHours', desc: '本周完成的需求工时合计（小时）', sample: '24' },
    { key: 'openCount', desc: '当前未完成条数（不限本周）', sample: '11' },
    { key: 'openHours', desc: '未完成需求的待做工时合计', sample: '56' },
    { key: 'overdueCount', desc: '未完成且已过到期日的条数', sample: '2' },
    { key: 'overdueHours', desc: '逾期需求工时合计', sample: '12' },
    { key: 'donePercent', desc: '完成占比（本周完成 ÷ 本周完成与未完成之和），整数百分比', sample: '35' },
    { key: 'projectCount', desc: '还有未完成待办的项目数', sample: '3' },
    { key: 'doneProjectCount', desc: '本周有完成记录的项目数', sample: '2' },
  ] },
  { group: '明细块（多行）', items: [
    { key: 'doneTable', desc: '本周完成明细表：完成时间 / 类型 / 待办 / 项目 / 工时 / 标签', sample: '' },
    { key: 'doneList', desc: '本周完成清单（无序列表，适合当正文）', sample: '' },
    { key: 'openTable', desc: '未完成明细表：到期 / 类型 / 待办 / 项目 / 工时 / 标记', sample: '' },
    { key: 'openList', desc: '未完成清单（无序列表）', sample: '' },
    { key: 'overdueList', desc: '逾期未完成清单（只列逾期项）', sample: '' },
    { key: 'createdList', desc: '本周新建的待办清单', sample: '' },
    { key: 'projectSummaryTable', desc: '按项目汇总：完成 / 未完成 / 逾期 / 本周工时', sample: '' },
    { key: 'categorySummary', desc: '按类型汇总：需求 / BUG / 日常维护', sample: '' },
    { key: 'tagSummary', desc: '本周完成待办按标签汇总', sample: '' },
    { key: 'hoursSummary', desc: '一句话工时小结', sample: '' },
  ] },
]

const KNOWN_KEYS = new Set(TEMPLATE_VARIABLES.flatMap(group => group.items.map(item => item.key)))

function pad(number) {
  return String(number).padStart(2, '0')
}

function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseDateKey(key) {
  const [year, month, day] = String(key).split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

// 周从周一开始：运维视角里周一才是排计划的那天。
function startOfWeek(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

function isoWeekNumber(date) {
  const probe = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = probe.getUTCDay() || 7
  probe.setUTCDate(probe.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(probe.getUTCFullYear(), 0, 1))
  return Math.ceil(((probe - yearStart) / DAY_MS + 1) / 7)
}

export function weekRange(offset = 0, now = new Date()) {
  const start = startOfWeek(now)
  start.setDate(start.getDate() + offset * 7)
  const end = new Date(start.getTime())
  end.setDate(end.getDate() + 6)
  return {
    start: dateKey(start),
    end: dateKey(end),
    label: `${pad(start.getMonth() + 1)}/${pad(start.getDate())} - ${pad(end.getMonth() + 1)}/${pad(end.getDate())}`,
    weekNumber: String(isoWeekNumber(start)),
    year: String(start.getFullYear()),
    offset,
  }
}

function localKey(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return dateKey(date)
}

function shortDateTime(iso) {
  if (!iso) return '未记录'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '未记录'
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function mmdd(key) {
  return key ? String(key).slice(5).replace('-', '/') : '未设'
}

// Markdown 表格里出现竖线会把列冲散，换行会把行冲散。
function cell(value, fallback = '—') {
  const text = String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim()
  return text || fallback
}

function hoursText(hours) {
  return hours > 0 ? `${hours}h` : '—'
}

function sumBy(list, pick) {
  return Math.round(list.reduce((total, item) => total + (Number(pick(item)) || 0), 0) * 100) / 100
}

function empty(text) {
  return `_${text}_`
}

const CATEGORY_LABEL = { requirement: '需求', bug: 'BUG', maintenance: '日常维护' }
const CATEGORY_ORDER = ['requirement', 'bug', 'maintenance']

function dueFlag(todo, today) {
  if (!todo.due) return ''
  if (todo.due < today) {
    const days = Math.round((parseDateKey(today) - parseDateKey(todo.due)) / DAY_MS)
    return `逾期 ${days} 天`
  }
  if (todo.due === today) return '今天到期'
  const days = Math.round((parseDateKey(todo.due) - parseDateKey(today)) / DAY_MS)
  return `${days} 天后到期`
}

/**
 * 把待办数据渲染成变量表。week 内的部分按 doneAt 的本地日期归属，
 * 未完成部分不看时间——「还没做完的」本来就没有时间边界。
 */
export function buildContext({ todos, projects, tags, week, now = new Date(), today = '' }) {
  const projectMap = new Map(projects.map(project => [project.id, project]))
  const tagMap = new Map(tags.map(tag => [tag.id, tag]))
  const todayKeyValue = today || todayKey(now)
  const projectName = id => (id && projectMap.get(id)?.name) || ''

  const inWeek = iso => {
    const key = localKey(iso)
    return Boolean(key) && key >= week.start && key <= week.end
  }

  const done = todos
    .filter(todo => todo.done && inWeek(todo.doneAt))
    .sort((left, right) => String(right.doneAt).localeCompare(String(left.doneAt)))
  const doneUndated = todos.filter(todo => todo.done && !localKey(todo.doneAt)).length
  const open = todos
    .filter(todo => !todo.done)
    .sort((left, right) => String(left.due || '9999-12-31').localeCompare(String(right.due || '9999-12-31')))
  const overdue = open.filter(todo => todo.due && todo.due < todayKeyValue)
  const created = todos
    .filter(todo => inWeek(todo.createdAt))
    .sort((left, right) => String(left.createdAt).localeCompare(String(right.createdAt)))

  const tagNames = todo => (todo.tags || [])
    .map(id => tagMap.get(id)?.name)
    .filter(Boolean)
    .join(' / ')

  const doneTable = done.length === 0
    ? empty('本周没有完成记录。')
    : [
      '| 完成时间 | 类型 | 待办 | 项目 | 工时 | 标签 |',
      '|:--|:--|:--|:--|--:|:--|',
      ...done.map(todo => `| ${shortDateTime(todo.doneAt)} | ${CATEGORY_LABEL[todo.category] || '日常维护'} `
        + `| ${cell(todo.title)} | ${cell(projectName(todo.projectId), '—')} `
        + `| ${hoursText(todo.hours)} | ${cell(tagNames(todo), '—')} |`),
    ].join('\n')

  const openTable = open.length === 0
    ? empty('没有未完成的待办。')
    : [
      '| 到期 | 类型 | 待办 | 项目 | 工时 | 标记 |',
      '|:--|:--|:--|:--|--:|:--|',
      ...open.map(todo => `| ${mmdd(todo.due)} | ${CATEGORY_LABEL[todo.category] || '日常维护'} `
        + `| ${cell(todo.title)} | ${cell(projectName(todo.projectId), '—')} `
        + `| ${hoursText(todo.hours)} | ${cell(dueFlag(todo, todayKeyValue), '—')} |`),
    ].join('\n')

  const doneList = done.length === 0
    ? empty('本周没有完成记录。')
    : done.map(todo => {
      const extra = [projectName(todo.projectId), todo.hours > 0 ? `${todo.hours}h` : ''].filter(Boolean).join(' · ')
      return `- [x] ${shortDateTime(todo.doneAt)} · ${CATEGORY_LABEL[todo.category] || '日常维护'} · ${todo.title}`
        + (extra ? `（${extra}）` : '')
    }).join('\n')

  const openList = open.length === 0
    ? empty('没有未完成的待办。')
    : open.map(todo => {
      const extra = [mmdd(todo.due) + ' 到期', projectName(todo.projectId), todo.hours > 0 ? `${todo.hours}h` : '']
        .filter(Boolean).join(' · ')
      return `- [ ] ${CATEGORY_LABEL[todo.category] || '日常维护'} · ${todo.title}（${extra}）`
    }).join('\n')

  const overdueList = overdue.length === 0
    ? empty('没有逾期事项。')
    : overdue.map(todo => `- ${mmdd(todo.due)} 到期 · ${todo.title}`
      + (projectName(todo.projectId) ? `（${projectName(todo.projectId)}）` : '')
      + (todo.hours > 0 ? ` · ${todo.hours}h` : '')).join('\n')

  const createdList = created.length === 0
    ? empty('本周没有新增待办。')
    : created.map(todo => `- ${shortDateTime(todo.createdAt)} · ${CATEGORY_LABEL[todo.category] || '日常维护'} · ${todo.title}`
      + (projectName(todo.projectId) ? `（${projectName(todo.projectId)}）` : '')).join('\n')

  // 项目维度：只列还有未完成、或本周有产出的项目，已经彻底清空的项目不占篇幅。
  const projectRows = []
  for (const project of projects) {
    const ownedDone = done.filter(todo => todo.projectId === project.id)
    const ownedOpen = open.filter(todo => todo.projectId === project.id)
    if (ownedDone.length === 0 && ownedOpen.length === 0) continue
    projectRows.push([
      cell(project.name),
      String(ownedDone.length),
      String(ownedOpen.length),
      String(ownedOpen.filter(todo => todo.due && todo.due < todayKeyValue).length),
      hoursText(sumBy(ownedDone, todo => todo.hours)),
    ])
  }
  const unlinkedDone = done.filter(todo => !todo.projectId)
  const unlinkedOpen = open.filter(todo => !todo.projectId)
  if (unlinkedDone.length > 0 || unlinkedOpen.length > 0) {
    projectRows.push([
      '（未关联项目）',
      String(unlinkedDone.length),
      String(unlinkedOpen.length),
      String(unlinkedOpen.filter(todo => todo.due && todo.due < todayKeyValue).length),
      hoursText(sumBy(unlinkedDone, todo => todo.hours)),
    ])
  }

  const projectSummaryTable = projectRows.length === 0
    ? empty('没有可统计的项目。')
    : [
      '| 项目 | 本周完成 | 未完成 | 其中逾期 | 本周工时 |',
      '|:--|--:|--:|--:|--:|',
      ...projectRows.map(row => `| ${row.join(' | ')} |`),
    ].join('\n')

  const categorySummary = [
    '| 类型 | 本周完成 | 未完成 | 未完成工时 |',
    '|:--|--:|--:|--:|',
    ...CATEGORY_ORDER.map(id => {
      const doneRows = done.filter(todo => (todo.category || 'maintenance') === id)
      const openRows = open.filter(todo => (todo.category || 'maintenance') === id)
      return `| ${CATEGORY_LABEL[id]} | ${doneRows.length} | ${openRows.length} | `
        + `${hoursText(sumBy(openRows, todo => todo.hours))} |`
    }),
  ].join('\n')

  const tagRows = tags
    .map(tag => ({ name: tag.name, count: done.filter(todo => (todo.tags || []).includes(tag.id)).length }))
    .filter(row => row.count > 0)
    .sort((left, right) => right.count - left.count)
  const tagSummary = tagRows.length === 0
    ? empty('本周完成的待办没有挂标签。')
    : [
      '| 标签 | 本周完成 |',
      '|:--|--:|',
      ...tagRows.map(row => `| ${cell(row.name)} | ${row.count} |`),
    ].join('\n')

  const doneHours = sumBy(done, todo => todo.hours)
  const openHours = sumBy(open, todo => todo.hours)
  const overdueHours = sumBy(overdue, todo => todo.hours)
  const doneProjectCount = new Set(done.map(todo => todo.projectId).filter(Boolean)).size
  const totalForPercent = done.length + open.length
  const donePercent = totalForPercent === 0 ? 0 : Math.round((done.length / totalForPercent) * 100)

  const hoursSummary = `本周完成 ${done.length} 条、${doneHours} 小时；手上还有 ${open.length} 条未完成、待做 ${openHours} 小时`
    + (overdue.length > 0 ? `，其中 ${overdue.length} 条已逾期（${overdueHours} 小时）。` : '，暂无逾期。')
  const time = new Date(now)
  const generatedAt = `${time.getFullYear()}/${pad(time.getMonth() + 1)}/${pad(time.getDate())} `
    + `${pad(time.getHours())}:${pad(time.getMinutes())}`

  return {
    weekStart: week.start,
    weekEnd: week.end,
    weekLabel: week.label,
    weekNumber: week.weekNumber,
    year: week.year,
    generatedAt,
    today: todayKeyValue,
    doneCount: String(done.length),
    doneHours: String(doneHours),
    openCount: String(open.length),
    openHours: String(openHours),
    overdueCount: String(overdue.length),
    overdueHours: String(overdueHours),
    donePercent: String(donePercent),
    projectCount: String(new Set(open.map(todo => todo.projectId).filter(Boolean)).size),
    doneProjectCount: String(doneProjectCount),
    doneTable,
    doneList,
    openTable,
    openList,
    overdueList,
    createdList,
    projectSummaryTable,
    categorySummary,
    tagSummary,
    hoursSummary,
    // 汇总数字单独回给界面，报告卡片不用再解析 markdown。
    summary: {
      done: done.length,
      open: open.length,
      overdue: overdue.length,
      doneHours,
      openHours,
      overdueHours,
      donePercent,
      doneUndated,
      created: created.length,
    },
  }
}

export function normalizeTemplate(value) {
  if (typeof value !== 'string') return DEFAULT_TEMPLATE
  // 空模板导出出来是空文件，比报错更难懂：退回默认模板。
  if (!value.trim()) return DEFAULT_TEMPLATE
  return clip(value, MAX_TEMPLATE_LENGTH)
}

export function renderTemplate(template, context) {
  const unknown = new Set()
  const markdown = normalizeTemplate(template).replace(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g, (raw, key) => {
    if (!KNOWN_KEYS.has(key)) {
      unknown.add(key)
      return raw
    }
    const value = context[key]
    return value == null ? '' : String(value)
  })
  return { markdown, unknown: [...unknown] }
}

export function normalizeWeekOffset(value) {
  if (value == null || value === '') return 0
  const number = Number(value)
  if (!Number.isFinite(number) || !Number.isInteger(number)) {
    throw new WorkbenchError('周次偏移必须是整数（0 表示本周，-1 表示上一周）。', 'INVALID_WEEK_OFFSET')
  }
  if (Math.abs(number) > MAX_WEEK_OFFSET) {
    throw new WorkbenchError(`周次偏移只能在 -${MAX_WEEK_OFFSET} 到 ${MAX_WEEK_OFFSET} 之间。`, 'INVALID_WEEK_OFFSET')
  }
  return number
}

export function buildWeekPlan({ todos, projects, tags, template, weekOffset = 0, now = new Date() }) {
  const week = weekRange(normalizeWeekOffset(weekOffset), now)
  const context = buildContext({ todos, projects, tags, week, now })
  const { markdown, unknown } = renderTemplate(template, context)
  return {
    markdown,
    week,
    summary: context.summary,
    variables: context,
    unknown,
    generatedAt: isoNow(),
  }
}

export function exportFileName(week) {
  return `weekly-${week.year}-W${String(week.weekNumber).padStart(2, '0')}.md`
}
