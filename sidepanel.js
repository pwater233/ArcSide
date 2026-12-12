/* ==========================================================================
   ArcSide — Side Panel Controller
   Smart Chrome-first favicons, Arc two-tone folders, custom settings & blur-free UI
   ========================================================================== */

(() => {
  'use strict';

  const CONFIG_BOOKMARK_TITLE = 'ArcSide Sync Config';
  const CONFIG_BOOKMARK_PREFIX = 'https://arcside.config/#v1=';
  const PAD_ORBIT_RADIUS = 82; // generous circular orbit inside the 240x240 square pad

  const DEFAULT_SETTINGS = {
    themeMode: 'auto', // 'auto' | 'light' | 'dark'
    themeNeutral: null, // null when using color circle, or 'transparent' / hex string
    themeCount: 2, // 1 = solid, 2 = opposite (180°), 3 = split-complementary (150°/210°)
    themeHue: 200, // 0..360 primary puck angle on circle
    themeRadius: 0.62, // 0..1 primary puck radius (comfortable mid-outer start, not deep inside)
    themeIntensity: 0, // 0..100 opacity (0 = transparent, follows Chrome)
  };

  // 4-Page Swatch Palette (pure quick-set buttons, zero selected ring; exact 1:1 HSL match with main puck!)
  // Page 0: Outer ring — Soft Airy Pastels (r ~ 0.84..0.94)
  // Page 1: Mid ring — Crisp Vibrant Mid-tones (r ~ 0.48..0.64)
  // Page 2: Inner ring — Deep Rich Vintage Tones (r ~ 0.08..0.28)
  // Page 3: 9-step Neutral Monochrome (transparent/white -> pure black)
  const SWATCH_PAGES = [
    {
      kind: 'color',
      items: [
        { label: '暖奶白', hue: 28, radius: 0.94 },
        { label: '樱花粉', hue: 338, radius: 0.89 },
        { label: '丁香浅紫', hue: 292, radius: 0.87 },
        { label: '蜜桃淡粉', hue: 354, radius: 0.86 },
        { label: '暖杏浅橘', hue: 22, radius: 0.87 },
        { label: '奶油淡黄', hue: 46, radius: 0.90 },
        { label: '薄荷冰绿', hue: 150, radius: 0.88 },
        { label: '晴空冰蓝', hue: 198, radius: 0.88 },
        { label: '雾霾浅蓝紫', hue: 236, radius: 0.84 },
      ],
    },
    {
      kind: 'color',
      items: [
        { label: '暖米沙', hue: 28, radius: 0.80 },
        { label: '草莓粉', hue: 340, radius: 0.64 },
        { label: '葡萄紫', hue: 300, radius: 0.46 },
        { label: '珊瑚红', hue: 355, radius: 0.56 },
        { label: '活力橘', hue: 20, radius: 0.58 },
        { label: '柠檬黄', hue: 48, radius: 0.60 },
        { label: '翡翠绿', hue: 150, radius: 0.52 },
        { label: '晴空蓝', hue: 198, radius: 0.58 },
        { label: '靛青灰蓝', hue: 235, radius: 0.40 },
      ],
    },
    {
      kind: 'color',
      items: [
        { label: '暗夜紫', hue: 270, radius: 0.12 },
        { label: '浆果深紫', hue: 318, radius: 0.14 },
        { label: '酒红棕', hue: 356, radius: 0.16 },
        { label: '焦糖暖棕', hue: 24, radius: 0.24 },
        { label: '复古芥末', hue: 44, radius: 0.34 },
        { label: '橄榄米绿', hue: 66, radius: 0.42 },
        { label: '鼠尾草绿', hue: 140, radius: 0.30 },
        { label: '墨松深绿', hue: 156, radius: 0.10 },
        { label: '深海藏青', hue: 215, radius: 0.12 },
      ],
    },
    {
      kind: 'neutral',
      items: [
        { value: 'transparent', label: '透明（跟随 Chrome）' },
        { value: '#ffffff', label: '纯白' },
        { value: '#eaeae8', label: '浅暖灰' },
        { value: '#cecece', label: '雾灰' },
        { value: '#a8a8a8', label: '中浅灰' },
        { value: '#7c7d82', label: '中灰' },
        { value: '#52545c', label: '深石板灰' },
        { value: '#26282e', label: 'Chrome 深灰' },
        { value: '#101114', label: '纯深黑' },
      ],
    },
  ];

  // Official Lucide Icons (UI chrome) + Official Phosphor Fill Icons (solid Space icons)
  const LUCIDE = window.LUCIDE_ICONS || {};
  const PHOSPHOR = window.PHOSPHOR_FILL_ICONS || {};

  function lucide(name) {
    return LUCIDE[name] || LUCIDE.globe || '';
  }

  // Seamless mapping if a user previously saved a Lucide Space icon name
  const LEGACY_TO_PHOSPHOR = {
    'code-2': 'code',
    terminal: 'terminal-window',
    'folder-code': 'brackets-curly',
    'building-2': 'buildings',
    sparkles: 'sparkle',
    bot: 'robot',
    home: 'house',
    'gamepad-2': 'game-controller',
    bookmark: 'bookmark-simple',
    rocket: 'rocket-launch',
    music: 'music-notes',
    film: 'film-strip',
    layers: 'stack',
    shield: 'shield-check',
    zap: 'lightning',
    fish: 'fish-simple',
  };

  function resolveSpaceIconName(name) {
    if (!name) return '';
    if (PHOSPHOR[name]) return name;
    if (LEGACY_TO_PHOSPHOR[name] && PHOSPHOR[LEGACY_TO_PHOSPHOR[name]]) {
      return LEGACY_TO_PHOSPHOR[name];
    }
    return '';
  }

  function phosphor(name) {
    const resolved = resolveSpaceIconName(name);
    return (resolved && PHOSPHOR[resolved]) || PHOSPHOR.globe || lucide('globe');
  }

  function hydrateStaticLucideIcons() {
    document.querySelectorAll('[data-lucide]').forEach((el) => {
      const name = el.getAttribute('data-lucide');
      if (name && LUCIDE[name]) {
        el.innerHTML = LUCIDE[name];
      }
    });
  }

  // 35 solid Phosphor Fill icons (+ "自动" = exact 6x6 grid with ZERO scrolling)
  const SPACE_ICON_CHOICES = [
    'code', 'terminal-window', 'brackets-curly', 'briefcase', 'buildings',
    'sparkle', 'robot', 'brain', 'cpu', 'house',
    'user', 'game-controller', 'sliders-horizontal', 'globe', 'compass',
    'book-open', 'bookmark-simple', 'rocket-launch', 'flame', 'star',
    'heart', 'music-notes', 'film-strip', 'camera', 'palette',
    'wrench', 'stack', 'database', 'cloud', 'shield-check',
    'graduation-cap', 'shopping-bag', 'coffee', 'lightning', 'fish-simple',
  ];

  const ICONS = {
    folderClosed: lucide('folder'),
    folderOpen: lucide('folder-open'),
    close: lucide('x'),
    minus: lucide('minus'),
    pin: lucide('pin'),
    audio: lucide('volume-2'),
    spaceDefault: phosphor('globe'),
    fallbackFav: 'data:image/svg+xml;utf8,' + encodeURIComponent((LUCIDE.globe || '').replace(/currentColor/g, '#94a3b8')),
    folderFav: 'data:image/svg+xml;utf8,' + encodeURIComponent((LUCIDE.folder || '').replace(/currentColor/g, '#64748b')),
  };

  // State
  const state = {
    bookmarksBarId: null,
    otherBookmarksId: null,
    configBookmarkId: null,
    configUpdatedAt: 0,
    favoritesFolder: null,
    spaces: [],
    activeSpaceId: null,
    expandedFolders: {},
    spaceIcons: {}, // spaceName (and legacy id) -> lucide icon name
    settings: { ...DEFAULT_SETTINGS },
    tabs: [],
    activeTabId: null,
    activeTabUrl: '',
    activeTabOrigin: '',
    openUrlSet: new Set(),
    openOriginSet: new Set(),
    tabToBookmark: new Map(), // tabId -> bookmarkId (in-place pinned tabs)
    bookmarkToTab: new Map(), // bookmarkId -> chrome.tabs.Tab
    ownedTabIds: new Set(), // tabs represented by Favorites / Pinned Bookmarks (hidden from bottom list)
    searchSelectedIdx: 0,
    searchItems: [],
    defaultGlobeSig: null, // Signature of Chrome's uncached blank globe icon
  };

  // Pointer Drag State
  const drag = {
    pending: null,
    active: false,
    mode: 'row',
    dropTarget: null,
    placeholderEl: null,
    favIndex: -1,
    hoverFolderId: null,
    hoverFolderTimer: null,
    suppressClick: false,
    scrollRaf: null,
    lastClientX: 0,
    lastClientY: 0,
  };

  // DOM References
  const $ = (id) => document.getElementById(id);
  const dom = {
    bgLayer: $('bgLayer'),
    favoritesSection: $('favoritesSection'),
    favoritesGrid: $('favoritesGrid'),
    mainScroll: $('mainScroll'),
    spaceHeader: $('spaceHeader'),
    spaceIconBadge: $('spaceIconBadge'),
    spaceTitle: $('spaceTitle'),
    spaceCount: $('spaceCount'),
    btnSearch: $('btnSearch'),
    btnPinCurrent: $('btnPinCurrent'),
    btnNewFolder: $('btnNewFolder'),
    pinnedSection: $('pinnedSection'),
    bookmarkTree: $('bookmarkTree'),
    btnNewTab: $('btnNewTab'),
    btnClearTabs: $('btnClearTabs'),
    tabsList: $('tabsList'),
    btnScrollToTop: $('btnScrollToTop'),
    btnScrollToTabs: $('btnScrollToTabs'),
    spaceTabs: $('spaceTabs'),
    btnSettings: $('btnSettings'),
    btnNewSpace: $('btnNewSpace'),
    settingsPanel: $('settingsPanel'),
    themePad: $('themePad'),
    themeModes: $('themeModes'),
    themePucksLayer: $('themePucksLayer'),
    btnRemovePuck: $('btnRemovePuck'),
    btnAddPuck: $('btnAddPuck'),
    themeBottom: $('themeBottom'),
    btnSwatchPrev: $('btnSwatchPrev'),
    btnSwatchNext: $('btnSwatchNext'),
    themeSwatches: $('themeSwatches'),
    btnOpenShortcuts: $('btnOpenShortcuts'),
    valToggleShortcut: $('valToggleShortcut'),
    btnResetSettings: $('btnResetSettings'),
    contextMenu: $('contextMenu'),
    modalBackdrop: $('modalBackdrop'),
    modalTitle: $('modalTitle'),
    modalForm: $('modalForm'),
    modalFields: $('modalFields'),
    modalCancel: $('modalCancel'),
    modalSubmit: $('modalSubmit'),
    searchBackdrop: $('searchBackdrop'),
    searchInput: $('searchInput'),
    searchResults: $('searchResults'),
    dragGhost: $('dragGhost'),
    dragGhostFav: $('dragGhostFav'),
    dragGhostTitle: $('dragGhostTitle'),
    spaceTooltip: $('spaceTooltip'),
    spaceTooltipName: $('spaceTooltipName'),
    spaceTooltipNum: $('spaceTooltipNum'),
    toast: $('toast'),
  };

  let swatchPage = 1; // 0 = pastel, 1 = vibrant, 2 = deep vintage, 3 = neutral greyscale
  let toastTimer = null;
  let spaceTooltipTimer = null;
  let spaceSlideTimer = null;
  let bookmarkRefreshTimer = null;
  let tabRefreshTimer = null;
  let configSyncTimer = null;
  let isWritingConfigBookmark = false;
  let modalOnSubmit = null;

  // =========================================================================
  // Chrome-First Smart Favicon Engine (Exact Chrome icon + HD fallback only for uncached)
  // =========================================================================

  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 16;
  probeCanvas.height = 16;
  const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

  function analyzeFavicon(img) {
    try {
      probeCtx.clearRect(0, 0, 16, 16);
      probeCtx.drawImage(img, 0, 0, 16, 16);
      const sig = probeCanvas.toDataURL();
      const data = probeCtx.getImageData(0, 0, 16, 16).data;

      let opaque = 0;
      let transparent = 0;
      let lightPx = 0;
      let darkPx = 0;
      let chromatic = 0;

      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 40) {
          transparent++;
          continue;
        }
        if (a < 90) continue;
        opaque++;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (max - min > 28) chromatic++;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        if (lum > 0.8) lightPx++;
        else if (lum < 0.24) darkPx++;
      }

      let monoTone = null;
      const transparentRatio = transparent / 256;
      if (opaque >= 12 && transparentRatio >= 0.12 && chromatic / opaque < 0.08) {
        if (lightPx / opaque >= 0.88) monoTone = 'light';
        else if (darkPx / opaque >= 0.88) monoTone = 'dark';
      }

      return { sig, monoTone };
    } catch {
      return { sig: null, monoTone: null };
    }
  }

  function detectDefaultChromeGlobe() {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        state.defaultGlobeSig = analyzeFavicon(img).sig;
        resolve();
      };
      img.onerror = () => resolve();
      img.src = chromeFaviconUrl('https://__arcside_uncached_probe__.invalid/');
    });
  }

  function isPrivateHost(hostname) {
    if (!hostname) return true;
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
      !hostname.includes('.')
    );
  }

  function chromeFaviconUrl(url, size = 32) {
    if (!url || url.startsWith('javascript:')) return ICONS.fallbackFav;
    try {
      return `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(url)}&size=${size}`;
    } catch {
      return ICONS.fallbackFav;
    }
  }

  function googleFallbackFaviconUrl(url) {
    try {
      const u = new URL(url);
      if ((u.protocol === 'http:' || u.protocol === 'https:') && !isPrivateHost(u.hostname)) {
        return `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(u.origin + u.pathname)}`;
      }
    } catch {
      // ignore
    }
    return null;
  }

  function resolveFavSrc(url, explicitFavUrl, size = 32) {
    if (explicitFavUrl && !explicitFavUrl.startsWith('chrome://')) return explicitFavUrl;
    return chromeFaviconUrl(url, size);
  }

  function createFaviconImg(url, explicitFavUrl, size = 32) {
    const img = document.createElement('img');
    img.className = 'row-favicon';
    img.loading = 'lazy';
    img.alt = '';

    const hasExplicit = explicitFavUrl && !explicitFavUrl.startsWith('chrome://');
    img.src = hasExplicit ? explicitFavUrl : chromeFaviconUrl(url, size);

    // Analyze Chrome native _favicon:
    // 1) Upgrade blank uncached grey globe to remote HD favicon
    // 2) Auto-adapt pure monochrome white/black icons (e.g. GitHub, ChatGPT) to current light/dark surface
    if (!hasExplicit && url) {
      img.addEventListener('load', () => {
        if (img.dataset.upgraded === '1') return;
        const { sig, monoTone } = analyzeFavicon(img);
        if (sig && state.defaultGlobeSig && sig === state.defaultGlobeSig) {
          const remote = googleFallbackFaviconUrl(url);
          if (remote) {
            img.dataset.upgraded = '1';
            img.classList.remove('fav-mono-light', 'fav-mono-dark');
            img.src = remote;
            return;
          }
        }
        img.classList.toggle('fav-mono-light', monoTone === 'light');
        img.classList.toggle('fav-mono-dark', monoTone === 'dark');
      });
    }

    img.onerror = () => {
      if (img.src !== ICONS.fallbackFav) {
        img.src = ICONS.fallbackFav;
      }
    };
    return img;
  }

  // =========================================================================
  // Arc-Style Theme Studio (2D Color Pad + Pucks + Wavy Opacity + Angle Dial)
  // =========================================================================

  function hexToRgb(hex) {
    if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) return null;
    if (hex.length === 7) {
      return {
        r: parseInt(hex.slice(1, 3), 16),
        g: parseInt(hex.slice(3, 5), 16),
        b: parseInt(hex.slice(5, 7), 16),
      };
    }
    return {
      r: parseInt(hex[1] + hex[1], 16),
      g: parseInt(hex[2] + hex[2], 16),
      b: parseInt(hex[3] + hex[3], 16),
    };
  }

  function rgbaFromHex(hex, alpha) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 'transparent';
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  function hexLuminance(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  }

  function getHarmonyPucks() {
    const s = state.settings;
    const count = Math.max(1, Math.min(3, Math.round(Number(s.themeCount) || 2)));
    const baseHue = ((Number(s.themeHue) || 0) % 360 + 360) % 360;
    const r = Math.max(0, Math.min(1, typeof s.themeRadius === 'number' ? s.themeRadius : 0.62));
    // 1 = single color, 2 = opposite (180°), 3 = split-complementary (0°, 150°, 210°)
    const offsets = count === 1 ? [0] : (count === 2 ? [0, 180] : [0, 150, 210]);
    // Secondary small pucks sit at a damped, non-proportional radius so they never collide at center
    // and retain rich accent color when the primary puck moves toward the pale outer edge
    const subR = +(0.32 + r * 0.40).toFixed(3);

    const pucks = offsets.map((off, i) => {
      const deg = (baseHue + off) % 360;
      const rad = (deg * Math.PI) / 180;
      const pr = i === 0 ? r : subR;
      return {
        idx: i,
        hue: Math.round(deg),
        r: pr,
        dx: Math.cos(rad) * pr * PAD_ORBIT_RADIUS,
        dy: Math.sin(rad) * pr * PAD_ORBIT_RADIUS,
      };
    });
    return { count, baseHue, r, subR, offsets, pucks };
  }

  function hslToPerceptualLum(h, s, l) {
    const sn = s / 100;
    const ln = l / 100;
    const c = (1 - Math.abs(2 * ln - 1)) * sn;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = ln - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return 0.299 * (r + m) + 0.587 * (g + m) + 0.114 * (b + m);
  }

  // Clean Two-Band Radial HSL Model:
  // - Light Mode: crisp vibrant center (L=56%) -> airy near-white outer (L=94%), NEVER turns black/muddy!
  // - Dark Mode: deep velvet center (L=16%) -> atmospheric twilight outer (L=42%), always harmonious with white text!
  function polarToColorInfo(hue, r, tone) {
    const clampedR = Math.max(0, Math.min(1, r));
    const isWarmYellow = hue >= 36 && hue <= 76;

    if (tone === 'dark') {
      const sat = Math.round(62 - clampedR * 18); // 62% rich velvet -> 44% soft twilight
      const minL = isWarmYellow ? 20 : 16;
      const maxL = 42;
      const light = Math.round(minL + clampedR * (maxL - minL));
      const exactHsl = `hsl(${hue}, ${sat}%, ${light}%)`;
      return {
        hue,
        sat,
        light,
        bg: (a) => `hsla(${hue}, ${sat}%, ${light}%, ${a})`,
        puck: exactHsl,
        lum: hslToPerceptualLum(hue, sat, light),
      };
    }

    const sat = Math.round(78 - clampedR * 22); // 78% vibrant center -> 56% airy pastel outer
    const minL = isWarmYellow ? 60 : 56;
    const maxL = 94;
    const light = Math.round(minL + clampedR * (maxL - minL));
    const exactHsl = `hsl(${hue}, ${sat}%, ${light}%)`;
    return {
      hue,
      sat,
      light,
      bg: (a) => `hsla(${hue}, ${sat}%, ${light}%, ${a})`,
      puck: exactHsl,
      lum: hslToPerceptualLum(hue, sat, light),
    };
  }

  function buildThemeBackground(intensity) {
    const s = state.settings;
    const isSystemDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const tone = s.themeMode === 'dark' ? 'dark' : (s.themeMode === 'light' ? 'light' : (isSystemDark ? 'dark' : 'light'));

    if (intensity <= 0 || s.themeNeutral === 'transparent') {
      return { css: 'transparent', previewCss: 'transparent', effectiveLum: null, alpha: 0, tone };
    }

    // Pure clean alpha opacity (0..1) — preserves crisp color purity at every level
    const alpha = +(intensity / 100).toFixed(2);

    if (s.themeNeutral && s.themeNeutral.startsWith('#')) {
      const lum = hexLuminance(s.themeNeutral);
      return {
        css: rgbaFromHex(s.themeNeutral, alpha),
        previewCss: rgbaFromHex(s.themeNeutral, Math.min(0.42, alpha)),
        effectiveLum: lum,
        alpha,
        tone,
      };
    }

    const { baseHue, pucks } = getHarmonyPucks();
    const colors = pucks.map((p) => polarToColorInfo(p.hue, p.r, tone));
    const avgLum = colors.reduce((acc, c) => acc + c.lum, 0) / colors.length;
    const gradAngle = Math.round((baseHue + 90) % 360);

    if (colors.length === 1) {
      return {
        css: colors[0].bg(alpha),
        previewCss: `linear-gradient(180deg, transparent 0%, ${colors[0].bg(0.36)} 100%)`,
        effectiveLum: avgLum,
        alpha,
        tone,
      };
    }

    if (colors.length === 2) {
      // OKLab perceptual interpolation eliminates muddy grey midpoints in complementary gradients!
      return {
        css: `linear-gradient(${gradAngle}deg in oklab, ${colors[0].bg(alpha)} 0%, ${colors[1].bg(alpha)} 100%)`,
        previewCss: `linear-gradient(180deg in oklab, transparent 0%, ${colors[0].bg(0.28)} 52%, ${colors[1].bg(0.38)} 100%)`,
        effectiveLum: avgLum,
        alpha,
        tone,
      };
    }

    // 3-puck split-complementary blend in OKLab space: crisp dominant base + clean dual radial accents
    const rad1 = (((baseHue + 150) % 360) * Math.PI) / 180;
    const rad2 = (((baseHue + 210) % 360) * Math.PI) / 180;
    const x1 = Math.round(50 + Math.cos(rad1) * 38);
    const y1 = Math.round(50 + Math.sin(rad1) * 38);
    const x2 = Math.round(50 + Math.cos(rad2) * 38);
    const y2 = Math.round(50 + Math.sin(rad2) * 38);
    return {
      css: `radial-gradient(circle at ${x1}% ${y1}% in oklab, ${colors[1].bg(+(alpha * 0.62).toFixed(2))} 0%, transparent 62%), radial-gradient(circle at ${x2}% ${y2}% in oklab, ${colors[2].bg(+(alpha * 0.62).toFixed(2))} 0%, transparent 62%), ${colors[0].bg(alpha)}`,
      previewCss: `linear-gradient(180deg in oklab, transparent 0%, ${colors[0].bg(0.3)} 52%, ${colors[1].bg(0.36)} 100%)`,
      effectiveLum: colors[0].lum * 0.65 + colors[1].lum * 0.175 + colors[2].lum * 0.175,
      alpha,
      tone,
    };
  }

  function getEffectiveTone() {
    const isSystemDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const m = state.settings.themeMode || 'auto';
    return m === 'dark' ? 'dark' : (m === 'light' ? 'light' : (isSystemDark ? 'dark' : 'light'));
  }

  function applySettings() {
    const s = state.settings;
    const isSystemDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const active = typeof s.themeIntensity === 'number' && s.themeIntensity > 0;
    const intensity = active ? 100 : 0;
    const { count, pucks } = getHarmonyPucks();

    const { css, previewCss, effectiveLum, alpha, tone } = buildThemeBackground(intensity);
    dom.bgLayer.style.background = css;
    dom.themeBottom.style.background = previewCss;

    // Auto contrast tone based on perceptual luminance of active background
    if (effectiveLum === null || alpha < 0.25) {
      document.body.removeAttribute('data-tone');
    } else {
      const sysLum = isSystemDark ? 0.13 : 0.96;
      const blendedLum = effectiveLum * alpha + sysLum * (1 - alpha);
      document.body.setAttribute('data-tone', blendedLum < 0.56 ? 'dark' : 'light');
    }

    // Keep Theme Studio popover surface locked to chosen Light/Dark/Auto mode (not inverted by sidebar color!)
    dom.settingsPanel.setAttribute('data-ui-mode', tone);

    // Sync top mode buttons (Auto / Light / Dark)
    dom.themeModes.querySelectorAll('.theme-mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === (s.themeMode || 'auto'));
    });

    // Sync - / + count buttons (1 = solid, 2 = symmetric, 3 = split-complementary)
    dom.btnRemovePuck.disabled = count <= 1;
    dom.btnAddPuck.disabled = count >= 3;

    renderThemePucks(pucks, tone);
    renderThemeSwatches(tone);
  }

  function renderThemePucks(pucks, tone) {
    const layer = dom.themePucksLayer;
    layer.innerHTML = '';

    pucks.forEach((p, idx) => {
      const info = polarToColorInfo(p.hue, p.r, tone);
      const puck = document.createElement('div');
      puck.className = 'theme-puck' + (idx === 0 ? ' active' : '');
      puck.style.left = `calc(50% + ${p.dx.toFixed(1)}px)`;
      puck.style.top = `calc(50% + ${p.dy.toFixed(1)}px)`;
      puck.style.background = info.puck;
      puck.dataset.idx = String(idx);
      layer.appendChild(puck);
    });
  }

  function renderThemeSwatches(tone = getEffectiveTone()) {
    const bar = dom.themeSwatches;
    bar.innerHTML = '';
    const page = SWATCH_PAGES[swatchPage] || SWATCH_PAGES[0];

    if (page.kind === 'neutral') {
      page.items.forEach((sw) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isTransparent = sw.value === 'transparent';
        btn.className = 'swatch-dot' + (isTransparent ? ' is-transparent' : '');
        if (!isTransparent) btn.style.background = sw.value;
        btn.title = sw.label;
        btn.addEventListener('click', async () => {
          if (isTransparent) {
            state.settings.themeNeutral = 'transparent';
            state.settings.themeIntensity = 0;
          } else {
            state.settings.themeNeutral = sw.value;
            state.settings.themeIntensity = 100;
          }
          applySettings();
          await saveStorage(true);
        });
        bar.appendChild(btn);
      });
      return;
    }

    // Pure one-click quick color presets — preserves current Light/Dark/Auto mode, exact 1:1 HSL match with main puck!
    page.items.forEach((sw) => {
      const exactColor = polarToColorInfo(sw.hue, sw.radius, tone).puck;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-dot';
      btn.style.background = exactColor;
      btn.title = sw.label;
      btn.addEventListener('click', async () => {
        state.settings.themeNeutral = null;
        state.settings.themeHue = sw.hue;
        state.settings.themeRadius = sw.radius;
        state.settings.themeIntensity = 100;
        applySettings();
        await saveStorage(true);
      });
      bar.appendChild(btn);
    });
  }

  function shiftNeutralHexForTone(hex, targetTone) {
    const rgb = hexToRgb(hex);
    if (!rgb) return hex;
    const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    if (targetTone === 'dark' && lum > 0.52) {
      const v = Math.max(16, Math.round((1 - lum) * 110 + 18));
      const h = v.toString(16).padStart(2, '0');
      return `#${h}${h}${h}`;
    }
    if (targetTone === 'light' && lum < 0.48) {
      const v = Math.min(250, Math.round((1 - lum) * 85 + 165));
      const h = v.toString(16).padStart(2, '0');
      return `#${h}${h}${h}`;
    }
    return hex;
  }

  function bindThemeStudioEvents() {
    // Top mode buttons (Auto / Light / Dark): brighten/darken CURRENT configured color without losing it!
    dom.themeModes.addEventListener('click', async (e) => {
      const btn = e.target.closest('.theme-mode-btn');
      if (!btn) return;
      const newMode = btn.dataset.mode;
      state.settings.themeMode = newMode;
      const effectiveTone = getEffectiveTone();
      if (state.settings.themeNeutral && state.settings.themeNeutral.startsWith('#')) {
        state.settings.themeNeutral = shiftNeutralHexForTone(state.settings.themeNeutral, effectiveTone);
      } else if (state.settings.themeIntensity === 0 && newMode !== 'auto') {
        state.settings.themeNeutral = null;
        state.settings.themeIntensity = 100;
      }
      applySettings();
      await saveStorage(true);
    });

    // Circular Harmony 2D Pad Dragging (never changes Light/Dark/Auto mode)
    let activePadPointerId = null;
    let draggedPuckIdx = 0;

    const updateCircleFromPointer = (clientX, clientY) => {
      const rect = dom.themePad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;

      const distPx = Math.hypot(dx, dy);
      const rawR = Math.min(1, distPx / PAD_ORBIT_RADIUS);
      const deg = (((Math.atan2(dy, dx) * 180) / Math.PI) + 360) % 360;

      const { offsets } = getHarmonyPucks();
      const draggedOff = offsets[draggedPuckIdx] || 0;
      const baseHue = ((deg - draggedOff) % 360 + 360) % 360;

      const primaryR = draggedPuckIdx === 0
        ? rawR
        : Math.max(0, Math.min(1, (rawR - 0.32) / 0.40));

      state.settings.themeNeutral = null;
      state.settings.themeHue = Math.round(baseHue);
      state.settings.themeRadius = +primaryR.toFixed(3);
      state.settings.themeIntensity = 100;

      applySettings();
    };

    dom.themePad.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const puckEl = e.target.closest('.theme-puck');
      draggedPuckIdx = puckEl ? (Number(puckEl.dataset.idx) || 0) : 0;
      activePadPointerId = e.pointerId;
      dom.themePad.classList.add('is-grabbing');
      dom.themePad.setPointerCapture(e.pointerId);
      updateCircleFromPointer(e.clientX, e.clientY);
    });

    dom.themePad.addEventListener('pointermove', (e) => {
      if (activePadPointerId !== e.pointerId) return;
      updateCircleFromPointer(e.clientX, e.clientY);
    });

    const endPadDrag = async (e) => {
      if (activePadPointerId !== e.pointerId) return;
      activePadPointerId = null;
      dom.themePad.classList.remove('is-grabbing');
      try { dom.themePad.releasePointerCapture(e.pointerId); } catch {}
      await saveStorage(true);
    };
    dom.themePad.addEventListener('pointerup', endPadDrag);
    dom.themePad.addEventListener('pointercancel', endPadDrag);

    // - / + Change count (1 solid <-> 2 symmetric <-> 3 split-complementary)
    dom.btnAddPuck.addEventListener('click', async () => {
      const cur = Math.max(1, Math.min(3, Math.round(Number(state.settings.themeCount) || 2)));
      if (cur >= 3) return;
      state.settings.themeCount = cur + 1;
      state.settings.themeNeutral = null;
      state.settings.themeIntensity = 100;
      applySettings();
      await saveStorage(true);
    });

    dom.btnRemovePuck.addEventListener('click', async () => {
      const cur = Math.max(1, Math.min(3, Math.round(Number(state.settings.themeCount) || 2)));
      if (cur <= 1) return;
      state.settings.themeCount = cur - 1;
      state.settings.themeNeutral = null;
      applySettings();
      await saveStorage(true);
    });

    // Swatch pagination (< / > across all 4 pages)
    dom.btnSwatchPrev.addEventListener('click', () => {
      swatchPage = (swatchPage + SWATCH_PAGES.length - 1) % SWATCH_PAGES.length;
      renderThemeSwatches();
    });
    dom.btnSwatchNext.addEventListener('click', () => {
      swatchPage = (swatchPage + 1) % SWATCH_PAGES.length;
      renderThemeSwatches();
    });
  }

  async function loadToggleShortcut() {
    if (!chrome.commands || !chrome.commands.getAll) return;
    try {
      const cmds = await chrome.commands.getAll();
      const toggle = cmds.find((c) => c.name === '_execute_action');
      dom.valToggleShortcut.textContent = (toggle && toggle.shortcut) ? toggle.shortcut : '未设置';
    } catch {
      // ignore
    }
  }

  function toggleSettingsPanel() {
    const open = dom.settingsPanel.classList.contains('hidden');
    closeContextMenu();
    hideSpaceTooltip();
    dom.settingsPanel.classList.toggle('hidden', !open);
    dom.btnSettings.classList.toggle('active', open);
    if (open) {
      // Ensure panel acquires window focus so clicking outside the side panel ALWAYS fires window.blur
      window.focus();
      dom.settingsPanel.focus({ preventScroll: true });
    }
  }

  function closeSettingsPanel() {
    dom.settingsPanel.classList.add('hidden');
    dom.btnSettings.classList.remove('active');
  }

  // =========================================================================
  // Helpers & Smart URL Matching
  // =========================================================================

  function normalizeUrl(url) {
    if (!url) return '';
    return url.replace(/#.*$/, '').replace(/\/+$/, '');
  }

  function parseUrlParts(url) {
    try {
      const u = new URL(url);
      return {
        origin: u.origin,
        pathname: u.pathname.replace(/\/+$/, '') || '/',
      };
    } catch {
      return { origin: '', pathname: '' };
    }
  }

  function isRootLikeUrl(url) {
    const { pathname } = parseUrlParts(url);
    return pathname === '/' || pathname === '/home' || pathname === '/zh' || pathname === '/zh-cn';
  }

  function isUrlActive(bookmarkUrl, allowOriginFallback = false) {
    if (!bookmarkUrl || !state.activeTabUrl) return false;
    const norm = normalizeUrl(bookmarkUrl);
    if (norm === state.activeTabUrl) return true;
    if (allowOriginFallback && isRootLikeUrl(bookmarkUrl)) {
      const { origin } = parseUrlParts(bookmarkUrl);
      if (origin && origin === state.activeTabOrigin) return true;
    }
    return false;
  }

  function isUrlOpenInAnyTab(bookmarkUrl, allowOriginFallback = false) {
    if (!bookmarkUrl) return false;
    const norm = normalizeUrl(bookmarkUrl);
    if (state.openUrlSet.has(norm)) return true;
    if (allowOriginFallback && isRootLikeUrl(bookmarkUrl)) {
      const { origin } = parseUrlParts(bookmarkUrl);
      if (origin && state.openOriginSet.has(origin)) return true;
    }
    return false;
  }

  function findMatchingTab(bookmarkUrl, allowOriginFallback = false) {
    const norm = normalizeUrl(bookmarkUrl);
    const exact = state.tabs.find((t) => normalizeUrl(t.url) === norm);
    if (exact) return exact;
    if (allowOriginFallback && isRootLikeUrl(bookmarkUrl)) {
      const { origin } = parseUrlParts(bookmarkUrl);
      if (origin) {
        return state.tabs.find((t) => parseUrlParts(t.url).origin === origin) || null;
      }
    }
    return null;
  }

  function defaultIconNameForSpace(title) {
    const lower = (title || '').toLowerCase();
    if (lower.includes('code') || lower.includes('dev') || lower.includes('前端')) return 'code';
    if (lower.includes('ai') || lower.includes('llm') || lower.includes('gpt')) return 'sparkle';
    if (lower.includes('company') || lower.includes('work') || lower.includes('公司') || lower.includes('工作')) return 'briefcase';
    if (lower.includes('personal') || lower.includes('home') || lower.includes('日常') || lower.includes('个人')) return 'house';
    if (lower.includes('game') || lower.includes('游戏')) return 'game-controller';
    if (lower.includes('config') || lower.includes('配置') || lower.includes('工具')) return 'sliders-horizontal';
    return 'globe';
  }

  function iconForSpace(space) {
    if (!space) return phosphor('globe');
    const custom = getCustomIconNameForSpace(space);
    if (custom) return phosphor(custom);
    return phosphor(defaultIconNameForSpace(space.title));
  }

  function getCustomIconNameForSpace(space) {
    if (!space) return '';
    const raw =
      state.spaceIcons[space.title] ||
      state.spaceIcons[`name:${space.title}`] ||
      state.spaceIcons[space.id] ||
      '';
    return resolveSpaceIconName(raw);
  }

  function findDuplicateUrlInNode(node, url) {
    if (!node || !url) return null;
    const targetNorm = normalizeUrl(url);
    if (!targetNorm) return null;
    if (node.url) {
      return normalizeUrl(node.url) === targetNorm ? node : null;
    }
    for (const c of node.children || []) {
      const found = findDuplicateUrlInNode(c, url);
      if (found) return found;
    }
    return null;
  }

  function expandAncestorsOfNode(containerNode, targetId) {
    if (!containerNode || !containerNode.children) return false;
    for (const c of containerNode.children) {
      if (c.id === targetId) return true;
      if (!c.url && expandAncestorsOfNode(c, targetId)) {
        state.expandedFolders[c.id] = true;
        return true;
      }
    }
    return false;
  }

  function countUrlsInNode(node) {
    if (!node) return 0;
    if (node.url) return 1;
    return (node.children || []).reduce((acc, c) => acc + countUrlsInNode(c), 0);
  }

  function isDescendant(possibleAncestorNode, targetId) {
    if (!possibleAncestorNode) return false;
    if (possibleAncestorNode.id === targetId) return true;
    for (const c of possibleAncestorNode.children || []) {
      if (isDescendant(c, targetId)) return true;
    }
    return false;
  }

  function findBookmarkNodeById(id) {
    function search(node) {
      if (!node) return null;
      if (node.id === id) return node;
      for (const c of node.children || []) {
        const res = search(c);
        if (res) return res;
      }
      return null;
    }
    if (state.favoritesFolder) {
      const f = search(state.favoritesFolder);
      if (f) return f;
    }
    for (const sp of state.spaces) {
      const res = search(sp.node);
      if (res) return res;
    }
    return null;
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), 1800);
  }

  function buildPortableSpaceIcons() {
    // Store clean Space-title keyed Phosphor Fill icons so Chrome Bookmark Sync works across Mac & Windows
    const clean = {};
    for (const sp of state.spaces) {
      if (sp.isVirtual) continue;
      const ic = getCustomIconNameForSpace(sp);
      if (ic && PHOSPHOR[ic]) clean[sp.title] = ic;
    }
    // Preserve icons for any spaces not currently loaded
    for (const [k, v] of Object.entries(state.spaceIcons)) {
      const resolved = resolveSpaceIconName(v);
      if (!resolved) continue;
      if (k.startsWith('name:')) {
        const nm = k.slice(5);
        if (nm && !clean[nm]) clean[nm] = resolved;
      } else if (!/^\d+$/.test(k) && !clean[k]) {
        clean[k] = resolved;
      }
    }
    return clean;
  }

  function scheduleConfigBookmarkWrite() {
    clearTimeout(configSyncTimer);
    configSyncTimer = setTimeout(async () => {
      if (!state.otherBookmarksId) return;
      const now = Date.now();
      state.configUpdatedAt = now;
      const payload = {
        v: 1,
        updatedAt: now,
        spaceIcons: buildPortableSpaceIcons(),
        settings: state.settings,
      };
      const url = CONFIG_BOOKMARK_PREFIX + encodeURIComponent(JSON.stringify(payload));
      isWritingConfigBookmark = true;
      try {
        if (state.configBookmarkId) {
          try {
            await chrome.bookmarks.update(state.configBookmarkId, {
              title: CONFIG_BOOKMARK_TITLE,
              url,
            });
          } catch {
            state.configBookmarkId = null;
          }
        }
        if (!state.configBookmarkId) {
          const created = await chrome.bookmarks.create({
            parentId: state.otherBookmarksId,
            title: CONFIG_BOOKMARK_TITLE,
            url,
          });
          state.configBookmarkId = created.id;
        }
        await chrome.storage.local.set({ configUpdatedAt: now });
      } catch (err) {
        console.warn('ArcSide config bookmark sync skipped:', err);
      } finally {
        setTimeout(() => { isWritingConfigBookmark = false; }, 220);
      }
    }, 450);
  }

  function syncConfigFromOtherBookmarks(otherBar) {
    if (!otherBar) return;
    state.otherBookmarksId = otherBar.id;
    const cfgNode = (otherBar.children || []).find(
      (c) => c.url && c.url.startsWith(CONFIG_BOOKMARK_PREFIX)
    );
    if (!cfgNode) {
      state.configBookmarkId = null;
      return;
    }
    state.configBookmarkId = cfgNode.id;
    try {
      const raw = decodeURIComponent(cfgNode.url.slice(CONFIG_BOOKMARK_PREFIX.length));
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const remoteTs = Number(parsed.updatedAt) || 1;
      // Apply synced config if it's newer than local (e.g., synced from MacBook / Windows!)
      if (remoteTs > state.configUpdatedAt) {
        state.configUpdatedAt = remoteTs;
        if (parsed.spaceIcons && typeof parsed.spaceIcons === 'object') {
          state.spaceIcons = { ...state.spaceIcons, ...parsed.spaceIcons };
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          state.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
          applySettings();
        }
        chrome.storage.local.set({
          configUpdatedAt: state.configUpdatedAt,
          spaceIcons: state.spaceIcons,
          settings: state.settings,
        }).catch(() => {});
      }
    } catch {
      // ignore malformed bookmark
    }
  }

  async function saveStorage(syncToBookmark = false) {
    const localData = {
      activeSpaceId: state.activeSpaceId,
      expandedFolders: state.expandedFolders,
      settings: state.settings,
      spaceIcons: state.spaceIcons,
      configUpdatedAt: state.configUpdatedAt,
    };
    await chrome.storage.local.set(localData);
    if (syncToBookmark) {
      if (chrome.storage.sync) {
        chrome.storage.sync.set({
          settings: state.settings,
          spaceIcons: buildPortableSpaceIcons(),
        }).catch(() => {});
      }
      scheduleConfigBookmarkWrite();
    }
  }

  async function loadStorage() {
    const localSaved = await chrome.storage.local.get([
      'activeSpaceId', 'expandedFolders', 'settings', 'spaceIcons', 'configUpdatedAt',
    ]);
    let syncSaved = {};
    if (chrome.storage.sync) {
      try {
        syncSaved = await chrome.storage.sync.get(['settings', 'spaceIcons']);
      } catch {
        syncSaved = {};
      }
    }
    if (localSaved.activeSpaceId) state.activeSpaceId = localSaved.activeSpaceId;
    if (localSaved.configUpdatedAt) state.configUpdatedAt = Number(localSaved.configUpdatedAt) || 0;
    if (localSaved.expandedFolders && typeof localSaved.expandedFolders === 'object') {
      state.expandedFolders = localSaved.expandedFolders;
    }
    const mergedIcons = {
      ...(localSaved.spaceIcons && typeof localSaved.spaceIcons === 'object' ? localSaved.spaceIcons : {}),
      ...(syncSaved.spaceIcons && typeof syncSaved.spaceIcons === 'object' ? syncSaved.spaceIcons : {}),
    };
    state.spaceIcons = mergedIcons;
    const mergedSettings = {
      ...DEFAULT_SETTINGS,
      ...(localSaved.settings && typeof localSaved.settings === 'object' ? localSaved.settings : {}),
      ...(syncSaved.settings && typeof syncSaved.settings === 'object' ? syncSaved.settings : {}),
    };
    state.settings = mergedSettings;

    if (chrome.storage.session) {
      try {
        const sess = await chrome.storage.session.get(['tabBindings']);
        if (sess.tabBindings && typeof sess.tabBindings === 'object') {
          state.tabToBookmark = new Map(
            Object.entries(sess.tabBindings).map(([k, v]) => [Number(k), v])
          );
        }
      } catch {
        // ignore
      }
    }
  }

  function saveSessionBindings() {
    if (!chrome.storage.session) return;
    const obj = {};
    for (const [tabId, bmId] of state.tabToBookmark.entries()) {
      obj[String(tabId)] = bmId;
    }
    chrome.storage.session.set({ tabBindings: obj }).catch(() => {});
  }

  function collectUrlsRecursive(node, out) {
    if (!node) return;
    if (node.url) {
      out.push(node);
      return;
    }
    for (const c of node.children || []) {
      collectUrlsRecursive(c, out);
    }
  }

  function reconcilePinnedTabs() {
    const liveTabById = new Map(state.tabs.map((t) => [t.id, t]));
    const favNodes = (state.favoritesFolder?.children || []).filter((c) => Boolean(c.url));
    const spaceNodes = [];
    const activeSp = getActiveSpace();
    if (activeSp) collectUrlsRecursive(activeSp.node, spaceNodes);
    for (const sp of state.spaces) {
      if (activeSp && sp.id === activeSp.id) continue;
      collectUrlsRecursive(sp.node, spaceNodes);
    }

    const validBookmarkIds = new Set([
      ...favNodes.map((n) => n.id),
      ...spaceNodes.map((n) => n.id),
    ]);

    // Prune dead tab bindings
    let bindingsDirty = false;
    for (const [tabId, bmId] of state.tabToBookmark.entries()) {
      if (!liveTabById.has(tabId) || !validBookmarkIds.has(bmId)) {
        state.tabToBookmark.delete(tabId);
        bindingsDirty = true;
      }
    }
    if (bindingsDirty) saveSessionBindings();

    const bmToTab = new Map();
    const ownedTabs = new Set();

    // Pass 1: explicit tab -> bookmark bindings (tabs opened from a Favorite / Bookmark)
    for (const [tabId, bmId] of state.tabToBookmark.entries()) {
      const tab = liveTabById.get(tabId);
      if (tab && !bmToTab.has(bmId)) {
        bmToTab.set(bmId, tab);
        ownedTabs.add(tabId);
      }
    }

    // Pass 2: match remaining tabs to Favorites (exact URL first, then root-like origin)
    for (const fav of favNodes) {
      if (bmToTab.has(fav.id)) continue;
      const norm = normalizeUrl(fav.url);
      let match = state.tabs.find((t) => !ownedTabs.has(t.id) && normalizeUrl(t.url || t.pendingUrl) === norm);
      if (!match && isRootLikeUrl(fav.url)) {
        const { origin } = parseUrlParts(fav.url);
        if (origin) {
          match = state.tabs.find((t) => !ownedTabs.has(t.id) && parseUrlParts(t.url || t.pendingUrl).origin === origin);
        }
      }
      if (match) {
        bmToTab.set(fav.id, match);
        ownedTabs.add(match.id);
      }
    }

    // Pass 3: match remaining tabs to Pinned Bookmarks across spaces (active space first)
    for (const bm of spaceNodes) {
      if (bmToTab.has(bm.id)) continue;
      const norm = normalizeUrl(bm.url);
      const match = state.tabs.find((t) => !ownedTabs.has(t.id) && normalizeUrl(t.url || t.pendingUrl) === norm);
      if (match) {
        bmToTab.set(bm.id, match);
        ownedTabs.add(match.id);
      }
    }

    state.bookmarkToTab = bmToTab;
    state.ownedTabIds = ownedTabs;
  }

  // =========================================================================
  // Data Loading (Bookmarks & Live Tabs)
  // =========================================================================

  function pickBookmarksBar(rootChildren) {
    const bars = rootChildren.filter((n) =>
      n.folderType === 'bookmarks-bar' ||
      n.id === '1' ||
      /^(bookmarks bar|书签栏)$/i.test((n.title || '').trim())
    );
    const nonEmptySynced = bars.find((b) => b.syncing && (b.children || []).length > 0);
    if (nonEmptySynced) return nonEmptySynced;
    const nonEmpty = bars.find((b) => (b.children || []).length > 0);
    if (nonEmpty) return nonEmpty;
    const synced = bars.find((b) => b.syncing);
    if (synced) return synced;
    return bars[0] || rootChildren[0];
  }

  function pickOtherBookmarks(rootChildren) {
    const others = rootChildren.filter((n) =>
      n.folderType === 'other' ||
      n.id === '2' ||
      /^(other bookmarks|其他书签)$/i.test((n.title || '').trim())
    );
    return others.find((o) => o.syncing) || others[0] || null;
  }

  async function refreshBookmarks() {
    if (drag.active || isWritingConfigBookmark) return;
    const tree = await chrome.bookmarks.getTree();
    const root = tree[0];
    const bar = pickBookmarksBar(root.children || []);
    const otherBar = pickOtherBookmarks(root.children || []);
    if (otherBar) syncConfigFromOtherBookmarks(otherBar);
    if (!bar) return;

    state.bookmarksBarId = bar.id;
    const barChildren = bar.children || [];

    state.favoritesFolder = barChildren.find(
      (c) => !c.url && (c.title || '').trim().toLowerCase() === 'favorites'
    ) || null;

    const spaceFolders = barChildren.filter(
      (c) => !c.url && (!state.favoritesFolder || c.id !== state.favoritesFolder.id)
    );
    const looseBookmarks = barChildren.filter((c) => Boolean(c.url));

    state.spaces = spaceFolders.map((folder) => ({
      id: folder.id,
      title: folder.title || 'Untitled',
      node: folder,
      isVirtual: false,
    }));

    if (looseBookmarks.length > 0 || state.spaces.length === 0) {
      state.spaces.push({
        id: '__root_loose__',
        title: 'Home',
        node: { id: bar.id, title: 'Home', children: looseBookmarks },
        isVirtual: true,
      });
    }

    if (!state.activeSpaceId || !state.spaces.some((s) => s.id === state.activeSpaceId)) {
      state.activeSpaceId = state.spaces[0]?.id || null;
    }

    reconcilePinnedTabs();
    renderAll();
  }

  async function refreshTabs(scrollToActive = false) {
    if (drag.active) return;
    const tabs = await chrome.tabs.query({ currentWindow: true });
    state.tabs = tabs;
    const active = tabs.find((t) => t.active);
    state.activeTabId = active ? active.id : null;
    const activeRawUrl = active ? (active.url || active.pendingUrl || '') : '';
    state.activeTabUrl = normalizeUrl(activeRawUrl);
    state.activeTabOrigin = parseUrlParts(activeRawUrl).origin;

    const urlSet = new Set();
    const originSet = new Set();
    for (const t of tabs) {
      const u = t.url || t.pendingUrl || '';
      const norm = normalizeUrl(u);
      if (norm) urlSet.add(norm);
      const { origin } = parseUrlParts(u);
      if (origin) originSet.add(origin);
    }
    state.openUrlSet = urlSet;
    state.openOriginSet = originSet;

    reconcilePinnedTabs();
    renderFavorites();
    renderBookmarkTree();
    renderTabs();

    // Only auto-scroll bottom tabs list if the active tab actually lives in the unpinned list
    if (scrollToActive && state.activeTabId && !state.ownedTabIds.has(state.activeTabId)) {
      const activeEl = dom.tabsList.querySelector('.tab-row.is-active');
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function scheduleBookmarkRefresh() {
    clearTimeout(bookmarkRefreshTimer);
    bookmarkRefreshTimer = setTimeout(refreshBookmarks, 80);
  }

  function scheduleTabRefresh(immediate = false, scrollToActive = false) {
    clearTimeout(tabRefreshTimer);
    if (immediate) {
      refreshTabs(scrollToActive);
      return;
    }
    tabRefreshTimer = setTimeout(() => refreshTabs(scrollToActive), 30);
  }

  // =========================================================================
  // Arc-style Pointer Drag Engine (Morphing Ghost + Anti-Jitter FLIP)
  // =========================================================================

  function attachPointerDrag(el, metaFn) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, a')) return;
      const meta = metaFn();
      drag.pending = {
        ...meta,
        startX: e.clientX,
        startY: e.clientY,
        sourceEl: el,
      };
      drag.lastClientX = e.clientX;
      drag.lastClientY = e.clientY;
    });
  }

  function updateFavoritesColumns(count) {
    dom.favoritesGrid.style.gridTemplateColumns = count > 6
      ? 'repeat(4, minmax(0, 1fr))'
      : 'repeat(3, minmax(0, 1fr))';
  }

  function flipFavoritesGrid(mutateDomFn) {
    const tiles = Array.from(dom.favoritesGrid.querySelectorAll('.fav-tile:not(.drag-source-hidden)'));
    const firstRects = new Map();
    for (const tile of tiles) {
      firstRects.set(tile, tile.getBoundingClientRect());
      tile.style.transition = 'none';
      tile.style.transform = '';
    }

    mutateDomFn();

    const moved = [];
    for (const tile of tiles) {
      const first = firstRects.get(tile);
      const last = tile.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        tile.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        moved.push(tile);
      } else {
        tile.style.transition = '';
      }
    }

    if (moved.length > 0) {
      void dom.favoritesGrid.offsetWidth;
      for (const tile of moved) {
        tile.style.transition = 'transform 340ms cubic-bezier(0.2, 0.85, 0.25, 1)';
        tile.style.transform = 'translate3d(0, 0, 0)';
      }
    }
  }

  function computeFavInsertIndex(x, y) {
    const visibleCount = dom.favoritesGrid.querySelectorAll('.fav-tile:not(.drag-source-hidden)').length;
    if (visibleCount === 0) return 0;

    const totalSlots = visibleCount + 1;
    const cols = totalSlots > 6 ? 4 : 3;
    const gridRect = dom.favoritesGrid.getBoundingClientRect();
    const gap = 8;
    const rowPitch = 46 + gap;
    const colPitch = (gridRect.width + gap) / cols;

    const col = Math.max(0, Math.min(cols - 1, Math.floor((x - gridRect.left) / Math.max(1, colPitch))));
    const row = Math.max(0, Math.floor((y - gridRect.top) / rowPitch));
    return Math.max(0, Math.min(visibleCount, row * cols + col));
  }

  function placeFavPlaceholder(idx) {
    if (!drag.placeholderEl) {
      const ph = document.createElement('div');
      ph.className = 'fav-placeholder';
      drag.placeholderEl = ph;
    }
    const visibleTiles = Array.from(dom.favoritesGrid.querySelectorAll('.fav-tile:not(.drag-source-hidden)'));
    const clampedIdx = Math.max(0, Math.min(idx, visibleTiles.length));
    if (drag.placeholderEl.parentElement === dom.favoritesGrid && drag.favIndex === clampedIdx) {
      return;
    }

    drag.favIndex = clampedIdx;
    flipFavoritesGrid(() => {
      const hint = dom.favoritesGrid.querySelector('.fav-empty-hint');
      if (hint) hint.remove();
      const refNode = visibleTiles[clampedIdx] || null;
      dom.favoritesGrid.insertBefore(drag.placeholderEl, refNode);
      updateFavoritesColumns(visibleTiles.length + 1);
    });
  }

  function removeFavPlaceholder() {
    if (!drag.placeholderEl || !drag.placeholderEl.parentElement) return;
    drag.favIndex = -1;
    flipFavoritesGrid(() => {
      drag.placeholderEl.remove();
      const visibleCount = dom.favoritesGrid.querySelectorAll('.fav-tile:not(.drag-source-hidden)').length;
      updateFavoritesColumns(visibleCount);
    });
  }

  function positionGhost(x, y) {
    const ghost = dom.dragGhost;
    if (drag.mode === 'fav') {
      ghost.style.transform = `translate3d(${Math.round(x - 41)}px, ${Math.round(y - 23)}px, 0)`;
    } else {
      ghost.style.transform = `translate3d(${Math.round(x - 26)}px, ${Math.round(y - 17)}px, 0)`;
    }
  }

  function setGhostMode(mode) {
    if (drag.mode === mode) return;
    drag.mode = mode;
    dom.dragGhost.classList.toggle('mode-fav', mode === 'fav');
    dom.dragGhost.classList.toggle('mode-row', mode === 'row');
  }

  function clearListDropIndicators() {
    document.querySelectorAll('.drag-before, .drag-after, .drag-inside, .drag-over-root')
      .forEach((el) => el.classList.remove('drag-before', 'drag-after', 'drag-inside', 'drag-over-root'));
  }

  function clearFolderHoverTimer() {
    clearTimeout(drag.hoverFolderTimer);
    drag.hoverFolderTimer = null;
    drag.hoverFolderId = null;
  }

  function startActiveDrag(e) {
    const p = drag.pending;
    drag.active = true;
    drag.suppressClick = true;
    drag.dropTarget = null;
    drag.favIndex = -1;
    closeContextMenu();
    closeSettingsPanel();
    hideSpaceTooltip();
    document.body.classList.add('is-dragging');

    // Use currently loaded img src & monochrome contrast classes from sourceEl so ghost matches exact visible icon
    const sourceImg = p.sourceEl.querySelector('img');
    dom.dragGhostFav.src = (sourceImg && sourceImg.src) ? sourceImg.src : (p.favSrc || ICONS.fallbackFav);
    dom.dragGhostFav.classList.toggle('fav-mono-light', Boolean(sourceImg && sourceImg.classList.contains('fav-mono-light')));
    dom.dragGhostFav.classList.toggle('fav-mono-dark', Boolean(sourceImg && sourceImg.classList.contains('fav-mono-dark')));
    dom.dragGhostFav.onerror = () => { dom.dragGhostFav.src = ICONS.fallbackFav; };
    dom.dragGhostTitle.textContent = p.title || p.url || '';
    dom.dragGhost.classList.remove('hidden', 'settling', 'mode-fav', 'mode-row');

    if (p.fromFavorites) {
      drag.mode = 'fav';
      dom.dragGhost.classList.add('mode-fav');
      const tiles = Array.from(dom.favoritesGrid.querySelectorAll('.fav-tile'));
      const origIdx = tiles.indexOf(p.sourceEl);
      p.sourceEl.classList.add('drag-source-hidden');
      placeFavPlaceholder(origIdx >= 0 ? origIdx : 0);
    } else {
      drag.mode = 'row';
      dom.dragGhost.classList.add('mode-row');
      p.sourceEl.classList.add('drag-source-dim');
    }

    positionGhost(e.clientX, e.clientY);
    startAutoScrollLoop();
  }

  function startAutoScrollLoop() {
    cancelAnimationFrame(drag.scrollRaf);
    const step = () => {
      if (!drag.active) return;
      const rect = dom.mainScroll.getBoundingClientRect();
      const y = drag.lastClientY;
      if (y > rect.top && y < rect.top + 34) {
        dom.mainScroll.scrollTop -= 6;
      } else if (y < rect.bottom && y > rect.bottom - 34) {
        dom.mainScroll.scrollTop += 6;
      }
      drag.scrollRaf = requestAnimationFrame(step);
    };
    drag.scrollRaf = requestAnimationFrame(step);
  }

  function handleDragMove(e) {
    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;

    if (!drag.active) {
      if (!drag.pending) return;
      const dist = Math.hypot(e.clientX - drag.pending.startX, e.clientY - drag.pending.startY);
      if (dist < 5) return;
      startActiveDrag(e);
    }

    const p = drag.pending;
    const x = e.clientX;
    const y = e.clientY;

    const favRect = dom.favoritesSection.getBoundingClientRect();
    const inFavZone =
      p.kind !== 'folder' &&
      x >= favRect.left - 4 &&
      x <= favRect.right + 4 &&
      y >= favRect.top - 8 &&
      y <= favRect.bottom + 8;

    if (inFavZone) {
      setGhostMode('fav');
      positionGhost(x, y);
      clearListDropIndicators();
      clearFolderHoverTimer();

      const idx = computeFavInsertIndex(x, y);
      placeFavPlaceholder(idx);
      drag.dropTarget = { zone: 'favorites', favIndex: idx };
      return;
    }

    setGhostMode('row');
    positionGhost(x, y);
    removeFavPlaceholder();
    clearListDropIndicators();

    const under = document.elementFromPoint(x, y);
    if (!under) {
      clearFolderHoverTimer();
      drag.dropTarget = null;
      return;
    }

    const rowEl = under.closest('.folder-row, .bookmark-row, .tab-row');
    if (rowEl && rowEl !== p.sourceEl) {
      const rect = rowEl.getBoundingClientRect();
      const ratio = (y - rect.top) / Math.max(1, rect.height);

      if (rowEl.classList.contains('folder-row')) {
        const folderId = rowEl.dataset.id;
        if (ratio > 0.24 && ratio < 0.76) {
          rowEl.classList.add('drag-inside');
          drag.dropTarget = { zone: 'folder', id: folderId, pos: 'inside' };

          const group = rowEl.closest('.folder-group');
          if (group && !group.classList.contains('open')) {
            if (drag.hoverFolderId !== folderId) {
              clearFolderHoverTimer();
              drag.hoverFolderId = folderId;
              drag.hoverFolderTimer = setTimeout(async () => {
                if (!drag.active || drag.hoverFolderId !== folderId) return;
                group.classList.add('open');
                const iconEl = rowEl.querySelector('.folder-icon');
                if (iconEl) iconEl.innerHTML = ICONS.folderOpen;
                state.expandedFolders[folderId] = true;
                await saveStorage();
              }, 450);
            }
          }
          return;
        }
        clearFolderHoverTimer();
        const pos = ratio < 0.5 ? 'before' : 'after';
        rowEl.classList.add(pos === 'before' ? 'drag-before' : 'drag-after');
        drag.dropTarget = { zone: 'bookmark', id: folderId, pos };
        return;
      }

      clearFolderHoverTimer();

      if (rowEl.classList.contains('bookmark-row')) {
        const pos = ratio < 0.5 ? 'before' : 'after';
        rowEl.classList.add(pos === 'before' ? 'drag-before' : 'drag-after');
        drag.dropTarget = { zone: 'bookmark', id: rowEl.dataset.id, pos };
        return;
      }

      if (rowEl.classList.contains('tab-row') && p.kind === 'tab') {
        const pos = ratio < 0.5 ? 'before' : 'after';
        rowEl.classList.add(pos === 'before' ? 'drag-before' : 'drag-after');
        drag.dropTarget = { zone: 'tab', tabId: Number(rowEl.dataset.tabId), pos };
        return;
      }
    }

    clearFolderHoverTimer();

    if (under.closest('#bookmarkTree') || under.closest('#pinnedSection')) {
      dom.bookmarkTree.classList.add('drag-over-root');
      drag.dropTarget = { zone: 'space-root' };
      return;
    }

    drag.dropTarget = null;
  }

  async function settleGhostToElement(targetEl) {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const ghost = dom.dragGhost;
    ghost.classList.add('settling');
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.transform = `translate3d(${Math.round(rect.left)}px, ${Math.round(rect.top)}px, 0)`;
    await new Promise((resolve) => setTimeout(resolve, 225));
  }

  function resetDragVisuals() {
    cancelAnimationFrame(drag.scrollRaf);
    clearFolderHoverTimer();
    clearListDropIndicators();
    document.body.classList.remove('is-dragging');

    if (drag.pending?.sourceEl) {
      drag.pending.sourceEl.classList.remove('drag-source-hidden', 'drag-source-dim');
    }
    if (drag.placeholderEl?.parentElement) {
      drag.placeholderEl.remove();
    }
    dom.dragGhost.classList.add('hidden');
    dom.dragGhost.classList.remove('settling', 'mode-fav', 'mode-row');
    dom.dragGhost.style.width = '';
    dom.dragGhost.style.height = '';
    dom.dragGhost.style.transform = '';

    drag.pending = null;
    drag.active = false;
    drag.dropTarget = null;
    drag.favIndex = -1;
    setTimeout(() => { drag.suppressClick = false; }, 120);
  }

  async function finishDrag() {
    if (!drag.active) {
      drag.pending = null;
      return;
    }

    const payload = drag.pending;
    const target = drag.dropTarget;
    const placeholder = drag.placeholderEl;

    if (target?.zone === 'favorites' && placeholder?.parentElement) {
      await settleGhostToElement(placeholder);
    }

    resetDragVisuals();

    if (!target) {
      await refreshBookmarks();
      await refreshTabs(false);
      return;
    }

    try {
      if (target.zone === 'favorites') {
        const favId = await ensureFavoritesFolder();
        const favItems = (state.favoritesFolder?.children || []).filter((c) => Boolean(c.url));
        const visibleFavs = payload.fromFavorites
          ? favItems.filter((c) => c.id !== payload.id)
          : favItems;

        let targetBookmarkIndex;
        if (target.favIndex >= visibleFavs.length) {
          targetBookmarkIndex = (state.favoritesFolder?.children || []).length;
        } else {
          targetBookmarkIndex = visibleFavs[target.favIndex].index;
        }

        if (payload.kind === 'tab') {
          if (!payload.url || payload.url.startsWith('chrome://newtab')) {
            showToast('无法收藏空白页');
          } else {
            const dupFav = findDuplicateUrlInNode(state.favoritesFolder, payload.url);
            if (dupFav) {
              state.tabToBookmark.set(payload.id, dupFav.id);
              saveSessionBindings();
              showToast('该网页已在 Favorites 中');
            } else {
              const created = await chrome.bookmarks.create({
                parentId: favId,
                index: targetBookmarkIndex,
                title: payload.title || payload.url,
                url: payload.url,
              });
              state.tabToBookmark.set(payload.id, created.id);
              saveSessionBindings();
              showToast('已置顶到 Favorites');
            }
          }
        } else if (payload.kind === 'bookmark') {
          const [dragged] = await chrome.bookmarks.get(payload.id);
          let idx = targetBookmarkIndex;
          if (dragged.parentId === favId && dragged.index < idx) {
            idx -= 1;
          }
          await chrome.bookmarks.move(payload.id, { parentId: favId, index: Math.max(0, idx) });
          if (!payload.fromFavorites) showToast('已移入 Favorites');
        }
      } else if (target.zone === 'folder' && target.pos === 'inside') {
        if (payload.kind === 'tab') {
          if (!payload.url || payload.url.startsWith('chrome://newtab')) {
            showToast('无法收藏空白页');
          } else {
            const folderNode = findBookmarkNodeById(target.id);
            const dup = findDuplicateUrlInNode(folderNode, payload.url);
            if (dup) {
              state.tabToBookmark.set(payload.id, dup.id);
              saveSessionBindings();
              state.expandedFolders[target.id] = true;
              await saveStorage();
              showToast('该网页已在此文件夹中');
            } else {
              const created = await chrome.bookmarks.create({
                parentId: target.id,
                title: payload.title || payload.url,
                url: payload.url,
              });
              state.tabToBookmark.set(payload.id, created.id);
              saveSessionBindings();
              state.expandedFolders[target.id] = true;
              await saveStorage();
              showToast('已收藏到文件夹');
            }
          }
        } else {
          if (payload.kind === 'folder') {
            const draggedNode = findBookmarkNodeById(payload.id);
            if (draggedNode && isDescendant(draggedNode, target.id)) {
              showToast('不能将文件夹拖入自身子目录');
              await refreshBookmarks();
              return;
            }
          }
          await chrome.bookmarks.move(payload.id, { parentId: target.id });
          state.expandedFolders[target.id] = true;
          await saveStorage();
        }
      } else if (target.zone === 'bookmark') {
        const [targetBm] = await chrome.bookmarks.get(target.id);
        const dropBefore = target.pos === 'before';
        if (payload.kind === 'tab') {
          if (!payload.url || payload.url.startsWith('chrome://newtab')) {
            showToast('无法收藏空白页');
          } else {
            const parentNode = findBookmarkNodeById(targetBm.parentId);
            const dup = findDuplicateUrlInNode(parentNode, payload.url);
            if (dup) {
              state.tabToBookmark.set(payload.id, dup.id);
              saveSessionBindings();
              showToast('该网页已在此目录中');
            } else {
              const idx = dropBefore ? targetBm.index : targetBm.index + 1;
              const created = await chrome.bookmarks.create({
                parentId: targetBm.parentId,
                index: idx,
                title: payload.title || payload.url,
                url: payload.url,
              });
              state.tabToBookmark.set(payload.id, created.id);
              saveSessionBindings();
              showToast('已收藏到书签');
            }
          }
        } else {
          if (payload.kind === 'folder') {
            const draggedNode = findBookmarkNodeById(payload.id);
            if (draggedNode && isDescendant(draggedNode, targetBm.parentId)) {
              showToast('不能将文件夹拖入自身子目录');
              await refreshBookmarks();
              return;
            }
          }
          const [dragged] = await chrome.bookmarks.get(payload.id);
          let idx = dropBefore ? targetBm.index : targetBm.index + 1;
          if (dragged.parentId === targetBm.parentId && dragged.index < idx) {
            idx -= 1;
          }
          await chrome.bookmarks.move(payload.id, { parentId: targetBm.parentId, index: Math.max(0, idx) });
        }
      } else if (target.zone === 'space-root') {
        const sp = getActiveSpace();
        if (sp) {
          if (payload.kind === 'tab') {
            await pinTabToCurrentSpace({ id: payload.id, url: payload.url, title: payload.title }, null);
          } else {
            await chrome.bookmarks.move(payload.id, { parentId: sp.node.id });
          }
        }
      } else if (target.zone === 'tab' && payload.kind === 'tab') {
        const targetTab = state.tabs.find((t) => t.id === target.tabId);
        if (targetTab && targetTab.id !== payload.id) {
          let idx = target.pos === 'before' ? targetTab.index : targetTab.index + 1;
          if (payload.index < idx) idx -= 1;
          await chrome.tabs.move(payload.id, { index: Math.max(0, idx) });
        }
      }
    } catch (err) {
      console.error('Drop failed:', err);
      showToast('移动失败');
    }

    await refreshBookmarks();
    await refreshTabs(false);
  }

  function cancelDrag() {
    if (!drag.active && !drag.pending) return;
    resetDragVisuals();
    refreshBookmarks();
    refreshTabs(false);
  }

  // =========================================================================
  // Rendering
  // =========================================================================

  function getActiveSpace() {
    return state.spaces.find((s) => s.id === state.activeSpaceId) || state.spaces[0] || null;
  }

  function renderAll() {
    renderFavorites();
    renderSpaceHeader();
    renderBookmarkTree();
    renderTabs();
    renderSpaceDock();
  }

  function renderFavorites() {
    const grid = dom.favoritesGrid;
    grid.innerHTML = '';

    const favItems = (state.favoritesFolder?.children || []).filter((c) => Boolean(c.url));
    dom.favoritesSection.classList.toggle('empty', favItems.length === 0);

    if (favItems.length === 0) {
      const hint = document.createElement('div');
      hint.className = 'fav-empty-hint';
      hint.textContent = '拖拽常用网页到此处置顶收藏';
      grid.appendChild(hint);
      updateFavoritesColumns(0);
      return;
    }

    updateFavoritesColumns(favItems.length);

    for (const item of favItems) {
      const boundTab = state.bookmarkToTab.get(item.id) || null;
      const isActive = Boolean(boundTab && boundTab.id === state.activeTabId);
      const tile = document.createElement('div');
      tile.className = 'fav-tile';
      if (isActive) tile.classList.add('is-active');
      tile.title = `${item.title || item.url}\n${item.url}`;
      tile.dataset.id = item.id;
      tile.dataset.parentId = item.parentId;

      const img = createFaviconImg(item.url, null, 64);
      img.className = '';
      tile.appendChild(img);

      tile.addEventListener('click', (e) => {
        if (drag.suppressClick) return;
        openOrFocusBookmark(item, e.metaKey || e.ctrlKey, true);
      });
      tile.addEventListener('auxclick', (e) => {
        if (e.button === 1) {
          e.preventDefault();
          openOrFocusBookmark(item, true, true);
        }
      });
      tile.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showBookmarkContextMenu(e, item, true);
      });

      attachPointerDrag(tile, () => ({
        kind: 'bookmark',
        id: item.id,
        parentId: item.parentId,
        url: item.url,
        title: item.title || item.url,
        favSrc: resolveFavSrc(item.url),
        fromFavorites: true,
      }));

      grid.appendChild(tile);
    }
  }

  function renderSpaceHeader() {
    const space = getActiveSpace();
    if (!space) {
      dom.spaceTitle.textContent = 'Bookmarks';
      dom.spaceCount.textContent = '';
      dom.spaceIconBadge.innerHTML = ICONS.spaceDefault;
      return;
    }
    dom.spaceTitle.textContent = space.title;
    dom.spaceIconBadge.innerHTML = iconForSpace(space);
    const total = countUrlsInNode(space.node);
    dom.spaceCount.textContent = total > 0 ? String(total) : '';
  }

  function renderBookmarkTree() {
    const container = dom.bookmarkTree;
    container.innerHTML = '';
    const space = getActiveSpace();
    if (!space) return;

    const children = space.node.children || [];
    if (children.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tree-empty';
      empty.textContent = '此空间暂无书签 — 可拖入标签页或点右上角 + 收藏';
      container.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const child of children) {
      frag.appendChild(renderTreeNode(child, space.node.id));
    }
    container.appendChild(frag);
  }

  function renderTreeNode(node, parentId) {
    if (!node.url) {
      // Folder row — NO chevron arrow, Arc-style larger two-tone open/closed folder icon
      const group = document.createElement('div');
      group.className = 'folder-group';
      const isOpen = Boolean(state.expandedFolders[node.id]);
      if (isOpen) group.classList.add('open');

      const row = document.createElement('div');
      row.className = 'row folder-row';
      row.dataset.id = node.id;
      row.dataset.parentId = parentId;

      const icon = document.createElement('span');
      icon.className = 'folder-icon';
      icon.innerHTML = isOpen ? ICONS.folderOpen : ICONS.folderClosed;

      const title = document.createElement('span');
      title.className = 'row-title';
      title.textContent = node.title || 'Untitled';

      const count = document.createElement('span');
      count.className = 'folder-count';
      const urlCount = countUrlsInNode(node);
      count.textContent = urlCount > 0 ? String(urlCount) : '';

      row.append(icon, title, count);

      row.addEventListener('click', async () => {
        if (drag.suppressClick) return;
        const nowOpen = !group.classList.contains('open');
        group.classList.toggle('open', nowOpen);
        icon.innerHTML = nowOpen ? ICONS.folderOpen : ICONS.folderClosed;
        if (nowOpen) state.expandedFolders[node.id] = true;
        else delete state.expandedFolders[node.id];
        setTimeout(updateScrollIndicators, 210);
        await saveStorage();
      });

      row.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showFolderContextMenu(e, node);
      });

      attachPointerDrag(row, () => ({
        kind: 'folder',
        id: node.id,
        parentId,
        url: '',
        title: node.title || 'Untitled',
        favSrc: ICONS.folderFav,
        fromFavorites: false,
      }));

      const wrap = document.createElement('div');
      wrap.className = 'folder-children-wrap';
      const childList = document.createElement('div');
      childList.className = 'folder-children';

      for (const sub of node.children || []) {
        childList.appendChild(renderTreeNode(sub, node.id));
      }

      wrap.appendChild(childList);
      group.append(row, wrap);
      return group;
    }

    const boundTab = state.bookmarkToTab.get(node.id) || null;
    const active = Boolean(boundTab && boundTab.id === state.activeTabId);
    const openBg = Boolean(boundTab && !active);
    const row = document.createElement('div');
    row.className = 'row bookmark-row';
    if (active) row.classList.add('is-active');
    row.title = `${node.title || node.url}\n${node.url}`;
    row.dataset.id = node.id;
    row.dataset.parentId = parentId;

    const fav = createFaviconImg(node.url);
    const title = document.createElement('span');
    title.className = 'row-title';
    title.textContent = node.title || node.url;

    row.append(fav, title);

    if (openBg) {
      const dot = document.createElement('span');
      dot.className = 'open-dot';
      dot.title = '已在当前窗口打开';
      row.appendChild(dot);
    }

    // Arc-style hover action:
    // - If opened in a tab: show "−" to close ONLY the page (keep bookmark)
    // - If not opened: show "×" to delete the bookmark directly
    const actions = document.createElement('div');
    actions.className = 'row-actions';
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    if (boundTab) {
      actionBtn.className = 'micro-btn minus-btn';
      actionBtn.title = '关闭页面（保留书签）';
      actionBtn.innerHTML = ICONS.minus;
      actionBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        state.tabToBookmark.delete(boundTab.id);
        saveSessionBindings();
        await chrome.tabs.remove(boundTab.id);
      });
    } else {
      actionBtn.className = 'micro-btn danger';
      actionBtn.title = '删除书签';
      actionBtn.innerHTML = ICONS.close;
      actionBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await chrome.bookmarks.remove(node.id);
        showToast('已删除书签');
      });
    }
    actions.appendChild(actionBtn);
    row.appendChild(actions);

    row.addEventListener('click', (e) => {
      if (drag.suppressClick) return;
      openOrFocusBookmark(node, e.metaKey || e.ctrlKey, false);
    });
    row.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        openOrFocusBookmark(node, true, false);
      }
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showBookmarkContextMenu(e, node, false);
    });

    attachPointerDrag(row, () => ({
      kind: 'bookmark',
      id: node.id,
      parentId,
      url: node.url,
      title: node.title || node.url,
      favSrc: resolveFavSrc(node.url),
      fromFavorites: false,
    }));

    return row;
  }

  function renderTabs() {
    const list = dom.tabsList;
    list.innerHTML = '';

    // Hide tabs that are already represented by a Favorite or Pinned Bookmark (true Arc behavior)
    const unpinnedTabs = state.tabs.filter((t) => !state.ownedTabIds.has(t.id));

    const frag = document.createDocumentFragment();
    for (const tab of unpinnedTabs) {
      const row = document.createElement('div');
      row.className = 'row tab-row';
      if (tab.id === state.activeTabId) row.classList.add('is-active');
      row.title = `${tab.title || ''}\n${tab.url || ''}`;
      row.dataset.tabId = String(tab.id);

      const favSrc = resolveFavSrc(tab.url || tab.pendingUrl, tab.favIconUrl);
      const fav = createFaviconImg(tab.url || tab.pendingUrl, tab.favIconUrl);
      const title = document.createElement('span');
      title.className = 'row-title';
      title.textContent = tab.title || tab.url || '新标签页';

      row.append(fav, title);

      if (tab.audible && !tab.mutedInfo?.muted) {
        const audio = document.createElement('span');
        audio.className = 'audio-badge';
        audio.innerHTML = ICONS.audio;
        row.appendChild(audio);
      }

      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'micro-btn';
      pinBtn.title = '收藏到当前空间';
      pinBtn.innerHTML = ICONS.pin;
      pinBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await pinTabToCurrentSpace(tab);
      });

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'micro-btn danger';
      closeBtn.title = '关闭标签页';
      closeBtn.innerHTML = ICONS.close;
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        chrome.tabs.remove(tab.id);
      });

      actions.append(pinBtn, closeBtn);
      row.appendChild(actions);

      row.addEventListener('click', () => {
        if (drag.suppressClick) return;
        chrome.tabs.update(tab.id, { active: true });
      });
      row.addEventListener('auxclick', (e) => {
        if (e.button === 1) {
          e.preventDefault();
          chrome.tabs.remove(tab.id);
        }
      });
      row.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showTabContextMenu(e, tab);
      });

      attachPointerDrag(row, () => ({
        kind: 'tab',
        id: tab.id,
        url: tab.url || tab.pendingUrl || '',
        title: tab.title || tab.url || '新标签页',
        favSrc,
        index: tab.index,
        fromFavorites: false,
      }));

      frag.appendChild(row);
    }
    list.appendChild(frag);
    updateScrollIndicators();
  }

  function updateScrollIndicators() {
    const scroller = dom.mainScroll;
    const remainingBelow = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    // Fixed Space header hairline divider + top ↑ scroll button
    dom.spaceHeader.classList.toggle('is-scrolled', scroller.scrollTop > 4);
    dom.btnScrollToTop.classList.toggle('hidden', scroller.scrollTop <= 24);
    // Show subtle bottom border above Dock ONLY when scrollable content continues below
    const stage = scroller.parentElement;
    if (stage) stage.classList.toggle('has-scroll-bottom', remainingBelow > 4);

    // Bottom ↓ scroll button when unpinned open tabs extend below viewport
    const hasUnpinnedTabs = dom.tabsList.children.length > 0;
    if (!hasUnpinnedTabs) {
      dom.btnScrollToTabs.classList.add('hidden');
      return;
    }
    const tabsRect = dom.tabsList.getBoundingClientRect();
    const scrollRect = scroller.getBoundingClientRect();
    const tabsHiddenBelow = tabsRect.bottom > scrollRect.bottom + 14;
    dom.btnScrollToTabs.classList.toggle('hidden', !(remainingBelow > 16 && tabsHiddenBelow));
  }

  function showSpaceTooltip(anchorEl, title, number) {
    const tip = dom.spaceTooltip;
    dom.spaceTooltipName.textContent = title;
    dom.spaceTooltipNum.textContent = String(number);
    tip.classList.remove('hidden');

    const rect = anchorEl.getBoundingClientRect();
    const tw = tip.offsetWidth;
    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.max(tw / 2 + 8, Math.min(window.innerWidth - tw / 2 - 8, centerX));
    tip.style.left = `${Math.round(clampedX)}px`;
    tip.style.top = `${Math.round(rect.top - tip.offsetHeight - 10)}px`;
  }

  function hideSpaceTooltip() {
    clearTimeout(spaceTooltipTimer);
    spaceTooltipTimer = null;
    dom.spaceTooltip.classList.add('hidden');
  }

  async function switchSpace(targetSpaceId) {
    if (!targetSpaceId || state.activeSpaceId === targetSpaceId) return;
    hideSpaceTooltip();

    const oldIdx = state.spaces.findIndex((s) => s.id === state.activeSpaceId);
    const newIdx = state.spaces.findIndex((s) => s.id === targetSpaceId);
    const dir = (oldIdx !== -1 && newIdx !== -1 && newIdx < oldIdx) ? -1 : 1;

    // Clean up any in-flight space slide animation
    clearTimeout(spaceSlideTimer);
    dom.pinnedSection.querySelectorAll('.space-slide-ghost').forEach((g) => g.remove());

    // Snapshot outgoing bookmark tree for dual-pane horizontal cross-slide
    const outgoing = dom.bookmarkTree.cloneNode(true);
    outgoing.removeAttribute('id');
    outgoing.className = 'bookmark-tree space-slide-ghost';
    outgoing.style.transform = 'translate3d(0, 0, 0)';
    outgoing.style.opacity = '1';
    dom.pinnedSection.appendChild(outgoing);

    // Switch active space & render incoming tree
    state.activeSpaceId = targetSpaceId;
    dom.mainScroll.scrollTop = 0;
    renderAll();

    // Position incoming tree off-axis and glide both smoothly
    const tree = dom.bookmarkTree;
    const titleWrap = dom.spaceHeader.querySelector('.space-title-wrap');
    tree.style.transition = 'none';
    tree.style.transform = `translate3d(${dir * 26}%, 0, 0)`;
    tree.style.opacity = '0';

    if (titleWrap) {
      titleWrap.style.transition = 'none';
      titleWrap.style.transform = `translate3d(${dir * 12}px, 0, 0)`;
      titleWrap.style.opacity = '0.35';
    }

    // Force layout before animating
    void tree.offsetWidth;

    const ease = '230ms cubic-bezier(0.22, 1, 0.36, 1)';
    outgoing.style.transition = `transform ${ease}, opacity 170ms ease`;
    outgoing.style.transform = `translate3d(${-dir * 24}%, 0, 0)`;
    outgoing.style.opacity = '0';

    tree.style.transition = `transform ${ease}, opacity 200ms ease`;
    tree.style.transform = 'translate3d(0, 0, 0)';
    tree.style.opacity = '1';

    if (titleWrap) {
      titleWrap.style.transition = `transform ${ease}, opacity 200ms ease`;
      titleWrap.style.transform = 'translate3d(0, 0, 0)';
      titleWrap.style.opacity = '1';
    }

    spaceSlideTimer = setTimeout(() => {
      outgoing.remove();
      tree.style.transition = '';
      tree.style.transform = '';
      tree.style.opacity = '';
      if (titleWrap) {
        titleWrap.style.transition = '';
        titleWrap.style.transform = '';
        titleWrap.style.opacity = '';
      }
      updateScrollIndicators();
    }, 250);

    await saveStorage();
  }

  function renderSpaceDock() {
    const dock = dom.spaceTabs;
    dock.innerHTML = '';
    hideSpaceTooltip();

    state.spaces.forEach((sp, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'space-pill' + (sp.id === state.activeSpaceId ? ' active' : '');
      btn.setAttribute('aria-label', sp.title);
      btn.innerHTML = iconForSpace(sp);

      btn.addEventListener('mouseenter', () => {
        clearTimeout(spaceTooltipTimer);
        spaceTooltipTimer = setTimeout(() => {
          showSpaceTooltip(btn, sp.title, idx + 1);
        }, 380);
      });
      btn.addEventListener('mouseleave', hideSpaceTooltip);

      btn.addEventListener('click', () => {
        switchSpace(sp.id);
      });

      if (!sp.isVirtual) {
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          hideSpaceTooltip();
          showSpaceContextMenu(e, sp);
        });
      }

      dock.appendChild(btn);
    });
  }

  // =========================================================================
  // Actions
  // =========================================================================

  async function ensureFavoritesFolder() {
    if (state.favoritesFolder) return state.favoritesFolder.id;
    const created = await chrome.bookmarks.create({
      parentId: state.bookmarksBarId,
      index: 0,
      title: 'Favorites',
    });
    return created.id;
  }

  async function openOrFocusBookmark(node, forceNewTab = false, allowOriginFallback = false) {
    if (!node || !node.url) return;
    if (!forceNewTab) {
      const bound = state.bookmarkToTab.get(node.id) || findMatchingTab(node.url, allowOriginFallback);
      if (bound) {
        state.tabToBookmark.set(bound.id, node.id);
        saveSessionBindings();
        await chrome.tabs.update(bound.id, { active: true });
        return;
      }
      // Open in-place bound to this bookmark (does NOT spawn a duplicate row in bottom tabs list)
      const created = await chrome.tabs.create({ url: node.url });
      if (created && created.id) {
        state.tabToBookmark.set(created.id, node.id);
        state.bookmarkToTab.set(node.id, created);
        state.ownedTabIds.add(created.id);
        saveSessionBindings();
      }
      return;
    }
    await chrome.tabs.create({ url: node.url });
  }

  async function openOrFocusUrl(url, forceNewTab = false, allowOriginFallback = false) {
    if (!url) return;
    if (!forceNewTab) {
      const existing = findMatchingTab(url, allowOriginFallback);
      if (existing) {
        await chrome.tabs.update(existing.id, { active: true });
        return;
      }
    }
    await chrome.tabs.create({ url });
  }

  async function pinTabToCurrentSpace(tab, folderId = null) {
    if (!tab || !tab.url || tab.url.startsWith('chrome://newtab')) {
      showToast('当前页面无法收藏');
      return;
    }
    const space = getActiveSpace();
    const targetParent = folderId || (space ? space.node.id : state.bookmarksBarId);
    const searchScope = folderId
      ? findBookmarkNodeById(folderId)
      : (space ? space.node : null);

    // Prevent duplicate bookmarks in the same Space / Folder
    const existing = findDuplicateUrlInNode(searchScope, tab.url);
    if (existing) {
      if (tab.id) {
        state.tabToBookmark.set(tab.id, existing.id);
        saveSessionBindings();
      }
      if (space && expandAncestorsOfNode(space.node, existing.id)) {
        await saveStorage();
      }
      reconcilePinnedTabs();
      renderAll();
      showToast(folderId ? '该网页已在此文件夹中' : '该网页已在当前空间中');
      return;
    }

    const created = await chrome.bookmarks.create({
      parentId: targetParent,
      title: tab.title || tab.url,
      url: tab.url,
    });
    if (tab.id && created && created.id) {
      state.tabToBookmark.set(tab.id, created.id);
      saveSessionBindings();
    }
    if (folderId) {
      state.expandedFolders[folderId] = true;
      await saveStorage();
    }
    showToast('已收藏到书签');
  }

  async function getCurrentActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab || null;
  }

  // =========================================================================
  // Context Menus (Auto-Dismiss on Blur / Outside Pointerdown / Scroll)
  // =========================================================================

  function openContextMenu(event, items) {
    closeSettingsPanel();
    hideSpaceTooltip();
    const menu = dom.contextMenu;
    menu.innerHTML = '';

    for (const item of items) {
      if (item === 'sep') {
        const sep = document.createElement('div');
        sep.className = 'ctx-sep';
        menu.appendChild(sep);
        continue;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ctx-item' + (item.danger ? ' danger' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', async () => {
        closeContextMenu();
        await item.action();
      });
      menu.appendChild(btn);
    }

    menu.classList.remove('hidden');
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    const x = Math.min(event.clientX, window.innerWidth - mw - 6);
    const y = Math.min(event.clientY, window.innerHeight - mh - 6);
    menu.style.left = `${Math.max(6, x)}px`;
    menu.style.top = `${Math.max(6, y)}px`;

    // Ensure window & menu acquire focus so clicking outside the side panel ALWAYS fires window.blur
    window.focus();
    menu.focus({ preventScroll: true });
  }

  function closeContextMenu() {
    dom.contextMenu.classList.add('hidden');
  }

  function showBookmarkContextMenu(e, item, isFavorite) {
    const boundTab = state.bookmarkToTab.get(item.id) || null;
    const items = [];
    if (boundTab) {
      items.push({
        label: isFavorite ? '关闭此页面（保留收藏）' : '关闭此页面（保留书签）',
        action: async () => {
          state.tabToBookmark.delete(boundTab.id);
          saveSessionBindings();
          await chrome.tabs.remove(boundTab.id);
        },
      });
    }
    items.push(
      { label: '在新标签页打开', action: () => openOrFocusBookmark(item, true, isFavorite) },
      { label: '复制链接', action: async () => { await navigator.clipboard.writeText(item.url); showToast('已复制链接'); } },
      'sep',
      {
        label: '编辑名称 / 链接',
        action: () => openFormModal('编辑书签', [
          { name: 'title', label: '名称', value: item.title || '' },
          { name: 'url', label: '链接', value: item.url || '' },
        ], async (vals) => {
          if (!vals.url.trim()) return;
          await chrome.bookmarks.update(item.id, { title: vals.title.trim() || vals.url.trim(), url: vals.url.trim() });
          showToast('已更新');
        }),
      },
    );

    if (!isFavorite) {
      items.push({
        label: '移至 Favorites',
        action: async () => {
          const favId = await ensureFavoritesFolder();
          await chrome.bookmarks.move(item.id, { parentId: favId });
          showToast('已移入 Favorites');
        },
      });
    } else {
      const sp = getActiveSpace();
      if (sp && !sp.isVirtual) {
        items.push({
          label: `移出至「${sp.title}」`,
          action: async () => {
            await chrome.bookmarks.move(item.id, { parentId: sp.node.id });
            showToast(`已移至 ${sp.title}`);
          },
        });
      }
    }

    items.push('sep', {
      label: isFavorite ? '删除此收藏' : '删除书签',
      danger: true,
      action: async () => {
        await chrome.bookmarks.remove(item.id);
        showToast('已删除');
      },
    });

    openContextMenu(e, items);
  }

  function showFolderContextMenu(e, folder) {
    const items = [
      {
        label: '收藏当前网页到此文件夹',
        action: async () => {
          const tab = await getCurrentActiveTab();
          await pinTabToCurrentSpace(tab, folder.id);
        },
      },
      {
        label: '新建子文件夹',
        action: () => openFormModal('新建子文件夹', [
          { name: 'title', label: '文件夹名称', value: '' },
        ], async (vals) => {
          if (!vals.title.trim()) return;
          await chrome.bookmarks.create({ parentId: folder.id, title: vals.title.trim() });
          state.expandedFolders[folder.id] = true;
          await saveStorage();
          showToast('已新建子文件夹');
        }),
      },
      'sep',
      {
        label: '重命名文件夹',
        action: () => openFormModal('重命名文件夹', [
          { name: 'title', label: '文件夹名称', value: folder.title || '' },
        ], async (vals) => {
          if (!vals.title.trim()) return;
          await chrome.bookmarks.update(folder.id, { title: vals.title.trim() });
          showToast('已重命名');
        }),
      },
      {
        label: '删除文件夹',
        danger: true,
        action: async () => {
          const count = countUrlsInNode(folder);
          if (count === 0) {
            await chrome.bookmarks.removeTree(folder.id);
            showToast('已删除空文件夹');
            return;
          }
          openConfirmModal(
            '删除文件夹',
            `确认删除「${folder.title}」及其内部的 ${count} 条书签吗？此操作会同步到你的 Chrome 账号。`,
            async () => {
              await chrome.bookmarks.removeTree(folder.id);
              showToast('已删除文件夹');
            }
          );
        },
      },
    ];
    openContextMenu(e, items);
  }

  function showTabContextMenu(e, tab) {
    const sp = getActiveSpace();
    const items = [
      {
        label: `收藏到「${sp ? sp.title : '书签栏'}」`,
        action: () => pinTabToCurrentSpace(tab),
      },
      {
        label: '添加到 Favorites',
        action: async () => {
          if (!tab.url || tab.url.startsWith('chrome://newtab')) return;
          const dupFav = findDuplicateUrlInNode(state.favoritesFolder, tab.url);
          if (dupFav) {
            state.tabToBookmark.set(tab.id, dupFav.id);
            saveSessionBindings();
            reconcilePinnedTabs();
            renderAll();
            showToast('该网页已在 Favorites 中');
            return;
          }
          const favId = await ensureFavoritesFolder();
          const created = await chrome.bookmarks.create({ parentId: favId, title: tab.title || tab.url, url: tab.url });
          if (tab.id && created && created.id) {
            state.tabToBookmark.set(tab.id, created.id);
            saveSessionBindings();
          }
          showToast('已添加到 Favorites');
        },
      },
      'sep',
      { label: '复制链接', action: async () => { await navigator.clipboard.writeText(tab.url || ''); showToast('已复制链接'); } },
      { label: '复制标签页', action: () => chrome.tabs.duplicate(tab.id) },
      'sep',
      { label: '关闭标签页', danger: true, action: () => chrome.tabs.remove(tab.id) },
    ];
    openContextMenu(e, items);
  }

  function openSpaceEditModal({ modalTitle, initialTitle = '', initialIcon = '', onSave }) {
    dom.modalTitle.textContent = modalTitle;
    dom.modalFields.innerHTML = '';
    dom.modalSubmit.textContent = '确定';
    dom.modalSubmit.classList.remove('danger');

    // Name field
    const nameWrap = document.createElement('div');
    nameWrap.className = 'modal-field';
    const nameLabel = document.createElement('label');
    nameLabel.textContent = '空间名称';
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.name = 'title';
    nameInput.value = initialTitle;
    nameInput.placeholder = '例如：Projects / Study';
    nameWrap.append(nameLabel, nameInput);

    // Phosphor Fill solid icon picker field (6x6 full view, no scrollbar)
    let selectedIcon = resolveSpaceIconName(initialIcon);
    const iconWrap = document.createElement('div');
    iconWrap.className = 'modal-field';
    const iconLabel = document.createElement('label');
    iconLabel.textContent = '空间图标（Phosphor Fill）';
    const grid = document.createElement('div');
    grid.className = 'icon-picker-grid';

    const makeIconBtn = (key, content, titleText) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-picker-btn' + (selectedIcon === key ? ' selected' : '');
      btn.title = titleText;
      btn.innerHTML = content;
      btn.addEventListener('click', () => {
        selectedIcon = key;
        grid.querySelectorAll('.icon-picker-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      return btn;
    };

    grid.appendChild(makeIconBtn('', '自动', '根据空间名称自动匹配图标'));
    for (const iconName of SPACE_ICON_CHOICES) {
      grid.appendChild(makeIconBtn(iconName, phosphor(iconName), iconName));
    }
    iconWrap.append(iconLabel, grid);
    dom.modalFields.append(nameWrap, iconWrap);

    modalOnSubmit = async () => {
      const title = nameInput.value.trim();
      if (!title) return;
      await onSave(title, selectedIcon);
    };

    dom.modalBackdrop.classList.remove('hidden');
    window.focus();
    nameInput.focus();
    nameInput.select();
  }

  function showSpaceContextMenu(e, space) {
    const currentIcon = getCustomIconNameForSpace(space);
    const items = [
      {
        label: '编辑空间（名称 / 图标）',
        action: () => openSpaceEditModal({
          modalTitle: '编辑空间',
          initialTitle: space.title,
          initialIcon: currentIcon,
          onSave: async (newTitle, newIcon) => {
            const oldTitle = space.title;
            if (newTitle !== oldTitle) {
              await chrome.bookmarks.update(space.id, { title: newTitle });
              delete state.spaceIcons[oldTitle];
              delete state.spaceIcons[`name:${oldTitle}`];
            }
            if (newIcon) {
              state.spaceIcons[newTitle] = newIcon;
              state.spaceIcons[space.id] = newIcon;
            } else {
              delete state.spaceIcons[space.id];
              delete state.spaceIcons[oldTitle];
              delete state.spaceIcons[newTitle];
              delete state.spaceIcons[`name:${oldTitle}`];
              delete state.spaceIcons[`name:${newTitle}`];
            }
            await saveStorage(true);
            renderSpaceHeader();
            renderSpaceDock();
            showToast('已更新空间并同步');
          },
        }),
      },
      {
        label: '打开 Chrome 书签管理器',
        action: () => chrome.tabs.create({ url: 'chrome://bookmarks' }),
      },
      'sep',
      {
        label: '删除空间',
        danger: true,
        action: () => {
          const count = countUrlsInNode(space.node);
          openConfirmModal(
            '删除空间',
            `确认删除空间「${space.title}」及其内部的 ${count} 条书签吗？`,
            async () => {
              delete state.spaceIcons[space.id];
              delete state.spaceIcons[space.title];
              delete state.spaceIcons[`name:${space.title}`];
              await saveStorage(true);
              await chrome.bookmarks.removeTree(space.id);
              showToast('已删除空间');
            }
          );
        },
      },
    ];
    openContextMenu(e, items);
  }

  // =========================================================================
  // Modal Dialog
  // =========================================================================

  function openFormModal(title, fields, onSubmit) {
    dom.modalTitle.textContent = title;
    dom.modalFields.innerHTML = '';
    dom.modalSubmit.textContent = '确定';
    dom.modalSubmit.classList.remove('danger');

    for (const f of fields) {
      const wrap = document.createElement('div');
      wrap.className = 'modal-field';
      const label = document.createElement('label');
      label.textContent = f.label;
      const input = document.createElement('input');
      input.type = 'text';
      input.name = f.name;
      input.value = f.value || '';
      input.placeholder = f.placeholder || '';
      wrap.append(label, input);
      dom.modalFields.appendChild(wrap);
    }

    modalOnSubmit = async () => {
      const vals = {};
      for (const input of dom.modalFields.querySelectorAll('input')) {
        vals[input.name] = input.value;
      }
      await onSubmit(vals);
    };

    dom.modalBackdrop.classList.remove('hidden');
    window.focus();
    const firstInput = dom.modalFields.querySelector('input');
    if (firstInput) {
      firstInput.focus();
      firstInput.select();
    }
  }

  function openConfirmModal(title, message, onConfirm) {
    dom.modalTitle.textContent = title;
    dom.modalFields.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'modal-message';
    p.textContent = message;
    dom.modalFields.appendChild(p);
    dom.modalSubmit.textContent = '确认删除';
    dom.modalSubmit.classList.add('danger');
    modalOnSubmit = onConfirm;
    dom.modalBackdrop.classList.remove('hidden');
    window.focus();
    dom.modalSubmit.focus();
  }

  function closeModal() {
    dom.modalBackdrop.classList.add('hidden');
    modalOnSubmit = null;
  }

  // =========================================================================
  // Quick Search (Cmd/Ctrl + K)
  // =========================================================================

  function collectAllSearchEntries() {
    const entries = [];
    for (const t of state.tabs) {
      entries.push({
        kind: 'tab',
        id: t.id,
        title: t.title || t.url || '新标签页',
        url: t.url || '',
        sub: '已打开标签页',
        favIconUrl: t.favIconUrl,
      });
    }
    for (const f of state.favoritesFolder?.children || []) {
      if (f.url) {
        entries.push({
          kind: 'bookmark',
          title: f.title || f.url,
          url: f.url,
          sub: 'Favorites',
        });
      }
    }
    function walk(node, path) {
      for (const c of node.children || []) {
        if (c.url) {
          entries.push({
            kind: 'bookmark',
            title: c.title || c.url,
            url: c.url,
            sub: path,
          });
        } else {
          walk(c, `${path} / ${c.title || 'Untitled'}`);
        }
      }
    }
    for (const sp of state.spaces) {
      walk(sp.node, sp.title);
    }
    return entries;
  }

  function openSearch() {
    closeContextMenu();
    closeSettingsPanel();
    dom.searchBackdrop.classList.remove('hidden');
    dom.searchInput.value = '';
    state.searchSelectedIdx = 0;
    renderSearchResults('');
    window.focus();
    dom.searchInput.focus();
  }

  function closeSearch() {
    dom.searchBackdrop.classList.add('hidden');
  }

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    const all = collectAllSearchEntries();
    const filtered = q
      ? all.filter((e) =>
          e.title.toLowerCase().includes(q) ||
          e.url.toLowerCase().includes(q) ||
          e.sub.toLowerCase().includes(q)
        ).slice(0, 40)
      : all.slice(0, 24);

    state.searchItems = filtered;
    if (state.searchSelectedIdx >= filtered.length) state.searchSelectedIdx = 0;

    const list = dom.searchResults;
    list.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = '没有匹配的书签或标签页';
      list.appendChild(empty);
      return;
    }

    filtered.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'search-item' + (idx === state.searchSelectedIdx ? ' selected' : '');
      const fav = createFaviconImg(item.url, item.favIconUrl);
      const meta = document.createElement('div');
      meta.className = 'search-item-meta';
      const title = document.createElement('div');
      title.className = 'search-item-title';
      title.textContent = item.title;
      const sub = document.createElement('div');
      sub.className = 'search-item-sub';
      sub.textContent = item.sub;
      meta.append(title, sub);
      row.append(fav, meta);

      row.addEventListener('click', () => activateSearchItem(item));
      row.addEventListener('mouseenter', () => {
        state.searchSelectedIdx = idx;
        updateSearchSelection();
      });
      list.appendChild(row);
    });
  }

  function updateSearchSelection() {
    const nodes = dom.searchResults.querySelectorAll('.search-item');
    nodes.forEach((n, i) => {
      n.classList.toggle('selected', i === state.searchSelectedIdx);
      if (i === state.searchSelectedIdx) n.scrollIntoView({ block: 'nearest' });
    });
  }

  async function activateSearchItem(item) {
    closeSearch();
    if (item.kind === 'tab') {
      await chrome.tabs.update(item.id, { active: true });
    } else {
      await openOrFocusUrl(item.url, false, false);
    }
  }

  // =========================================================================
  // Event Binding & Init
  // =========================================================================

  function bindGlobalEvents() {
    // Global pointer drag listeners
    window.addEventListener('pointermove', handleDragMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', cancelDrag);

    // Dismiss ALL popovers / menus / overlays / drag immediately when side panel loses focus!
    window.addEventListener('blur', () => {
      cancelDrag();
      closeContextMenu();
      closeSettingsPanel();
      closeSearch();
      hideSpaceTooltip();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelDrag();
        closeContextMenu();
        closeSettingsPanel();
        closeSearch();
        hideSpaceTooltip();
      }
    });
    dom.mainScroll.addEventListener('scroll', () => {
      closeContextMenu();
      closeSettingsPanel();
      updateScrollIndicators();
    }, { passive: true });
    window.addEventListener('resize', updateScrollIndicators);
    dom.btnScrollToTop.addEventListener('click', () => {
      dom.mainScroll.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    });
    dom.btnScrollToTabs.addEventListener('click', () => {
      dom.mainScroll.scrollTo({
        top: dom.mainScroll.scrollHeight,
        behavior: 'smooth',
      });
    });

    // Close menus on any pointerdown outside them (capture phase so stopPropagation can't block it)
    document.addEventListener('pointerdown', (e) => {
      if (!dom.contextMenu.contains(e.target)) closeContextMenu();
      if (!dom.settingsPanel.contains(e.target) && !dom.btnSettings.contains(e.target)) {
        closeSettingsPanel();
      }
    }, true);

    // Theme Studio bindings
    dom.btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      loadToggleShortcut();
      toggleSettingsPanel();
    });
    dom.btnResetSettings.addEventListener('click', async () => {
      state.settings = { ...DEFAULT_SETTINGS };
      applySettings();
      await saveStorage(true);
      showToast('已恢复透明默认');
    });
    dom.btnOpenShortcuts.addEventListener('click', () => {
      closeSettingsPanel();
      chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    });
    bindThemeStudioEvents();

    // Header actions
    dom.btnSearch.addEventListener('click', openSearch);
    dom.btnPinCurrent.addEventListener('click', async () => {
      const tab = await getCurrentActiveTab();
      await pinTabToCurrentSpace(tab);
    });
    dom.btnNewFolder.addEventListener('click', () => {
      const sp = getActiveSpace();
      if (!sp) return;
      openFormModal('新建文件夹', [
        { name: 'title', label: '文件夹名称', placeholder: '例如：React / 工具' },
      ], async (vals) => {
        if (!vals.title.trim()) return;
        await chrome.bookmarks.create({ parentId: sp.node.id, title: vals.title.trim() });
        showToast('已新建文件夹');
      });
    });

    dom.btnNewTab.addEventListener('click', () => {
      chrome.tabs.create({});
    });
    dom.btnClearTabs.addEventListener('click', async () => {
      const toClose = state.tabs
        .filter((t) => !state.ownedTabIds.has(t.id) && !t.active && !t.pinned)
        .map((t) => t.id);
      if (toClose.length === 0) {
        showToast('没有可清理的其他标签页');
        return;
      }
      await chrome.tabs.remove(toClose);
      showToast(`已关闭 ${toClose.length} 个标签页`);
    });

    dom.btnNewSpace.addEventListener('click', () => {
      openSpaceEditModal({
        modalTitle: '新建空间 (Space)',
        initialTitle: '',
        initialIcon: '',
        onSave: async (title, iconName) => {
          const created = await chrome.bookmarks.create({
            parentId: state.bookmarksBarId,
            title,
          });
          if (iconName) {
            state.spaceIcons[title] = iconName;
            state.spaceIcons[created.id] = iconName;
          }
          state.activeSpaceId = created.id;
          await saveStorage(Boolean(iconName));
          showToast(`已创建空间「${title}」`);
        },
      });
    });

    dom.mainScroll.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.row') || e.target.closest('.fav-tile')) return;
      e.preventDefault();
      openContextMenu(e, [
        {
          label: '收藏当前网页',
          action: async () => {
            const tab = await getCurrentActiveTab();
            await pinTabToCurrentSpace(tab);
          },
        },
        {
          label: '新建文件夹',
          action: () => dom.btnNewFolder.click(),
        },
        'sep',
        {
          label: '打开 Chrome 书签管理器',
          action: () => chrome.tabs.create({ url: 'chrome://bookmarks' }),
        },
      ]);
    });

    dom.modalCancel.addEventListener('click', closeModal);
    dom.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.modalBackdrop) closeModal();
    });
    dom.modalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fn = modalOnSubmit;
      closeModal();
      if (fn) await fn();
    });

    dom.searchBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.searchBackdrop) closeSearch();
    });
    dom.searchInput.addEventListener('input', (e) => {
      state.searchSelectedIdx = 0;
      renderSearchResults(e.target.value);
    });
    dom.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (state.searchItems.length > 0) {
          state.searchSelectedIdx = (state.searchSelectedIdx + 1) % state.searchItems.length;
          updateSearchSelection();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (state.searchItems.length > 0) {
          state.searchSelectedIdx = (state.searchSelectedIdx - 1 + state.searchItems.length) % state.searchItems.length;
          updateSearchSelection();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = state.searchItems[state.searchSelectedIdx];
        if (item) activateSearchItem(item);
      } else if (e.key === 'Escape') {
        closeSearch();
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dom.searchBackdrop.classList.contains('hidden')) openSearch();
        else closeSearch();
      } else if (e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const target = state.spaces[idx];
        if (target && state.activeSpaceId !== target.id) {
          e.preventDefault();
          switchSpace(target.id);
        }
      } else if (e.key === 'Escape') {
        cancelDrag();
        hideSpaceTooltip();
        closeContextMenu();
        closeSettingsPanel();
        closeModal();
        closeSearch();
      }
    });

    // Live system / Chrome light <-> dark mode listener (makes ✨ Auto react immediately!)
    if (window.matchMedia) {
      const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
      if (darkMq.addEventListener) {
        darkMq.addEventListener('change', () => applySettings());
      }
    }

    // Live Chrome bookmark listeners
    chrome.bookmarks.onCreated.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onRemoved.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onChanged.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onMoved.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onChildrenReordered.addListener(scheduleBookmarkRefresh);
    if (chrome.bookmarks.onImportEnded) {
      chrome.bookmarks.onImportEnded.addListener(scheduleBookmarkRefresh);
    }

    // Live Chrome tab listeners
    chrome.tabs.onActivated.addListener(() => {
      closeContextMenu();
      closeSettingsPanel();
      hideSpaceTooltip();
      scheduleTabRefresh(true, true);
    });
    chrome.tabs.onCreated.addListener(() => scheduleTabRefresh(false, false));
    chrome.tabs.onRemoved.addListener((tabId) => {
      if (state.tabToBookmark.delete(tabId)) saveSessionBindings();
      scheduleTabRefresh(true, false);
    });
    chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
      if (changeInfo.url || changeInfo.title || changeInfo.favIconUrl || changeInfo.audible !== undefined || changeInfo.status === 'complete') {
        scheduleTabRefresh(Boolean(changeInfo.url), false);
      }
    });
    chrome.tabs.onMoved.addListener(() => scheduleTabRefresh(false, false));
    chrome.tabs.onDetached.addListener(() => scheduleTabRefresh(false, false));
    chrome.tabs.onAttached.addListener(() => scheduleTabRefresh(false, false));
    if (chrome.windows && chrome.windows.onFocusChanged) {
      chrome.windows.onFocusChanged.addListener(() => {
        closeContextMenu();
        closeSettingsPanel();
        hideSpaceTooltip();
        scheduleTabRefresh(true, false);
      });
    }
  }

  async function init() {
    hydrateStaticLucideIcons();
    await loadStorage();
    applySettings();
    loadToggleShortcut();
    await detectDefaultChromeGlobe();
    bindGlobalEvents();
    await refreshBookmarks();
    await refreshTabs(true);
  }

  init().catch((err) => console.error('ArcSide init error:', err));
})();
