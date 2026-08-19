# 独立 DSH 插件管理器发布说明

当前目录就是独立、可发布的仓库根目录。根 `package.json` 已声明 `dsh.bundle.patch` 和浏览器端 `dsh.client`，`lib/` 中包含已经验证过的 Host/Client 构建产物。

## 发布前

1. 确认最终 npm 包名。默认名 `dsh-plugin-manager-community` 只是一个通用占位名；如需更换，执行：

   ```sh
   node scripts/rename-package.mjs @你的作用域/dsh-plugin-manager https://github.com/你的账号/dsh-plugin-manager
   ```

2. 检查 `package.json` 的仓库地址、版本号、作者、peer dependency 范围，以及 `cordis.patch.yml` 中的包名。
3. 验证发布产物：

   ```sh
   node scripts/verify-distribution.mjs
   npm pack --dry-run
   ```

   dry-run 必须包含 `lib/index.js`、`lib/client.js`、`lib/remote.js`、`lib/invariant.js`、类型声明、`cordis.patch.yml` 和双语 README，并且不能出现 `workspace:` 依赖范围。

## 发布到 npm

使用拥有目标包名/作用域权限的账号登录，然后在当前目录发布根包：

```sh
npm whoami
npm publish --access public
```

不要把整个 Harness monorepo 当成这个插件发布；用户安装的就是当前这个文件夹对应的根包。

## 发布 GitHub 市场入口

创建一个公开 GitHub 仓库，把当前目录作为仓库根目录推送，然后给仓库添加 `dsh-plugin` topic。topic 只负责市场发现；普通安装和更新仍然走 npm。

如果用户可能直接从 GitHub 安装，请发布类似 `v0.1.2` 的语义化 Releases。管理器会为 GitHub 依赖（包括固定 commit 的安装）检查最新语义化 Release；没有可用语义化 Release 的未固定源码才回退到仓库最新提交。非语义化 Release 名称无法安全地进行版本比较。

仓库根目录必须保留：

- `package.json`
- `cordis.patch.yml`
- `lib/index.js`
- `lib/client.js`
- `lib/remote.js`
- `README.md` 和 `README.zh.md`

## 发布后冒烟测试

建议使用临时 profile 或目标 Web profile：

```sh
npx -y @deepseek-ai/dsh plugin --profile web add <发布后的包名>@<版本>
npx -y @deepseek-ai/dsh web
```

打开 **设置 → 插件**，应当看到位于已安装清单上方的插件管理页。搜索 `dsh-better-sidebar` 或 `modlens` 时，如果对应仓库发布了 npm 包，市场结果应显示 npm 安装目标。

测试原生 Web 的“立即重启”时，当前进程会自我替换；触发重启的浏览器请求可能显示 `Failed to fetch`。只要新的 Web 进程已经恢复，这属于预期断连；新版 `lib/client.js` 会显示正在恢复连接。请确保发布的 `lib/index.js` 与 `lib/client.js` 来自同一个版本。

如果 pnpm 报告某个原生依赖需要构建（例如 `node-pty`），请先核对它报告的准确包名和构建键，只允许该构建键后再重试。GitHub 源码安装还可能执行插件本身的 `prepare`，因此普通用户应使用已发布的 npm tarball。

## 版本管理

每次发布都要递增根包版本。管理器会通过 pnpm registry 元数据检查 npm 安装包的更新。支持哪个 DSH 版本，就把 peer dependency 范围与对应 DSH 发布版本保持一致。
