/**
 * The `powerhouse/scopeofwork` model belongs to `@powerhousedao/knowledge-note`.
 * This package only passes it on, so both register the same definition: a
 * second, older one under the same type and version would hide the owner's.
 */
export {
  ScopeOfWork,
  ScopeOfWorkV1,
  scopeOfWorkUpgradeManifest,
} from "@powerhousedao/knowledge-note/document-models/scope-of-work";
