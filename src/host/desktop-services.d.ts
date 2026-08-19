/** Type-only declarations for the optional DSH Desktop Host capabilities. */

declare module 'dsh-plugin-desktop/profile-service' {
  export interface DesktopCurrentProfile {
    readonly name: string
    readonly dir: string
  }

  export interface DesktopProfileSummary {
    readonly name: string
    readonly dir: string
  }

  export interface DesktopProfiles {
    readonly current: DesktopCurrentProfile
    list(): readonly DesktopProfileSummary[]
    select(name: string): Promise<void>
  }
}

declare module 'dsh-plugin-desktop/pnpm' {
  export interface DesktopPnpmOutcome {
    readonly exitCode: number | null
    readonly signal: NodeJS.Signals | null
  }

  export interface DesktopPnpmHandle {
    readonly stdout: NodeJS.ReadableStream
    readonly stderr: NodeJS.ReadableStream
    readonly done: Promise<DesktopPnpmOutcome>
    cancel(): void
  }

  export interface DesktopPnpm {
    run(args: readonly string[], signal?: AbortSignal): DesktopPnpmHandle
    runPlugin(args: readonly string[], invokingDir: string, signal?: AbortSignal): DesktopPnpmHandle
  }
}
