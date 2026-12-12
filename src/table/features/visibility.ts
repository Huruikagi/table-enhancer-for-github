import {
  FILTERED_ROW_DATA_ATTRIBUTE,
  HIDDEN_COLUMN_DATA_ATTRIBUTE,
  HIDDEN_ROW_DATA_ATTRIBUTE,
} from "../constants";
import { getOriginalRowIndex, initializeOriginalRowIndex, isHeaderRow } from "../row-dom";

export type TableVisibility = {
  rows: readonly number[];
  columns: readonly number[];
  filterQuery?: string;
  filterUsesRegularExpression?: boolean;
};

type FilterCounts = {
  matchingRows: number;
  totalRows: number;
  visibleRows: number;
};

export type TableFilterResult = FilterCounts | "invalidRegularExpression" | null;

function createFilterMatcher(
  filterQuery: string,
  filterUsesRegularExpression = false,
): ((text: string) => boolean) | "invalidRegularExpression" | null {
  if (!filterQuery.trim()) {
    return null;
  }

  if (filterUsesRegularExpression) {
    try {
      const regularExpression = new RegExp(filterQuery, "i");
      return (text) => regularExpression.test(text);
    } catch {
      return "invalidRegularExpression";
    }
  }

  const normalizedFilterQuery = filterQuery.trim().toLowerCase();
  return (text) => text.toLowerCase().includes(normalizedFilterQuery);
}

export function applyTableVisibility(
  table: HTMLTableElement,
  visibility: TableVisibility,
): TableFilterResult {
  const hiddenRows = new Set(visibility.rows);
  const hiddenColumns = new Set(visibility.columns);
  const filterQuery = visibility.filterQuery ?? "";
  const matchesFilter = createFilterMatcher(filterQuery, visibility.filterUsesRegularExpression);
  const counts = { matchingRows: 0, totalRows: 0, visibleRows: 0 };
  const columns = table.querySelectorAll<HTMLTableColElement>(":scope > colgroup > col");

  for (const [index, row] of Array.from(table.rows).entries()) {
    initializeOriginalRowIndex(row, index);
    const hidden = hiddenRows.has(getOriginalRowIndex(row));
    if (hidden) {
      row.dataset[HIDDEN_ROW_DATA_ATTRIBUTE] = "true";
    } else {
      delete row.dataset[HIDDEN_ROW_DATA_ATTRIBUTE];
    }

    let filtered = false;
    if (typeof matchesFilter === "function" && !isHeaderRow(table, row)) {
      counts.totalRows++;
      filtered = !matchesFilter(row.textContent ?? "");
      if (!filtered) {
        counts.matchingRows++;
        if (!hidden) counts.visibleRows++;
      }
    }
    if (filtered) {
      row.dataset[FILTERED_ROW_DATA_ATTRIBUTE] = "true";
    } else {
      delete row.dataset[FILTERED_ROW_DATA_ATTRIBUTE];
    }

    for (const [columnIndex, cell] of Array.from(row.cells).entries()) {
      if (hiddenColumns.has(columnIndex)) {
        cell.dataset[HIDDEN_COLUMN_DATA_ATTRIBUTE] = "true";
      } else {
        delete cell.dataset[HIDDEN_COLUMN_DATA_ATTRIBUTE];
      }
    }
  }

  columns.forEach((column, columnIndex) => {
    column.style.display = hiddenColumns.has(columnIndex) ? "none" : "";
  });
  return typeof matchesFilter === "function" ? counts : matchesFilter;
}
