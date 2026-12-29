# Time Tracking

Time tracking for a team, as an app for Powerhouse Connect. A drive that opens with it is a team's shared space.

| Page      | What it does                                                                                                                                        |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Timer     | Start and stop a timer from any page, with a project, tags and billable. Entries are listed by day; one click continues an earlier one.             |
| Calendar  | The same time as a day, a week or a month. Click or drag to add, drag to move, pull an edge to change how long it was.                              |
| Timesheet | A week as a grid: type hours per project and day.                                                                                                   |
| Reports   | Time by project, client, person or description for any period, with filters, charts, what billable time is worth, and a CSV file for a spreadsheet. |
| Manage    | Projects with a colour, client, hourly rate and estimate; clients; the team and its roles; the currency.                                            |

## Who may do what

The drive's own permissions decide who can open the space and who can change it. Whoever may read the drive can read all of its time. A role in the space only decides what the app shows:

| Role                    | Sees                                                      |
| ----------------------- | --------------------------------------------------------- |
| Admin, manager, billing | Everybody's time and what it is worth; sets up the space. |
| Member                  | Their own time, and the projects.                         |

Nobody can change another person's time in the app.

## Time for other tools

The Switchboard answers `tt_timeEntries`, `tt_summaryByDay`, `tt_summaryByProject`, `tt_summaryByClient`, `tt_teamReport`, `tt_workspaceMembers`, `tt_workspaceProjects` and `tt_workspaceClients` for a drive, to whoever may read that drive. Days are in UTC there; the app shows them in the person's own time zone.

## Working on it

```bash
bun install
bun run vetra      # Connect and a Switchboard with this package
bun run tsc
bun run test
bun run build
```
