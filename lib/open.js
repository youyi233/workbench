import { spawn } from 'node:child_process'
import { WorkbenchError } from './util.js'

// 立项邮件、系统地址这类字段，允许用户直接点一下交给系统默认浏览器打开。
// 只放行这三种协议，file:/javascript: 之类一律拒绝——否则一个项目字段就能变成任意命令。
const ALLOWED_SCHEMES = new Set(['http:', 'https:', 'mailto:'])
const MAX_LENGTH = 2048

export function resolveOpenTarget(raw) {
  const value = String(raw ?? '').trim()
  if (!value) throw new WorkbenchError('没有可以打开的地址。', 'EMPTY_URL', 400)
  if (value.length > MAX_LENGTH) throw new WorkbenchError('地址太长，无法打开。', 'URL_TOO_LONG', 400)

  let url
  try {
    url = new URL(value)
  } catch {
    throw new WorkbenchError('地址格式不正确：' + value.slice(0, 80), 'INVALID_URL', 400)
  }
  if (!ALLOWED_SCHEMES.has(url.protocol)) {
    throw new WorkbenchError('只允许打开 http、https、mailto 链接。', 'UNSUPPORTED_SCHEME', 400)
  }

  const target = url.toString()
  // 控制字符会把参数拆成多行/多段，链接里本来也不该出现。
  if (/[\u0000-\u001f\u007f]/.test(target)) {
    throw new WorkbenchError('地址里含有非法字符。', 'INVALID_URL', 400)
  }
  return target
}

// 按平台给出启动命令。Windows 特意不用 `cmd /c start`：URL 里的 & 会被 cmd
// 当成命令分隔符，等于开了个注入口子；rundll32 的 FileProtocolHandler 直接
// 交给系统协议处理器，不经过 shell。
export function planOpen(platform, target) {
  if (platform === 'win32') {
    return { command: 'rundll32.exe', args: ['url.dll,FileProtocolHandler', target] }
  }
  if (platform === 'darwin') return { command: 'open', args: [target] }
  return { command: 'xdg-open', args: [target] }
}

export function openTarget(raw, { platform = process.platform, launch = spawn } = {}) {
  const target = resolveOpenTarget(raw)
  const { command, args } = planOpen(platform, target)
  try {
    const child = launch(command, args, { detached: true, stdio: 'ignore' })
    // ENOENT 之类是异步抛的，没人接就会把主进程带走。
    child.on?.('error', () => {})
    child.unref?.()
  } catch (error) {
    throw new WorkbenchError('调不起系统浏览器：' + (error?.message || '未知错误'), 'OPEN_FAILED', 500)
  }
  return target
}
