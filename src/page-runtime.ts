import { type DisplaySettings, defaultDisplay } from "./display-settings";
import { EMBEDDED_DATA_SELECTOR, reconcileFrontmatter } from "./frontmatter/runtime";
import { isMarkdownBlobPage, observePageNavigation } from "./page-navigation";
import { enhanceMarkdownTables } from "./table/discovery";
import { destroyDetachedTableRuntimes } from "./table/lifecycle";

export function enhanceTables(root: ParentNode = document, display = defaultDisplay): void {
  reconcileFrontmatter(undefined, display.metadata);
  enhanceMarkdownTables(root, display.table);
}

function collectArticles(node: Node, articles: Set<HTMLElement>): void {
  const element = node instanceof Element ? node : node.parentElement;
  if (!element) return;
  const article = element.closest<HTMLElement>(".markdown-body");
  if (article) articles.add(article);
  for (const descendant of element.querySelectorAll<HTMLElement>(".markdown-body")) {
    articles.add(descendant);
  }
}

function containsEmbeddedData(node: Node): boolean {
  const element = node instanceof Element ? node : node.parentElement;
  return (
    !!element &&
    (element.matches(EMBEDDED_DATA_SELECTOR) ||
      element.querySelector(EMBEDDED_DATA_SELECTOR) !== null)
  );
}

/** Routes page mutations to metadata reconciliation, discovery, and runtime cleanup. */
export function startTableEnhancer(
  getDisplay: () => DisplaySettings = () => defaultDisplay,
): Pick<MutationObserver, "disconnect"> {
  let pathname = window.location.pathname;
  let display = getDisplay();
  const stopNavigation = observePageNavigation(() => {
    if (pathname !== window.location.pathname) {
      pathname = window.location.pathname;
      display = getDisplay();
    }
    enhanceTables(document, display);
  });
  const observer = new MutationObserver((mutations) => {
    const articles = new Set<HTMLElement>();
    const sourceScopes = new Set<ParentNode>();
    const added = new Set<Element>();
    const removed = new Set<Element>();

    const navigated = pathname !== window.location.pathname;
    if (navigated) {
      pathname = window.location.pathname;
      display = getDisplay();
      sourceScopes.add(document);
    }
    // Scripts stay available on other GitHub routes only to catch navigation.
    if (!isMarkdownBlobPage()) {
      if (navigated) reconcileFrontmatter();
      for (const mutation of mutations) {
        for (const node of mutation.removedNodes) {
          if (node instanceof Element) destroyDetachedTableRuntimes(node);
        }
      }
      return;
    }
    for (const mutation of mutations) {
      // Changes inside an article affect that article, not every Markdown preview.
      const target =
        mutation.target instanceof Element ? mutation.target : mutation.target.parentElement;
      const article = target?.closest<HTMLElement>(".markdown-body");
      if (article) articles.add(article);

      const changedNodes = [...mutation.addedNodes, ...mutation.removedNodes];
      if (target?.matches(EMBEDDED_DATA_SELECTOR) || changedNodes.some(containsEmbeddedData)) {
        sourceScopes.add(target?.closest("react-app") ?? document);
      }
      for (const node of changedNodes) collectArticles(node, articles);
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) added.add(node);
      }
      for (const node of mutation.removedNodes) {
        if (node instanceof Element) removed.add(node);
      }
    }
    for (const scope of sourceScopes) {
      for (const article of scope.querySelectorAll<HTMLElement>(".markdown-body")) {
        articles.add(article);
      }
    }
    if (articles.size > 0) reconcileFrontmatter(articles, display.metadata);
    for (const node of removed) destroyDetachedTableRuntimes(node);
    if (navigated) enhanceMarkdownTables(document, display.table);
    else for (const node of added) if (node.isConnected) enhanceMarkdownTables(node, display.table);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  enhanceTables(document, display);
  return {
    disconnect: () => {
      observer.disconnect();
      stopNavigation();
    },
  };
}
