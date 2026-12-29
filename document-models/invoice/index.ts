/**
 * The `powerhouse/invoice` model belongs to `@powerhousedao/invoice`. This
 * package only passes it on, so both register the same definition: a second,
 * older one under the same type and version would hide the owner's.
 */
export {
  Invoice,
  InvoiceV1,
  InvoiceV2,
  invoiceUpgradeManifest,
} from "@powerhousedao/invoice/document-models/invoice";
