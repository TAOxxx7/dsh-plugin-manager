/** Active-profile package management exposed to the Plugins Settings tab. */
import type { Context } from '@deepseek-ai/cordis';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import type { PluginManagerSnapshot, PluginMarketResult, PluginOperationResult } from './types.ts';
export type * from './types.ts';
/**
 * Decode output produced by Windows command shells.
 *
 * `cmd.exe` commonly uses the system GBK/GB18030 code page while Node's
 * streams are otherwise treated as UTF-8. Decoding those bytes as UTF-8 turns
 * Chinese diagnostics into `����`. Keep valid UTF-8 untouched and only use
 * GB18030 when UTF-8 produced replacement characters.
 */
export declare function decodeCommandOutput(value: Uint8Array): string;
/** Gateway for inventory, market search, and active-profile package operations. */
export declare class PluginManagerGateway extends TypertRemoteService {
    static inject: string[];
    private readonly updates;
    private checking;
    private checkedAt;
    private lastError;
    private checkPromise;
    /** The selected package runner permits one child at a time; serialize operations. */
    private operationQueue;
    private active;
    private disposed;
    private desktopCtx;
    constructor(ctx: Context);
    /** Read the active profile's package inventory. */
    list(): Promise<PluginManagerSnapshot>;
    /** Search public repositories carrying the `dsh-plugin` GitHub topic. */
    search(query: string): Promise<PluginMarketResult>;
    /** Install a trusted npm/GitHub spec into the active profile. */
    add(spec: string): Promise<PluginOperationResult>;
    /** Approve the exact build key pnpm reported, then retry (manual fallback). */
    allowBuild(spec: string, key: string): Promise<PluginOperationResult>;
    /** Remove one out-of-tree package from the active profile. */
    uninstall(name: string): Promise<PluginOperationResult>;
    /** Update one package, or every package when `name` is blank. */
    upgrade(name: string): Promise<PluginOperationResult>;
    /** Ask the active DSH runtime to restart the current generation. */
    restartDesktop(): Promise<void>;
    /** Check for updates. This is also called once automatically per Host startup. */
    check(): Promise<PluginManagerSnapshot>;
    /** Return the optional Desktop services without widening the public contract. */
    private desktop;
    /** Resolve the profile fact exposed by the native Web launcher. */
    private webProfile;
    /** Select Desktop's packaged runner or the native Web process runner. */
    private packageServices;
    /** Request a restart of the native Web process after a profile mutation. */
    private restartWeb;
    /** Resolve the launcher-provided graceful process exit hook, when present. */
    private appExit;
    /** Resolve the optional native restart capability from the same Desktop scope. */
    private desktopActions;
    /**
     * Resolve a service through both the normal Cordis lookup and its store.
     *
     * Desktop services are owned by the Electron bootstrap rather than by the
     * profile entry. In compatibility mode Loader can temporarily expose an
     * entry context whose service map is still being patched; scanning the
     * shared store keeps the optional bridge usable during that transition while
     * preserving the normal lookup path for ordinary contexts.
     */
    private service;
    /** Assemble an inventory snapshot while keeping filesystem details Host-only. */
    private snapshot;
    /** Run `pnpm outdated`, retaining a single in-flight check per generation. */
    private checkUpdates;
    /** Perform one bounded update check through the selected profile command path. */
    private performCheck;
    /** Parse pnpm's JSON rows while tolerating harmless log prefixes. */
    private parseOutdated;
    /** Compare unpinned GitHub dependencies with the repository's current head. */
    private checkGithubUpdates;
    /** Execute one profile package command and capture bounded diagnostic output. */
    private runPnpm;
    /** Execute an install/remove/update command and return the post-operation inventory. */
    private runOperation;
}
export default PluginManagerGateway;
//# sourceMappingURL=index.d.ts.map