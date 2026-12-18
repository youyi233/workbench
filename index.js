import { openTarget } from './lib/open.js'
import { createWorkbenchService } from './lib/service.js'
import { WorkbenchError } from './lib/util.js'

export const name = 'dsh-workbench'
export const inject = ['connection', 'workspaceRegistry']

const API = '/api/workbench'
const MAX_BODY_BYTES = 512 * 1024

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

async function readJson(request) {
  const declared = Number(request.headers.get('content-length') || 0)
  if (declared > MAX_BODY_BYTES) {
    throw new WorkbenchError('请求内容过大。', 'BODY_TOO_LARGE', 413)
  }
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) {
    throw new WorkbenchError('请求内容过大。', 'BODY_TOO_LARGE', 413)
  }
  if (!text.trim()) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new WorkbenchError('请求内容不是有效的 JSON。', 'INVALID_JSON', 400)
  }
}

function failure(error) {
  const status = Number.isInteger(error?.status) ? error.status : 500
  return json({
    error: error?.message || '操作失败。',
    code: error?.code || 'INTERNAL_ERROR',
  }, status)
}

function installTools(ctx, service) {
  const output = {
    schema: { type: 'object', additionalProperties: true },
    render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
  }

  // The service treats "key present" as "field being edited", so forwarding an
  // absent argument as undefined would silently clear the field instead of
  // leaving it alone. Drop undefined keys before they reach the service.
  function provided(patch) {
    const result = {}
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined) result[key] = value
    }
    return result
  }

  ctx.effect(() => ctx.tools.register({
    name: 'workbench',
    description: '读写 DSH 工作台：查看待办和项目，新增/更新/完成/删除待办，新增/更新/删除项目，列出可关联的 DSH 工作区。项目和待办都保存在本机。',
    output,
    parameters: {
      type: 'object',
      required: ['action'],
      additionalProperties: false,
      properties: {
        action: {
          type: 'string',
          enum: [
            'state',
            'settings',
            'sync',
            'workspaces',
            'addtodo',
            'updatetodo',
            'donetodo',
            'removetodo',
            'addproject',
            'updateproject',
            'removeproject',
            'addtag',
            'updatetag',
            'removetag',
            'weeklyreport',
            'updatetemplate',
          ],
          description: 'state: 读取全部待办、项目和标签；workspaces: 列出可关联的 DSH 工作区；addtodo: 新增待办；updatetodo: 更新待办；donetodo: 勾选完成/取消完成；removetodo: 删除待办；addproject: 新增项目；updateproject: 更新项目；removeproject: 删除项目；addtag: 新增标签；updatetag: 重命名/改色；removetag: 删除标签（同时从待办上摘掉）；weeklyreport: 按周报模板生成 Markdown 周报（不落盘）；updatetemplate: 修改或恢复默认周报模板。',
        },
        id: { type: 'string', description: '待办、项目或标签的 ID。' },
        title: { type: 'string', description: '待办标题。' },
        note: { type: 'string', description: '待办备注。' },
        link: { type: 'string', description: '待办相关链接（http/https/mailto），卡片上会显示链接按钮点击打开浏览器；空字符串表示清空。' },
        category: {
          type: 'string',
          enum: ['requirement', 'bug', 'maintenance'],
          description: '待办类型：requirement 需求、bug 缺陷、maintenance 日常维护；默认 maintenance。'
            + '选 requirement 时必须同时提供 hours 和 due。',
        },
        hours: { type: 'number', description: '工时，单位小时，仅需求类使用；需求类必须大于 0。' },
        priority: {
          type: 'string',
          enum: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'high', 'normal', 'low'],
          description: '待办优先级，10 档：p1 最高 … p10 最低，默认 p5（中）。兼容旧值 high=p1、normal=p5、low=p10。',
        },
        p1Order: {
          type: 'number',
          description: 'P1 优先序号（正整数，1 表示最先处理）：只对未完成的 P1 待办生效，'
            + '新 P1 默认排在队尾；指定序号时会插到该位置，其他 P1 自动顺延，始终是连续的 1..N。',
        },
        due: { type: 'string', description: '截止日期，格式 YYYY-MM-DD；空字符串表示不设截止日期。' },
        projectId: { type: 'string', description: '待办关联的项目 ID，空字符串表示不关联。' },
        done: { type: 'boolean', description: '待办是否已完成。' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: '待办标签，传标签 ID 或名称都可以；整体替换，空数组表示清空。'
            + '默认标签：初版代码上线、等待交付确认、自测中、已更新测试、已更新正式。',
        },
        tagId: { type: 'string', description: '要改名或删除的标签 ID。' },
        tagName: { type: 'string', description: '标签名称，addtag 必填，updatetag 用于改名。' },
        tagColor: {
          type: 'string',
          enum: ['blue', 'green', 'amber', 'violet', 'teal', 'red', 'gray'],
          description: '标签颜色，默认 blue。',
        },
        name: { type: 'string', description: '项目名称。' },
        shortName: { type: 'string', description: '项目简称，最多 2 个字；留空时待办卡片上默认取项目名称前两个字。' },
        description: { type: 'string', description: '项目描述。' },
        note: { type: 'string', description: '项目笔记（Markdown 文本，最长 20000 字）；零散信息可直接贴进来，空字符串表示清空。' },
        status: { type: 'string', enum: ['active', 'paused', 'done'], description: '项目状态。' },
        manager: { type: 'string', description: '项目经理。' },
        code: { type: 'string', description: '项目编码。' },
        amount: { type: 'number', description: '项目金额，单位元，可留空。' },
        kickoff: { type: 'string', description: '立项时间，格式 YYYY-MM-DD；空字符串表示不填。' },
        kickoffMail: { type: 'string', description: '立项邮件：主题、邮件链接或关键说明。' },
        workspaces: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
          description: '项目关联的 DSH 工作区，每项 {path, title?, id?}，path 必须是绝对路径。',
        },
        resources: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
          description: '项目的数据库/服务器/系统地址/账号，每项 {kind, name, address?, account?, secret?, note?}。'
            + 'kind 取 db、server、url、account；传入时会整体替换原有清单，不传则保持不变。',
        },
        weekOffset: {
          type: 'number',
          description: '周报的周次偏移：0 本周（默认），-1 上一周，1 下一周，范围 -52~52。',
        },
        template: {
          type: 'string',
          description: '周报模板全文，用 {{变量}} 占位，变量清单见 state 返回的 report.variables。',
        },
        resetTemplate: {
          type: 'boolean',
          description: 'updatetemplate 时置 true 表示恢复默认模板，可忽略 template。',
        },
      },
    },
    async execute(args = {}) {
      switch (args.action) {
        case 'state':
          return service.view()
        case 'settings':
          return service.getSettings()
        case 'sync':
          return service.syncNow()
        case 'workspaces':
          return { workspaces: await service.listWorkspaces() }
        case 'addtodo':
          return service.createTodo(provided({
            title: args.title,
            note: args.note,
            link: args.link,
            category: args.category,
            priority: args.priority,
            p1Order: args.p1Order,
            hours: args.hours,
            due: args.due,
            projectId: args.projectId,
            tags: args.tags,
          }))
        case 'updatetodo':
          return service.updateTodo(provided({
            id: args.id,
            title: args.title,
            note: args.note,
            link: args.link,
            category: args.category,
            priority: args.priority,
            p1Order: args.p1Order,
            hours: args.hours,
            due: args.due,
            projectId: args.projectId,
            tags: args.tags,
            done: args.done,
          }))
        case 'donetodo':
          return service.updateTodo({ id: args.id, done: args.done !== false })
        case 'removetodo':
          return service.removeTodo({ id: args.id })
        case 'addtag':
          return service.createTag(provided({
            name: args.tagName,
            color: args.tagColor,
          }))
        case 'updatetag':
          return service.updateTag(provided({
            id: args.tagId || args.id,
            name: args.tagName,
            color: args.tagColor,
          }))
        case 'removetag':
          return service.removeTag({ id: args.tagId || args.id })
        case 'addproject':
          return service.createProject(provided({
            name: args.name,
            shortName: args.shortName,
            description: args.description,
            note: args.note,
            status: args.status,
            manager: args.manager,
            code: args.code,
            amount: args.amount,
            kickoff: args.kickoff,
            kickoffMail: args.kickoffMail,
            workspaces: args.workspaces,
            resources: args.resources,
          }))
        case 'updateproject':
          return service.updateProject(provided({
            id: args.id,
            name: args.name,
            shortName: args.shortName,
            description: args.description,
            note: args.note,
            status: args.status,
            manager: args.manager,
            code: args.code,
            amount: args.amount,
            kickoff: args.kickoff,
            kickoffMail: args.kickoffMail,
            workspaces: args.workspaces,
            resources: args.resources,
          }))
        case 'removeproject':
          return service.removeProject({ id: args.id })
        case 'weeklyreport':
          return service.previewReport({ weekOffset: args.weekOffset })
        case 'updatetemplate':
          return service.saveTemplate(provided({
            body: args.template,
            reset: args.resetTemplate === true ? true : undefined,
          }))
        default:
          throw new WorkbenchError(`未知操作：${args.action}`, 'UNKNOWN_ACTION')
      }
    },
  }))
}

export function apply(ctx, config = {}) {
  const service = createWorkbenchService({ ctx, options: config })

  function route(path, methods, handler) {
    ctx.effect(() => ctx.connection.fetch.register({
      path: API + path,
      methods: Array.isArray(methods) ? methods : [methods],
      requestBody: 'buffered',
      async fetch(request) {
        try {
          // Only GET is readable from a plain link; every write must carry the
          // action header so a stray form post cannot change the workbench.
          if (request.method !== 'GET' && request.headers.get('X-Workbench-Action') !== '1') {
            return json({ error: '无效的操作请求。', code: 'ACTION_HEADER_REQUIRED' }, 403)
          }
          return await handler(request)
        } catch (error) {
          return failure(error)
        }
      },
    }))
  }

  route('/health', 'GET', async () => json({
    ok: true,
    plugin: name,
    version: '1.11.0',
    dataPath: service.dataPath,
  }))

  route('/state', 'GET', async () => json(await service.view()))

  route('/settings', 'GET', async () => json(await service.getSettings()))

  route('/settings/save', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.saveSettings(body))
  })

  route('/settings/test', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.testGit(body))
  })

  route('/sync', 'POST', async () => json(await service.syncNow()))

  route('/workspaces', 'GET', async () => json({
    workspaces: await service.listWorkspaces(),
  }))

  // 立项邮件、系统地址点一下就交给系统默认浏览器，省得手动复制粘贴。
  route('/open', 'POST', async request => {
    const body = await readJson(request)
    return json({ ok: true, target: openTarget(body.url) })
  })

  // 资源和账号支持「贴一段文字 → AI 拆成条目」；只返回识别结果，不直接改项目，
  // 存不存仍由用户在编辑弹窗里确认。
  route('/ai/resources', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.aiParseResources({ text: body.text }, request.signal))
  })

  route('/todo/create', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.createTodo(body))
  })

  route('/todo/update', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.updateTodo(body))
  })

  route('/todo/remove', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.removeTodo(body))
  })

  route('/project/create', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.createProject(body))
  })

  route('/tag/create', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.createTag(body))
  })

  route('/tag/update', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.updateTag(body))
  })

  route('/tag/remove', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.removeTag(body))
  })

  route('/project/update', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.updateProject(body))
  })

  route('/project/remove', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.removeProject(body))
  })

  // 周报导出：preview 只渲染，export 顺手在数据目录下留一份 .md。
  route('/report/preview', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.previewReport(body))
  })

  route('/report/export', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.exportReport(body))
  })

  route('/report/template', 'POST', async request => {
    const body = await readJson(request)
    return json(await service.saveTemplate(body))
  })

  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], toolCtx => installTools(toolCtx, service))
  } else if (ctx.tools?.register) {
    installTools(ctx, service)
  }
}
