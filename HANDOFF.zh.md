# 交给发布 AI 的说明

当前目录是完整的独立 DSH 插件仓库，当前目录就是 npm 包根目录。

## 目标

把当前目录发布为公开 npm DSH 组合包，并把同一目录发布为带有 `dsh-plugin` topic 的公开 GitHub 仓库。

## 不要做的事

- 不要把 GitHub tarball 作为普通用户的安装渠道。
- 不要把 `package.json` 移到其他目录。
- 不要删除 `cordis.patch.yml`、`lib/client.js` 或 `dsh.client` manifest 配置。
- 不要把上级 `deepseek-harness` monorepo 当作这个插件发布。

## 发布清单

1. 确定最终 npm 包名和 GitHub 仓库地址。
2. 如果不使用默认包名，执行 `node scripts/rename-package.mjs <包名> <仓库地址>`。
3. 根据目标 DSH 版本检查 peer dependency 范围。
4. 执行 `node scripts/verify-distribution.mjs`。
5. 执行 `npm pack --dry-run`，检查 tarball 文件清单。
6. 执行 `npm publish --access public`。
7. 把当前目录推送到 GitHub，并添加 `dsh-plugin` topic。
8. 在临时 Web profile 中安装已发布版本，并执行 `dsh --dump-config` 或 `dsh web`。
9. 确认 **设置 → 插件 → 插件管理** 能加载，且市场结果优先使用 npm 包。

`lib/` 中的产物已经预构建，是本次交接的发布事实来源。发布时不要强制回到 Harness monorepo 重建，除非你明确要制作新的构建版本。
