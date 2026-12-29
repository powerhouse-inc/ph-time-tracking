import { TimetrackingWorkspace } from "document-models/timetracking-workspace";
import type { Action } from "document-model";
import { describe, expect, it } from "vitest";

const { actions, reducer, utils } = TimetrackingWorkspace;

/** The state after some actions, and the error of the last one. */
function after(...steps: Action[]) {
  const document = steps.reduce(
    (doc, step) => reducer(doc, step as Parameters<typeof reducer>[1]),
    utils.createDocument(),
  );
  return {
    ...document.state.global,
    error: document.operations.global?.at(-1)?.error,
  };
}

const ada = actions.addMember({
  id: "m1",
  name: "Ada",
  address: "0xABC",
  role: "ADMIN",
});
/** The space keeps an admin, so Ada may go. */
const cleo = actions.addMember({
  id: "m0",
  name: "Cleo",
  address: "0xC1E0",
  role: "ADMIN",
});
const client = actions.addClient({ id: "c1", name: "Aurora" });
const project = actions.addProject({
  id: "p1",
  name: "Website",
  clientId: "c1",
  color: "#3b82f6",
  billable: true,
  hourlyRate: 100,
  estimatedHours: 40,
});

describe("a workspace", () => {
  it("starts empty", () => {
    const document = utils.createDocument();
    expect(utils.isDocumentOfType(document)).toBe(true);
    expect(document.state.global).toEqual({
      name: "",
      currency: null,
      members: [],
      clients: [],
      projects: [],
    });
  });

  it("has a name and a currency", () => {
    expect(
      after(
        actions.setWorkspaceName({ name: "Studio" }),
        actions.setCurrency({ currency: "eur" }),
      ),
    ).toMatchObject({ name: "Studio", currency: "EUR" });
    expect(after(actions.setCurrency({ currency: "€" }))).toMatchObject({
      currency: null,
      error: expect.stringMatching(/three letters/),
    });
  });
});

describe("a member", () => {
  it("is added, changed and archived", () => {
    expect(after(ada).members).toEqual([
      {
        id: "m1",
        name: "Ada",
        address: "0xABC",
        did: null,
        avatarUrl: null,
        role: "ADMIN",
        status: "INVITED",
        weeklyHours: null,
      },
    ]);
    const changed = after(
      cleo,
      ada,
      actions.updateMember({
        id: "m1",
        name: "Ada L.",
        address: null,
        avatarUrl: "https://example.org/ada.png",
        status: "ACTIVE",
        weeklyHours: 32,
      }),
      actions.setMemberRole({ id: "m1", role: "MEMBER" }),
    );
    expect(changed.members[1]).toMatchObject({
      name: "Ada L.",
      address: null,
      avatarUrl: "https://example.org/ada.png",
      status: "ACTIVE",
      role: "MEMBER",
      weeklyHours: 32,
    });
    expect(
      after(cleo, ada, actions.archiveMember({ id: "m1" })).members[1]?.status,
    ).toBe("ARCHIVED");
  });

  it("has an address nobody else has, however it is written", () => {
    const ben = { id: "m2", name: "Ben", role: "MEMBER" } as const;
    expect(
      after(ada, actions.addMember({ ...ben, address: "0xabc" })),
    ).toMatchObject({
      members: [{ id: "m1" }],
      error: expect.stringMatching(/already exists/),
    });
    expect(
      after(
        ada,
        actions.addMember(ben),
        actions.updateMember({ id: "m2", address: "0xaBc" }),
      ).error,
    ).toMatch(/already exists/);
    expect(
      after(ada, actions.updateMember({ id: "m1", address: "0xabc" })).error,
    ).toBeUndefined();
  });

  it.each([
    actions.updateMember({ id: "no" }),
    actions.setMemberRole({ id: "no", role: "MEMBER" }),
    actions.archiveMember({ id: "no" }),
  ])("has to exist for $type", (action) => {
    expect(after(action).error).toMatch(/not found/);
  });
});

describe("a client", () => {
  it("is added, changed, archived and restored", () => {
    expect(after(client).clients).toEqual([
      { id: "c1", name: "Aurora", status: "ACTIVE" },
    ]);
    const archived = [
      client,
      actions.updateClient({ id: "c1", name: "Aurora Ltd" }),
      actions.archiveClient({ id: "c1" }),
    ];
    expect(after(...archived).clients).toEqual([
      { id: "c1", name: "Aurora Ltd", status: "ARCHIVED" },
    ]);
    expect(
      after(...archived, actions.updateClient({ id: "c1", status: "ACTIVE" }))
        .clients[0]?.status,
    ).toBe("ACTIVE");
  });

  it("has an id of its own, and has to exist to be changed", () => {
    expect(after(client, client).error).toMatch(/already exists/);
    expect(after(actions.updateClient({ id: "no" })).error).toMatch(
      /not found/,
    );
    expect(after(actions.archiveClient({ id: "no" })).error).toMatch(
      /not found/,
    );
  });
});

describe("a project", () => {
  it("is added, changed and archived", () => {
    expect(after(client, project).projects).toEqual([
      {
        id: "p1",
        name: "Website",
        clientId: "c1",
        color: "#3b82f6",
        billable: true,
        hourlyRate: 100,
        estimatedHours: 40,
        status: "ACTIVE",
      },
    ]);
    expect(
      after(
        client,
        project,
        actions.updateProject({
          id: "p1",
          name: "Shop",
          color: "#ef4444",
          billable: false,
        }),
        actions.archiveProject({ id: "p1" }),
      ).projects[0],
    ).toMatchObject({
      name: "Shop",
      clientId: "c1",
      color: "#ef4444",
      billable: false,
      hourlyRate: 100,
      estimatedHours: 40,
      status: "ARCHIVED",
    });
  });

  it("loses a client, rate or estimate that is given as null", () => {
    expect(
      after(
        client,
        project,
        actions.updateProject({
          id: "p1",
          clientId: null,
          hourlyRate: null,
          estimatedHours: null,
          status: "ACTIVE",
        }),
      ).projects[0],
    ).toMatchObject({ clientId: null, hourlyRate: null, estimatedHours: null });
  });

  it("needs a client that exists", () => {
    expect(after(project)).toMatchObject({
      projects: [],
      error: expect.stringMatching(/Client not found/),
    });
    expect(
      after(
        client,
        project,
        actions.updateProject({ id: "p1", clientId: "no" }),
      ).error,
    ).toMatch(/Client not found/);
  });

  it("has an id of its own, and has to exist to be changed", () => {
    expect(after(client, project, project).error).toMatch(/already exists/);
    expect(after(actions.updateProject({ id: "no" })).error).toMatch(
      /not found/,
    );
    expect(after(actions.archiveProject({ id: "no" })).error).toMatch(
      /not found/,
    );
  });
});

describe("the last admin", () => {
  const bob = actions.addMember({
    id: "m2",
    name: "Bob",
    address: "0xDEF",
    role: "MEMBER",
  });

  it("stays, whatever the way out", () => {
    for (const change of [
      actions.setMemberRole({ id: "m1", role: "MEMBER" }),
      actions.archiveMember({ id: "m1" }),
      actions.updateMember({ id: "m1", status: "ARCHIVED" }),
      actions.updateMember({ id: "m1", address: null }),
      actions.updateMember({ id: "m1", address: "0x123" }),
    ]) {
      const { members, error } = after(ada, bob, change);
      expect(error).toMatch(/needs an admin/);
      expect(members[0]).toMatchObject({ role: "ADMIN", address: "0xABC" });
      expect(members[0]!.status).not.toBe("ARCHIVED");
    }
  });

  it("can change their name, and go once there is another", () => {
    expect(
      after(ada, bob, actions.updateMember({ id: "m1", name: "Ada L." })).error,
    ).toBeUndefined();
    expect(
      after(
        ada,
        bob,
        actions.setMemberRole({ id: "m2", role: "ADMIN" }),
        actions.archiveMember({ id: "m1" }),
      ),
    ).toMatchObject({ members: [{ status: "ARCHIVED" }, { role: "ADMIN" }] });
  });
});
