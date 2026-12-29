import { createHmac } from "node:crypto";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  BEN,
  createBench,
  OLIVE,
  type Bench,
} from "../../subgraphs/time-tracking/testing.js";
import { webhooksFactoryBuilder } from "./factory.js";

interface Got {
  headers: IncomingHttpHeaders;
  text: string;
  body: any;
}

let bench: Bench;
let receiver: Server;
let address: string;
let got: Got[] = [];
let answer = 200;

beforeAll(async () => {
  receiver = createServer((request, response) => {
    let text = "";
    request.on("data", (part: Buffer) => (text += part.toString()));
    request.on("end", () => {
      got.push({ headers: request.headers, text, body: JSON.parse(text) });
      response.writeHead(answer).end("ok");
    });
  });
  await new Promise<void>((resolve) =>
    receiver.listen(0, "127.0.0.1", resolve),
  );
  const { port } = receiver.address() as AddressInfo;
  address = `http://localhost:${port}/hook`;
  vi.stubEnv("TIME_TRACKING_WEBHOOK_HOSTS", `localhost:${port}`);
  vi.stubEnv("PH_WORKFLOWS_SECRETS_MASTER_KEY", "ab".repeat(32));
  bench = await createBench();
  const factory = await webhooksFactoryBuilder(bench.processorModule);
  await bench.processorManager.registerFactory("time", (header) =>
    factory(header, "switchboard"),
  );
});
afterAll(async () => {
  vi.unstubAllEnvs();
  receiver.close();
  await bench.stop();
});

let driveId: string;
beforeEach(async () => {
  got = [];
  answer = 200;
  bench.guests.add(OLIVE);
  ({ driveId } = await bench.space());
  // What was set up is read, or it would count as news.
  await new Promise((resolve) => setTimeout(resolve, 500));
});

const call = <T = any>(name: string, args: object = {}, caller = OLIVE) =>
  bench.run<T>(name, { driveId, ...args }, caller);
const addWebhook = (more: object = {}) =>
  call("tt_addWebhook", {
    input: { name: "Office", address, form: "JSON", ...more },
  });
const arrived = (count = 1) =>
  vi.waitFor(() => expect(got).toHaveLength(count), {
    timeout: 20_000,
    interval: 100,
  });

describe("webhooks", () => {
  it("tells who did what, signed, and once for changes that belong together", async () => {
    const secret = "a long secret";
    await addWebhook({ secret, appUrl: "https://work.example/time" });
    const { entryLocalId } = await call(
      "tt_startTimer",
      { description: "Homepage" },
      BEN,
    );
    await call("tt_stopTimer", {
      askedBy: BEN,
      ownerAddress: BEN,
      through: "the bot Powpow",
    });
    await arrived();
    const [{ headers, text, body }] = got as [Got];
    expect(headers["x-hub-signature-256"]).toBe(
      `sha256=${createHmac("sha256", secret).update(text).digest("hex")}`,
    );
    expect(headers["x-time-tracking-event"]).toBeTruthy();
    expect(text).toContain("Homepage");
    expect(text).toContain("Ben Hill");
    expect(text).toContain("the bot Powpow");
    expect(text).toContain(entryLocalId);
    expect(body).toBeTypeOf("object");
    const { webhooks } = await call("tt_webhooks");
    expect(webhooks).toMatchObject([{ lastResult: "SENT", hasSecret: true }]);
    expect(JSON.stringify(webhooks)).not.toContain("/hook");
    expect(
      await call("tt_webhookDeliveries", { id: webhooks[0].id }),
    ).toMatchObject([{ result: "SENT", status: 200, tries: 1 }]);
  }, 30_000);

  it("tells apart what two people do to one entry at once", async () => {
    await addWebhook();
    const { entryLocalId } = await call(
      "tt_addEntry",
      { start: "2026-12-28T09:00:00.000Z", end: "2026-12-28T10:00:00.000Z" },
      BEN,
    );
    await arrived();
    await call("tt_updateEntry", { entryLocalId, description: "Mine" }, BEN);
    await call("tt_updateEntry", {
      entryLocalId,
      ownerAddress: BEN,
      billable: true,
    });
    await arrived(3);
    const told = got.slice(1).map(({ text }) => text);
    expect(told.some((text) => text.includes("Olive Stone"))).toBe(true);
    expect(told.some((text) => !text.includes("Olive Stone"))).toBe(true);
  }, 30_000);

  it("tells only what was picked, and nothing while it is paused", async () => {
    const { id } = await addWebhook({ events: ["ENTRY_DELETED"] });
    const span = {
      start: "2026-12-28T09:00:00.000Z",
      end: "2026-12-28T10:00:00.000Z",
    };
    const { entryLocalId } = await call("tt_addEntry", span, BEN);
    await new Promise((resolve) => setTimeout(resolve, 7_000));
    expect(got).toEqual([]);
    await call("tt_deleteEntry", { entryLocalId }, BEN);
    await arrived();
    await call("tt_pauseWebhook", { id, paused: true });
    const other = await call("tt_addEntry", span, BEN);
    await call("tt_deleteEntry", { entryLocalId: other.entryLocalId }, BEN);
    await new Promise((resolve) => setTimeout(resolve, 7_000));
    expect(got).toHaveLength(1);
  }, 40_000);

  it("sends a test, and tells what the other side answered", async () => {
    const { id } = await addWebhook({ form: "CHAT" });
    expect(await call("tt_testWebhook", { id })).toMatchObject({
      result: "SENT",
    });
    expect(got[0]!.body.text).toContain("Olive Stone");
    answer = 500;
    expect(await call("tt_testWebhook", { id })).toMatchObject({
      result: "FAILED",
      status: 500,
    });
  });

  it("stops when its maker is no admin any more, or lost the drive", async () => {
    await addWebhook();
    bench.guests.delete(OLIVE);
    await call("tt_startTimer", {}, BEN);
    await new Promise((resolve) => setTimeout(resolve, 7_000));
    expect(got).toEqual([]);
    bench.guests.add(OLIVE);
  }, 20_000);

  it("is only for admins, and takes no private address", async () => {
    await expect(call("tt_webhooks", {}, BEN)).rejects.toThrow("Only an admin");
    await expect(
      addWebhook({ address: "https://127.0.0.1/hook" }),
    ).rejects.toThrow("open to the internet");
    await expect(addWebhook({ address: "http://example.com" })).rejects.toThrow(
      "begin with https://",
    );
    await expect(addWebhook({ name: " " })).rejects.toThrow("A name has");
    await expect(addWebhook({ events: [] })).rejects.toThrow(
      "Pick at least one",
    );
    const { id } = await addWebhook();
    expect(
      await call("tt_changeWebhook", { id, input: { name: "New" } }),
    ).toMatchObject({ name: "New", form: "JSON" });
    await call("tt_removeWebhook", { id });
    expect((await call("tt_webhooks")).webhooks).toEqual([]);
    await expect(call("tt_testWebhook", { id })).rejects.toThrow("was removed");
  });
});
