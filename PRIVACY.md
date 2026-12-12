# Privacy Policy — ArcSidePanel

Last updated: December 13, 2026

ArcSidePanel is designed with privacy as a core principle.

## 1. Data Collection
ArcSidePanel **does not collect, transmit, sell, or share** any personal data, browsing history, bookmarks, open tabs, or analytics to any developer-owned server or third-party tracking service.

## 2. How Permissions Are Used
All extension permissions are used strictly locally inside your Chrome browser to provide the sidebar experience:
- **`bookmarks`**: Reads and manages your Chrome Bookmarks Bar (Spaces, Folders, and Favorites) and optionally saves your theme/space-icon configuration inside Chrome's "Other Bookmarks" so it syncs natively via your own Google Chrome Sync account.
- **`tabs`**: Displays open tabs in the current window, lets you switch, close, or pin tabs, and highlights active bookmarks.
- **`sidePanel`**: Renders the extension UI inside Chrome's native Side Panel.
- **`storage`**: Stores local UI preferences (expanded folders, active space, theme settings, and in-session tab bindings).
- **`favicon`**: Displays cached site icons from Chrome's local favicon service. For uncached public bookmarks only, the extension may request a site icon from Google's public favicon endpoint (`https://www.google.com/s2/favicons`) using only the bookmark domain/path.

## 3. Data Storage & Sync
All user data stays entirely within your local Chrome browser and your own Chrome Sync account. The developer has zero access to your data.

## 4. Contact
If you have questions about this Privacy Policy, please open an issue at:
https://github.com/pwater233/ArcSide/issues
