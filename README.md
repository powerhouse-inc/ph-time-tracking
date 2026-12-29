# Operations

Time tracking and the back office around it, as one app for Powerhouse Connect. A drive that opens with it is a team's shared space.

| Part  | What it does                                                                                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Time  | A live timer, a calendar to draw and drag entries in, reports per project and person, and what billable hours are worth against what was invoiced.              |
| Work  | Scopes of work with budgeted against logged hours, a sales pipeline, a content board, and surveys that anyone can answer through a link.                        |
| Money | Invoices, billing statements in money and POWT, both filled from logged hours, and the finance documents: accounts, transactions, expense and snapshot reports. |
| Space | Members and their roles, clients, and projects with hourly rates.                                                                                               |

Invoices are `powerhouse/invoice` of `@powerhousedao/invoice`, and scopes of work are `powerhouse/scopeofwork` of `@powerhousedao/knowledge-note`, so other packages on the same server read them too.

## Who may do what

The drive's own permissions decide who reads and changes it. A role in the space (admin, manager, billing, member) only decides which pages a person sees.

## On the server

- `GET /api/ph-operations/s/<survey>~<token>` shows an open survey and takes answers, without an account. A replaced link stops working at once.
- The `tt_*` queries give a drive's hours to other tools, to whoever may read that drive.
- `ALCHEMY_API_KEY`, optional: lets the finance editors read a wallet's transfers.

## Working on it

```bash
bun install
bun run vetra      # Connect and a Switchboard with this package
bun run tsc
bun run test
bun run build
```
