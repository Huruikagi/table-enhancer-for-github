import { type ComponentChildren, render } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import {
  type DisplaySettings,
  metadataModes,
  readDisplay,
  saveDisplay,
  tableModes,
} from "./display-settings";
import { type MessageKey, translate } from "./i18n";
import { MAX_FREEZE_COUNT } from "./table/constants";
import {
  type HeadingRule,
  listHeadingRules,
  observeHeadingRules,
  readGlobalFreezeDefault,
  removeHeadingFreezeRule,
  saveGlobalFreezeDefault,
  saveHeadingFreezeRule,
} from "./table/freeze-rule-storage";
import {
  type HoverMode,
  hoverModes,
  parseHoverMode,
  readHoverMode,
  saveHoverMode,
} from "./table/hover-settings";
import type { FreezeOptions } from "./table/state";
import { useTransientStatus } from "./table/ui/use-transient-status";

const feedbackDuration = 3000;

const hoverLabels: Record<HoverMode, MessageKey> = {
  both: "hoverBoth",
  row: "hoverRow",
  column: "hoverColumn",
  off: "hoverOff",
};
const tableLabels: Record<DisplaySettings["table"], MessageKey> = {
  normal: "normalLayout",
  wrap: "wrap",
  fit: "fitLayout",
};
const metadataLabels: Record<DisplaySettings["metadata"], MessageKey> = {
  expanded: "metadataExpanded",
  collapsed: "metadataCollapsed",
  native: "metadataNative",
};

type SettingsFormProps<T> = {
  title: MessageKey;
  description: MessageKey;
  load: () => Promise<T>;
  save: (value: T) => Promise<void>;
  fields: (value: T, update: (value: T) => void) => ComponentChildren;
};

function SettingsForm<T>({ title, description, load, save, fields }: SettingsFormProps<T>) {
  const [value, setValue] = useState<T | null>(null);
  const [status, setStatus] = useTransientStatus("");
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
      inert={saving}
      class="panel"
      aria-labelledby={title}
      onSubmit={async (event) => {
        event.preventDefault();
        if (value === null || saving) return;
        setSaving(true);
        setStatus("");
        try {
          await save(value);
          setStatus(translate("saved"), feedbackDuration);
        } catch {
          setStatus(translate("failed"));
        } finally {
          setSaving(false);
        }
      }}
    >
      <h2 id={title}>{translate(title)}</h2>
      <p>{translate(description)}</p>
      {value !== null &&
        fields(value, (next) => {
          setValue(next);
          setStatus("");
        })}
      <div class="actions">
        <span role="status">{status}</span>
        <button type="submit" disabled={value === null || saving}>
          {translate(saving ? "saving" : "saveSettings")}
        </button>
      </div>
    </form>
  );
}

function LayoutSample({ mode }: { mode: DisplaySettings["table"] }) {
  const fit = mode === "fit";
  const wrap = mode !== "normal";
  const divider = fit ? 40 : 54;
  return (
    <svg class="layout-sample" viewBox="0 0 144 60" aria-hidden="true">
      <rect x="1" y="1" width="142" height="58" rx="5" fill="var(--surface)" />
      <path d="M1 15V6Q1 1 6 1H138Q143 1 143 6V15Z" fill="currentColor" opacity=".18" />
      <g stroke="currentColor" fill="none" opacity=".65">
        <rect x="1" y="1" width="142" height="58" rx="5" />
        <path d={`M1 15H143M1 ${wrap ? 41 : 37}H143M${divider} 1V59`} />
      </g>
      <g stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d={`M10 8h15M${divider + 10} 8h27`} />
        <path opacity=".5" d={`M10 26h18M10 49h12M${divider + 10} 49h38`} />
        <path
          d={wrap ? `M${divider + 10} 24H132M${divider + 10} 32h${fit ? 19 : 47}` : "M64 26H143"}
        />
      </g>
    </svg>
  );
}

function DisplayForm() {
  return (
    <SettingsForm
      title="initialDisplay"
      description="displayHelp"
      load={readDisplay}
      save={saveDisplay}
      fields={(value, update) => (
        <>
          <fieldset>
            <legend>{translate("tableLayout")}</legend>
            <div class="layouts">
              {tableModes.map((mode) => (
                <label class="layout" key={mode}>
                  <LayoutSample mode={mode} />
                  <span>
                    <input
                      type="radio"
                      name="layout"
                      value={mode}
                      checked={mode === value.table}
                      onChange={() => update({ ...value, table: mode })}
                    />
                    {translate(tableLabels[mode])}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label class="metadata">
            {translate("metadata")}
            <select
              value={value.metadata}
              onChange={(event) => {
                const metadata = metadataModes.find((mode) => mode === event.currentTarget.value);
                if (metadata) update({ ...value, metadata });
              }}
            >
              {metadataModes.map((mode) => (
                <option key={mode} value={mode}>
                  {translate(metadataLabels[mode])}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    />
  );
}

function GridSample({ hover, freeze }: { hover?: HoverMode; freeze?: FreezeOptions }) {
  const size = MAX_FREEZE_COUNT + 1;
  return (
    <svg class="grid-sample" viewBox={`0 0 ${size * 16} ${size * 10}`} aria-hidden="true">
      {Array.from({ length: size * size }, (_, i) => {
        const row = Math.floor(i / size);
        const col = i % size;
        const active = freeze
          ? row < freeze.rows || col < freeze.columns
          : (row === 2 && (hover === "row" || hover === "both")) ||
            (col === 3 && (hover === "column" || hover === "both"));
        return (
          <rect
            key={i}
            x={col * 16}
            y={row * 10}
            width="14"
            height="8"
            rx="1.5"
            fill={active ? "var(--accent)" : "var(--grid)"}
            opacity={active && hover && !(row === 2 && col === 3) ? 0.48 : 1}
          />
        );
      })}
    </svg>
  );
}

function FreezeInputs({
  values,
  update,
}: {
  values: FreezeOptions;
  update: (next: FreezeOptions) => void;
}) {
  return (
    <div class="counts">
      {(["rows", "columns"] as const).map((kind) => (
        <label key={kind}>
          {translate(kind === "rows" ? "frozenRows" : "frozenColumns")}
          <input
            type="number"
            min="0"
            max={MAX_FREEZE_COUNT}
            step="1"
            required
            value={Number.isNaN(values[kind]) ? "" : values[kind]}
            onInput={(event) => update({ ...values, [kind]: event.currentTarget.valueAsNumber })}
          />
        </label>
      ))}
    </div>
  );
}

function RuleForm({ rule, onDeleted }: { rule: HeadingRule; onDeleted: () => void }) {
  const { repository, heading, values } = rule;
  const id = useId();
  const [draft, setDraft] = useState<FreezeOptions | null>(null);
  const [status, setStatus] = useTransientStatus("");
  const [busy, setBusy] = useState(false);
  async function apply(remove: boolean) {
    if (busy) return;
    if (remove && !window.confirm([translate("confirmDelete"), repository, heading].join("\n")))
      return;
    setBusy(true);
    setStatus("");
    try {
      if (remove) {
        await removeHeadingFreezeRule(repository, heading);
        onDeleted();
      } else if (draft) {
        await saveHeadingFreezeRule(repository, heading, draft);
        setDraft(null);
        setStatus(translate("saved"), feedbackDuration);
      }
    } catch {
      setStatus(translate("failed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      class="rule"
      inert={busy}
      aria-labelledby={id}
      onSubmit={(event) => {
        event.preventDefault();
        void apply(false);
      }}
    >
      <div id={id}>
        <span class="repository">{repository}</span>
        <strong>{heading}</strong>
        <span role="status">{status}</span>
      </div>
      <FreezeInputs
        values={draft ?? values}
        update={(next) => {
          setDraft(next);
          setStatus("");
        }}
      />
      <div class="rule-actions">
        <button type="submit" disabled={busy || !draft}>
          {translate("saveDefault")}
        </button>
        <button type="button" class="delete" disabled={busy} onClick={() => void apply(true)}>
          {translate("deleteRule")}
        </button>
      </div>
    </form>
  );
}

function HeadingDefaults() {
  const [rules, setRules] = useState<HeadingRule[]>([]);
  const [status, setStatus] = useTransientStatus("");
  const title = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let revision = 0;
    async function refresh() {
      const request = ++revision;
      try {
        const items = await listHeadingRules();
        if (request === revision) setRules(items);
      } catch {
        if (request === revision) setStatus(translate("settingsLoadFailed"));
      }
    }
    const stop = observeHeadingRules(refresh);
    void refresh();
    return () => {
      revision++;
      stop();
    };
  }, []);
  return (
    <section class="panel" aria-labelledby={title}>
      <h2 id={title} ref={heading} tabIndex={-1}>
        {translate("headingDefaults")} <span class="count">{rules.length}</span>
      </h2>
      <p>{translate(rules.length ? "headingHelp" : "noHeadingDefaults")}</p>
      <span role="status">{status}</span>
      {rules.map((rule) => (
        <RuleForm
          key={JSON.stringify([rule.repository, rule.heading])}
          rule={rule}
          onDeleted={() => {
            setStatus(translate("deletedRule"), feedbackDuration);
            heading.current?.focus();
          }}
        />
      ))}
    </section>
  );
}

function Settings() {
  useEffect(() => {
    document.documentElement.lang = chrome.i18n.getUILanguage();
    document.title = translate("tableSettings");
  }, []);
  return (
    <>
      <header>
        <img width="52" height="52" src="icons/icon128.png" alt="" />
        <div>
          <span>{chrome.i18n.getMessage("extensionName")}</span>
          <h1>{translate("tableSettings")}</h1>
        </div>
      </header>
      <DisplayForm />
      <div class="pair">
        <SettingsForm
          title="hoverSettings"
          description="hoverHelp"
          load={readHoverMode}
          save={saveHoverMode}
          fields={(mode, update) => (
            <div class="preview">
              <label>
                {translate("hoverTarget")}
                <select
                  value={mode}
                  onChange={(event) => update(parseHoverMode(event.currentTarget.value))}
                >
                  {hoverModes.map((item) => (
                    <option key={item} value={item}>
                      {translate(hoverLabels[item])}
                    </option>
                  ))}
                </select>
              </label>
              <GridSample hover={mode} />
            </div>
          )}
        />
        <SettingsForm
          title="globalFreezeSettings"
          description="globalFreezeDescription"
          load={readGlobalFreezeDefault}
          save={saveGlobalFreezeDefault}
          fields={(values, update) => (
            <div class="preview">
              <FreezeInputs values={values} update={update} />
              <GridSample freeze={values} />
            </div>
          )}
        />
      </div>
      <HeadingDefaults />
    </>
  );
}

const root = document.getElementById("settings");
if (root) render(<Settings />, root);
