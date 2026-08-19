import { type ReactNode } from 'react';
import type { PluginManagerSnapshot, PluginMarketResult, PluginOperationResult } from '@deepseek-ai/dsh-host-plugin-manager/types';
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
/** Business face bound by the registration side of the Settings slot. */
export interface PluginManagerSettingsTabInjected {
    list: () => Promise<PluginManagerSnapshot>;
    search: (query: string) => Promise<PluginMarketResult>;
    install: (spec: string) => Promise<PluginOperationResult>;
    allowBuild: (spec: string, key: string) => Promise<PluginOperationResult>;
    remove: (name: string) => Promise<PluginOperationResult>;
    update: (name: string) => Promise<PluginOperationResult>;
    restartDesktop: () => Promise<void>;
    check: () => Promise<PluginManagerSnapshot>;
}
/** Full component props assembled by the Settings slot renderer. */
export type PluginManagerSettingsTabProps = PropsRuntime<'settings.plugins.tab'> & PropsLocale<'settings.pluginManager'> & InjectFace<PluginManagerSettingsTabInjected>;
/** Render grouped installed packages plus a GitHub-backed install market. */
export declare function PluginManagerSettingsTab({ t, list, search, install, allowBuild, remove, update, restartDesktop, check, }: PluginManagerSettingsTabProps): ReactNode;
//# sourceMappingURL=PluginManagerSettingsTab.d.ts.map