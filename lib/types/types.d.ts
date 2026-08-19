/** Wire payloads for the active-profile plugin manager. */
/** One package currently present in the active DSH profile. */
export interface InstalledPlugin {
    readonly name: string;
    readonly version: string;
    readonly requested: string;
    readonly description: string;
    readonly repository: string;
    readonly homepage: string;
    /** Stable category used by the Settings grouping control. */
    readonly category: string;
    /** Whether the package contributes a `dsh.bundle` profile layer. */
    readonly isBundle: boolean;
    /** Whether the bundle is shipped by the active profile itself. */
    readonly isBuiltinBundle: boolean;
    /** Whether the package is owned by Desktop/bundle wiring and not independently removable. */
    readonly managedByBundle: boolean;
    /** Whether the package is active in the current profile composition. */
    readonly enabled: boolean;
    /** Null when pnpm has not reported an update for this package. */
    readonly update: PluginUpdate | null;
}
/** One update row reported by pnpm or the GitHub head comparison. */
export interface PluginUpdate {
    readonly current: string;
    readonly wanted: string;
    readonly latest: string;
}
/** Point-in-time view of installed profile packages and update-check state. */
export interface PluginManagerSnapshot {
    /** False when the current Host cannot resolve a profile package backend. */
    readonly available: boolean;
    readonly profileName: string;
    readonly plugins: readonly InstalledPlugin[];
    /** True while the automatic or manual `pnpm outdated` operation is running. */
    readonly checking: boolean;
    /** Unix milliseconds of the last completed check, or zero when never checked. */
    readonly checkedAt: number;
    /** User-safe diagnostic; empty when the last check succeeded. */
    readonly lastError: string;
}
/** One GitHub repository returned by the dsh-plugin market search. */
export interface PluginMarketItem {
    readonly name: string;
    readonly fullName: string;
    readonly description: string;
    readonly url: string;
    readonly stars: number;
    readonly topics: readonly string[];
    readonly updatedAt: string;
    /** npm package name discovered from the repository manifest, when published. */
    readonly packageName?: string;
    /** Preferred install target; falls back to `github:<fullName>` when absent. */
    readonly installSpec?: string;
}
/** Result of one market search against GitHub's topic index. */
export interface PluginMarketResult {
    readonly query: string;
    readonly items: readonly PluginMarketItem[];
    /** -1 when GitHub did not send a usable rate-limit header. */
    readonly rateLimitRemaining: number;
}
/** Result of a package-manager operation, including a fresh inventory. */
export interface PluginOperationResult {
    readonly success: boolean;
    readonly action: string;
    readonly target: string;
    readonly message: string;
    /** Bounded combined stdout/stderr from the packaged package manager. */
    readonly output: string;
    /** Exact pnpm allowBuilds key when installation was blocked by a build script. */
    readonly buildKey: string;
    readonly snapshot: PluginManagerSnapshot;
}
//# sourceMappingURL=types.d.ts.map