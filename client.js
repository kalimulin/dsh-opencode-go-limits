/**
 * Client half of the OpenCode Go limits bundle.
 *
 * A compact Go chip in the composer readings row shows the three allowance
 * meters and opens a small anchored panel with reset times. Data comes from
 * this package's Host half through one same-origin resource, so no key ever
 * reaches the page.
 */

;(() => {
const PLUGIN_ID = '@local/opencode-go-limits'
const NAMESPACE = 'opencode-go-limits'
const ROUTE = 'opencode-go-limits/usage'
const SLOT = 'conversation.composer.dock'
const PANEL_ID = 'opencode-go-limits-panel'
const REFRESH_MS = 60000

const DICTIONARIES = {
  en: {
    title: 'OpenCode Go limits',
    'short.rolling': '5 h',
    'short.weekly': 'week',
    'short.monthly': 'month',
    'long.rolling': '5-hour limit',
    'long.weekly': 'Weekly limit',
    'long.monthly': 'Monthly limit',
    used: 'used',
    limitReached: 'limit reached',
    resets: 'resets',
    updated: 'Updated',
    stale: 'not refreshed',
    refresh: 'Refresh',
    refreshBusy: 'Refreshing…',
    close: 'Close',
    loading: 'Loading limits…',
    unavailable: 'Limits unavailable',
    credentialMissing: 'Set the same key the opencode-go model route uses (OPENCODE_GO_API_KEY).',
    unauthorized: 'The OpenCode Go key was rejected (HTTP 401). Update it in DSH settings.',
    entitlement: 'This key has no active OpenCode Go subscription.',
    httpError: 'The OpenCode usage service answered with an error.',
    timeoutError: 'The OpenCode usage service did not answer in time.',
    networkError: 'The DSH host did not answer the limits request.',
    noMeters: 'No limit data was reported.',
    openHint: 'Open details',
    none: 'not reported',
  },
  ru: {
    title: 'Лимиты OpenCode Go',
    'short.rolling': '5 ч',
    'short.weekly': 'нед.',
    'short.monthly': 'мес.',
    'long.rolling': 'Пятичасовой лимит',
    'long.weekly': 'Недельный лимит',
    'long.monthly': 'Месячный лимит',
    used: 'использовано',
    limitReached: 'лимит исчерпан',
    resets: 'сброс',
    updated: 'Обновлено',
    stale: 'не обновлено',
    refresh: 'Обновить',
    refreshBusy: 'Обновление…',
    close: 'Закрыть',
    loading: 'Загрузка лимитов…',
    unavailable: 'Лимиты недоступны',
    credentialMissing: 'Укажите тот же ключ, что использует маршрут модели opencode-go (OPENCODE_GO_API_KEY).',
    unauthorized: 'Ключ OpenCode Go отклонён (HTTP 401). Обновите его в настройках DSH.',
    entitlement: 'У этого ключа нет активной подписки OpenCode Go.',
    httpError: 'Сервис использования OpenCode ответил ошибкой.',
    timeoutError: 'Сервис использования OpenCode не ответил вовремя.',
    networkError: 'Хост DSH не ответил на запрос лимитов.',
    noMeters: 'Данные о лимитах не поступили.',
    openHint: 'Открыть подробности',
    none: 'не сообщается',
  },
}

const STYLES = `
.og-limits {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}
.og-limits__chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 22px;
  max-width: 100%;
  min-width: 0;
  padding: 0 8px;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  color: inherit;
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.og-limits__chip:hover,
.og-limits__chip[aria-expanded="true"] {
  border-color: var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-primary);
}
.og-limits__chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.og-limits__brand { font-weight: 600; color: var(--dsw-alias-label-primary); }
.og-limits__meter { display: inline-flex; align-items: baseline; gap: 3px; min-width: 0; }
.og-limits__label { overflow: hidden; text-overflow: ellipsis; }
.og-limits__percent { font-variant-numeric: tabular-nums; }
.og-limits__panel {
  box-sizing: border-box;
  padding: 12px 14px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent, none);
  overflow: auto;
  text-align: left;
  font-size: 12px;
  line-height: 1.4;
}
.og-limits__panel--floating { position: fixed; z-index: 1100; }
.og-limits__panel--anchored {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: 1100;
  width: min(300px, calc(100vw - 32px));
  max-height: 60vh;
}
.og-limits__heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 12px;
  font-weight: 600;
}
.og-limits__heading span { font-size: 10px; font-weight: 400; color: var(--dsw-alias-label-secondary); }
.og-limits__item + .og-limits__item { margin-top: 9px; }
.og-limits__itemHead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-size: 11px;
}
.og-limits__itemValue { font-variant-numeric: tabular-nums; }
.og-limits__bar {
  height: 5px;
  margin: 5px 0 3px;
  overflow: hidden;
  border-radius: 3px;
  background: var(--dsw-alias-bg-layer-2);
}
.og-limits__fill { height: 100%; border-radius: 3px; }
.og-limits__meta { font-size: 10px; color: var(--dsw-alias-label-secondary); }
.og-limits__warning {
  margin: 0 0 8px;
  font-size: 10px;
  color: var(--dsw-alias-state-warn-primary);
  overflow-wrap: anywhere;
}
.og-limits__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 11px;
  font-size: 10px;
  color: var(--dsw-alias-label-secondary);
}
.og-limits__button {
  min-height: 28px;
  padding: 2px 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.og-limits__button:hover { border-color: var(--dsw-alias-border-l2); }
.og-limits__button:disabled { opacity: 0.6; cursor: default; }
.og-limits__button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.og-limits__error {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
.og-limits__detail {
  margin-top: 4px;
  font-size: 10px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
`

const METER_ORDER = ['rolling', 'weekly', 'monthly']

function snapshotLocaleId(locale) {
  try {
    const snapshot = locale && typeof locale.getLocale === 'function' ? locale.getLocale() : undefined
    if (typeof snapshot === 'string') return snapshot
    if (snapshot !== null && typeof snapshot === 'object') {
      for (const key of ['locale', 'id', 'tag', 'language']) {
        const value = snapshot[key]
        if (typeof value === 'string' && value.length > 0) return value
      }
    }
  } catch {
    // A locale service with another snapshot shape falls back to the browser language.
  }
  return undefined
}

function currentLanguage(locale) {
  const explicit = snapshotLocaleId(locale)
  if (typeof explicit === 'string') return explicit.toLowerCase().startsWith('ru') ? 'ru' : 'en'
  try {
    const preferred = navigator.languages && navigator.languages.length > 0 ? navigator.languages[0] : navigator.language
    if (typeof preferred === 'string') return preferred.toLowerCase().startsWith('ru') ? 'ru' : 'en'
  } catch {
    // No navigator keeps English.
  }
  return 'en'
}

function toneOf(percent, status) {
  if (status === 'rate-limited') return 'var(--dsw-alias-state-error-primary)'
  if (typeof percent !== 'number') return 'var(--dsw-alias-state-idle-primary)'
  if (percent >= 90) return 'var(--dsw-alias-state-error-primary)'
  if (percent >= 75) return 'var(--dsw-alias-state-warn-primary)'
  return 'var(--dsw-alias-state-success-primary)'
}

function formatterFor(language, options) {
  try {
    return new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', options)
  } catch {
    return null
  }
}

function formatReset(value, language) {
  if (typeof value !== 'string' || value.length === 0) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const formatter = formatterFor(language, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return formatter === null ? date.toLocaleString() : formatter.format(date)
}

function formatClock(date, language) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null
  const formatter = formatterFor(language, { hour: '2-digit', minute: '2-digit' })
  return formatter === null ? date.toLocaleTimeString() : formatter.format(date)
}

function usageUrls() {
  const base = typeof document !== 'undefined' && typeof document.baseURI === 'string' ? document.baseURI : '/'
  const candidates = []
  try {
    candidates.push(new URL(ROUTE, base).toString())
  } catch {
    // No document URL keeps the bare relative form.
  }
  try {
    const rooted = new URL(`/${ROUTE}`, base).toString()
    if (!candidates.includes(rooted)) candidates.push(rooted)
  } catch {
    // Ignore an unusable base URL.
  }
  if (candidates.length === 0) candidates.push(ROUTE)
  return candidates
}

async function requestUsage() {
  let lastError = null
  for (const url of usageUrls()) {
    try {
      const response = await fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status}`)
        continue
      }
      const body = await response.json().catch(() => null)
      if (body !== null && typeof body === 'object') return { body }
      lastError = new Error('The usage resource did not answer JSON.')
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
    }
  }
  throw lastError !== null ? lastError : new Error('The usage resource is unreachable.')
}

window.__ModuleLoader__.load({
  id: PLUGIN_ID,
  factory(require) {
    const React = require('react')
    const h = React.createElement

    let createPortal = null
    try {
      const reactDom = require('react-dom')
      if (reactDom && typeof reactDom.createPortal === 'function') createPortal = reactDom.createPortal
    } catch {
      createPortal = null
    }

    function OpenCodeGoLimits(props) {
      const locale = props && props.locale ? props.locale : null
      const useRef = typeof React.useRef === 'function' ? React.useRef : (initial) => ({ current: initial })
      const [state, setState] = React.useState({ phase: 'loading', data: null, at: null, error: null, detail: null, stale: false })
      const [open, setOpen] = React.useState(false)
      const [busy, setBusy] = React.useState(false)
      const [position, setPosition] = React.useState(null)
      const [, setLocaleRevision] = React.useState(0)
      const rootRef = useRef(null)
      const chipRef = useRef(null)
      const panelRef = useRef(null)
      const refreshRef = useRef(null)
      const focusPending = useRef(false)

      const translate = (key) => {
        try {
          if (locale !== null && typeof locale.bind === 'function') {
            const bound = locale.bind(NAMESPACE)
            if (typeof bound === 'function') {
              const value = bound(key)
              if (typeof value === 'string' && value !== key) return value
            }
          }
        } catch {
          // Fall through to the literal dictionary.
        }
        const table = DICTIONARIES[currentLanguage(locale)] || DICTIONARIES.en
        return table[key] || DICTIONARIES.en[key] || key
      }

      React.useEffect(() => {
        if (locale === null || typeof locale.subscribe !== 'function') return undefined
        try {
          return locale.subscribe(() => setLocaleRevision((value) => value + 1))
        } catch {
          return undefined
        }
      }, [])

      React.useEffect(() => {
        let alive = true
        const run = async (forced) => {
          if (forced) setBusy(true)
          try {
            const { body } = await requestUsage()
            if (!alive) return
            if (body.ok === true) {
              const at = typeof body.fetchedAt === 'string' ? new Date(body.fetchedAt) : new Date()
              setState({
                phase: 'ready',
                data: body,
                at: Number.isNaN(at.getTime()) ? new Date() : at,
                error: null,
                detail: null,
                stale: false,
              })
            } else {
              const reason = typeof body.reason === 'string' ? body.reason : 'unexpected'
              const detail = typeof body.message === 'string' && body.message.length > 0 ? body.message : null
              setState((previous) => previous.data !== null
                ? { ...previous, error: reason, detail, stale: true }
                : { phase: 'error', data: null, at: null, error: reason, detail, stale: false })
            }
          } catch (error) {
            if (!alive) return
            setState((previous) => previous.data !== null
              ? { ...previous, error: 'network', detail: error instanceof Error ? error.message : null, stale: true }
              : { phase: 'error', data: null, at: null, error: 'network', detail: null, stale: false })
          } finally {
            if (alive && forced) setBusy(false)
          }
        }
        refreshRef.current = () => run(true)
        run(false)
        const timer = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') run(false)
        }, REFRESH_MS)
        return () => {
          alive = false
          refreshRef.current = null
          clearInterval(timer)
        }
      }, [])

      const close = (returnFocus) => {
        setOpen(false)
        setPosition(null)
        if (returnFocus) {
          const chip = chipRef.current
          if (chip !== null && chip !== undefined && typeof chip.focus === 'function') chip.focus()
        }
      }

      React.useEffect(() => {
        if (!open) {
          focusPending.current = false
          return undefined
        }
        focusPending.current = true
        if (typeof document === 'undefined' || typeof window === 'undefined') return undefined
        const measure = () => {
          const chip = chipRef.current
          if (chip === null || chip === undefined || typeof window === 'undefined') return
          const rect = chip.getBoundingClientRect()
          const width = Math.max(220, Math.min(320, window.innerWidth - 24))
          const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
          const next = {
            width,
            left,
            bottom: Math.max(12, window.innerHeight - rect.top + 8),
            maxHeight: Math.max(180, rect.top - 24),
          }
          setPosition((previous) => previous !== null
            && previous.width === next.width
            && previous.left === next.left
            && previous.bottom === next.bottom
            && previous.maxHeight === next.maxHeight
            ? previous
            : next)
        }
        measure()
        window.addEventListener('resize', measure)
        window.addEventListener('scroll', measure, true)
        document.addEventListener('mousedown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
          window.removeEventListener('resize', measure)
          window.removeEventListener('scroll', measure, true)
          document.removeEventListener('mousedown', onPointer)
          document.removeEventListener('keydown', onKey)
        }

        function onPointer(event) {
          const panel = panelRef.current
          const root = rootRef.current
          const target = event.target
          const inside = (panel !== null && panel !== undefined && panel.contains(target))
            || (root !== null && root !== undefined && root.contains(target))
          if (!inside) close(false)
        }

        function onKey(event) {
          if (event.key === 'Escape') {
            event.stopPropagation()
            close(true)
          }
        }
      }, [open])

      React.useEffect(() => {
        if (!open || position === null || focusPending.current !== true) return
        const panel = panelRef.current
        if (panel === null || panel === undefined) return
        const focusable = panel.querySelector('button')
        if (focusable !== null && typeof focusable.focus === 'function') {
          focusable.focus()
          focusPending.current = false
        }
      }, [open, position])

      const language = currentLanguage(locale)
      const meters = state.data !== null && Array.isArray(state.data.meters)
        ? state.data.meters
          .filter((meter) => meter !== null && typeof meter === 'object' && METER_ORDER.includes(meter.id))
          .slice()
          .sort((left, right) => METER_ORDER.indexOf(left.id) - METER_ORDER.indexOf(right.id))
        : []
      const reached = meters.some((meter) => meter.status === 'rate-limited')
      const percentText = (meter) => (typeof meter.percent === 'number' ? `${meter.percent}%` : '—')

      const summary = state.data !== null && meters.length > 0
        ? translate('title') + ': ' + meters
          .map((meter) => `${translate(`long.${meter.id}`)} ${percentText(meter)}`)
          .join(', ')
        : state.phase === 'error' ? translate('unavailable') : translate('loading')

      const errorCopy = (() => {
        switch (state.error) {
          case 'credential-missing': return translate('credentialMissing')
          case 'unauthorized': return translate('unauthorized')
          case 'entitlement': return translate('entitlement')
          case 'timeout': return translate('timeoutError')
          case 'network': return translate('networkError')
          case 'unexpected-response': return translate('noMeters')
          case 'http': return translate('httpError')
          case 'internal': return translate('httpError')
          case null:
          case undefined: return null
          default: return translate('httpError')
        }
      })()

      const updatedText = state.at instanceof Date ? formatClock(state.at, language) : null

      const meterRows = meters.map((meter) => {
        const percent = typeof meter.percent === 'number' ? meter.percent : 0
        const tone = toneOf(meter.percent, meter.status)
        const reset = formatReset(meter.resetsAt, language)
        const meta = [
          meter.status === 'rate-limited' ? translate('limitReached') : null,
          reset === null ? null : `${translate('resets')}: ${reset}`,
        ].filter((part) => part !== null).join(' · ')
        return h('div', { key: meter.id, className: 'og-limits__item' },
          h('div', { className: 'og-limits__itemHead' },
            h('span', null, translate(`long.${meter.id}`)),
            h('span', { className: 'og-limits__itemValue', style: { color: tone } },
              typeof meter.percent === 'number' ? `${meter.percent}% ${translate('used')}` : translate('none')),
          ),
          h('div', {
            className: 'og-limits__bar',
            role: 'progressbar',
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': percent,
            'aria-label': translate(`long.${meter.id}`),
          }, h('div', { className: 'og-limits__fill', style: { width: `${percent}%`, background: tone } })),
          meta.length > 0 ? h('div', { className: 'og-limits__meta' }, meta) : null,
        )
      })

      const panelBody = h(React.Fragment, null,
        h('div', { className: 'og-limits__heading' },
          h('strong', null, translate('title')),
          h('span', null, [
            updatedText === null ? null : `${translate('updated')} ${updatedText}`,
            state.stale && updatedText !== null ? ` · ${translate('stale')}` : null,
          ].filter((part) => part !== null).join('')),
        ),
        state.error !== null && state.data !== null
          ? h('p', { className: 'og-limits__warning' }, errorCopy)
          : null,
        meters.length > 0
          ? h(React.Fragment, null, meterRows)
          : state.data !== null
            ? h('p', { className: 'og-limits__error' }, translate('noMeters'))
            : h('p', { className: 'og-limits__error' },
              h('strong', null, translate('unavailable')),
              h('br'),
              errorCopy,
              state.detail === null ? null : h('span', { className: 'og-limits__detail' }, state.detail),
            ),
        h('div', { className: 'og-limits__footer' },
          h('button', {
            type: 'button',
            className: 'og-limits__button',
            disabled: busy,
            onClick: () => {
              if (refreshRef.current !== null) refreshRef.current()
            },
          }, busy ? translate('refreshBusy') : translate('refresh')),
          h('button', {
            type: 'button',
            className: 'og-limits__button',
            'aria-label': translate('close'),
            onClick: () => close(true),
          }, '×'),
        ),
      )

      const floating = createPortal !== null && position !== null && typeof document !== 'undefined'
      const panel = open
        ? floating
          ? createPortal(h('div', {
            id: PANEL_ID,
            className: 'og-limits__panel og-limits__panel--floating',
            role: 'dialog',
            'aria-label': translate('title'),
            ref: panelRef,
            style: {
              left: `${position.left}px`,
              bottom: `${position.bottom}px`,
              width: `${position.width}px`,
              maxHeight: `${position.maxHeight}px`,
            },
          }, panelBody), document.body)
          : h('div', {
            id: PANEL_ID,
            className: 'og-limits__panel og-limits__panel--anchored',
            role: 'dialog',
            'aria-label': translate('title'),
            ref: panelRef,
          }, panelBody)
        : null

      const chip = h('button', {
        type: 'button',
        className: 'og-limits__chip',
        ref: chipRef,
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? PANEL_ID : undefined,
        'aria-label': `${summary}. ${translate('openHint')}`,
        title: summary,
        onClick: () => {
          if (open) close(false)
          else setOpen(true)
        },
      },
        h('span', { className: 'og-limits__brand' }, 'Go'),
        meters.length > 0
          ? meters.map((meter) => h('span', { key: meter.id, className: 'og-limits__meter' },
            h('span', { className: 'og-limits__label' }, translate(`short.${meter.id}`)),
            h('span', {
              className: 'og-limits__percent',
              style: { color: toneOf(meter.percent, meter.status) },
            }, percentText(meter)),
          ))
          : null,
        state.phase === 'error'
          ? h('span', {
            className: 'og-limits__percent',
            style: { color: 'var(--dsw-alias-state-error-primary)' },
          }, '!')
          : null,
        reached
          ? h('span', {
            className: 'og-limits__percent',
            role: 'img',
            'aria-label': translate('limitReached'),
            style: { color: 'var(--dsw-alias-state-error-primary)' },
          }, '●')
          : null,
        state.phase === 'loading' ? h('span', null, '…') : null,
        state.data === null && state.phase === 'error' ? h('span', null, translate('unavailable')) : null,
      )

      if (floating && panel !== null) {
        return h(React.Fragment, null,
          h('style', null, STYLES),
          panel,
          h('div', { className: 'og-limits', ref: rootRef }, chip),
        )
      }

      return h('div', { className: 'og-limits', ref: rootRef },
        h('style', null, STYLES),
        panel,
        chip,
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        let locale = null
        try {
          const service = typeof ctx.get === 'function' ? ctx.get('locale') : undefined
          if (service !== undefined && service !== null) locale = service
        } catch {
          locale = null
        }

        if (locale !== null && typeof locale.register === 'function') {
          for (const language of ['en', 'ru']) {
            try {
              ctx.effect(() => {
                try {
                  return locale.register(NAMESPACE, language, DICTIONARIES[language])
                } catch {
                  return undefined
                }
              }, `opencode-go-limits: ${language} dictionary`)
            } catch {
              // A locale service that refuses this namespace keeps the literal copy.
            }
          }
        }

        const Registered = (props) => h(OpenCodeGoLimits, Object.assign({}, props, { locale }))

        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: 'opencode-go-limits',
          order: 20,
        }, Registered))
      },
    }
  },
})
})()
