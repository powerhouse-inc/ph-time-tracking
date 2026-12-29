/**
 * The Billing Statement document model. Each version is a named export, and
 * BillingStatement is the latest one. The names the latest version's generated
 * code exported come from ./v1/index.ts. Written by ph migrate.
 */
export {
  BillingStatement,
  billingStatementUpgradeManifest,
  BillingStatementV1,
} from "./family.js";

export * from "./v1/index.js";
