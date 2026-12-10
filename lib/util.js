import { randomUUID } from 'node:crypto'

export class WorkbenchError extends Error {
  constructor(message, code = 'WORKBENCH_ERROR', status = 400) {
    super(message)
    this.name = 'WorkbenchError'
    this.code = code
    this.status = status
  }
}

export function newId(prefix = '') {
  return prefix + randomUUID().replace(/-/g, '').slice(0, 12)
}

export function isoNow() {
  return new Date().toISOString()
}

// Date-only keys use the local calendar day, because a due date is a day on the
// user's wall calendar, not an instant in UTC.
export function todayKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function clip(text, max) {
  const value = String(text ?? '')
  return value.length > max ? value.slice(0, max) : value
}

// Windows paths are case-insensitive, so path identity follows the platform.
export function pathKey(value) {
  const normalized = String(value ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}
