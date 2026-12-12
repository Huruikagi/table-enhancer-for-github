import { type ComponentChildren, render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { type MessageKey, translate } from "./i18n";
import { MAX_FREEZE_COUNT } from "./table/constants";
import { readGlobalFreezeDefault, saveGlobalFreezeDefault } from "./table/freeze-rule-storage";
import {
  type HoverMode,
  hoverModes,
  parseHoverMode,
  readHoverMode,
  saveHoverMode,
} from "./table/hover-settings";

const hoverLabels: Record<HoverMode, MessageKey> = {
  both: "hoverBoth",
  row: "hoverRow",
  column: "hoverColumn",
  off: "hoverOff",
};

type SettingsFormProps<T> = {
  title: MessageKey;
  load: () => Promise<T>;
  save: (value: T) => Promise<void>;
  fields: (value: T | null, update: (value: T) => void) => ComponentChildren;
};

function SettingsForm<T>({ title, load, save, fields }: SettingsFormProps<T>) {
  const [value, setValue] = useState<T | null>(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    async function loadSettings() {
      try {
        setValue(await load());
      } catch {
        setStatus(translate("settingsLoadFailed"));
      }
    }
    void loadSettings();
  }, [load]);
  return (
    <form
      aria-labelledby={title}
      onSubmit={async (event) => {
        event.preventDefault();
        if (value === null || saving) return;
        setSaving(true);
        setStatus("");
        try {
          await save(value);
          setStatus(translate("saved"));
        } catch {
          setStatus(translate("failed"));
        } finally {
          setSaving(false);
        }
      }}
    >
      <h2 id={title}>{translate(title)}</h2>
      <fieldset disabled={value === null || saving} aria-labelledby={title}>
        {fields(value, (next) => {
          setValue(next);
          setStatus("");
        })}
        <button type="submit">{translate(saving ? "saving" : "saveSettings")}</button>
      </fieldset>
      <span role="status">{status}</span>
    </form>
  );
}

function Settings() {
  useEffect(() => {
    document.documentElement.lang = chrome.i18n.getUILanguage();
    document.title = translate("tableSettings");
  }, []);
  return (
    <>
      <h1>{translate("tableSettings")}</h1>
      <SettingsForm
        title="globalFreezeSettings"
        load={readGlobalFreezeDefault}
        save={saveGlobalFreezeDefault}
        fields={(values, update) => (
          <>
            <p>{translate("globalFreezeDescription")}</p>
            {(["rows", "columns"] as const).map((kind) => (
              <label key={kind}>
                {translate(kind === "rows" ? "frozenRows" : "frozenColumns")}
                <input
                  type="number"
                  min="0"
                  max={MAX_FREEZE_COUNT}
                  step="1"
                  required
                  value={values?.[kind] ?? 0}
                  onInput={(event) => {
                    if (values) update({ ...values, [kind]: event.currentTarget.valueAsNumber });
                  }}
                />
              </label>
            ))}
          </>
        )}
      />
      <SettingsForm
        title="hoverSettings"
        load={readHoverMode}
        save={saveHoverMode}
        fields={(mode, update) => (
          <label>
            {translate("hoverTarget")}
            <select
              value={mode ?? "both"}
              onChange={(event) => update(parseHoverMode(event.currentTarget.value))}
            >
              {hoverModes.map((item) => (
                <option key={item} value={item}>
                  {translate(hoverLabels[item])}
                </option>
              ))}
            </select>
          </label>
        )}
      />
    </>
  );
}

const root = document.getElementById("settings");
if (root) render(<Settings />, root);
