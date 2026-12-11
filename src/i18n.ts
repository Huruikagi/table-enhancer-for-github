export const englishMessages = {
  tableSettings: "Table settings",
  hoverSettings: "Hover highlighting",
  hoverTarget: "Highlight",
  hoverBoth: "Row and column",
  hoverRow: "Row only",
  hoverColumn: "Column only",
  hoverOff: "Off",
  globalFreezeSettings: "Global freeze settings",
  globalFreezeDescription:
    "Default frozen rows and columns for all tables. Saved heading defaults take priority. Changes apply the next time you open or reload a page.",
  useGlobalDefault: "Use global default",
  globalDefaultApplied: "Global default applied",
  saveSettings: "Save settings",
  settingsLoadFailed: "Could not load settings. Reload this page to try again.",
  selectRows: "Select rows",
  selectAllRows: "Select all visible rows",
  selectRow: "Select row $1",
  showSelectedRows: "Show selected rows",
  cancelSelection: "Cancel",
  selectedRowsSummary: "$1 of $2 rows selected",
  clearFilter: "Clear filter",
  close: "Close",
  closeFocusMode: "Close Focus mode (Esc)",
  columns: "Columns",
  copiedFormat: "Copied $1",
  copyAs: "Copy as",
  copyFailed: "Copy failed",
  expand: "Expand",
  expandTableView: "Expand table view",
  failed: "Failed",
  filter: "Filter",
  filterRows: "Filter rows",
  filterRowsPlaceholder: "Filter rows...",
  filterSummaryAllVisible: "$1 of $2 rows",
  filterSummarySomeVisible: "$1 shown · $2 matches · $3 total",
  fit: "Fit",
  fitColumns: "Fit columns",
  focusMode: "Focus mode",
  focusModeInstructionAfter: "to return",
  focusModeInstructionBefore: "Press",
  freeze: "Freeze",
  frozenColumns: "Frozen columns",
  frozenRows: "Frozen rows",
  hideColumn: "Hide column $1",
  invalidRegularExpression: "Invalid regular expression",
  matchingRowHidden: "$1 matching row is hidden.",
  matchingRowsHidden: "$1 matching rows are hidden.",
  metadata: "Metadata",
  metadataItem: "$1 item",
  metadataItems: "$1 items",
  metadataExpandAll: "Expand all",
  metadataCollapseAll: "Collapse all",
  noRowsMatchFilter: "No rows match this filter.",
  reset: "Reset",
  resetTableView: "Reset table view",
  resizeColumn: "Resize column $1",
  rows: "Rows",
  saveDefault: "Save default",
  saved: "Saved",
  saving: "Saving...",
  showHidden: "Show hidden",
  showHiddenRowsAndColumns: "Show hidden rows and columns",
  sortByColumn: "Sort by column $1",
  sortByColumnHint: "$1 (ascending, descending, original order)",
  useRegularExpression: "Use regular expression",
  wrap: "Wrap",
  wrapColumns: "Wrap columns",
} as const;

export type MessageKey = keyof typeof englishMessages;

function applySubstitutions(message: string, substitutions: readonly string[]): string {
  return substitutions.reduce(
    (result, substitution, index) => result.split(`$${index + 1}`).join(substitution),
    message,
  );
}

export function translate(
  key: MessageKey,
  substitutions: readonly (number | string)[] = [],
): string {
  const normalizedSubstitutions = substitutions.map(String);
  const i18n = typeof chrome === "undefined" ? undefined : chrome.i18n;
  let localized: string | undefined;

  try {
    localized = normalizedSubstitutions.length
      ? i18n?.getMessage(key, normalizedSubstitutions)
      : i18n?.getMessage(key);
  } catch {
    localized = undefined;
  }

  return localized || applySubstitutions(englishMessages[key], normalizedSubstitutions);
}
