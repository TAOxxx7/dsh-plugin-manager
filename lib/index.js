import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { PassThrough } from "node:stream";
import { TextDecoder } from "node:util";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
//#region lib/types/index.js
/** Active-profile package management exposed to the Plugins Settings tab. */
var __runInitializers = function(thisArg, initializers, value) {
	var useValue = arguments.length > 2;
	for (var i = 0; i < initializers.length; i++) value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
	return useValue ? value : void 0;
};
var __esDecorate = function(ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
	function accept(f) {
		if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected");
		return f;
	}
	var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
	var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
	var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
	var _, done = false;
	for (var i = decorators.length - 1; i >= 0; i--) {
		var context = {};
		for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
		for (var p in contextIn.access) context.access[p] = contextIn.access[p];
		context.addInitializer = function(f) {
			if (done) throw new TypeError("Cannot add initializers after decoration has completed");
			extraInitializers.push(accept(f || null));
		};
		var result = (0, decorators[i])(kind === "accessor" ? {
			get: descriptor.get,
			set: descriptor.set
		} : descriptor[key], context);
		if (kind === "accessor") {
			if (result === void 0) continue;
			if (result === null || typeof result !== "object") throw new TypeError("Object expected");
			if (_ = accept(result.get)) descriptor.get = _;
			if (_ = accept(result.set)) descriptor.set = _;
			if (_ = accept(result.init)) initializers.unshift(_);
		} else if (_ = accept(result)) if (kind === "field") initializers.unshift(_);
		else descriptor[key] = _;
	}
	if (target) Object.defineProperty(target, contextIn.name, descriptor);
	done = true;
};
const GITHUB_API = "https://api.github.com/search/repositories";
const GITHUB_REPOSITORY_API = "https://api.github.com/repos";
const MAX_OUTPUT_BYTES = 64 * 1024;
const MAX_MARKET_ITEMS = 30;
const CHECK_TIMEOUT_MS = 3e4;
const MARKET_METADATA_TIMEOUT_MS = 5e3;
const PACKAGE_NAME_PATTERN = /^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+$/i;
const PACKAGE_SPEC_PATTERN = /^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+@[a-z0-9][a-z0-9._+-]*$/i;
const MAX_AUTO_BUILD_APPROVALS = 16;
const GITHUB_SPEC_PATTERN = /^github:[a-z0-9_.-]+\/[a-z0-9_.-]+(?:#[a-f0-9]{7,40})?$/i;
const GITHUB_URL_PATTERN = /^https:\/\/github\.com\/[a-z0-9_.-]+\/[a-z0-9_.-]+(?:\.git)?(?:#[a-f0-9]{7,40})?$/i;
const GITHUB_REPOSITORY_PATTERN = /^(?:github:|https:\/\/github\.com\/)(?<owner>[a-z0-9_.-]+)\/(?<repo>[a-z0-9_.-]+?)(?:\.git)?(?:#[a-f0-9]{7,40})?$/i;
const BUILD_KEY_PATTERN = /^[a-z0-9_./@:+%-]{1,512}$/i;
const PROFILE_NAME_PATTERN = /^[a-z0-9_-]+$/i;
/**
* Recover the active profile for older native Web launchers that predate the
* `dshProfile` fact. The CLI's public invocation shapes are deliberately
* small: `web` is an alias for profile `web`, while `--profile <name>` names
* an explicit profile. Reject everything else rather than deriving a path
* from arbitrary browser-controlled input.
*/
function fallbackProfileFromArgv() {
	const args = process.argv.slice(1);
	let name = "";
	const profileIndex = args.lastIndexOf("--profile");
	if (profileIndex >= 0) name = args[profileIndex + 1] ?? "";
	if (name === "" && args.includes("web")) name = "web";
	if (!PROFILE_NAME_PATTERN.test(name)) return void 0;
	const home = process.env.DSH_HOME?.trim() || join(homedir(), ".dsh");
	return {
		name,
		dir: join(home, "profiles", name)
	};
}
/** Guard an unknown JSON value before reading a property from it. */
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** Convert a JSON value to a string without exposing arbitrary objects. */
function asString(value) {
	return typeof value === "string" ? value : "";
}
/** Convert a JSON value to a finite number or a safe fallback. */
function asNumber(value, fallback = 0) {
	return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
/** Parse the semver tags commonly used by GitHub releases (`v1.2.3` included). */
function comparableVersion(value) {
	const match = value.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/i);
	if (match === null) return void 0;
	const prerelease = match[4] === void 0 ? [] : match[4].split(".").map((part) => /^\d+$/.test(part) ? Number(part) : part);
	return {
		major: Number(match[1]),
		minor: Number(match[2]),
		patch: Number(match[3]),
		prerelease,
		display: `${Number(match[1])}.${Number(match[2])}.${Number(match[3])}${match[4] === void 0 ? "" : `-${match[4]}`}`
	};
}
/** Compare two parsed semver values without depending on a package at runtime. */
function compareVersions(left, right) {
	for (const key of [
		"major",
		"minor",
		"patch"
	]) if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1;
	if (left.prerelease.length === 0 && right.prerelease.length === 0) return 0;
	if (left.prerelease.length === 0) return 1;
	if (right.prerelease.length === 0) return -1;
	const length = Math.max(left.prerelease.length, right.prerelease.length);
	for (let index = 0; index < length; index += 1) {
		const a = left.prerelease[index];
		const b = right.prerelease[index];
		if (a === void 0) return -1;
		if (b === void 0) return 1;
		if (a === b) continue;
		if (typeof a === "number" && typeof b === "number") return a > b ? 1 : -1;
		if (typeof a === "number") return -1;
		if (typeof b === "number") return 1;
		return a > b ? 1 : -1;
	}
	return 0;
}
/** Normalize npm/Git repository metadata for a clickable Settings link. */
function repositoryUrl(value) {
	return (typeof value === "string" ? value : isRecord(value) ? asString(value["url"]) : "").replace(/^git\+/, "").replace(/\.git$/, "");
}
/** Return a bounded, user-safe error message. */
function errorMessage(error) {
	const message = error instanceof Error ? error.message : String(error);
	return message.length > 240 ? `${message.slice(0, 237)}...` : message;
}
/**
* Decode output produced by Windows command shells.
*
* `cmd.exe` commonly uses the system GBK/GB18030 code page while Node's
* streams are otherwise treated as UTF-8. Decoding those bytes as UTF-8 turns
* Chinese diagnostics into `����`. Keep valid UTF-8 untouched and only use
* GB18030 when UTF-8 produced replacement characters.
*/
function decodeCommandOutput(value) {
	const buffer = Buffer.from(value);
	const utf8 = buffer.toString("utf8");
	if (!utf8.includes("�")) return utf8;
	try {
		const gb18030 = new TextDecoder("gb18030").decode(buffer);
		const utf8Replacements = (utf8.match(/\uFFFD/g) ?? []).length;
		return (gb18030.match(/\uFFFD/g) ?? []).length < utf8Replacements ? gb18030 : utf8;
	} catch {
		return utf8;
	}
}
/** Read a stream to a bounded string so a package install cannot fill memory. */
async function collectOutput(stream) {
	const chunks = [];
	let bytes = 0;
	let truncated = false;
	for await (const chunk of stream) {
		const buffer = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : Buffer.from(chunk);
		const remaining = MAX_OUTPUT_BYTES - bytes;
		if (remaining <= 0) {
			truncated = true;
			continue;
		}
		if (buffer.byteLength <= remaining) {
			chunks.push(buffer);
			bytes += buffer.byteLength;
		} else {
			chunks.push(buffer.subarray(0, remaining));
			bytes = MAX_OUTPUT_BYTES;
			truncated = true;
		}
	}
	return `${decodeCommandOutput(Buffer.concat(chunks))}${truncated ? "\n... output truncated ..." : ""}`;
}
function isFile(path) {
	try {
		return existsSync(path) && statSync(path).isFile();
	} catch {
		return false;
	}
}
function executableNames(name) {
	if (process.platform !== "win32" || /\.[^\\/]+$/.test(name)) return [name];
	return [
		name,
		`${name}.cmd`,
		`${name}.exe`,
		`${name}.bat`
	];
}
function findExecutableOnPath(name) {
	const pathValue = process.env.Path ?? process.env.PATH ?? "";
	for (const directory of pathValue.split(delimiter).filter(Boolean)) for (const candidate of executableNames(name)) {
		const path = join(directory, candidate);
		if (isFile(path)) return path;
	}
}
function findInDirectories(name, directories) {
	for (const directory of directories) {
		if (directory.trim() === "") continue;
		for (const candidate of executableNames(name)) {
			const path = join(directory, candidate);
			if (isFile(path)) return path;
		}
	}
}
/**
* Resolve pnpm without assuming that the Web server inherited the user's
* interactive shell PATH. Native Web launchers frequently run with a reduced
* environment, while pnpm is installed in npm's global directory or exposed
* only through Corepack.
*/
function resolvePnpmCommand(profileDir) {
	const explicit = process.env.DSH_PNPM_BIN?.trim();
	if (explicit !== void 0 && explicit !== "") {
		const normalized = explicit.replace(/^"(.*)"$/, "$1");
		return {
			command: process.platform === "win32" && !/[\\/]/.test(normalized) ? findExecutableOnPath(normalized) ?? normalized : normalized,
			prefixArgs: []
		};
	}
	const nodeDirectory = dirname(process.execPath);
	const npmPrefix = process.env.npm_config_prefix?.trim() ?? "";
	const appData = process.env.APPDATA?.trim() ?? "";
	const localAppData = process.env.LOCALAPPDATA?.trim() ?? "";
	const pnpmHome = process.env.PNPM_HOME?.trim() ?? "";
	const sharedNodeModules = join(dirname(profileDir), "node_modules");
	const localPnpm = findInDirectories("pnpm", [
		join(profileDir, "node_modules", ".bin"),
		join(sharedNodeModules, ".bin"),
		pnpmHome,
		npmPrefix,
		appData === "" ? "" : join(appData, "npm"),
		localAppData === "" ? "" : join(localAppData, "pnpm"),
		nodeDirectory
	]);
	if (localPnpm !== void 0) return {
		command: localPnpm,
		prefixArgs: []
	};
	const bundledPnpm = [join(profileDir, "node_modules", "pnpm", "bin", "pnpm.cjs"), join(sharedNodeModules, "pnpm", "bin", "pnpm.cjs")].find(isFile);
	if (bundledPnpm !== void 0) return {
		command: process.execPath,
		prefixArgs: [bundledPnpm]
	};
	const pathPnpm = findExecutableOnPath("pnpm");
	if (pathPnpm !== void 0) return {
		command: pathPnpm,
		prefixArgs: []
	};
	const corepack = findInDirectories("corepack", [nodeDirectory]) ?? findExecutableOnPath("corepack");
	if (corepack !== void 0) return {
		command: corepack,
		prefixArgs: ["pnpm"]
	};
	return {
		prefixArgs: [],
		error: "pnpm was not found. Install pnpm with Corepack or npm, add it to PATH, or set DSH_PNPM_BIN to the full path of pnpm.cmd, then restart the Web process."
	};
}
/**
* Native Web has no Electron-owned `desktopPnpm` capability, but its Host is
* already a Node process serving the active profile. Keep the same streamed
* operation contract and invoke the user's pnpm executable headlessly. The
* profile identity comes from the launcher (`dshProfile`), so this never
* guesses a different profile or writes outside the one currently serving the
* browser.
*/
var WebPnpm = class {
	profileDir;
	constructor(profileDir) {
		this.profileDir = profileDir;
	}
	run(args, signal) {
		const fallbackStdout = new PassThrough();
		const fallbackStderr = new PassThrough();
		const resolved = resolvePnpmCommand(this.profileDir);
		if (resolved.command === void 0) {
			const message = `${resolved.error ?? "pnpm is unavailable."}\n`;
			queueMicrotask(() => fallbackStderr.end(message));
			return {
				stdout: fallbackStdout,
				stderr: fallbackStderr,
				done: Promise.resolve({
					exitCode: 1,
					signal: null
				}),
				cancel: () => {
					fallbackStderr.end();
				}
			};
		}
		const shellScript = process.platform === "win32" && /\.(?:cmd|bat)$/i.test(resolved.command);
		const child = spawn(shellScript && resolved.command.includes(" ") ? `"${resolved.command}"` : resolved.command, [...resolved.prefixArgs, ...args], {
			cwd: this.profileDir,
			env: {
				...process.env,
				CI: "true"
			},
			shell: shellScript,
			windowsHide: true,
			stdio: [
				"ignore",
				"pipe",
				"pipe"
			]
		});
		const stdout = child.stdout ?? fallbackStdout;
		const stderr = child.stderr ?? fallbackStderr;
		let settled = false;
		let abort;
		return {
			stdout,
			stderr,
			done: new Promise((resolve) => {
				const finish = (outcome) => {
					if (settled) return;
					settled = true;
					if (child.stdout === null) fallbackStdout.end();
					if (child.stderr === null) fallbackStderr.end();
					if (abort !== void 0) signal?.removeEventListener("abort", abort);
					resolve(outcome);
				};
				child.once("error", (error) => {
					fallbackStderr.write(`${error.message}\n`);
					fallbackStderr.end();
					finish({
						exitCode: 1,
						signal: null
					});
				});
				child.once("close", (exitCode, processSignal) => {
					finish({
						exitCode,
						signal: processSignal
					});
				});
				if (signal !== void 0) {
					abort = () => {
						child.kill();
					};
					if (signal.aborted) abort();
					else signal.addEventListener("abort", abort, { once: true });
				}
			}),
			cancel: () => {
				child.kill();
			}
		};
	}
};
/** Parse a JSON object embedded in pnpm's diagnostic output. */
function parseEmbeddedJson(value) {
	const trimmed = value.trim();
	if (trimmed.length === 0) return void 0;
	try {
		return JSON.parse(trimmed);
	} catch {
		const start = trimmed.indexOf("{");
		const end = trimmed.lastIndexOf("}");
		if (start < 0 || end <= start) return void 0;
		try {
			return JSON.parse(trimmed.slice(start, end + 1));
		} catch {
			return;
		}
	}
}
/**
* Normalize a package identity from pnpm's ignored-build diagnostic.
*
* pnpm prints registry packages as `name@version`, but `allowBuilds` accepts
* the package name (`node-pty: true`). Git tarballs are different: their
* codeload URL is the package identity and must remain exact.
*/
function normalizeIgnoredBuildKey(value) {
	const key = value.trim().replace(/[),.;]+$/, "");
	if (!BUILD_KEY_PATTERN.test(key)) return "";
	if (key.toLocaleLowerCase().includes("@https://codeload.github.com/")) return key;
	const separator = key.startsWith("@") ? key.indexOf("@", 1) : key.indexOf("@");
	if (separator > 0) {
		const packageName = key.slice(0, separator);
		if (PACKAGE_NAME_PATTERN.test(packageName)) return packageName;
	}
	return PACKAGE_NAME_PATTERN.test(key) ? key : "";
}
/** Extract pnpm's exact allowBuilds key from a build-script rejection. */
function parseBuildKey(output) {
	const lines = output.match(/^\s{2,}(.+?):\s*true\s*$/gim) ?? [];
	for (const line of lines) {
		const key = line.trim().replace(/:\s*true\s*$/i, "");
		if (BUILD_KEY_PATTERN.test(key) && key.includes("@https://codeload.github.com/")) return key;
	}
	const ignored = output.match(/Ignored build scripts:\s*([^\r\n]+)/gi) ?? [];
	for (const line of ignored) {
		const list = line.replace(/^.*Ignored build scripts:\s*/i, "").split(",");
		for (const item of list) {
			const key = normalizeIgnoredBuildKey(item);
			if (key !== "") return key;
		}
	}
	return "";
}
/** Quote a YAML key without allowing a package name to alter the document. */
function yamlKey(value) {
	return JSON.stringify(value);
}
function regexpLiteral(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/** Add one explicit pnpm build permission to the active profile workspace. */
async function writeBuildAllowlist(profileDir, key) {
	if (!BUILD_KEY_PATTERN.test(key)) throw new Error("invalid pnpm build permission key");
	const workspacePath = join(profileDir, "pnpm-workspace.yaml");
	let source = "";
	try {
		source = await readFile(workspacePath, "utf8");
	} catch {}
	const lines = source.replace(/\r\n/g, "\n").split("\n");
	const section = lines.findIndex((line) => /^allowBuilds\s*:\s*$/.test(line.trim()));
	const entry = `  ${yamlKey(key)}: true`;
	if (section < 0) {
		while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
		if (lines.length > 0) lines.push("");
		lines.push("allowBuilds:", entry);
	} else {
		let end = section + 1;
		while (end < lines.length && ((lines[end] ?? "").trim() === "" || /^\s+/.test(lines[end] ?? ""))) end += 1;
		const escaped = regexpLiteral(key);
		const existingPattern = new RegExp(`^(\\s*)(?:"${escaped}"|${escaped})\\s*:`);
		const existing = lines.findIndex((line, index) => index > section && index < end && existingPattern.test(line));
		if (existing >= 0) {
			lines[existing] = `${(lines[existing] ?? "").match(/^\s*/)?.[0] || "  "}${yamlKey(key)}: true`;
			await writeFile(workspacePath, `${lines.join("\n").replace(/\n+$/, "")}\n`, "utf8");
			return;
		}
		lines.splice(end, 0, entry);
	}
	await writeFile(workspacePath, `${lines.join("\n").replace(/\n+$/, "")}\n`, "utf8");
}
/** Classify a package using explicit metadata first and conservative fallbacks. */
function categoryOf(manifest, packageName, isBundle) {
	const dsh = isRecord(manifest.dsh) ? manifest.dsh : void 0;
	const explicit = asString((dsh !== void 0 && isRecord(dsh["plugin"]) ? dsh["plugin"] : void 0)?.["category"]) || asString(dsh?.["category"]);
	if (explicit.trim() !== "") return explicit.trim().toLocaleLowerCase();
	const tagged = (Array.isArray(manifest.keywords) ? manifest.keywords.filter((item) => typeof item === "string") : []).find((item) => item.startsWith("dsh-plugin:") || item.startsWith("dsh:"));
	if (tagged !== void 0) {
		const value = tagged.slice(tagged.indexOf(":") + 1).trim().toLocaleLowerCase();
		if (value !== "" && value !== "plugin") return value;
	}
	const lower = packageName.toLocaleLowerCase();
	if (isBundle) return "bundle";
	if (lower.includes("ui") || lower.includes("client")) return "ui";
	if (lower.includes("tool")) return "tool";
	if (lower.includes("workflow") || lower.includes("agent")) return "workflow";
	if (lower.includes("provider") || lower.includes("llm")) return "provider";
	if (lower.includes("host")) return "host";
	return "other";
}
/** Validate an npm/GitHub spec before it reaches the active profile runner. */
function validateInstallSpec(spec) {
	const value = spec.trim();
	if (value.length === 0 || value.length > 256 || value.includes("\0")) throw new Error("plugin spec must be a non-empty value of at most 256 characters");
	if (PACKAGE_NAME_PATTERN.test(value) || PACKAGE_SPEC_PATTERN.test(value) || GITHUB_SPEC_PATTERN.test(value) || GITHUB_URL_PATTERN.test(value)) return value;
	throw new Error("only npm package specs and GitHub repository specs are allowed");
}
/** Extract an owner/repository pair from a supported GitHub package spec. */
function githubRepository(spec) {
	const match = GITHUB_REPOSITORY_PATTERN.exec(spec);
	const owner = match?.groups?.owner;
	const repo = match?.groups?.repo;
	return owner !== void 0 && repo !== void 0 ? {
		owner,
		repo
	} : void 0;
}
/**
* Reject the common case where a topic-tagged repository is not a DSH plugin.
* GitHub's topic search intentionally includes broad integrations and the
* Harness monorepo itself. A root package without `dsh.bundle.patch` cannot
* become a profile layer, so installing it would appear to succeed while
* changing nothing in the running DSH composition.
*
* Network failures are deliberately non-fatal: pnpm remains authoritative and
* will provide its own diagnostic for private, nested, or unusual repositories.
*/
async function validateGithubPluginSpec(spec) {
	const repository = githubRepository(spec);
	if (repository === void 0) return;
	try {
		const repoResponse = await fetch(`https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}`, {
			headers: {
				accept: "application/vnd.github+json",
				"user-agent": "dsh-plugin-manager"
			},
			signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
		});
		if (!repoResponse.ok) return;
		const repoPayload = await repoResponse.json();
		const branch = isRecord(repoPayload) ? asString(repoPayload["default_branch"]) : "";
		if (branch === "") return;
		const manifestResponse = await fetch(`https://raw.githubusercontent.com/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}/${encodeURIComponent(branch)}/package.json`, {
			headers: { "user-agent": "dsh-plugin-manager" },
			signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
		});
		if (!manifestResponse.ok) return;
		const manifest = await manifestResponse.json();
		if (!isRecord(manifest) || !declaresBundle(manifest)) throw new Error(`GitHub repository ${repository.owner}/${repository.repo} does not declare dsh.bundle.patch; choose a DSH plugin repository`);
	} catch (error) {
		if (error instanceof Error && error.message.startsWith("GitHub repository ")) throw error;
	}
}
/** Validate a package name used as a pnpm remove/update target. */
function validatePackageName(name) {
	const value = name.trim();
	if (!PACKAGE_NAME_PATTERN.test(value)) throw new Error("invalid package name");
	return value;
}
/** Convert a GitHub API item into the compact market payload. */
function marketItem(value) {
	if (!isRecord(value)) return void 0;
	const fullName = asString(value["full_name"]);
	const name = asString(value["name"]);
	const url = asString(value["html_url"]);
	if (fullName === "" || name === "" || url === "") return void 0;
	const topics = Array.isArray(value["topics"]) ? value["topics"].filter((item) => typeof item === "string").slice(0, 12) : [];
	return {
		item: {
			name,
			fullName,
			description: asString(value["description"]),
			url,
			stars: asNumber(value["stargazers_count"]),
			topics,
			updatedAt: asString(value["updated_at"])
		},
		defaultBranch: asString(value["default_branch"]) || "main"
	};
}
/** Prefer an npm release when the repository publishes the same DSH bundle. */
async function marketInstallItem(candidate) {
	const branches = [...new Set([
		candidate.defaultBranch,
		"main",
		"master"
	])];
	for (const branch of branches) try {
		const manifestResponse = await fetch(`https://raw.githubusercontent.com/${candidate.item.fullName}/${encodeURIComponent(branch)}/package.json`, {
			headers: { "user-agent": "dsh-plugin-manager" },
			signal: AbortSignal.timeout(MARKET_METADATA_TIMEOUT_MS)
		});
		if (!manifestResponse.ok) continue;
		const manifest = await manifestResponse.json();
		if (!isRecord(manifest) || !declaresBundle(manifest)) continue;
		const packageName = asString(manifest["name"]);
		if (!PACKAGE_NAME_PATTERN.test(packageName)) continue;
		const registryResponse = await fetch(`https://registry.npmjs.org/${encodeURIComponent(packageName)}`, {
			headers: {
				accept: "application/json",
				"user-agent": "dsh-plugin-manager"
			},
			signal: AbortSignal.timeout(MARKET_METADATA_TIMEOUT_MS)
		});
		if (!registryResponse.ok) continue;
		const registry = await registryResponse.json();
		const versions = isRecord(registry) && isRecord(registry["versions"]) ? registry["versions"] : void 0;
		const version = asString(manifest["version"]);
		const installSpec = versions !== void 0 && version !== "" && isRecord(versions[version]) ? `${packageName}@${version}` : `${packageName}@latest`;
		return {
			...candidate.item,
			packageName,
			installSpec
		};
	} catch {}
	return candidate.item;
}
/** Read the package.json belonging to one resolved profile dependency. */
async function resolvePackageManifest(packageName, profileDir) {
	try {
		let dir = dirname(createRequire(join(profileDir, "package.json")).resolve(packageName));
		for (let depth = 0; depth < 12; depth += 1) {
			try {
				const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
				if (isRecord(manifest) && asString(manifest["name"]) === packageName) return manifest;
			} catch {}
			const parent = dirname(dir);
			if (parent === dir) break;
			dir = parent;
		}
	} catch {}
}
/** Read one profile manifest, preserving the exact dependency keys pnpm manages. */
async function readProfileManifest(profileDir) {
	const value = JSON.parse(await readFile(join(profileDir, "package.json"), "utf8"));
	if (!isRecord(value)) throw new Error("profile package.json is not an object");
	return value;
}
/** Extract the bundle list from a profile manifest. */
function profileBundles(manifest) {
	const dsh = isRecord(manifest.dsh) ? manifest.dsh : void 0;
	const profile = dsh !== void 0 && isRecord(dsh["profile"]) ? dsh["profile"] : void 0;
	return Array.isArray(profile?.["bundles"]) ? profile["bundles"].filter((item) => typeof item === "string") : [];
}
/** Return the dependency names from one package manifest without trusting values. */
function packageDependencyNames(manifest) {
	const names = /* @__PURE__ */ new Set();
	for (const key of ["dependencies", "optionalDependencies"]) {
		const section = manifest[key];
		if (!isRecord(section)) continue;
		for (const name of Object.keys(section)) names.add(name);
	}
	return [...names];
}
/** Return direct profile dependency specs, preserving the requested source. */
function manifestDependencySpecs(manifest) {
	const specs = /* @__PURE__ */ new Map();
	for (const key of ["dependencies", "optionalDependencies"]) {
		const section = manifest[key];
		if (!isRecord(section)) continue;
		for (const [name, requested] of Object.entries(section)) if (typeof requested === "string") specs.set(name, requested);
	}
	return specs;
}
/** Local links belong to the Desktop's own development/profile wiring. */
function isLocalDependencySpec(spec) {
	const value = spec?.trim().toLocaleLowerCase() ?? "";
	return value.startsWith("link:") || value.startsWith("file:") || value.startsWith("workspace:");
}
/** Return whether a package declares a profile bundle patch. */
function declaresBundle(manifest) {
	if (manifest === void 0 || !isRecord(manifest.dsh)) return false;
	const bundle = manifest.dsh["bundle"];
	return isRecord(bundle) && asString(bundle["patch"]) !== "";
}
/** Decode the simple scalar keys used by pnpm's importer section. */
function lockfileScalar(value) {
	const trimmed = value.trim();
	if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) return trimmed.slice(1, -1).replace(/''/g, "'");
	if (trimmed.length >= 2 && trimmed.startsWith("\"") && trimmed.endsWith("\"")) try {
		return JSON.parse(trimmed);
	} catch {
		return trimmed.slice(1, -1);
	}
	return trimmed;
}
/** Read one direct dependency's resolved lockfile source without a YAML dependency. */
async function lockfileResolution(profileDir, packageName) {
	let source;
	try {
		source = await readFile(join(profileDir, "pnpm-lock.yaml"), "utf8");
	} catch {
		return "";
	}
	let inImporters = false;
	let inDependencySection = false;
	let target = false;
	for (const line of source.replace(/\r\n/g, "\n").split("\n")) {
		const trimmed = line.trim();
		if (trimmed === "importers:") {
			inImporters = true;
			continue;
		}
		if (!inImporters) continue;
		if (trimmed === "packages:") break;
		if (/^  \S/.test(line)) {
			inDependencySection = false;
			target = false;
			continue;
		}
		if (/^    (?:dependencies|optionalDependencies):\s*$/.test(line)) {
			inDependencySection = true;
			target = false;
			continue;
		}
		if (/^    \S/.test(line)) {
			inDependencySection = false;
			target = false;
			continue;
		}
		if (!inDependencySection) continue;
		const entry = line.match(/^\s{6}(.+):\s*$/);
		if (entry !== null) {
			target = lockfileScalar(entry[1] ?? "") === packageName;
			continue;
		}
		if (target) {
			const version = line.match(/^\s{8}version:\s*(.+?)\s*$/);
			if (version !== null) return lockfileScalar(version[1] ?? "");
		}
	}
	return "";
}
/** Extract the immutable commit from a GitHub tarball/commit spec. */
function githubRevision(value) {
	return value.match(/(?:\/tar\.gz\/|#)([a-f0-9]{7,40})(?:$|["'])/i)?.[1] ?? "";
}
function isPinnedGithubSpec(spec) {
	return /#[a-f0-9]{7,40}$/i.test(spec.trim());
}
/** Read the latest published GitHub Release tag, when the repository has one. */
async function latestGithubRelease(repository) {
	const response = await fetch(`${GITHUB_REPOSITORY_API}/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}/releases/latest`, {
		headers: {
			accept: "application/vnd.github+json",
			"user-agent": "dsh-plugin-manager"
		},
		signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
	});
	if (!response.ok) return "";
	const payload = await response.json();
	return isRecord(payload) ? asString(payload["tag_name"]) : "";
}
/** Convert a newer GitHub Release tag into the common update row shape. */
function githubReleaseUpdate(currentValue, releaseTag) {
	const current = comparableVersion(currentValue);
	const latest = comparableVersion(releaseTag);
	if (current === void 0 || latest === void 0 || compareVersions(latest, current) <= 0) return void 0;
	return {
		current: current.display,
		wanted: latest.display,
		latest: latest.display
	};
}
/** Read the current head commit of an unpinned GitHub repository. */
async function latestGithubRevision(repository) {
	const url = new URL(`https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}/commits`);
	url.searchParams.set("per_page", "1");
	const response = await fetch(url, {
		headers: {
			accept: "application/vnd.github+json",
			"user-agent": "dsh-plugin-manager"
		},
		signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
	});
	if (!response.ok) return "";
	const payload = await response.json();
	if (!Array.isArray(payload)) return "";
	const first = payload[0];
	return isRecord(first) ? asString(first["sha"]) : "";
}
/**
* Find direct implementation packages owned by profile bundles.
*
* DSH profiles can contain a bundle plus the bundle's Host/Client
* implementation packages as explicit `link:` dependencies during local
* development. They are not independently removable plugins and should be
* presented as bundle-owned components in Settings.
*/
async function bundleOwnedPackages(profileDir, bundles) {
	const owned = /* @__PURE__ */ new Set();
	for (const bundle of bundles) {
		const manifest = await resolvePackageManifest(bundle, profileDir);
		if (manifest === void 0) continue;
		for (const name of packageDependencyNames(manifest)) owned.add(name);
	}
	return owned;
}
/** Build the installed package projection from the profile manifest and pnpm links. */
async function readInstalled(profileDir, updates) {
	const manifest = await readProfileManifest(profileDir);
	const bundles = profileBundles(manifest);
	const ownedByBundle = await bundleOwnedPackages(profileDir, bundles);
	const dependencies = manifestDependencySpecs(manifest);
	const names = [...new Set([...bundles, ...dependencies.keys()])];
	const result = [];
	for (const name of names) {
		const packageManifest = await resolvePackageManifest(name, profileDir);
		const isBundle = bundles.includes(name) || declaresBundle(packageManifest);
		const isBuiltinBundle = isBundle && (!dependencies.has(name) || isLocalDependencySpec(dependencies.get(name)));
		const managedByBundle = isBuiltinBundle || ownedByBundle.has(name);
		result.push({
			name,
			version: asString(packageManifest?.version) || "unknown",
			requested: dependencies.get(name) ?? "bundled",
			description: asString(packageManifest?.description),
			repository: repositoryUrl(packageManifest?.repository),
			homepage: asString(packageManifest?.homepage),
			category: categoryOf(packageManifest ?? {}, name, isBundle),
			isBundle,
			isBuiltinBundle,
			managedByBundle,
			enabled: !isBundle || bundles.includes(name),
			update: updates.get(name) ?? null
		});
	}
	return result.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}
/** Return the dependency names managed by one profile manifest. */
function manifestDependencies(manifest) {
	return new Set(packageDependencyNames(manifest));
}
/**
* Mirror DSH's bundle reconciliation after a direct pnpm mutation.
*
* Desktop uses `DesktopPnpm.run()` below instead of `runPlugin()`: the latter
* launches the upstream CLI's Windows `shell: true` forwarder, which briefly
* opens a visible CMD window. Native Web uses the equivalent local runner.
* Both paths are headless and give this Host process the streams needed for
* progress/error reporting. This small reconciliation keeps profile layers
* equivalent to the upstream `dsh plugin` behavior.
*/
async function reconcileBundles(profileDir, before) {
	const after = await readProfileManifest(profileDir);
	const beforeDependencies = manifestDependencies(before);
	const dependencies = manifestDependencies(after);
	const current = profileBundles(after);
	const next = [...current];
	for (const name of dependencies) if (declaresBundle(await resolvePackageManifest(name, profileDir)) && !next.includes(name)) next.push(name);
	for (const name of [...next]) {
		if (!(beforeDependencies.has(name) || dependencies.has(name))) continue;
		const packageManifest = dependencies.has(name) ? await resolvePackageManifest(name, profileDir) : void 0;
		if (!dependencies.has(name) || !declaresBundle(packageManifest)) next.splice(next.indexOf(name), 1);
	}
	if (next.length === current.length && next.every((name, index) => name === current[index])) return;
	await writeFile(join(profileDir, "package.json"), `${JSON.stringify({
		...after,
		dsh: {
			...isRecord(after.dsh) ? after.dsh : {},
			profile: {
				...isRecord(after.dsh) && isRecord(after.dsh["profile"]) ? after.dsh["profile"] : {},
				bundles: next
			}
		}
	}, null, 2)}\n`, "utf8");
}
/** Gateway for inventory, market search, and active-profile package operations. */
let PluginManagerGateway = (() => {
	let _classSuper = TypertRemoteService;
	let _instanceExtraInitializers = [];
	let _list_decorators;
	let _search_decorators;
	let _add_decorators;
	let _allowBuild_decorators;
	let _uninstall_decorators;
	let _upgrade_decorators;
	let _restartDesktop_decorators;
	let _check_decorators;
	return class PluginManagerGateway extends _classSuper {
		static {
			const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
			_list_decorators = [Remote("list")];
			_search_decorators = [Remote("search")];
			_add_decorators = [Remote("add")];
			_allowBuild_decorators = [Remote("allowBuild")];
			_uninstall_decorators = [Remote("uninstall")];
			_upgrade_decorators = [Remote("upgrade")];
			_restartDesktop_decorators = [Remote("restartDesktop")];
			_check_decorators = [Remote("check")];
			__esDecorate(this, null, _list_decorators, {
				kind: "method",
				name: "list",
				static: false,
				private: false,
				access: {
					has: (obj) => "list" in obj,
					get: (obj) => obj.list
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _search_decorators, {
				kind: "method",
				name: "search",
				static: false,
				private: false,
				access: {
					has: (obj) => "search" in obj,
					get: (obj) => obj.search
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _add_decorators, {
				kind: "method",
				name: "add",
				static: false,
				private: false,
				access: {
					has: (obj) => "add" in obj,
					get: (obj) => obj.add
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _allowBuild_decorators, {
				kind: "method",
				name: "allowBuild",
				static: false,
				private: false,
				access: {
					has: (obj) => "allowBuild" in obj,
					get: (obj) => obj.allowBuild
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _uninstall_decorators, {
				kind: "method",
				name: "uninstall",
				static: false,
				private: false,
				access: {
					has: (obj) => "uninstall" in obj,
					get: (obj) => obj.uninstall
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _upgrade_decorators, {
				kind: "method",
				name: "upgrade",
				static: false,
				private: false,
				access: {
					has: (obj) => "upgrade" in obj,
					get: (obj) => obj.upgrade
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _restartDesktop_decorators, {
				kind: "method",
				name: "restartDesktop",
				static: false,
				private: false,
				access: {
					has: (obj) => "restartDesktop" in obj,
					get: (obj) => obj.restartDesktop
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _check_decorators, {
				kind: "method",
				name: "check",
				static: false,
				private: false,
				access: {
					has: (obj) => "check" in obj,
					get: (obj) => obj.check
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			if (_metadata) Object.defineProperty(this, Symbol.metadata, {
				enumerable: true,
				configurable: true,
				writable: true,
				value: _metadata
			});
		}
		static inject = ["loader"];
		updates = (__runInitializers(this, _instanceExtraInitializers), /* @__PURE__ */ new Map());
		checking = false;
		checkedAt = 0;
		lastError = "";
		checkPromise;
		/** The selected package runner permits one child at a time; serialize operations. */
		operationQueue = Promise.resolve();
		active;
		disposed = false;
		desktopCtx;
		constructor(ctx) {
			super(ctx, "pluginManager");
			ctx.inject(["desktopProfiles", "desktopPnpm"], (desktopCtx) => {
				this.desktopCtx = desktopCtx;
				queueMicrotask(() => {
					this.checkUpdates().catch(() => {});
				});
				return () => {
					if (this.desktopCtx === desktopCtx) this.desktopCtx = void 0;
				};
			});
			queueMicrotask(() => {
				this.checkUpdates().catch(() => {});
			});
			ctx.effect(() => () => {
				this.disposed = true;
				this.active?.cancel();
			}, "host-plugin-manager: package operation teardown");
		}
		/** Read the active profile's package inventory. */
		async list() {
			return this.snapshot();
		}
		/** Search public repositories carrying the `dsh-plugin` GitHub topic. */
		async search(query) {
			const normalized = query.trim().slice(0, 120);
			const url = new URL(GITHUB_API);
			url.searchParams.set("q", `topic:dsh-plugin${normalized === "" ? "" : ` ${normalized}`}`);
			url.searchParams.set("sort", "stars");
			url.searchParams.set("order", "desc");
			url.searchParams.set("per_page", String(MAX_MARKET_ITEMS));
			const response = await fetch(url, {
				headers: {
					accept: "application/vnd.github+json",
					"user-agent": "dsh-plugin-manager"
				},
				signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
			});
			const payload = await response.json();
			if (!response.ok) {
				const message = asString(payload.message) || `GitHub returned HTTP ${response.status}`;
				throw new Error(message);
			}
			const candidates = (Array.isArray(payload.items) ? payload.items : []).map(marketItem).filter((item) => item !== void 0);
			return {
				query: normalized,
				items: await Promise.all(candidates.map(marketInstallItem)),
				rateLimitRemaining: Number(response.headers.get("x-ratelimit-remaining") ?? -1)
			};
		}
		/** Install a trusted npm/GitHub spec into the active profile. */
		async add(spec) {
			const target = validateInstallSpec(spec);
			await validateGithubPluginSpec(target);
			return this.runOperation("install", target, ["add", target]);
		}
		/** Approve the exact build key pnpm reported, then retry (manual fallback). */
		async allowBuild(spec, key) {
			const target = validateInstallSpec(spec);
			if (!BUILD_KEY_PATTERN.test(key)) throw new Error("invalid pnpm build permission key");
			const repository = githubRepository(target);
			const isGitBuildKey = key.toLocaleLowerCase().includes("@https://codeload.github.com/");
			if (repository !== void 0 && isGitBuildKey) {
				const expected = `https://codeload.github.com/${repository.owner}/${repository.repo}/tar.gz/`;
				if (!key.toLocaleLowerCase().includes(expected.toLocaleLowerCase())) throw new Error("build permission key does not match the selected GitHub repository");
			} else if (!isGitBuildKey && !PACKAGE_NAME_PATTERN.test(key)) throw new Error("invalid package build permission key");
			const services = this.packageServices();
			if (services === void 0) return {
				success: false,
				action: "install",
				target,
				message: "No profile package-management backend is available in this runtime.",
				output: "",
				buildKey: key,
				snapshot: await this.snapshot()
			};
			await writeBuildAllowlist(services.profile.dir, key);
			return this.runOperation("install", target, ["add", target]);
		}
		/** Remove one out-of-tree package from the active profile. */
		async uninstall(name) {
			const target = validatePackageName(name);
			return this.runOperation("remove", target, ["remove", target]);
		}
		/** Update one package, or every package when `name` is blank. */
		async upgrade(name) {
			const target = name.trim() === "" ? "" : validatePackageName(name);
			return this.runOperation("update", target, target === "" ? ["update", "--latest"] : [
				"update",
				"--latest",
				target
			]);
		}
		/** Ask the active DSH runtime to restart the current generation. */
		async restartDesktop() {
			const actions = this.desktopActions();
			if (actions !== void 0) {
				actions.requestRestart().catch(() => {});
				return;
			}
			if (this.webProfile() !== void 0) {
				this.restartWeb();
				return;
			}
			throw new Error("Runtime restart is unavailable in this profile.");
		}
		/** Check for updates. This is also called once automatically per Host startup. */
		async check() {
			return this.checkUpdates();
		}
		/** Return the optional Desktop services without widening the public contract. */
		desktop() {
			const loader = this.ctx.get("loader");
			const sources = [
				this.desktopCtx,
				loader?.ctx,
				this.ctx,
				this.ctx.root
			];
			for (const source of sources) {
				if (source === void 0) continue;
				const profiles = this.service(source, "desktopProfiles");
				const pnpm = this.service(source, "desktopPnpm");
				if (profiles !== void 0 && pnpm !== void 0) return {
					profiles,
					pnpm
				};
			}
		}
		/** Resolve the profile fact exposed by the native Web launcher. */
		webProfile() {
			const loader = this.ctx.get("loader");
			const sources = [
				this.desktopCtx,
				loader?.ctx,
				this.ctx,
				this.ctx.root
			];
			for (const source of sources) {
				if (source === void 0) continue;
				const value = this.service(source, "dshProfile");
				if (!isRecord(value)) continue;
				const name = asString(value["name"]);
				const dir = asString(value["dir"]);
				if (name !== "" && dir !== "") return {
					name,
					dir
				};
			}
			return fallbackProfileFromArgv();
		}
		/** Select Desktop's packaged runner or the native Web process runner. */
		packageServices() {
			const desktop = this.desktop();
			if (desktop !== void 0) return {
				profile: desktop.profiles.current,
				pnpm: desktop.pnpm,
				runtime: "desktop"
			};
			const profile = this.webProfile();
			if (profile === void 0) return void 0;
			return {
				profile,
				pnpm: new WebPnpm(profile.dir),
				runtime: "web"
			};
		}
		/** Request a restart of the native Web process after a profile mutation. */
		restartWeb() {
			spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
				cwd: process.cwd(),
				env: process.env,
				detached: true,
				stdio: "ignore",
				windowsHide: true
			}).unref();
			const exit = this.appExit();
			setImmediate(() => {
				if (exit !== void 0) exit(0);
				else process.exit(0);
			});
		}
		/** Resolve the launcher-provided graceful process exit hook, when present. */
		appExit() {
			const loader = this.ctx.get("loader");
			const sources = [
				this.desktopCtx,
				loader?.ctx,
				this.ctx,
				this.ctx.root
			];
			for (const source of sources) {
				if (source === void 0) continue;
				const value = this.service(source, "appExit");
				if (typeof value === "function") return value;
			}
		}
		/** Resolve the optional native restart capability from the same Desktop scope. */
		desktopActions() {
			const loader = this.ctx.get("loader");
			const sources = [
				this.desktopCtx,
				loader?.ctx,
				this.ctx,
				this.ctx.root
			];
			for (const source of sources) {
				if (source === void 0) continue;
				const actions = this.service(source, "desktopActions");
				if (actions !== void 0 && typeof actions.requestRestart === "function") return actions;
			}
		}
		/**
		* Resolve a service through both the normal Cordis lookup and its store.
		*
		* Desktop services are owned by the Electron bootstrap rather than by the
		* profile entry. In compatibility mode Loader can temporarily expose an
		* entry context whose service map is still being patched; scanning the
		* shared store keeps the optional bridge usable during that transition while
		* preserving the normal lookup path for ordinary contexts.
		*/
		service(source, name) {
			try {
				const direct = source.get(name, false);
				if (direct !== void 0) return direct;
				const value = source[name];
				if (value !== void 0) return value;
			} catch {}
			try {
				const store = source.root.reflect.store;
				for (const key of Reflect.ownKeys(store)) {
					const implementation = store[key];
					if (implementation?.name === name && implementation.value !== void 0) return implementation.value;
				}
			} catch {}
		}
		/** Assemble an inventory snapshot while keeping filesystem details Host-only. */
		async snapshot() {
			const services = this.packageServices();
			if (services === void 0) return {
				available: false,
				profileName: "",
				plugins: [],
				checking: this.checking,
				checkedAt: this.checkedAt,
				lastError: this.lastError
			};
			const profile = services.profile;
			try {
				return {
					available: true,
					profileName: profile.name,
					plugins: await readInstalled(profile.dir, this.updates),
					checking: this.checking,
					checkedAt: this.checkedAt,
					lastError: this.lastError
				};
			} catch (error) {
				return {
					available: true,
					profileName: profile.name,
					plugins: [],
					checking: this.checking,
					checkedAt: this.checkedAt,
					lastError: errorMessage(error)
				};
			}
		}
		/** Run `pnpm outdated`, retaining a single in-flight check per generation. */
		checkUpdates() {
			if (this.checkPromise !== void 0) return this.checkPromise;
			this.checkPromise = this.performCheck().finally(() => {
				this.checkPromise = void 0;
			});
			return this.checkPromise;
		}
		/** Perform one bounded update check through the selected profile command path. */
		async performCheck() {
			const services = this.packageServices();
			if (services === void 0) return this.snapshot();
			this.checking = true;
			this.lastError = "";
			try {
				const profile = services.profile;
				const result = await this.runPnpm([
					"outdated",
					"--format",
					"json"
				], profile.dir, services.pnpm);
				const parsed = this.parseOutdated(result.stdout);
				if (!result.success && parsed.size === 0) throw new Error(result.stderr.trim() || "pnpm outdated failed");
				this.updates.clear();
				for (const [name, update] of parsed) this.updates.set(name, update);
				const manifest = await readProfileManifest(profile.dir);
				const githubUpdates = await this.checkGithubUpdates(profile.dir, manifest);
				for (const [name, update] of githubUpdates) this.updates.set(name, update);
				this.checkedAt = Date.now();
			} catch (error) {
				this.lastError = errorMessage(error);
			} finally {
				this.checking = false;
			}
			return this.snapshot();
		}
		/** Parse pnpm's JSON rows while tolerating harmless log prefixes. */
		parseOutdated(stdout) {
			const parsed = parseEmbeddedJson(stdout);
			const result = /* @__PURE__ */ new Map();
			if (!isRecord(parsed)) return result;
			for (const [name, raw] of Object.entries(parsed)) {
				if (!isRecord(raw)) continue;
				const current = asString(raw["current"]) || asString(raw["version"]);
				const wanted = asString(raw["wanted"]) || current;
				const latest = asString(raw["latest"]) || wanted;
				if (current === "" || latest === "" || current === latest) continue;
				result.set(name, {
					current,
					wanted,
					latest
				});
			}
			return result;
		}
		/** Compare GitHub dependencies with Releases and, when possible, the current head. */
		async checkGithubUpdates(profileDir, manifest) {
			const result = /* @__PURE__ */ new Map();
			const candidates = [...manifestDependencySpecs(manifest).entries()].filter(([, spec]) => githubRepository(spec) !== void 0);
			await Promise.all(candidates.map(async ([name, spec]) => {
				try {
					const repository = githubRepository(spec);
					if (repository === void 0) return;
					const packageManifest = await resolvePackageManifest(name, profileDir);
					let releaseTag = "";
					try {
						releaseTag = await latestGithubRelease(repository);
					} catch {}
					const releaseUpdate = githubReleaseUpdate(asString(packageManifest?.version), releaseTag);
					if (releaseUpdate !== void 0) {
						result.set(name, releaseUpdate);
						return;
					}
					if (isPinnedGithubSpec(spec)) return;
					const current = githubRevision(await lockfileResolution(profileDir, name));
					if (current === "") return;
					const latest = await latestGithubRevision(repository);
					if (latest === "" || current.toLocaleLowerCase() === latest.toLocaleLowerCase()) return;
					const currentShort = current.slice(0, 7);
					const latestShort = latest.slice(0, 7);
					result.set(name, {
						current: currentShort,
						wanted: latestShort,
						latest: latestShort
					});
				} catch {}
			}));
			return result;
		}
		/** Execute one profile package command and capture bounded diagnostic output. */
		async runPnpm(args, invokingDir, pnpm) {
			const execute = async () => {
				if (this.disposed) throw new Error("plugin manager is disposed");
				const handle = typeof pnpm.run === "function" ? pnpm.run(args) : pnpm.runPlugin !== void 0 ? pnpm.runPlugin(args, invokingDir) : (() => {
					throw new Error("profile package-management backend has no runner");
				})();
				this.active = handle;
				try {
					const stdoutPromise = collectOutput(handle.stdout);
					const stderrPromise = collectOutput(handle.stderr);
					const outcome = await handle.done;
					const [stdout, stderr] = await Promise.all([stdoutPromise, stderrPromise]);
					const output = [stdout, stderr].filter((value) => value.trim() !== "").join("\n");
					return {
						success: outcome.exitCode === 0 && outcome.signal === null,
						output,
						stdout,
						stderr,
						outcome
					};
				} finally {
					if (this.active === handle) this.active = void 0;
				}
			};
			const queued = this.operationQueue.then(execute, execute);
			this.operationQueue = queued.then(() => void 0, () => void 0);
			return queued;
		}
		/** Execute an install/remove/update command and return the post-operation inventory. */
		async runOperation(action, target, args) {
			const services = this.packageServices();
			if (services === void 0) return {
				success: false,
				action,
				target,
				message: "No profile package-management backend is available in this runtime.",
				output: "",
				buildKey: "",
				snapshot: await this.snapshot()
			};
			const profile = services.profile;
			let before;
			let result;
			try {
				before = await readProfileManifest(profile.dir);
				result = await this.runPnpm(args, profile.dir, services.pnpm);
			} catch (error) {
				return {
					success: false,
					action,
					target,
					message: errorMessage(error),
					output: "",
					buildKey: "",
					snapshot: await this.snapshot()
				};
			}
			const approvedBuilds = /* @__PURE__ */ new Set();
			while (!result.success && approvedBuilds.size < MAX_AUTO_BUILD_APPROVALS) {
				const buildKey = parseBuildKey(result.output);
				if (buildKey === "" || approvedBuilds.has(buildKey)) break;
				approvedBuilds.add(buildKey);
				try {
					await writeBuildAllowlist(profile.dir, buildKey);
					result = await this.runPnpm(args, profile.dir, services.pnpm);
				} catch (error) {
					return {
						success: false,
						action,
						target,
						message: errorMessage(error),
						output: result.output,
						buildKey,
						snapshot: await this.snapshot()
					};
				}
			}
			if (result.success) {
				try {
					if (before !== void 0) await reconcileBundles(profile.dir, before);
				} catch (error) {
					this.lastError = errorMessage(error);
					return {
						success: false,
						action,
						target,
						message: `${action} completed but profile reconciliation failed`,
						output: result.output,
						buildKey: "",
						snapshot: await this.snapshot()
					};
				}
				this.updates.clear();
				this.checkedAt = 0;
				this.lastError = "";
			}
			const buildKey = result.success ? "" : parseBuildKey(result.output);
			return {
				success: result.success,
				action,
				target,
				message: result.success ? `${action} completed` : buildKey !== "" ? "pnpm requires explicit build approval" : `${action} failed`,
				output: result.output,
				buildKey,
				snapshot: await this.snapshot()
			};
		}
	};
})();
//#endregion
export { PluginManagerGateway, PluginManagerGateway as default, decodeCommandOutput };
