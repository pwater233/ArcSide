# ArcSidePanel (`ArcSide`)

A clean, zero-dependency Chrome Side Panel extension for organizing **Favorites**, **Spaces** (backed natively by your Chrome Bookmarks Bar), and **Vertical Open Tabs**, with smooth drag-and-drop, in-place pinned bookmark tabs, Phosphor Fill space icons, and a circular harmony theme studio.

## Features
- **Native Chrome Bookmarks Sync**: Favorites and Spaces map directly to folders in your Chrome Bookmarks Bar — zero custom backend required, 100% synced across macOS and Windows via Google Chrome.
- **Cross-Device Theme & Space Icon Sync**: Theme colors and custom Phosphor Fill space icons sync automatically through Chrome's "Other Bookmarks" (`ArcSide Sync Config`).
- **In-Place Pinned Tabs**: Clicking a Favorite or Pinned Bookmark opens and highlights it directly on the bookmark itself without duplicating it in the bottom unpinned tabs list. Hover to close the tab (`−`) while keeping the bookmark, or remove an unopened bookmark (`×`).
- **Smooth Drag & Drop**: Drag tabs, bookmarks, folders, and Favorites tiles seamlessly with spring FLIP animations and morphing cards.
- **Circular Harmony Theme Studio**: 1-color solid, 2-color opposite, or 3-color split-complementary OKLab gradients, with dedicated Light / Dark / Auto brightness bands.
- **Zero Build Step**: Pure HTML / CSS / Vanilla JS with bundled offline Lucide & Phosphor Fill icons.

## Keyboard Shortcuts
| Action | macOS | Windows / Linux |
|---|---|---|
| Toggle Side Panel | `⌘ + Shift + S` (customizable at `chrome://extensions/shortcuts`) | `Ctrl + Shift + S` |
| Quick Search | `⌘ + K` | `Ctrl + K` |
| Switch Space 1–9 | `⌃ + 1` ~ `⌃ + 9` | `Ctrl + 1` ~ `Ctrl + 9` |
| Dismiss Popover / Search | `Esc` | `Esc` |

## Local Installation (Developer Mode)
1. Clone this repository:
   ```bash
   git clone https://github.com/pwater233/ArcSide.git
   ```
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the cloned `ArcSide` directory.

## Packaging for Chrome Web Store
Run the included packaging script to build a clean store-ready `.zip` in `dist/`:
```bash
bash scripts/pack.sh
```

## License
MIT License. Icons by [Lucide](https://lucide.dev) (ISC) and [Phosphor Icons](https://phosphoricons.com) (MIT).
