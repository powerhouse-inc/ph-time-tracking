# Webhooks

An admin adds them under **Integrations**: a name, what it sends, an address, and which news. Up to 25 for a space.

| News            | When                                                |
| --------------- | --------------------------------------------------- |
| `TIMER_STARTED` | A timer starts.                                     |
| `TIMER_STOPPED` | A timer stops, or is discarded.                     |
| `ENTRY_ADDED`   | Time is added by hand.                              |
| `ENTRY_CHANGED` | An entry changes.                                   |
| `ENTRY_DELETED` | An entry is deleted.                                |
| `SETUP_CHANGED` | Projects, clients, the team or the settings change. |

**A message for a chat** works with the incoming webhooks of Power Chat, Slack and Discord. Power Chat shows it as a card. **Data for a program** is JSON:

```json
{
  "event": "TIMER_STOPPED",
  "delivery": "0c1f…",
  "at": "2026-12-29T15:09:12.000Z",
  "space": { "id": "…", "name": "Northwind Studio" },
  "actor": { "name": "Ben", "through": null },
  "person": { "name": "Ben", "isActor": true },
  "entry": {
    "id": "…",
    "description": "Fix the cart",
    "project": { "name": "Web shop", "color": "#e57cd8" },
    "client": "Aurora Foods",
    "start": "2026-12-29T14:00:00.000Z",
    "end": "2026-12-29T15:09:12.000Z",
    "seconds": 4152,
    "billable": true,
    "tags": ["design"]
  },
  "before": null,
  "isDiscarded": false,
  "timeZone": "Europe/Berlin"
}
```

With it come the headers `x-time-tracking-event` and `x-time-tracking-delivery`, and with a secret `x-hub-signature-256`: `sha256=` and the HMAC-SHA256 of the body.

- The news always names the person who did it, and `through` says when a bot did it for them. Wallet addresses, e-mail addresses and rates are never sent.
- Changes to one thing within 5 seconds are one message. There are at most 30 messages a minute; what is over that is counted in one line.
- An address that doesn't answer gets three more tries: after 20 seconds, 2 minutes and 10 minutes. A delivery can come twice; `delivery` stays the same.
- Addresses and secrets are kept encrypted, and nobody can read them again. Only their host is shown.
- A webhook stops when whoever set it up is no admin any more. Another admin takes it over by saving it.
