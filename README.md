# Time Tracking

Time tracking for a team, as an app for Powerhouse Connect. A drive that opens with it is a team's shared space.

| Page         | What it does                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Timer        | Start and stop a timer from any page, with a project, tags and billable. Entries are listed by day; one click continues an earlier one.                                                     |
| Calendar     | The same time as a day, a week or a month. Click or drag to add, drag to move, pull an edge to change how long it was.                                                                      |
| Timesheet    | A week as a grid: type hours per project and day.                                                                                                                                           |
| Dashboard    | For who runs the team: who works right now and on what, everybody's hours beside what was planned, and each person's projects. An admin can stop a forgotten timer and add or correct time. |
| Reports      | Time by project, client, person or description for any period, with filters, charts, rounding and what billable time is worth. As a PDF for people, or a CSV file for a spreadsheet.        |
| Manage       | Projects with a colour, client, hourly rate and estimate; clients; tags; the team and its roles; the currency.                                                                              |
| Integrations | Webhooks, and how a bot in Power Chat gets in.                                                                                                                                              |

On a phone the app has the whole screen. Connect's bar of apps comes back under the menu (**More**).

## Who may do what

The drive's own permissions decide who can open the space and who can change it. A role in the space decides the rest:

| Role             | May                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------- |
| Member           | See and change their own time, and see the projects.                                   |
| Manager, billing | See everybody's time and what it is worth, and set up projects and clients.            |
| Admin            | All of that, change everybody's time, and run the team, the settings and the webhooks. |

The app, the API below, the webhooks and the bots hold to the roles. The documents themselves don't: whoever may read the drive could read every timesheet in it with other tools.

## Time for other tools

The Switchboard answers `tt_timeEntries`, `tt_summaryByDay`, `tt_summaryByProject`, `tt_summaryByClient`, `tt_teamReport`, `tt_workspaceMembers`, `tt_workspaceProjects` and `tt_workspaceClients` for a drive. Members get their own time, and who runs the team everybody's. Days are in UTC there; the app shows them in the person's own time zone.

`tt_startTimer`, `tt_stopTimer`, `tt_addEntry`, `tt_updateEntry` and `tt_deleteEntry` change time: one's own, or for an admin everybody's.

- **Webhooks** tell another program or a chat what happens: [docs/webhooks.md](docs/webhooks.md).
- **Bots** in Power Chat tell about time and propose changes to it: [docs/bots.md](docs/bots.md).

On the Switchboard:

| Variable                          | What for                                                                                                                                                             |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PH_WORKFLOWS_SECRETS_MASTER_KEY` | Encrypts the addresses and secrets of webhooks, which can't be added without it. Power Chat and Issueyard use the same one.                                          |
| `TIME_TRACKING_WEBHOOK_HOSTS`     | Places in your own network that webhooks may reach, with their port, such as `localhost:3773`, and commas between them. Without it only public https addresses work. |

## Working on it

```bash
bun install
bun run vetra      # Connect and a Switchboard with this package
bun run tsc
bun run test
bun run build
```
