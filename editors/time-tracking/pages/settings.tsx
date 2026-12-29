import { InlineText, PageHeader } from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { useWorkspace } from "../lib/space.js";
import { Link } from "../nav.js";

const NAMES = new Intl.DisplayNames(["en"], { type: "currency" });
const CURRENCIES = Intl.supportedValuesOf("currency");

export default function SettingsPage() {
  const { id, name, currency } = useWorkspace();
  return (
    <>
      <PageHeader title="Settings" />
      <div className="tt-card flex max-w-xl flex-col gap-5 p-5">
        <div className="tt-field">
          Name of the team or company
          <InlineText
            className="border-tt-edge! px-3!"
            label="Name of the team or company"
            value={name}
            required
            onSave={(value) => workspaceApi.rename(id, value)}
          />
        </div>
        <label className="tt-field">
          Currency of the hourly rates
          <select
            className="tt-input"
            value={currency}
            onChange={(e) => void workspaceApi.setCurrency(id, e.target.value)}
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code} · {NAMES.of(code)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="tt-card mt-4 flex max-w-xl flex-wrap items-center justify-between gap-3 p-5">
        <h2 className="font-semibold">Bring your time over from Toggl</h2>
        <Link href="/import" className="tt-btn-ghost">
          Import from Toggl
        </Link>
      </div>
    </>
  );
}
