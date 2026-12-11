import assert from 'node:assert/strict'
import test from 'node:test'
import { openTarget, planOpen, resolveOpenTarget } from '../lib/open.js'

test('http / https / mailto 都能识别，并做规范化', () => {
  assert.equal(resolveOpenTarget('https://oa.epoint.com.cn/OA9/oa9/mail'), 'https://oa.epoint.com.cn/OA9/oa9/mail')
  assert.equal(resolveOpenTarget('  http://61.53.229.118:8080/rest  '), 'http://61.53.229.118:8080/rest')
  assert.equal(resolveOpenTarget('mailto:buyer@epoint.com.cn'), 'mailto:buyer@epoint.com.cn')
})

test('URL 里的 & 原样保留，不会被当成命令分隔符', () => {
  const target = resolveOpenTarget('https://a.example.com/x?f=1&g=2')
  assert.equal(target, 'https://a.example.com/x?f=1&g=2')
  const { args } = planOpen('win32', target)
  assert.equal(args.length, 2)
  assert.equal(args[1], target)
})

test('其它协议一律拒绝', () => {
  for (const raw of ['file:///C:/Windows/System32/calc.exe', 'javascript:alert(1)', 'data:text/html,<b>x', 'ftp://a/b']) {
    assert.throws(() => resolveOpenTarget(raw), error => error.code === 'UNSUPPORTED_SCHEME', raw)
  }
})

test('空值和非 URL 文本给出明确错误码', () => {
  assert.throws(() => resolveOpenTarget(''), error => error.code === 'EMPTY_URL')
  assert.throws(() => resolveOpenTarget('   '), error => error.code === 'EMPTY_URL')
  assert.throws(() => resolveOpenTarget('立项邮件已发，主题：商城立项'), error => error.code === 'INVALID_URL')
  assert.throws(() => resolveOpenTarget(undefined), error => error.code === 'EMPTY_URL')
})

test('超长地址不往下传', () => {
  assert.throws(() => resolveOpenTarget('https://a.example.com/' + 'x'.repeat(3000)), error => error.code === 'URL_TOO_LONG')
})

test('按平台选启动方式：Windows 不走 cmd', () => {
  assert.deepEqual(planOpen('win32', 'https://a/b'), {
    command: 'rundll32.exe',
    args: ['url.dll,FileProtocolHandler', 'https://a/b'],
  })
  assert.deepEqual(planOpen('darwin', 'https://a/b'), { command: 'open', args: ['https://a/b'] })
  assert.deepEqual(planOpen('linux', 'https://a/b'), { command: 'xdg-open', args: ['https://a/b'] })
})

test('启动器收到的是规范化后的地址，且能捕获同步异常', () => {
  const calls = []
  const target = openTarget('https://a.example.com/x', {
    platform: 'win32',
    launch: (command, args, options) => {
      calls.push({ command, args, options })
      return { on() {}, unref() {} }
    },
  })
  assert.equal(target, 'https://a.example.com/x')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].command, 'rundll32.exe')
  assert.equal(calls[0].options.detached, true)
  assert.equal(calls[0].options.stdio, 'ignore')
})

test('启动器同步抛错时转成 OPEN_FAILED，而不是把接口打挂', () => {
  assert.throws(() => openTarget('https://a.example.com/x', {
    platform: 'linux',
    launch: () => { throw new Error('spawn xdg-open ENOENT') },
  }), error => error.code === 'OPEN_FAILED' && error.status === 500)
})
