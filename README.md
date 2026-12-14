# Table Enhancer for GitHub

<p align="center">
  <img src="public/icons/icon128.png" width="128" height="128" alt="Table Enhancer for GitHub icon">
</p>

A small, unofficial Chrome extension that makes wide tables easier to read and review in GitHub Markdown file previews.

[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/gnnboemmkojioleagajnphgfdpdemjlg)

[Read the user guide](https://huruikagi.github.io/table-enhancer-for-github/user-guide/)

Issues and feature requests are welcome in English or Japanese.

## Scope

- Enhances tables only on GitHub Markdown blob file preview pages, such as `https://github.com/owner/repo/blob/main/docs/file.md`.
- Leaves tables on issues, pull requests, discussions, repository README landing pages, and rendered Markdown outside GitHub blob views unchanged.
- Shows confirmed YAML frontmatter as a collapsible property panel, including flat metadata. Short scalar lists appear as tags. Expand or collapse nested mappings and longer lists individually or all at once.
- Identifies frontmatter using Markdown already loaded by the current GitHub page, including its embedded data or in-memory cache, with no additional requests. Unknown payloads, mismatched files or previews, and unsupported YAML keep their native display. Other nested tables and ambiguous leading key/value tables receive no table controls.
- Loads content scripts on `https://github.com/*` to detect navigation into Markdown previews without a full reload. Table and metadata features activate only on Markdown blob pages. Display preferences and freeze defaults stay in local Chrome storage.
- This project is not affiliated with, sponsored by, or endorsed by GitHub.

## Features

- Lets you choose how tables and metadata open, preview hover and freeze settings, and manage saved heading defaults on the Options page.
- Wraps Markdown preview tables in a horizontal scroll container so wide rows remain readable.
- Highlights the row and column under the pointer, with a stronger tint on the current cell.
- Adds a compact Freeze control for keeping the first N displayed rows or columns visible while scrolling.
- Saves Freeze defaults per nearest preceding heading, then reapplies them when the same heading is viewed again.
- Lets you select which displayed rows to keep, hide columns, and restore hidden items with Show hidden.
- Lets you temporarily filter table rows by case-insensitive text or regular expressions without saving the filter.
- Sorts body rows from column headers in ascending, descending, or original Markdown order.
- Lets you copy the currently visible table view as Markdown, CSV, or TSV.
- Lets you auto-fit displayed columns into readable widths with Fit.
- Expands an individual table into a full-window Focus mode without losing its current view state.
- Lets you drag column edges to resize displayed columns during review.
- Lets you reset a table view back to its initial display state.

## Local Install

1. Install the pinned tool versions with `mise install`.
2. Install dependencies with `pnpm install`.
3. Build the extension with `pnpm build` for production output, or `pnpm build:dev` for a development build with source maps.
4. Open `chrome://extensions/`.
5. Enable Developer mode.
6. Click **Load unpacked**.
7. Select the generated `dist` folder.

## Development

```shell
mise install
pnpm install
pnpm build:dev
pnpm build
pnpm check
pnpm lint
pnpm lint:fix
pnpm format
pnpm test
pnpm test:e2e
```

This project pins Node and pnpm in `.mise.toml`, and `package.json` pins the expected pnpm release through `packageManager`.

`mise.lock` records tool download URLs and checksums for Windows x64 and Linux x64.
Use `mise install --locked node pnpm` to require those locked downloads. After changing tool versions,
regenerate it with `mise lock --platform "windows-x64,linux-x64"`.

`.github/workflows/actions.lock` pins the Actions used by the Pages and release workflows,
including transitive action dependencies. Install the generator with
`gh extension install github/gh-actions-lock`, regenerate with
`gh actions-lock --no-narrow`, and validate with `gh actions-lock --verify`.
Dependabot keeps the lockfile in sync with its Actions updates. Action container images
are not pinned by this lockfile.

The content-script runtime and per-table state boundaries are documented in [docs/architecture.md](docs/architecture.md).

After rebuilding, reload the extension from `chrome://extensions/`.

`pnpm test:e2e` builds the extension in development mode and runs Playwright against a
Chromium profile with the generated `dist` extension loaded. The tests visit a GitHub Markdown
blob URL and serve a local GitHub-like fixture for that request, so the content script's
production URL match is exercised without depending on live GitHub pages.

### Public guide and website

The GitHub Pages site is built from `docs/` with Jekyll. The public pages use shared layouts in
`docs/_layouts/` and styles in `docs/assets/site.css`; the user guide's navigation is defined in
the frontmatter of `docs/user-guide.md`. Keep those navigation IDs aligned with the section
headings, and retain explicit IDs when renaming headings so existing links continue to work.
Liquid layouts and includes are excluded from Biome's HTML parser because they use Jekyll
template syntax; CSS remains covered by `pnpm lint`.

After changing the site, check desktop and mobile widths, keyboard navigation, section links,
image links, and expandable notes. The `Deploy GitHub Pages` workflow builds and publishes
changes to `docs/` on `main`; verify the rendered pages after deployment.

Guide screenshots use a deterministic fixture with the built extension loaded. Refresh them
with `pnpm guide:screenshots`; see [the screenshot maintenance notes](docs/store-assets/videos/README.md#user-guide-screenshots).
The local demo video is ignored by Git and is not included in the Pages deployment.

## Manual Install Without Building

1. Open `chrome://extensions/`.
2. Enable Developer mode.
3. Click **Load unpacked**.
4. Select the `dist` folder after running `pnpm build`.

## Behavior

Markdown preview tables are wrapped in a horizontal scroll container so long cell content does not force every column to become narrow.
Each table gets compact controls above it. The Freeze panel can temporarily freeze the first N displayed rows and the first N left columns. Set global defaults in Options, or save an override for matching headings in the same repository. Choose **Use global default** to remove the override.

Select rows opens checkboxes for the currently visible body rows, initially all checked. Use the header checkbox to select or clear all visible rows, then choose Show selected rows to hide unchecked rows. To keep only a few rows, clear all and check those rows; to hide a few, simply uncheck them. The table stays visible until you apply; Cancel or Escape discards the selection. Existing filters and hidden items are preserved. Column hide buttons appear on header cells. Hidden rows and columns are temporary and can be restored with Show hidden.

The Filter control can temporarily show only body rows whose row text contains a case-insensitive search term. Regular expression mode supports more precise matching and reports invalid expressions without hiding rows. Header rows stay visible, Clear filter restores filtered rows, and manually hidden rows remain hidden until Show hidden is used.

Hover a column header to reveal its unsorted sort button. Once selected, the ascending or descending direction remains visible. Repeated clicks cycle through ascending, descending, and original Markdown order. Numeric and date-like values are compared by value, while other text uses case-insensitive natural ordering. Sorting is temporary and keeps filters and manually hidden rows attached to the same rows.

The Copy as control writes the current visible table view to the clipboard as Markdown, CSV, or TSV. Rows hidden manually, rows hidden by the current filter, and hidden columns are omitted from the copied output.

Column resize handles appear on the table's header row. Dragging a handle changes that displayed column's width without changing the surrounding GitHub layout.
The Fit control applies readable column widths and wrapping in one step. Reset table view clears temporary changes, wrapping, widths and freezing for the current view. Saved defaults apply again when you reopen or reload the file.

The Expand control opens the current table in a full-window Focus mode while preserving filters, hidden rows and columns, wrapping, fitted widths, resized columns, and freeze settings. Click Close or press Escape to return to the GitHub file view.

For manual Chrome checks, use [docs/e2e-table-fixture.md](docs/e2e-table-fixture.md) from a GitHub Markdown blob page.

## Chrome Web Store

Install the published extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/gnnboemmkojioleagajnphgfdpdemjlg).

Chrome Web Store listing and privacy notes live in [docs/chrome-web-store-listing.md](docs/chrome-web-store-listing.md) and [docs/chrome-web-store-privacy.md](docs/chrome-web-store-privacy.md).

The public privacy policy page is [docs/privacy-policy.md](docs/privacy-policy.md). When GitHub Pages is enabled for the `docs` folder on `main`, the Chrome Web Store privacy policy URL is:

<https://huruikagi.github.io/table-enhancer-for-github/privacy-policy/>

## License

MIT
