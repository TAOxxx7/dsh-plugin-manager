import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import type {
  InstalledPlugin,
  PluginManagerSnapshot,
  PluginMarketItem,
  PluginMarketResult,
  PluginOperationResult,
} from 'dsh-plugin-manager-community/types'
import {
  IconRefreshOutline16,
  IconSearchOutline16,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import css from './PluginManagerSettingsTab.module.css'

/** Business face bound by the registration side of the Settings slot. */
export interface PluginManagerSettingsTabInjected {
  list: () => Promise<PluginManagerSnapshot>
  search: (query: string) => Promise<PluginMarketResult>
  install: (spec: string) => Promise<PluginOperationResult>
  allowBuild: (spec: string, key: string) => Promise<PluginOperationResult>
  remove: (name: string) => Promise<PluginOperationResult>
  update: (name: string) => Promise<PluginOperationResult>
  restartDesktop: () => Promise<void>
  check: () => Promise<PluginManagerSnapshot>
}

/** Full component props assembled by the Settings slot renderer. */
export type PluginManagerSettingsTabProps =
  PropsRuntime<'settings.plugins.tab'>
  & PropsLocale<'settings.pluginManager'>
  & InjectFace<PluginManagerSettingsTabInjected>

type InventoryState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'ready'; readonly snapshot: PluginManagerSnapshot }

type MarketState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly result: PluginMarketResult }

/**
 * A native Web restart intentionally closes the HTTP process that answered
 * the request. Some browsers therefore reject the already-issued fetch even
 * though the replacement DSH process has been launched successfully. Treat
 * only that expected disconnect as success, and only for the Web profile;
 * Desktop transport failures must remain visible to the user.
 */
function isExpectedWebRestartDisconnect(error: unknown, profileName: string): boolean {
  if (profileName !== 'web') return false
  const message = error instanceof Error ? error.message : String(error)
  return /failed to fetch|networkerror|network request failed|load failed/i.test(message)
}

/** Normalize package manifest and market URLs to one comparable repository key. */
function repositoryKey(value: string): string {
  let key = value.trim().toLocaleLowerCase().replace(/^git\+/, '')
  if (key.startsWith('github:')) key = `https://github.com/${key.slice('github:'.length)}`
  key = key.replace(/^https?:\/\//, '').replace(/\.git$/, '').replace(/\/+$/, '')
  return key
}

/** Mark a market result when its repository or package is already installed. */
function isMarketItemInstalled(item: PluginMarketResult['items'][number], plugins: readonly InstalledPlugin[]): boolean {
  const marketRepository = repositoryKey(item.url)
  const marketName = item.name.toLocaleLowerCase()
  const marketRepositoryName = item.fullName.slice(item.fullName.lastIndexOf('/') + 1).toLocaleLowerCase()
  const marketPackageName = item.packageName?.toLocaleLowerCase() ?? ''
  return plugins.some(plugin => {
    if (plugin.name.toLocaleLowerCase() === marketName
      || plugin.name.toLocaleLowerCase() === marketRepositoryName
      || (marketPackageName !== '' && plugin.name.toLocaleLowerCase() === marketPackageName)) return true
    return [plugin.repository, plugin.requested].some(value => value !== '' && repositoryKey(value) === marketRepository)
  })
}

/** Render one installed package card. */
function InstalledCard({
  plugin,
  t,
  available,
  busy,
  onUpdate,
  onRemove,
}: {
  plugin: InstalledPlugin
  t: PluginManagerSettingsTabProps['t']
  available: boolean
  busy: boolean
  onUpdate: () => void
  onRemove: () => void
}): ReactNode {
  return (
    <li className={plugin.managedByBundle ? `${css.card} ${css.bundleManaged}` : css.card} data-plugin-name={plugin.name}>
      <div className={css.cardHeader}>
        <div className={css.cardTitleBlock}>
          <strong className={css.cardTitle} title={plugin.name}>{plugin.name}</strong>
          <span className={css.version}>{plugin.version}</span>
        </div>
        <span className={css.category}>{plugin.category}</span>
      </div>
      {plugin.description !== '' ? <p className={css.description}>{plugin.description}</p> : null}
      <div className={css.meta}>
        {plugin.isBuiltinBundle ? <span>{t('bundled')}</span> : plugin.isBundle ? <span>{t('externalBundle')}</span> : null}
        {plugin.managedByBundle && !plugin.isBundle ? <span>{t('bundleManaged')}</span> : null}
        {plugin.update !== null ? <span className={css.updateTag}>{t('updateAvailable')}</span> : null}
        {plugin.update === null ? (
          <span className={plugin.enabled ? css.enabled : css.disabled}>
            {plugin.enabled ? t('enabled') : t('disabled')}
          </span>
        ) : null}
        {plugin.repository !== '' ? (
          <a href={plugin.repository} target="_blank" rel="noreferrer">{t('repository')}</a>
        ) : null}
      </div>
      {!plugin.managedByBundle && available ? (
        <div className={css.actions}>
          {plugin.update !== null ? (
            <button type="button" disabled={busy} onClick={onUpdate}>
              <IconRefreshOutline16 aria-hidden="true" />
              {t('update')}
            </button>
          ) : null}
          <button type="button" className={css.danger} disabled={busy} onClick={onRemove}>
            {t('remove')}
          </button>
        </div>
      ) : null}
    </li>
  )
}

/** Render the installable market result list. */
function MarketCard({
  result,
  installedPlugins,
  available,
  t,
  busy,
  pendingInstall,
  operationTarget,
  operationError,
  operationOutput,
  buildKey,
  onInstall,
  onApproveBuild,
  onCancelInstall,
}: {
  result: PluginMarketResult
  installedPlugins: readonly InstalledPlugin[]
  available: boolean
  t: PluginManagerSettingsTabProps['t']
  busy: boolean
  pendingInstall: string
  operationTarget: string
  operationError: string
  operationOutput: string
  buildKey: string
  onInstall: (item: PluginMarketItem) => void
  onApproveBuild: (item: PluginMarketItem) => void
  onCancelInstall: () => void
}): ReactNode {
  if (result.items.length === 0) return <p className={css.status}>{t('marketEmpty')}</p>
  return (
    <ul className={css.cards}>
      {result.items.map(item => {
        const installed = isMarketItemInstalled(item, installedPlugins)
        const installTarget = item.installSpec?.trim() || `github:${item.fullName}`
        return (
          <li className={css.card} key={item.fullName} data-market-name={item.fullName}>
            <div className={css.cardHeader}>
              <div className={css.cardTitleBlock}>
                <strong className={css.cardTitle}>{item.name}</strong>
                <a href={item.url} target="_blank" rel="noreferrer" className={css.fullName}>{item.fullName}</a>
              </div>
              <span className={css.stars}>★ {item.stars} {t('stars')}</span>
            </div>
            {item.description !== '' ? <p className={css.description}>{item.description}</p> : null}
            {item.topics.length > 0 ? <p className={css.topics}>{item.topics.join(' · ')}</p> : null}
            <p className={css.meta}>{t('installTarget')}: <code>{installTarget}</code></p>
            {installed ? <p className={css.installedTag}>{t('alreadyInstalled')}</p> : null}
            {pendingInstall === item.fullName ? <p className={css.notice}>{t('confirmInstall')}</p> : null}
            {operationTarget === item.fullName && busy ? (
              <div className={css.installProgress} role="status" aria-live="polite">
                <progress className={css.progress} />
                <span>{t('installing')}</span>
              </div>
            ) : null}
            {operationTarget === item.fullName && !busy && operationError !== '' ? (
              <div className={css.failure} role="alert">
                <span>{operationError}</span>
                {operationOutput !== '' ? (
                  <details className={css.output}>
                    <summary>{t('output')}</summary>
                    <pre>{operationOutput}</pre>
                  </details>
                ) : null}
                {buildKey !== '' ? (
                  <button type="button" disabled={busy} onClick={() => { onApproveBuild(item) }}>
                    {t('allowBuild')}
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className={css.actions}>
              {installed ? (
                <button type="button" disabled>{t('alreadyInstalled')}</button>
              ) : !available ? (
                <button type="button" disabled>{t('backendUnavailableAction')}</button>
              ) : pendingInstall === item.fullName ? (
                <>
                  <button type="button" disabled={busy} onClick={() => { onInstall(item) }}>
                    {t('confirmInstallAction')}
                  </button>
                  <button type="button" disabled={busy} onClick={onCancelInstall}>{t('cancel')}</button>
                </>
              ) : (
                <button type="button" disabled={busy} onClick={() => { onInstall(item) }}>
                  {t('install')}
                </button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Render grouped installed packages plus a GitHub-backed install market. */
export function PluginManagerSettingsTab({
  t,
  list,
  search,
  install,
  allowBuild,
  remove,
  update,
  restartDesktop,
  check,
}: PluginManagerSettingsTabProps): ReactNode {
  const [inventory, setInventory] = useState<InventoryState>({ status: 'loading' })
  const [market, setMarket] = useState<MarketState>({ status: 'idle' })
  const [query, setQuery] = useState('')
  const [marketQuery, setMarketQuery] = useState('')
  const [pendingInstall, setPendingInstall] = useState('')
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState(false)
  const [operationTarget, setOperationTarget] = useState('')
  const [operationError, setOperationError] = useState('')
  const [buildKey, setBuildKey] = useState('')
  const [operationMessage, setOperationMessage] = useState('')
  const [operationOutput, setOperationOutput] = useState('')
  const [outputOpen, setOutputOpen] = useState(false)
  const [restartPrompt, setRestartPrompt] = useState(false)
  const [restartPending, setRestartPending] = useState(false)
  const [restartProfileName, setRestartProfileName] = useState('')

  const interactionBusy = busy || restartPending

  const errorText = (error: unknown): string => {
    if (error instanceof Error && error.message !== '') return error.message
    return String(error)
  }

  const load = (): void => {
    setInventory({ status: 'loading' })
      void Promise.resolve().then(list).then(
        snapshot => { setInventory({ status: 'ready', snapshot }) },
      error => { setInventory({ status: 'error', message: errorText(error) }) },
    )
  }

  useEffect(() => { load() }, [list])

  const plugins = inventory.status === 'ready' ? inventory.snapshot.plugins : []
  const packageManagementAvailable = inventory.status === 'ready' && inventory.snapshot.available
  const categories = useMemo(
    () => [...new Set(plugins.map(plugin => plugin.category))].sort((a, b) => a.localeCompare(b)),
    [plugins],
  )
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase()
    return plugins.filter(plugin =>
      (category === '' || plugin.category === category)
      && (normalized === '' || [plugin.name, plugin.description, plugin.category]
        .some(value => value.toLocaleLowerCase().includes(normalized))),
    )
  }, [category, plugins, query])
  const groups = useMemo(() => {
    const grouped = new Map<string, InstalledPlugin[]>()
    for (const plugin of filtered) {
      const group = grouped.get(plugin.category) ?? []
      group.push(plugin)
      grouped.set(plugin.category, group)
    }
    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [filtered])

  const setResult = (result: PluginOperationResult): void => {
    setInventory({ status: 'ready', snapshot: result.snapshot })
    setOperationMessage(result.success ? t('operationSuccess') : `${t('operationFailed')} ${result.message}`)
    const output = result.output !== '' ? result.output : (result.success ? '' : result.message)
    setOperationOutput(output)
    setOperationError(result.success ? '' : (result.message || t('operationFailed')))
    setBuildKey(result.buildKey)
    setOutputOpen(!result.success && output !== '')
  }

  const runOperation = (
    operation: () => Promise<PluginOperationResult>,
    target = '',
    onSuccess?: (result: PluginOperationResult) => void,
  ): void => {
    if (interactionBusy) return
    setBusy(true)
    setOperationTarget(target)
    setOperationError('')
    setBuildKey('')
    setOperationMessage(t('operationRunning'))
    setOperationOutput('')
    setOutputOpen(false)
    // Resolve the callback in a microtask so a synchronous Remote/injection
    // failure follows the same visible error path as a rejected Promise.
    void Promise.resolve().then(operation).then(result => {
      // Keep rendering errors from setResult itself on the same visible path
      // as Remote rejections (for example a malformed response payload).
      setResult(result)
      if (result.success) onSuccess?.(result)
    }).catch(error => {
      const message = errorText(error)
      setOperationMessage(`${t('operationFailed')} ${message}`)
      setOperationOutput(message)
      setOperationError(message)
      setOutputOpen(true)
    }).finally(() => { setBusy(false) })
  }

  const marketSpec = (item: PluginMarketItem): string => item.installSpec?.trim() || `github:${item.fullName}`

  const handleInstall = (item: PluginMarketItem): void => {
    if (interactionBusy) return
    const spec = marketSpec(item)
    if (pendingInstall !== item.fullName) {
      setPendingInstall(item.fullName)
      return
    }
    setPendingInstall('')
    runOperation(() => install(spec), item.fullName, result => {
      if (result.success) {
        setRestartProfileName(result.snapshot?.profileName ?? '')
        setRestartPrompt(true)
      }
    })
  }

  const handleApproveBuild = (item: PluginMarketItem): void => {
    if (interactionBusy || operationTarget !== item.fullName || buildKey === '') return
    const key = buildKey
    runOperation(() => allowBuild(marketSpec(item), key), item.fullName)
  }

  const handleRemove = (plugin: InstalledPlugin): void => {
    if (interactionBusy) return
    if (typeof window !== 'undefined' && !window.confirm(`${t('confirmRemove')} ${plugin.name}`)) return
    runOperation(() => remove(plugin.name), plugin.name)
  }

  const checkUpdates = (): void => {
    if (interactionBusy) return
    setBusy(true)
    setOperationMessage('')
    setOutputOpen(false)
    void check().then(
      snapshot => { setInventory({ status: 'ready', snapshot }) },
      error => { setOperationMessage(`${t('operationFailed')} ${errorText(error)}`) },
    ).finally(() => { setBusy(false) })
  }

  const searchMarket = (event?: FormEvent): void => {
    if (interactionBusy) return
    event?.preventDefault()
    setMarket({ status: 'loading' })
    void search(marketQuery).then(
      result => { setMarket({ status: 'ready', result }) },
      () => { setMarket({ status: 'error' }) },
    )
  }

  const requestRestart = (): void => {
    if (!restartPrompt || restartPending) return
    setRestartPending(true)
    setOperationMessage(t('restarting'))
    void restartDesktop().then(
      () => {
        setRestartPrompt(false)
        setRestartPending(false)
        setRestartProfileName('')
      },
      error => {
        const message = errorText(error)
        if (isExpectedWebRestartDisconnect(error, restartProfileName)) {
          setRestartPrompt(false)
          setRestartPending(false)
          setRestartProfileName('')
          setOperationError('')
          setOperationOutput('')
          setOperationMessage(t('restartScheduled'))
          return
        }
        setRestartPending(false)
        setRestartPrompt(false)
        setRestartProfileName('')
        setOperationError(message)
        setOperationMessage(`${t('restartFailed')} ${message}`)
      },
    )
  }

  const deferRestart = (): void => {
    setRestartPrompt(false)
    setRestartProfileName('')
    setOperationMessage(t('restartDeferred'))
  }

  return (
    <div className={css.section} aria-busy={interactionBusy || inventory.status === 'loading'}>
      {busy ? (
        <div className={css.progressRow} role="status" aria-live="polite">
          <progress className={css.progress} />
          <span>{operationMessage || t('operationRunning')}</span>
        </div>
      ) : null}
      {inventory.status === 'loading' ? <p className={css.status}>{t('operationRunning')}</p> : null}
      {inventory.status === 'error' ? (
        <div className={css.failure} role="alert">
          <span>{t('error')}{inventory.message !== '' ? ` ${inventory.message}` : ''}</span>
          <button type="button" onClick={load}>{t('retry')}</button>
        </div>
      ) : null}
      {inventory.status === 'ready' ? (
        <>
          {!inventory.snapshot.available ? <p className={css.notice}>{t('backendUnavailable')}</p> : null}
          <div className={css.toolbar}>
            <label className={css.search}>
              <IconSearchOutline16 aria-hidden="true" />
              <span className={css.visuallyHidden}>{t('searchInstalled')}</span>
              <input
                type="search"
                value={query}
                placeholder={t('searchInstalled')}
                aria-label={t('searchInstalled')}
                onChange={event => { setQuery(event.currentTarget.value) }}
              />
            </label>
            <select aria-label={t('allCategories')} value={category} onChange={event => { setCategory(event.currentTarget.value) }}>
              <option value="">{t('allCategories')}</option>
              {categories.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
            <button type="button" disabled={interactionBusy} onClick={load}>{t('refresh')}</button>
            <button type="button" disabled={interactionBusy || !inventory.snapshot.available} onClick={checkUpdates}>
              <IconRefreshOutline16 aria-hidden="true" />
              {inventory.snapshot.checking ? t('checking') : t('checkUpdates')}
            </button>
          </div>
          {inventory.snapshot.lastError !== '' ? <p className={css.failure} role="alert">{inventory.snapshot.lastError}</p> : null}
          {groups.length === 0 ? <p className={css.status}>{plugins.length === 0 ? t('noInstalled') : t('noMatch')}</p> : null}
          {groups.map(([group, entries]) => (
            <section className={css.group} key={group}>
              <h3>{group}</h3>
              <ul className={css.cards}>
                {entries.map(plugin => (
                  <InstalledCard
                    key={plugin.name}
                    plugin={plugin}
                    t={t}
                    available={inventory.snapshot.available}
                    busy={interactionBusy}
                    onUpdate={() => { runOperation(() => update(plugin.name), plugin.name) }}
                    onRemove={() => { handleRemove(plugin) }}
                  />
                ))}
              </ul>
            </section>
          ))}
        </>
      ) : null}

      <section className={css.market}>
        <h3>{t('market')}</h3>
        <p className={css.hint}>{t('marketHint')}</p>
        <form className={css.marketSearch} onSubmit={searchMarket}>
          <label className={css.search}>
            <IconSearchOutline16 aria-hidden="true" />
            <span className={css.visuallyHidden}>{t('marketQuery')}</span>
            <input
              type="search"
              value={marketQuery}
              placeholder={t('marketQuery')}
              aria-label={t('marketQuery')}
              onChange={event => { setMarketQuery(event.currentTarget.value) }}
            />
          </label>
          <button type="submit" disabled={market.status === 'loading' || interactionBusy}>{t('marketSearch')}</button>
        </form>
        {market.status === 'loading' ? <p className={css.status}>{t('operationRunning')}</p> : null}
        {market.status === 'error' ? <p className={css.failure} role="alert">{t('error')}</p> : null}
        {market.status === 'ready' ? (
          <>
            <p className={css.rateLimit}>{t('rateLimit')}: {market.result.rateLimitRemaining}</p>
            <MarketCard
              result={market.result}
              installedPlugins={plugins}
              available={packageManagementAvailable}
              t={t}
              busy={interactionBusy}
              pendingInstall={pendingInstall}
              operationTarget={operationTarget}
              operationError={operationError}
              operationOutput={operationOutput}
              buildKey={buildKey}
              onInstall={handleInstall}
              onApproveBuild={handleApproveBuild}
              onCancelInstall={() => { setPendingInstall('') }}
            />
          </>
        ) : null}
      </section>

      {restartPrompt ? (
        <div className={css.restartOverlay} role="dialog" aria-modal="true" aria-labelledby="plugin-manager-restart-title">
          <div className={css.restartDialog}>
            <h3 id="plugin-manager-restart-title">{t('restartTitle')}</h3>
            <p className={css.description}>{t('restartPrompt')}</p>
            <div className={css.actions}>
              <button type="button" disabled={restartPending} onClick={requestRestart}>{t('restartNow')}</button>
              <button type="button" disabled={restartPending} onClick={deferRestart}>{t('restartLater')}</button>
            </div>
          </div>
        </div>
      ) : null}

      {operationMessage !== '' ? <p className={css.status} role="status">{operationMessage}</p> : null}
      {operationOutput !== '' ? (
        <details className={css.output} open={outputOpen} onToggle={event => { setOutputOpen(event.currentTarget.open) }}>
          <summary>{t('output')}</summary>
          <pre>{operationOutput}</pre>
        </details>
      ) : null}
    </div>
  )
}
