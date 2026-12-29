# Bots

A bot in Power Chat can tell about time and propose changes to it. The admin of the bot opens its settings, goes to **Connected apps** and picks the space; each kind of change is switched on there.

What people can ask: "how long did we work on the web shop this week?", "what did I do yesterday?", "start a timer for the review", "add two hours for the call this morning".

| Tool                                  | What it does                                         |
| ------------------------------------- | ---------------------------------------------------- |
| `time_overview`                       | The team, the projects, and who tracks now.          |
| `time_report`                         | Adds up time by project, client, person, day or tag. |
| `time_entries`                        | Lists single entries.                                |
| `time_start_timer`, `time_stop_timer` | Propose to start or stop a timer.                    |
| `time_add_entry`, `time_change_entry` | Propose to add time or change an entry.              |
| `time_delete_entry`                   | Proposes to delete an entry.                         |

## Whose rights it has

**Those of whoever asks, and never more than its owner's.** An admin who asks their own bot hears about everybody and can correct everybody's time. An employee who asks the same bot hears only about their own, and can only change that. Somebody who may only look at the space changes nothing.

- In a channel an answer is read by everybody there. So the bot only tells what all of them may see, and, for a question about their own time, what whoever asks may see. For the time of the whole team ask in a chat of its own.
- A change is always a card first. Whoever asked needs the right to it already, and it happens when somebody says yes who has that right, too.
- The time says who did it: the app's webhooks name the person who asked, and the bot.

"Me" and "my" need a Power Chat that says who asks (`ctx.asker`). Before that the bot goes by the name it knows from the chat, and tells somebody's own time only where all who read may see it.

## How it is made

`subgraphs/time-tracking/bots/` leaves an offer in the shared registry `Symbol.for("powerhouse.assistants")`, which Power Chat reads. Neither package imports the other. The bot reads and changes through the `time-tracking` subgraph in the name of its owner; the subgraph holds each change to the rights of whoever asked (`askedBy`).
