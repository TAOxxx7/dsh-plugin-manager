//#region lib/types/invariant.js
/** Package-owned invariant companion for the plugin-manager bundle. */
const PACKAGE_NAME = "dsh-plugin-manager-community";
/** Cordis companion plugin name. */
const name = "plugin-manager-bundle-invariant";
/** Service required before the companion can reserve package ownership. */
const inject = ["invariants"];
/** No runtime invariant: the child Host gateway owns all mutable state. */
const install = () => {};
/** Register this package's invariant companion. */
const apply = (ctx) => Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install));
//#endregion
export { apply, inject, name };
