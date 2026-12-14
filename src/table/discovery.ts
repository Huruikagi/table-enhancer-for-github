import type { DisplaySettings } from "../display-settings";
import { isMetadataTable } from "../frontmatter/runtime";
import { isMarkdownBlobPage } from "../page-navigation";
import { TABLE_WRAPPER_CLASS } from "./constants";
import {
  readEffectiveFreezeDefault,
  removeHeadingFreezeRule,
  saveHeadingFreezeRule,
} from "./freeze-rule-storage";
import { observeHoverMode } from "./hover-settings";
import { mountManagedTable } from "./lifecycle";

export { isMarkdownBlobPage } from "../page-navigation";

export function getRepositoryKey(pathname = window.location.pathname): string | null {
  const match = /^\/([^/]+)\/([^/]+)\/blob\//.exec(pathname);

  return match ? `${match[1].toLowerCase()}/${match[2].toLowerCase()}` : null;
}

export function findMarkdownContainer(root: ParentNode = document): ParentNode {
  return (
    root.querySelector(".markdown-body") ?? root.querySelector("[data-testid='readme']") ?? root
  );
}

export function normalizeHeadingText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function findPreviousHeadingText(table: HTMLTableElement): string | null {
  const markdownContainer =
    table.closest(".markdown-body") ?? table.closest("[data-testid='readme']") ?? document;
  const headings = Array.from(
    markdownContainer.querySelectorAll<HTMLHeadingElement>("h1,h2,h3,h4,h5,h6"),
  );
  let previousHeadingText: string | null = null;

  for (const heading of headings) {
    if (heading.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING) {
      const headingText = normalizeHeadingText(heading.textContent ?? "");

      if (headingText) {
        previousHeadingText = headingText;
      }
    }
  }

  return previousHeadingText;
}

export function wrapTable(
  table: HTMLTableElement,
  initialView: DisplaySettings["table"] = "normal",
): void {
  // Metadata has its own property view or native fallback. Other nested table
  // groups stay native so parent and child controls cannot interfere.
  if (
    isMetadataTable(table) ||
    table.parentElement?.closest("table") ||
    table.querySelector("table")
  ) {
    return;
  }

  if (table.dataset.githubTableEnhancer === "true") {
    return;
  }

  const parent = table.parentElement;
  if (!parent) {
    table.dataset.githubTableEnhancer = "true";
    return;
  }

  const wrapper = parent.classList.contains(TABLE_WRAPPER_CLASS)
    ? parent
    : document.createElement("div");
  const headingText = findPreviousHeadingText(table);
  const repository = getRepositoryKey();
  table.dataset.githubTableEnhancer = "true";

  if (!parent.classList.contains(TABLE_WRAPPER_CLASS)) {
    wrapper.className = TABLE_WRAPPER_CLASS;
    parent.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  }

  const runtime = mountManagedTable(table, {
    initialView,
    observeHoverMode: globalThis.chrome?.storage?.local?.onChanged ? observeHoverMode : undefined,
    defaultValuesPromise: readEffectiveFreezeDefault(repository, headingText),
    settingsUrl: typeof chrome !== "undefined" ? chrome.runtime?.getURL("options.html") : undefined,
    onRemoveDefault:
      headingText && repository
        ? () => removeHeadingFreezeRule(repository, headingText)
        : undefined,
    headingText,
    onSaveDefault:
      headingText && repository
        ? (values) => saveHeadingFreezeRule(repository, headingText, values)
        : undefined,
  });
  wrapper.insertBefore(runtime.controls, table);
}

export function enhanceMarkdownTables(
  root: ParentNode,
  initialView: DisplaySettings["table"] = "normal",
): void {
  if (!isMarkdownBlobPage()) {
    return;
  }

  const markdownContainer = findMarkdownContainer(root);
  const tables = Array.from(markdownContainer.querySelectorAll<HTMLTableElement>("table"));

  if (markdownContainer instanceof HTMLTableElement) {
    tables.unshift(markdownContainer);
  }

  for (const table of tables) wrapTable(table, initialView);
}
