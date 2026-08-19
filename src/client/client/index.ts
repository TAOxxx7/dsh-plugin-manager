/** Browser Settings tab for the desktop profile plugin manager. */

import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import managerRemote from 'dsh-plugin-manager-community/remote'
import type {} from 'dsh-plugin-manager-community/remote'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { PluginManagerSettingsTab, type PluginManagerSettingsTabInjected } from './PluginManagerSettingsTab.tsx'
import { en, zh, type PluginManagerLocaleKey } from './locales.ts'

export type {
  PluginManagerSettingsTabInjected,
  PluginManagerSettingsTabProps,
} from './PluginManagerSettingsTab.tsx'
export type { PluginManagerLocaleKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Active-profile package-manager copy. */
    'settings.pluginManager': PluginManagerLocaleKey
  }
}

/** Dictionary namespace owned by this plugin. */
export const NS = 'settings.pluginManager'

/** Services required by the Settings registration and Remote carrier. */
export const inject = ['slots', 'locale', 'remote']

/** Convert one typed Remote result into the component's ordinary Promise face. */
async function unwrap<T>(label: string, result: Promise<RemoteResult<T>>): Promise<T> {
  const response = await result
  if (!response.ok) throw new Error(`${label} failed: ${response.error.code}: ${response.error.message}`)
  return response.value
}

/** Mount the generated Remote and contribute one lazy Plugins Settings tab. */
export async function apply(ctx: ClientContext): Promise<() => Promise<void>> {
  const disposeRemote = await ctx.remote.$mount(managerRemote)
  // `$mount()` installs the generated namespace as a Cordis service. Mounting
  // it and consuming it in the same fiber would create a dependency cycle:
  // the parent must start before it can make `remote.pluginManager` available.
  // A child injection waits for that service explicitly and owns the Settings
  // slot for the same lifetime.
  const managerFiber = ctx.inject(['remote.pluginManager'], (managerCtx: ClientContext) => {
    managerCtx.effect(() => managerCtx.locale.register(NS, { zh, en }), 'ui-settings-plugin-manager: dictionaries')

    const t = managerCtx.locale.bind(NS)
    const injected = (): PluginManagerSettingsTabInjected => ({
      list: () => unwrap('pluginManager.list', managerCtx.remote.pluginManager.list()),
      search: query => unwrap('pluginManager.search', managerCtx.remote.pluginManager.search(query)),
      install: spec => unwrap('pluginManager.add', managerCtx.remote.pluginManager.add(spec)),
      allowBuild: (spec, key) => unwrap('pluginManager.allowBuild', managerCtx.remote.pluginManager.allowBuild(spec, key)),
      remove: name => unwrap('pluginManager.uninstall', managerCtx.remote.pluginManager.uninstall(name)),
      update: name => unwrap('pluginManager.upgrade', managerCtx.remote.pluginManager.upgrade(name)),
      restartDesktop: () => unwrap('pluginManager.restartDesktop', managerCtx.remote.pluginManager.restartDesktop()),
      check: () => unwrap('pluginManager.check', managerCtx.remote.pluginManager.check()),
    })

    managerCtx.slots.inject('settings.plugins.tab', () => managerCtx.slots.register({
      name: 'settings.plugins.tab',
      id: 'manager',
      order: 20,
      label: () => t('tab'),
      locale: NS,
      inject: injected,
    }, PluginManagerSettingsTab))
  })
  await managerFiber

  return async () => {
    await managerFiber.dispose()
    await disposeRemote()
  }
}
