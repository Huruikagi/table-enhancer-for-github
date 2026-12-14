# Chrome Web Store Privacy Draft

Use this text when filling out the Chrome Web Store Privacy tab.

Public privacy policy URL for Chrome Web Store:

<https://huruikagi.github.io/table-enhancer-for-github/privacy-policy/>

## Single Purpose

Table Enhancer for GitHub improves readability and navigation for wide tables on GitHub Markdown blob file preview pages.

## Permission Justification

### storage

Used to remember the initial table layout, metadata display, hover highlighting and freeze defaults locally in Chrome storage. Heading defaults include the repository and heading so they can be listed, edited and deleted in Options.

The extension does not sync, transmit, sell, or share this data.

## User Data Handling

Content scripts load on `https://github.com/*` to detect same-document navigation from repository listings and other GitHub pages into Markdown blob previews. Table enhancement and reading already-loaded metadata are limited to Markdown blob file previews. No additional network requests are made.

This extension does not collect, transmit, sell, or share user data.

It stores these table display preferences locally in the user's browser using `chrome.storage.local` and applies them on supported GitHub Markdown pages.

## Remote Code And Network

The extension does not load remote code and does not send network requests.

## Privacy Policy Summary

Table Enhancer for GitHub does not collect, transmit, sell, or share user data. It stores display preferences and freeze defaults locally in the user's browser for use on supported GitHub Markdown pages.
