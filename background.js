// Open ArcSide side panel directly when clicking the toolbar icon or pressing shortcut
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('Failed to set sidePanel behavior:', err));
