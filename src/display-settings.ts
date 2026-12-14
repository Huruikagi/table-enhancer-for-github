const storageKey = "githubTableEnhancerDisplay";

export const tableModes = ["normal", "wrap", "fit"] as const;
export const metadataModes = ["expanded", "collapsed", "native"] as const;
export type DisplaySettings = {
  table: (typeof tableModes)[number];
  metadata: (typeof metadataModes)[number];
};

export const defaultDisplay: DisplaySettings = { table: "normal", metadata: "expanded" };

function parseDisplay(value: unknown): DisplaySettings {
  const settings = value as Partial<DisplaySettings> | null;
  return {
    table: tableModes.find((mode) => mode === settings?.table) ?? defaultDisplay.table,
    metadata: metadataModes.find((mode) => mode === settings?.metadata) ?? defaultDisplay.metadata,
  };
}

export async function readDisplay(): Promise<DisplaySettings> {
  const items = await chrome.storage.local.get(storageKey);
  return parseDisplay(items[storageKey]);
}

export async function saveDisplay(settings: DisplaySettings): Promise<void> {
  await chrome.storage.local.set({ [storageKey]: settings });
}

// Keep the next navigation up to date without changing a preview in use.
export async function displayForNavigation(): Promise<() => DisplaySettings> {
  let latest: DisplaySettings | undefined;
  chrome.storage.local.onChanged.addListener((changes) => {
    if (changes[storageKey]) latest = parseDisplay(changes[storageKey].newValue);
  });
  const initial = await readDisplay();
  return () => latest ?? initial;
}
