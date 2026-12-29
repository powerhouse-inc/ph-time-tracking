import { RelationalDbProcessor } from "@powerhousedao/shared/processors";
import type { OperationWithContext } from "document-model";
import type { Gatherer } from "./gatherer.js";
import { up } from "./migrations.js";
import type { DB } from "./schema.js";

/** Listens for the webhooks. There is one for each drive; all share one gatherer. */
export class Webhooks extends RelationalDbProcessor<DB> {
  gatherer: Gatherer | undefined;

  async onOperations(operations: OperationWithContext[]): Promise<void> {
    await this.gatherer?.onOperations(operations);
  }

  onDisconnect(): Promise<void> {
    return Promise.resolve();
  }

  /** The same for all drives, and not the name another package's tables have. */
  static override getNamespace(_driveId: string): string {
    return "TimeTrackingWebhooks";
  }

  override async initAndUpgrade(): Promise<void> {
    await up(this.relationalDb);
  }
}
