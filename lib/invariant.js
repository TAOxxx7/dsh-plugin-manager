//#region lib/types/invariant.js
/** Package-owned invariant companion. @module dsh-plugin-manager-community/invariant */
const PACKAGE_NAME = "dsh-plugin-manager-community";
/** Cordis companion plugin name. */
const name = "host-plugin-manager-invariant";
/** Service required before the companion can reserve package ownership. */
const inject = ["invariants"];
/** No runtime invariant: package metadata and pnpm state are authoritative. */
const install = () => {};
/** Register this package's invariant companion. */
const apply = (ctx) => Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install));
//#endregion
export { apply, inject, name };
