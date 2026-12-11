const storageKey = "githubTableEnhancerHoverMode";

export const hoverModes = ["both", "row", "column", "off"] as const;
export type HoverMode = (typeof hoverModes)[number];

export function parseHoverMode(value: unknown): HoverMode {
  return hoverModes.find((mode) => mode === value) ?? "both";
}

export async function readHoverMode(): Promise<HoverMode> {
  const items = await chrome.storage.local.get(storageKey);
  return parseHoverMode(items[storageKey]);
}

export async function saveHoverMode(mode: HoverMode): Promise<void> {
  await chrome.storage.local.set({ [storageKey]: mode });
}

export function observeHoverMode(apply: (mode: HoverMode) => void): () => void {
  const changes = chrome.storage.local.onChanged;
  let awaitingInitial = true;
  const onChanged = (items: Record<string, chrome.storage.StorageChange>): void => {
    if (items[storageKey]) {
      awaitingInitial = false;
      apply(parseHoverMode(items[storageKey].newValue));
    }
  };
  changes.addListener(onChanged);
  async function loadInitial(): Promise<void> {
    let mode: HoverMode;
    try {
      mode = await readHoverMode();
    } catch {
      mode = "both";
    }
    if (awaitingInitial) apply(mode);
  }
  void loadInitial();
  return () => {
    awaitingInitial = false;
    changes.removeListener(onChanged);
  };
}
