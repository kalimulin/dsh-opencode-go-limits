/**
 * Host half of the OpenCode Go limits bundle.
 *
 * Reads the three allowance meters of an OpenCode Go subscription from the
 * public usage endpoint and publishes them two ways: a small HTTP resource the
 * browser chip reads, and an agent tool so the model can answer the same
 * question in chat. The credential is never copied into configuration: the
 * plugin resolves the same credential reference the `opencode-go` model route
 * uses.
 */

/** Credential reference shared with the `opencode-go` model route. */
const CREDENTIAL_REF = 'OPENCODE_GO_API_KEY'
/** Usage endpoint documented under Console -> Go -> Usage. */
const USAGE_URL = 'https://opencode.ai/inference/go/v1/usage'
/** Exact path the browser chip polls. */
const ROUTE_PATH = '/opencode-go-limits/usage'
/** Upper bound for one upstream request. */
const REQUEST_TIMEOUT_MS = 15000
/** Short cache so a reload or a second tab does not re-hit the endpoint. */
const CACHE_TTL_MS = 20000

const METER_ORDER = ['rolling', 'weekly', 'monthly']
const METER_LABEL = {
  rolling: '5-hour',
  weekly: 'Weekly',
  monthly: 'Monthly',
}

let cached = null
let cachedAt = 0
let inflight = null

/** Read an optional service without turning a missing one into a load failure. */
function service(ctx, name) {
  try {
    return ctx.get(name)
  } catch {
    return undefined
  }
}

/** Normalize one upstream meter, tolerating fields the endpoint may omit. */
function meterOf(raw, id) {
  const source = raw !== null && typeof raw === 'object' ? raw[id] : undefined
  if (source === null || typeof source !== 'object') return null
  const percent = typeof source.percent === 'number' && Number.isFinite(source.percent)
    ? Math.max(0, Math.min(100, Math.round(source.percent)))
    : null
  return {
    id,
    percent,
    status: typeof source.status === 'string' ? source.status : 'unknown',
    resetsAt: typeof source.resetsAt === 'string' ? source.resetsAt : null,
  }
}

/** Resolve the Go key through the harness credential seam, then the environment. */
async function resolveKey(ctx, ref) {
  const credentials = service(ctx, 'credentials')
  if (credentials !== undefined && typeof credentials.resolve === 'function') {
    try {
      const hit = await credentials.resolve(ref)
      if (hit !== undefined && hit !== null && typeof hit.value === 'string' && hit.value.length > 0) {
        return { key: hit.value, source: hit.source ?? 'credential store' }
      }
    } catch {
      // Fall through to the process environment.
    }
  }
  const fromEnvironment = process.env[ref]
  if (typeof fromEnvironment === 'string' && fromEnvironment.length > 0) {
    return { key: fromEnvironment, source: 'environment' }
  }
  return undefined
}

/** One upstream read, mapped onto a small status vocabulary. */
async function fetchUsage(ctx) {
  const fetchedAt = new Date().toISOString()
  const resolved = await resolveKey(ctx, CREDENTIAL_REF)
  if (resolved === undefined) {
    return { ok: false, reason: 'credential-missing', credential: CREDENTIAL_REF, fetchedAt }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  let response
  try {
    response = await fetch(USAGE_URL, {
      method: 'GET',
      headers: {
        authorization: `Bearer ${resolved.key}`,
        accept: 'application/json',
        'user-agent': 'dsh-opencode-go-limits/1.0',
      },
      signal: controller.signal,
    })
  } catch (error) {
    const aborted = error !== null && typeof error === 'object' && error.name === 'AbortError'
    return {
      ok: false,
      reason: aborted ? 'timeout' : 'network',
      message: error instanceof Error ? error.message : String(error),
      credentialSource: resolved.source,
      fetchedAt,
    }
  } finally {
    clearTimeout(timer)
  }

  const text = await response.text().catch(() => '')
  let body
  try {
    body = text.length > 0 ? JSON.parse(text) : undefined
  } catch {
    body = undefined
  }

  if (!response.ok) {
    const upstreamMessage = body !== null && typeof body === 'object'
      && body.error !== null && typeof body.error === 'object'
      && typeof body.error.message === 'string'
      ? body.error.message
      : text.slice(0, 200)
    return {
      ok: false,
      reason: response.status === 401 ? 'unauthorized' : response.status === 403 ? 'entitlement' : 'http',
      status: response.status,
      message: upstreamMessage.length > 0 ? upstreamMessage : `HTTP ${response.status}`,
      credentialSource: resolved.source,
      fetchedAt,
    }
  }

  const usage = body !== null && typeof body === 'object' ? body.usage : undefined
  const meters = []
  for (const id of METER_ORDER) {
    const meter = meterOf(usage, id)
    if (meter !== null) meters.push(meter)
  }
  if (meters.length === 0) {
    return {
      ok: false,
      reason: 'unexpected-response',
      message: 'The usage endpoint returned no meters.',
      credentialSource: resolved.source,
      fetchedAt,
    }
  }

  return { ok: true, meters, credentialSource: resolved.source, fetchedAt }
}

/** Cached read shared by the browser route and the agent tool. */
async function currentUsage(ctx) {
  const now = Date.now()
  if (cached !== null && now - cachedAt < CACHE_TTL_MS) return cached
  if (inflight !== null) return inflight
  inflight = fetchUsage(ctx).then(
    (value) => {
      cached = value
      cachedAt = Date.now()
      inflight = null
      return value
    },
    (error) => {
      inflight = null
      throw error
    },
  )
  return inflight
}

/** Human-readable rendering for the agent tool result. */
function describeUsage(value) {
  if (value.ok !== true) {
    if (value.reason === 'credential-missing') {
      return `OpenCode Go limits are unavailable: no key resolved for the credential reference ${value.credential}. `
        + `Set that key in DSH settings, or export ${value.credential} for the harness process.`
    }
    if (value.reason === 'unauthorized') {
      return 'OpenCode Go limits are unavailable: the usage endpoint rejected the key with HTTP 401.'
    }
    if (value.reason === 'entitlement') {
      return `OpenCode Go limits are unavailable: this key has no active Go subscription (${value.message}).`
    }
    return `OpenCode Go limits are unavailable: ${value.message}.`
  }
  const lines = value.meters.map((meter) => {
    const percent = meter.percent === null ? 'unknown' : `${meter.percent}% used`
    const limited = meter.status === 'rate-limited' ? ', limit reached' : ''
    const reset = meter.resetsAt === null ? '' : `, resets ${meter.resetsAt}`
    return `- ${METER_LABEL[meter.id]} limit: ${percent}${limited}${reset}`
  })
  return [`OpenCode Go usage as of ${value.fetchedAt}:`, ...lines].join('\n')
}

/**
 * Services this plugin needs before it may register anything.
 *
 * `webServer` and `tools` are provided by sibling rows that finish activating
 * asynchronously. Without this declaration `apply` can run while either
 * provider is still inactive: `ctx.get` then answers `undefined`, the usage
 * route and the agent tool are never registered, and the chip reads the SPA
 * index instead of JSON — "limits unavailable" on every cold start. Declaring
 * the dependencies makes the fiber wait until both services are active.
 */
export const inject = ['webServer', 'tools']

/** Host entry point. */
export function apply(ctx) {
  const webServer = service(ctx, 'webServer')
  if (webServer !== undefined && typeof webServer.register === 'function') {
    ctx.effect(() => webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      resource: async () => {
        let value
        try {
          value = await currentUsage(ctx)
        } catch (error) {
          value = {
            ok: false,
            reason: 'internal',
            message: error instanceof Error ? error.message : String(error),
            fetchedAt: new Date().toISOString(),
          }
        }
        return new Response(JSON.stringify(value), {
          status: 200,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          },
        })
      },
    }), 'opencode-go-limits: usage route')
  }

  const tools = service(ctx, 'tools')
  if (tools !== undefined && typeof tools.register === 'function') {
    ctx.effect(() => tools.register({
      name: 'opencode_go_limits',
      description: 'Report the current OpenCode Go subscription allowance: the 5-hour, weekly and monthly '
        + 'usage meters with used percentage, whether a limit is reached, and when each meter resets.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      async execute() {
        return describeUsage(await currentUsage(ctx))
      },
    }), 'opencode-go-limits: agent tool')
  }
}
