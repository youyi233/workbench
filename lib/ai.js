import { WorkbenchError, clip } from './util.js'
import { RESOURCE_KINDS } from './store.js'

// 贴进来的可能是聊天记录、交接文档、配置片段，几千字足够；再长就让用户先摘一段。
export const MAX_AI_TEXT = 8000
const MAX_ITEMS = 50
const MAX_NAME = 200
const MAX_ADDRESS = 200
const MAX_ACCOUNT = 200
const MAX_SECRET = 200
const MAX_NOTE = 1000

const KIND_HINT = {
  db: '数据库（连接串、host:port/库名、jdbc:、mysql/postgres/oracle/kingbase/redis 等），账号密码通常成对出现',
  server: '服务器 / 跳板机 / 主机（IP、IP:端口、域名，通常配 SSH 账号）',
  url: '系统地址 / 网页 / 接口地址（http:// 或 https:// 开头，例如后台、商城、接口根地址）',
  account: '单纯的相关账号 / 平台账号 / 密钥（没有可访问地址，或只记录某平台的账号用途）',
}

const SYSTEM_PROMPT = '你是一名严谨的信息抽取助手，只把用户粘贴的自由文本整理成结构化资源清单，严格输出 JSON，不输出解释。'

export function buildResourcePrompt(text) {
  return [
    '请把下面这段文字里提到的资源与账号信息拆成独立条目，输出 JSON（不要 markdown 代码块、不要多余文字）：',
    '{"resources":[{"kind":"db|server|url|account","name":"","address":"","account":"","secret":"","note":""}]}',
    '',
    '字段规则：',
    '- kind 只能是 db、server、url、account 四选一：',
    ...Object.entries(KIND_HINT).map(([key, desc]) => `  - ${key}: ${desc}`),
    '- name：简短用途名，如「商城生产库」「后台管理系统」「接口账号」；原文有名字就照抄，没有就留空字符串，不要编造。',
    '- address：地址、连接串、域名或访问路径；原文没提就留空字符串。',
    '- account：登录账号 / 用户名；没有就留空字符串。',
    '- secret：密码 / 密钥 / token / 验证码；原文怎么写的就怎么填，不要改写或打码；没有就留空字符串。',
    '- note：其他补充（只读、走 VPN、端口说明、负责人等），简短一句；没有就留空字符串。',
    '- 一段文字里有多项资源就拆成多条；同一项的信息合并到同一条，不要重复拆。',
    '- 只能使用原文里出现的信息，不要猜测或补全密码、地址。',
    '- 没有任何可选信息（name / address / account 全空）的条目不要输出。',
    '',
    '待识别文本：',
    '"""',
    text,
    '"""',
  ].join('\n')
}

function stripCodeFence(raw) {
  const text = String(raw ?? '').trim()
  const fenced = /^```[a-zA-Z0-9_-]*\s*\n?([\s\S]*?)\n?```$/.exec(text)
  return fenced ? fenced[1].trim() : text
}

function tryParseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function extractJsonValue(raw) {
  const cleaned = stripCodeFence(raw)
  const direct = tryParseJson(cleaned)
  if (direct !== null) return direct
  // 模型偶尔会在 JSON 前后带一两句解释：退回到从第一个括号到最后一个括号再试一次。
  const firstObj = cleaned.indexOf('{')
  const lastObj = cleaned.lastIndexOf('}')
  if (firstObj >= 0 && lastObj > firstObj) {
    const sliced = tryParseJson(cleaned.slice(firstObj, lastObj + 1))
    if (sliced !== null) return sliced
  }
  const firstArr = cleaned.indexOf('[')
  const lastArr = cleaned.lastIndexOf(']')
  if (firstArr >= 0 && lastArr > firstArr) {
    const sliced = tryParseJson(cleaned.slice(firstArr, lastArr + 1))
    if (sliced !== null) return sliced
  }
  return null
}

function guessKind(raw, address, account) {
  const kind = String(raw.kind || '').trim().toLowerCase()
  if (RESOURCE_KINDS.includes(kind)) return kind
  if (/^https?:\/\//i.test(address)) return 'url'
  if (/(jdbc:|mysql|postgres|postgresql|oracle|kingbase|sqlserver|redis|mongo)/i.test(String(raw.name || '') + ' ' + address)) return 'db'
  if (!address && account) return 'account'
  if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(address) || (address && !address.includes('/'))) return 'server'
  return 'db'
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : (value == null ? '' : String(value).trim())
}

export function extractResources(raw) {
  const value = extractJsonValue(raw)
  if (value === null) return null
  const list = Array.isArray(value)
    ? value
    : (value && Array.isArray(value.resources) ? value.resources : (value && typeof value === 'object' && ('address' in value || 'account' in value) ? [value] : null))
  if (!list) return null
  const result = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const name = cleanText(item.name)
    const address = cleanText(item.address)
    const account = cleanText(item.account)
    if (!name && !address && !account) continue
    const secret = typeof item.secret === 'string' ? clip(item.secret.trim(), MAX_SECRET) : cleanText(item.secret).slice(0, MAX_SECRET)
    result.push({
      kind: guessKind(item, address, account),
      name: clip(name, MAX_NAME),
      address: clip(address, MAX_ADDRESS),
      account: clip(account, MAX_ACCOUNT),
      secret,
      note: clip(cleanText(item.note), MAX_NOTE),
    })
    if (result.length >= MAX_ITEMS) break
  }
  return result
}

export async function parseResourcesWithAi({ getLlm, getModel, text, signal }) {
  const input = typeof text === 'string' ? text.trim() : ''
  if (!input) {
    throw new WorkbenchError('先粘贴一段包含地址、账号或密码的文字，再让 AI 识别。', 'EMPTY_AI_TEXT', 400)
  }
  if (input.length > MAX_AI_TEXT) {
    throw new WorkbenchError(`文字太长（${input.length} 字），请控制在 ${MAX_AI_TEXT} 字以内再识别。`, 'AI_TEXT_TOO_LONG', 413)
  }
  const llm = getLlm?.()
  if (!llm?.stream) {
    throw new WorkbenchError('当前 DSH 没有可用的模型服务，无法使用 AI 识别。', 'AI_UNAVAILABLE', 503)
  }
  const selection = getModel?.()
  if (!selection?.provider || !selection?.model) {
    throw new WorkbenchError('没有读取到当前选择的模型，请先在 DSH 中选择模型。', 'AI_NO_MODEL', 503)
  }

  let raw = ''
  let finish = null
  try {
    for await (const chunk of llm.stream({
      provider: selection.provider,
      model: selection.model,
      ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: [{ type: 'text', text: buildResourcePrompt(input) }] }],
      temperature: 0.1,
      maxTokens: 3_000,
      signal,
    })) {
      if (chunk?.type === 'text-delta') raw += chunk.text || ''
      if (chunk?.type === 'finish') finish = chunk.reason
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new WorkbenchError(`AI 请求失败：${error.message}`, 'AI_REQUEST_FAILED', 502)
  }
  if (finish?.kind === 'error') {
    throw new WorkbenchError(
      `AI 请求失败：${finish.failure?.message || finish.failure?.code || '未知错误'}`,
      'AI_REQUEST_FAILED',
      502,
    )
  }
  if (finish?.kind === 'aborted') {
    throw new WorkbenchError('AI 识别已取消。', 'AI_ABORTED', 499)
  }
  if (!raw.trim()) {
    throw new WorkbenchError('AI 没有返回内容，请重试。', 'AI_EMPTY', 502)
  }
  const resources = extractResources(raw)
  if (!resources) {
    throw new WorkbenchError('AI 返回的内容不是可解析的资源清单，请重试或换一段更清晰的描述。', 'AI_PARSE_FAILED', 502)
  }
  if (resources.length === 0) {
    throw new WorkbenchError('没有从这段文字里识别到资源条目，补充地址、账号等关键信息后再试。', 'AI_NO_RESOURCES', 422)
  }
  return {
    resources,
    provider: selection.provider,
    model: selection.model,
  }
}
