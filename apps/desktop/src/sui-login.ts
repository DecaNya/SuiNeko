/** Native Sui Api account login through the hosted BFF and a loopback callback. */
import { createServer } from 'node:http'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'
import { randomBytes } from 'node:crypto'
import { hostname } from 'node:os'

export interface SuiLoginUser {
  readonly id: number
  readonly username: string
  readonly displayName: string
  readonly group: string
}

export interface SuiLoginGroupKey {
  readonly group: string
  readonly apiKey: string
  readonly models: readonly string[]
}

export interface SuiLoginResult {
  readonly apiKey: string
  readonly groups: readonly SuiLoginGroupKey[]
  readonly baseURL: string
  readonly user: SuiLoginUser
}

export interface SuiLoginOptions {
  /** Hosted BFF origin; defaults to SUINEKO_BFF_URL or the shared Sui Api host. */
  readonly bffUrl?: string
  /** Opens the system browser at the BFF login page. */
  readonly openExternal: (url: string) => Promise<void>
  /** Maximum time for the browser login; defaults to ten minutes. */
  readonly timeoutMs?: number
}

const DEFAULT_BFF = 'https://suiapi.odn.cc'
const CALLBACK_PATH = '/auth/callback'

function deviceName(): string {
  return hostname().replace(/[^A-Za-z0-9._-]/gu, '').slice(0, 30) || 'desktop'
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Open the Sui Api BFF login page and wait for its loopback callback.
 * @param options - BFF origin, browser opener, and login deadline.
 * @returns the device key and safe user metadata; never the New API access token.
 */
export async function loginWithSuiBff(options: SuiLoginOptions): Promise<SuiLoginResult> {
  const bff = (options.bffUrl ?? process.env.SUINEKO_BFF_URL ?? DEFAULT_BFF).replace(/\/+$/u, '')
  const state = randomBytes(24).toString('base64url')
  let settle: ((value: { code: string }) => void) | undefined
  let fail: ((reason: Error) => void) | undefined
  const received = new Promise<{ code: string }>((resolve, reject) => {
    settle = resolve
    fail = reject
  })
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (req.method !== 'GET' || url.pathname !== CALLBACK_PATH) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('Not found')
      return
    }
    const error = url.searchParams.get('error')
    if (error !== null) {
      res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('登录未完成，请回到 SuiNeko 重试。')
      fail?.(new Error('Sui login was not completed'))
      return
    }
    if (url.searchParams.get('state') !== state) {
      res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('登录状态无效，请回到 SuiNeko 重试。')
      fail?.(new Error('Sui login state mismatch'))
      return
    }
    const code = url.searchParams.get('code')
    if (code === null || code.length < 16) {
      res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('登录凭据无效，请回到 SuiNeko 重试。')
      fail?.(new Error('Sui login code is missing'))
      return
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end('<!doctype html><meta charset="utf-8"><title>SuiNeko 登录成功</title><body style="font:16px system-ui;background:#0c0d0f;color:#eee;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><p>登录成功。</p><p style="color:#9ba1aa;font-size:13px">请关闭此页面返回 SuiNeko。</p></div><script>setTimeout(function(){try{window.open("","_self");window.close()}catch(e){}},300)</script></body>')
    settle?.({ code })
  })
  const timeout = setTimeout(() => fail?.(new Error('Sui login timed out')), options.timeoutMs ?? 10 * 60 * 1000)
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', resolve)
    })
    const address = server.address()
    if (address === null || typeof address === 'string') throw new Error('Sui login callback did not bind')
    const redirect = `http://127.0.0.1:${address.port}${CALLBACK_PATH}`
    const start = new URL('/auth/start', bff)
    start.searchParams.set('redirect', redirect)
    start.searchParams.set('state', state)
    start.searchParams.set('device', deviceName())
    await options.openExternal(start.toString())
    const { code } = await received
    let body: unknown
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(new URL('/auth/exchange', bff), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code, deviceName: deviceName() }),
          signal: AbortSignal.timeout(20_000),
        })
        body = await response.json()
        if (response.ok) break
      } catch (error) {
        if (attempt === 2) throw error
      }
      await new Promise(resolve => setTimeout(resolve, 300))
    }
    if (!record(body) || body.ok !== true || typeof body.apiKey !== 'string' || body.apiKey.length < 20) {
      throw new Error('Sui login exchange failed')
    }
    const user = record(body.user) ? body.user : {}
    const groups: SuiLoginGroupKey[] = []
    if (Array.isArray(body.keys)) {
      for (const item of body.keys) {
        if (!record(item) || typeof item.group !== 'string' || typeof item.apiKey !== 'string' || item.apiKey.length < 20) continue
        groups.push({
          group: item.group,
          apiKey: item.apiKey,
          models: Array.isArray(item.models) ? item.models.filter((model): model is string => typeof model === 'string') : [],
        })
      }
    }
    if (groups.length === 0) {
      groups.push({
        group: typeof user.group === 'string' ? user.group : '',
        apiKey: body.apiKey,
        models: [],
      })
    }
    return {
      apiKey: body.apiKey,
      groups,
      baseURL: typeof body.baseURL === 'string' ? body.baseURL : 'https://suiapi.odn.cc/v1',
      user: {
        id: typeof user.id === 'number' ? user.id : 0,
        username: typeof user.username === 'string' ? user.username : '',
        displayName: typeof user.displayName === 'string' ? user.displayName : '',
        group: typeof user.group === 'string' ? user.group : '',
      },
    }
  } finally {
    clearTimeout(timeout)
    server.close()
  }
}


/**
 * Write one credential ref per New API group. The credentials-local watcher
 * hot-publishes external document edits, so this bypasses the Host RPC.
 * @param groups - group/device-key pairs returned by the BFF.
 */
export function writeSuiCredentials(groups: readonly SuiLoginGroupKey[]): void {
  const path = join(resolveDshHome(), '.credentials.yaml')
  let source = existsSync(path) ? readFileSync(path, 'utf8') : 'version: 1\nrefs:\n'
  const primary = groups.find(item => item.group === 'Free') ?? groups[0]
  const entries: Array<[string, string]> = []
  if (primary !== undefined && primary.apiKey.length >= 20) entries.push(['SUIAPI_API_KEY', primary.apiKey])
  for (const item of groups) {
    if (item.apiKey.length < 20) continue
    const ref = `SUIAPI_API_KEY_${item.group.toUpperCase().replace(/[^A-Z0-9]+/gu, '_').replace(/^_+|_+$/gu, '') || 'DEFAULT'}`
    entries.push([ref, item.apiKey])
  }
  for (const [ref, value] of entries) {
    const line = `  ${ref}: ${value}`
    if (new RegExp(`^  ${ref}:.*$`, 'mu').test(source)) {
      source = source.replace(new RegExp(`^  ${ref}:.*$`, 'mu'), line)
    } else if (/^refs:\s*$/mu.test(source)) {
      source = source.replace(/^refs:\s*$/mu, `refs:\n${line}`)
    } else {
      source = `${source.replace(/\s*$/u, '')}\nrefs:\n${line}\n`
    }
  }
  writeFileSync(path, `${source.replace(/\s*$/u, '')}\n`, { mode: 0o600 })
}

/** Backward-compatible single-key writer. */
export function writeSuiCredential(apiKey: string): void {
  writeSuiCredentials([{ group: '', apiKey, models: [] }])
}


/** Safe Sui Api account identity shown in the workspace account launcher. */
export interface SuiAccountProfile {
  readonly name: string
  readonly group: string
}

const ACCOUNT_FILE = 'suineko-account.json'

/** Persist the display identity returned by the BFF after login. */
export function writeSuiAccount(user: SuiLoginUser): void {
  const name = user.displayName.trim() || user.username.trim()
  if (name === '') return
  writeFileSync(join(resolveDshHome(), ACCOUNT_FILE), `${JSON.stringify({ name, group: user.group })}\n`, { mode: 0o600 })
}

/** Read the persisted Sui Api identity, if this device has logged in. */
export function readSuiAccount(): SuiAccountProfile | null {
  try {
    const path = join(resolveDshHome(), ACCOUNT_FILE)
    if (!existsSync(path)) return null
    const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
    if (!record(value) || typeof value.name !== 'string' || value.name.trim() === '') return null
    return { name: value.name, group: typeof value.group === 'string' ? value.group : '' }
  } catch {
    return null
  }
}


/** Remove local Sui Api credentials and identity for a workspace logout. */
export function clearSuiAccount(): void {
  const credentials = join(resolveDshHome(), '.credentials.yaml')
  if (existsSync(credentials)) {
    const source = readFileSync(credentials, 'utf8')
      .split(/\r?\n/u)
      .filter(line => !/^  SUIAPI_API_KEY(?:_[A-Z0-9_]+)?:/u.test(line))
      .join('\n')
    writeFileSync(credentials, `${source.replace(/\s*$/u, '')}\n`, { mode: 0o600 })
  }
  const account = join(resolveDshHome(), ACCOUNT_FILE)
  if (existsSync(account)) unlinkSync(account)
}
