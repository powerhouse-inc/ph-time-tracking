import {
  useAttachments,
  useAttachmentUpload,
} from "@powerhousedao/reactor-browser";
import { useState } from "react";
import { contentApi } from "./api.js";

/**
 * Files kept with a content item. The bytes go to the server that keeps the
 * drive; the document holds only a reference to them.
 */
export function useItemFiles(itemId: string) {
  const { preprocess, upload } = useAttachmentUpload();
  const store = useAttachments();
  const [busy, setBusy] = useState(false);
  return {
    /** False in a Connect without a server to keep files on. */
    available: !!store,
    busy,
    add: async (files: readonly File[]) => {
      setBusy(true);
      try {
        for (const picked of files) {
          const file = picked.type
            ? picked
            : new File([picked], picked.name, {
                type: "application/octet-stream",
              });
          const prepared = await preprocess(file, { documentId: itemId });
          await contentApi.addAssetLink(itemId, {
            label: file.name,
            attachmentRef: prepared.ref,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          });
          await upload(prepared);
        }
      } finally {
        setBusy(false);
      }
    },
    save: (ref: AttachmentRef, fileName: string) =>
      store?.saveAttachment({ documentId: itemId, ref }, { fileName }),
  };
}

export type AttachmentRef = `attachment://v${number}:${string}`;

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
