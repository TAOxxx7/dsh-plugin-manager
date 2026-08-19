/** Browser Settings tab for the desktop profile plugin manager. */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
import { type PluginManagerLocaleKey } from './locales.ts';
export type { PluginManagerSettingsTabInjected, PluginManagerSettingsTabProps, } from './PluginManagerSettingsTab.tsx';
export type { PluginManagerLocaleKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** Active-profile package-manager copy. */
        'settings.pluginManager': PluginManagerLocaleKey;
    }
}
/** Dictionary namespace owned by this plugin. */
export declare const NS = "settings.pluginManager";
/** Services required by the Settings registration and Remote carrier. */
export declare const inject: string[];
/** Mount the generated Remote and contribute one lazy Plugins Settings tab. */
export declare function apply(ctx: ClientContext): Promise<() => Promise<void>>;
//# sourceMappingURL=index.d.ts.map