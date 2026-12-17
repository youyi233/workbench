import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_AI_TEXT,
  buildResourcePrompt,
  extractResources,
  parseResourcesWithAi,
} from '../lib/ai.js'

const selection = { provider: 'deepseek', model: 'deepseek-chat' }

function fakeLlm(reply, { finish = { kind: 'stop' }, throwError = null, seen = [] } = {}) {
  return {
    stream: async function* (request) {
      seen.push(request)
      if (throwError) throw throwError
      yield { type: 'text-delta', text: typeof reply === 'function' ? reply(request) : reply }
      yield { type: 'finish', reason: finish }
    },
  }
}

test('buildResourcePrompt 会带上四类说明和原文', () => {
  const prompt = buildResourcePrompt('测试库 10.0.0.12:5432 账号 mall')
  assert.ok(prompt.includes('测试库 10.0.0.12:5432 账号 mall'))
  for (const kind of ['db', 'server', 'url', 'account']) {
    assert.ok(prompt.includes(kind), kind)
  }
  assert.ok(prompt.includes('"resources"'))
  assert.ok(prompt.includes('不要改写或打码'))
})

test('extractResources 能解析纯 JSON、代码块和夹带解释的返回', () => {
  const body = '{"resources":[{"kind":"db","name":"测试库","address":"10.0.0.12:5432/sh_emall","account":"mall_reader","secret":"s3cret","note":"只读"}]}'
  assert.deepEqual(extractResources(body), [{
    kind: 'db', name: '测试库', address: '10.0.0.12:5432/sh_emall', account: 'mall_reader', secret: 's3cret', note: '只读',
  }])
  assert.equal(extractResources('```json\n' + body + '\n```').length, 1)
  assert.equal(extractResources('识别结果如下：\n' + body + '\n希望有帮助。').length, 1)
  assert.equal(extractResources('[{"kind":"url","address":"http://a.example.com"}]').length, 1)
})

test('extractResources 丢弃空条目、推断类型、裁剪超长字段', () => {
  const raw = JSON.stringify({
    resources: [
      { kind: 'db', name: '', address: '', account: '', secret: '', note: '' },
      { kind: 'unknown', name: '后台', address: 'https://admin.example.com' },
      { kind: 'weird', name: '跳板机', address: '10.0.0.21:22', account: 'root' },
      { kind: 'db', name: 'x'.repeat(300), address: 'y'.repeat(300), account: 'z'.repeat(300), secret: '  p@ss  ', note: 'n'.repeat(1200) },
    ],
  })
  const list = extractResources(raw)
  assert.equal(list.length, 3)
  assert.equal(list[0].kind, 'url')
  assert.equal(list[1].kind, 'server')
  assert.equal(list[2].name.length, 200)
  assert.equal(list[2].address.length, 200)
  assert.equal(list[2].account.length, 200)
  assert.equal(list[2].secret, 'p@ss')
  assert.equal(list[2].note.length, 1000)
})

test('extractResources 遇到非 JSON 返回 null', () => {
  assert.equal(extractResources('抱歉，我无法识别这段文字。'), null)
  assert.equal(extractResources(''), null)
})

test('parseResourcesWithAi 把提示词交给模型并返回结构化条目', async () => {
  const seen = []
  const llm = fakeLlm('{"resources":[{"kind":"url","name":"测试环境商城","address":"http://61.53.229.118:8080/rest","account":"admin","secret":"Epoint@123"}]}', { seen })
  const result = await parseResourcesWithAi({
    getLlm: () => llm,
    getModel: () => selection,
    text: '测试环境商城 http://61.53.229.118:8080/rest 账号 admin 密码 Epoint@123',
  })
  assert.equal(result.resources.length, 1)
  assert.deepEqual(result.resources[0], {
    kind: 'url',
    name: '测试环境商城',
    address: 'http://61.53.229.118:8080/rest',
    account: 'admin',
    secret: 'Epoint@123',
    note: '',
  })
  assert.equal(seen.length, 1)
  assert.equal(seen[0].provider, 'deepseek')
  assert.equal(seen[0].model, 'deepseek-chat')
  assert.equal(seen[0].temperature, 0.1)
  assert.ok(seen[0].messages[0].content[0].text.includes('测试环境商城'))
})

test('parseResourcesWithAi 缺少模型服务或未选模型时给出明确错误码', async () => {
  await assert.rejects(() => parseResourcesWithAi({ getLlm: () => null, getModel: () => selection, text: 'x' }),
    error => error.code === 'AI_UNAVAILABLE' && error.status === 503)
  await assert.rejects(() => parseResourcesWithAi({ getLlm: () => fakeLlm('{}'), getModel: () => null, text: 'x' }),
    error => error.code === 'AI_NO_MODEL' && error.status === 503)
})

test('parseResourcesWithAi 拒绝空文本与超长文本', async () => {
  const deps = { getLlm: () => fakeLlm('{}'), getModel: () => selection }
  await assert.rejects(() => parseResourcesWithAi({ ...deps, text: '   ' }), error => error.code === 'EMPTY_AI_TEXT')
  await assert.rejects(() => parseResourcesWithAi({ ...deps, text: 'x'.repeat(MAX_AI_TEXT + 1) }),
    error => error.code === 'AI_TEXT_TOO_LONG' && error.status === 413)
})

test('parseResourcesWithAi 处理空回复、不可解析和模型失败', async () => {
  const deps = reply => ({ getLlm: () => fakeLlm(reply), getModel: () => selection, text: '账号 admin 密码 1' })
  await assert.rejects(() => parseResourcesWithAi(deps('')), error => error.code === 'AI_EMPTY')
  await assert.rejects(() => parseResourcesWithAi(deps('我觉得没有资源')), error => error.code === 'AI_PARSE_FAILED')
  await assert.rejects(() => parseResourcesWithAi(deps('{"resources":[]}')),
    error => error.code === 'AI_NO_RESOURCES' && error.status === 422)
  await assert.rejects(() => parseResourcesWithAi({
    getLlm: () => fakeLlm('', { finish: { kind: 'error', failure: { message: '额度不足' } } }),
    getModel: () => selection,
    text: '账号 admin',
  }), error => error.code === 'AI_REQUEST_FAILED' && /额度不足/.test(error.message))
  await assert.rejects(() => parseResourcesWithAi({
    getLlm: () => fakeLlm('', { throwError: new Error('网络断了') }),
    getModel: () => selection,
    text: '账号 admin',
  }), error => error.code === 'AI_REQUEST_FAILED' && /网络断了/.test(error.message))
})
