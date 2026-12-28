/**
 * RAHMA — Standalone SaaS KPI Monitoring Frontend Controller
 * PT Global Service Indonesia (GSI)
 */

const CURRENT_DATE = new Date();

const state = {
  currentUser: null,
  role: null,
  departmentId: null,
  year: CURRENT_DATE.getFullYear(),
  month: CURRENT_DATE.getMonth() + 1,
  mode: 'MONTHLY', // 'MONTHLY' | 'YTD'
  redSpotlightOnly: false,
  activeTab: 'dashboard',
  hasUnsavedInputChanges: false,
  pendingNavTab: null,
  departments: [],
  attributes: [],
  dashboard: null,
  dashDeptFilter: 'ALL',
  dashAttrFilter: 'ALL',
  dashScopeFilter: 'ALL',
  bodSupportDeptFilter: 'ALL',
  bodSupportStatusFilter: 'ALL',
  inputDeptFilter: 'ALL',
  dictDeptFilter: 'ALL',
  attrGroupFilter: 'ALL',
  rolloutPhase: 1,
  rolloutFeatures: {},
  fullAccessOverride: false
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const PHOSPHOR_OUTLINE_ICONS = {
  gauge: `<path d="M24,184V161.13C24,103.65,70.15,56.2,127.63,56A104,104,0,0,1,232,160v24a8,8,0,0,1-8,8H32A8,8,0,0,1,24,184Z"/><line x1="128" y1="56" x2="128" y2="88"/><line x1="54.46" y1="86.46" x2="77.09" y2="109.09"/><line x1="201.54" y1="86.46" x2="178.91" y2="109.09"/><line x1="128" y1="192" x2="176" y2="104"/>`,
  table: `<path d="M32,56H224V192a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V56Z"/><line x1="32" y1="104" x2="224" y2="104"/><line x1="32" y1="152" x2="224" y2="152"/><line x1="88" y1="104" x2="88" y2="200"/>`,
  books: `<rect x="40" y="40" width="48" height="176" rx="8"/><line x1="40" y1="80" x2="88" y2="80"/><rect x="88" y="40" width="48" height="176" rx="8"/><line x1="88" y1="176" x2="136" y2="176"/><rect x="158" y="38.6" width="48" height="176" rx="8" transform="translate(-21.6 37.4) rotate(-12)"/><line x1="171.2" y1="179.2" x2="217.6" y2="169.3"/>`,
  palette: `<path d="M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Z"/><circle cx="128" cy="76" r="10"/><circle cx="84" cy="100" r="10"/><circle cx="84" cy="148" r="10"/><circle cx="172" cy="100" r="10"/>`,
  'magnifying-glass': `<circle cx="112" cy="112" r="80"/><line x1="168.57" y1="168.57" x2="224" y2="224"/>`,
  'pencil-simple': `<path d="M92.69,216H48a8,8,0,0,1-8-8V163.31a8,8,0,0,1,2.34-5.65L165.66,34.34a8,8,0,0,1,11.31,0L221.66,79a8,8,0,0,1,0,11.31L98.34,213.66A8,8,0,0,1,92.69,216Z"/><line x1="136" y1="64" x2="192" y2="120"/>`,
  trash: `<line x1="216" y1="56" x2="40" y2="56"/><line x1="104" y1="104" x2="104" y2="168"/><line x1="152" y1="104" x2="152" y2="168"/><path d="M200,56V208a8,8,0,0,1-8,8H64a8,8,0,0,1-8-8V56"/><path d="M168,56V40a16,16,0,0,0-16-16H104A16,16,0,0,0,88,40V56"/>`,
  plus: `<line x1="40" y1="128" x2="216" y2="128"/><line x1="128" y1="40" x2="128" y2="216"/>`,
  check: `<polyline points="40 144 96 200 224 72"/>`,
  'check-circle': `<circle cx="128" cy="128" r="96"/><polyline points="88 136 112 160 168 104"/>`,
  warning: `<path d="M114.15,39.8l-88,152A16,16,0,0,0,40,216H216a16,16,0,0,0,13.85-24.2l-88-152A16,16,0,0,0,114.15,39.8Z"/><line x1="128" y1="104" x2="128" y2="144"/><circle cx="128" cy="180" r="4"/>`,
  'warning-circle': `<circle cx="128" cy="128" r="96"/><line x1="128" y1="80" x2="128" y2="136"/><circle cx="128" cy="172" r="4"/>`,
  'warning-octagon': `<path d="M164.45,32H91.55a8,8,0,0,0-5.66,2.34L34.34,85.89A8,8,0,0,0,32,91.55v72.9a8,8,0,0,0,2.34,5.66l51.55,51.55A8,8,0,0,0,91.55,224h72.9a8,8,0,0,0,5.66-2.34l51.55-51.55a8,8,0,0,0,2.34-5.66V91.55a8,8,0,0,0-2.34-5.66L170.11,34.34A8,8,0,0,0,164.45,32Z"/><line x1="128" y1="80" x2="128" y2="136"/><circle cx="128" cy="172" r="4"/>`,
  'shield-warning': `<path d="M40,112V56a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8v56c0,96-88,120-88,120S40,208,40,112Z"/><line x1="128" y1="88" x2="128" y2="136"/><circle cx="128" cy="168" r="4"/>`,
  'shield-check': `<path d="M40,112V56a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8v56c0,96-88,120-88,120S40,208,40,112Z"/><polyline points="88 136 112 160 168 104"/>`,
  lifebuoy: `<circle cx="128" cy="128" r="96"/><circle cx="128" cy="128" r="40"/><line x1="99.72" y1="99.72" x2="60.12" y2="60.12"/><line x1="156.28" y1="99.72" x2="195.88" y2="60.12"/><line x1="156.28" y1="156.28" x2="195.88" y2="195.88"/><line x1="99.72" y1="156.28" x2="60.12" y2="195.88"/>`,
  'floppy-disk': `<path d="M216,91.31V208a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V48a8,8,0,0,1,8-8H164.69a8,8,0,0,1,5.65,2.34l43.32,43.32A8,8,0,0,1,216,91.31Z"/><path d="M80,216V152a8,8,0,0,1,8-8h80a8,8,0,0,1,8,8v64"/><line x1="152" y1="72" x2="96" y2="72"/>`,
  'note-pencil': `<polyline points="128 160 96 160 96 128 192 32 224 64 128 160"/><line x1="168" y1="56" x2="200" y2="88"/><path d="M216,120v88a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V48a8,8,0,0,1,8-8h88"/>`,
  clock: `<circle cx="128" cy="128" r="96"/><polyline points="128 72 128 128 184 128"/>`,
  copy: `<polyline points="168 168 216 168 216 40 88 40 88 88"/><rect x="40" y="88" width="128" height="128" rx="8"/>`,
  'lock-key': `<rect x="40" y="88" width="176" height="128" rx="8"/><path d="M88,88V56a40,40,0,0,1,80,0V88"/><circle cx="128" cy="140" r="16"/><line x1="128" y1="156" x2="128" y2="180"/>`,
  'lock-key-open': `<rect x="40" y="88" width="176" height="128" rx="8"/><path d="M88,88V56a40,40,0,0,1,78.78-9.78"/><circle cx="128" cy="140" r="16"/><line x1="128" y1="156" x2="128" y2="180"/>`,
  buildings: `<path d="M144,216V40a8,8,0,0,0-8-8H40a8,8,0,0,0-8,8V216"/><path d="M224,216V104a8,8,0,0,0-8-8H144"/><line x1="16" y1="216" x2="240" y2="216"/><line x1="64" y1="72" x2="80" y2="72"/><line x1="96" y1="72" x2="112" y2="72"/><line x1="64" y1="112" x2="80" y2="112"/><line x1="96" y1="112" x2="112" y2="112"/><line x1="64" y1="152" x2="80" y2="152"/><line x1="96" y1="152" x2="112" y2="152"/><line x1="176" y1="136" x2="192" y2="136"/><line x1="176" y1="176" x2="192" y2="176"/>`,
  'chart-line-up': `<polyline points="224 208 32 208 32 48"/><polyline points="200 72 128 144 96 112 32 176"/><polyline points="200 112 200 72 160 72"/>`,
  'chart-bar-horizontal': `<line x1="48" y1="40" x2="48" y2="216"/><rect x="48" y="56" width="128" height="32" rx="4"/><rect x="48" y="112" width="168" height="32" rx="4"/><rect x="48" y="168" width="96" height="32" rx="4"/>`,
  'squares-four': `<rect x="48" y="48" width="64" height="64" rx="8"/><rect x="144" y="48" width="64" height="64" rx="8"/><rect x="48" y="144" width="64" height="64" rx="8"/><rect x="144" y="144" width="64" height="64" rx="8"/>`,
  'sliders-horizontal': `<line x1="148" y1="172" x2="40" y2="172"/><line x1="216" y1="172" x2="188" y2="172"/><circle cx="168" cy="172" r="20"/><line x1="84" y1="84" x2="40" y2="84"/><line x1="216" y1="84" x2="124" y2="84"/><circle cx="104" cy="84" r="20"/>`,
  tag: `<path d="M40,126.63V48a8,8,0,0,1,8-8h78.63a8,8,0,0,1,5.65,2.34l90.51,90.51a8,8,0,0,1,0,11.32l-78.63,78.63a8,8,0,0,1-11.32,0L42.34,132.28A8,8,0,0,1,40,126.63Z"/><circle cx="84" cy="84" r="10"/>`,
  'trend-up': `<polyline points="232 56 136 152 96 112 24 184"/><polyline points="232 120 232 56 168 56"/>`,
  'trend-down': `<polyline points="232 200 136 104 96 144 24 72"/><polyline points="232 136 232 200 168 200"/>`,
  minus: `<line x1="40" y1="128" x2="216" y2="128"/>`,
  'arrows-clockwise': `<polyline points="176 104 224 104 224 56"/><path d="M188.4,188.4A88,88,0,0,1,65.77,188.4"/><polyline points="80 152 32 152 32 200"/><path d="M67.6,67.6A88,88,0,0,1,190.23,67.6L224,104"/><line x1="32" y1="152" x2="67.6" y2="188.4"/>`,
  'download-simple': `<line x1="128" y1="144" x2="128" y2="32"/><polyline points="216 144 216 208 40 208 40 144"/><polyline points="168 104 128 144 88 104"/>`,
  printer: `<polyline points="64 80 64 40 192 40 192 80"/><rect x="64" y="152" width="128" height="68"/><path d="M64,176H28a8,8,0,0,1-8-8V96c0-8.84,7.76-16,17.33-16H218.67C228.24,80,236,87.16,236,96v72a8,8,0,0,1-8,8H192"/><circle cx="188" cy="116" r="10"/>`,
  moon: `<path d="M216.7,152.6A91.9,91.9,0,0,1,103.4,39.3a92,92,0,1,0,113.3,113.3Z"/>`,
  sun: `<circle cx="128" cy="128" r="56"/><line x1="128" y1="24" x2="128" y2="48"/><line x1="128" y1="208" x2="128" y2="232"/><line x1="54.46" y1="54.46" x2="71.43" y2="71.43"/><line x1="184.57" y1="184.57" x2="201.54" y2="201.54"/><line x1="24" y1="128" x2="48" y2="128"/><line x1="208" y1="128" x2="232" y2="128"/><line x1="54.46" y1="201.54" x2="71.43" y2="184.57"/><line x1="184.57" y1="71.43" x2="201.54" y2="54.46"/>`
};

function phIcon(name, extraClass = '') {
  const inner = PHOSPHOR_OUTLINE_ICONS[name] || PHOSPHOR_OUTLINE_ICONS.gauge;
  return `<svg class="ph-icon ${extraClass}" viewBox="0 0 256 256" aria-hidden="true">${inner}</svg>`;
}

function showToast(message, isErrorOrOpts = false) {
  const opts =
    typeof isErrorOrOpts === 'object' && isErrorOrOpts !== null
      ? isErrorOrOpts
      : { isError: Boolean(isErrorOrOpts) };
  const isError = Boolean(opts.isError);
  const duration = Number(opts.duration || (opts.actionLabel ? 6500 : 4200));

  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;

  const msgSpan = document.createElement('span');
  msgSpan.className = 'toast-msg';
  msgSpan.textContent = message;
  el.appendChild(msgSpan);

  if (opts.actionLabel && typeof opts.onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action-btn';
    btn.textContent = opts.actionLabel;
    btn.addEventListener('click', () => {
      el.remove();
      opts.onAction();
    });
    el.appendChild(btn);
  }

  container.appendChild(el);
  setTimeout(() => {
    if (el.isConnected) el.remove();
  }, duration);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function computeClientHexAccent(hexInput) {
  let cleaned = String(hexInput || '#2563EB').trim().toUpperCase();
  if (!cleaned.startsWith('#')) cleaned = '#' + cleaned;
  const isValid = /^#([A-Fa-f0-9]{6})$/.test(cleaned);
  const hex = isValid ? cleaned : '#2563EB';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return {
    isValid,
    hex,
    textOnSolid: lum > 0.62 ? '#0F172A' : '#FFFFFF',
    softBg: `rgba(${r}, ${g}, ${b}, 0.14)`,
    borderRgba: `rgba(${r}, ${g}, ${b}, 0.45)`
  };
}

function renderKpiScopeBadgeHtml(kpi) {
  const scope = (kpi?.kpi_scope || 'DEPARTMENT').toUpperCase();
  const isCla = Number(kpi?.is_cla) === 1 || String(kpi?.title || '').includes('*');
  let scopeBadge = '';
  if (scope === 'COMPANY') {
    scopeBadge = `<span class="scope-badge scope-company" title="KPI Company / Korporat">★ Company</span>`;
  } else if (scope === 'HYBRID') {
    scopeBadge = `<span class="scope-badge scope-hybrid" title="KPI Campuran (Company &amp; Departemen)">★ Campuran (Co &amp; Dept)</span>`;
  } else {
    scopeBadge = `<span class="scope-badge scope-dept" title="KPI Departemen">Departemen</span>`;
  }
  const claBadge = isCla
    ? `<span class="cla-star-pill" title="CLA GSI 2026 (*)">*CLA GSI 2026</span>`
    : '';
  return `<div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px">${scopeBadge}${claBadge}</div>`;
}

function renderHexBadgesHtml(attributes = []) {
  if (!attributes || attributes.length === 0) {
    return `<span class="hex-badge" style="background:var(--bg-subtle);color:var(--text-caption);border-color:var(--border-color)">Tanpa Atribut</span>`;
  }
  return `<div class="attr-badges-wrap">${attributes
    .map((attr) => {
      const acc = attr.accent || computeClientHexAccent(attr.hex_color);
      return `<span class="hex-badge" style="background:${acc.softBg};color:var(--text-h1);border-color:${acc.borderRgba};box-shadow:0 4px 14px ${acc.hex}2e" title="${escapeHtml(attr.attribute_group)}: ${escapeHtml(attr.name)} (${acc.hex})">
        <span class="hex-dot" style="background:${acc.hex};box-shadow:0 0 8px ${acc.hex}99"></span>
        ${escapeHtml(attr.name)}
      </span>`;
    })
    .join('')}</div>`;
}

function renderProblemIdentificationHtml(
  rawProblemText,
  mitigationTagObjects = [],
  fallbackText = 'Belum dilengkapi'
) {
  const str = String(rawProblemText || '').trim();
  const extractedTagNames = [];
  const tagRegex = /\[([^\]]+)\]/g;
  let match;
  while ((match = tagRegex.exec(str)) !== null) {
    const tName = match[1].trim();
    if (tName && !extractedTagNames.includes(tName)) {
      extractedTagNames.push(tName);
    }
  }

  if (extractedTagNames.length === 0 && Array.isArray(mitigationTagObjects)) {
    mitigationTagObjects.forEach((t) => {
      if (t && t.name && !extractedTagNames.includes(t.name)) {
        extractedTagNames.push(t.name);
      }
    });
  }

  const cleanInputText = str.replace(/\[[^\]]+\]\s*/g, '').trim();

  const pillsHtml =
    extractedTagNames.length > 0
      ? `<div class="prob-quick-tags-wrap">
          ${extractedTagNames
            .map((tagName) => {
              const matchedAttr =
                (mitigationTagObjects || []).find(
                  (a) => a && a.name && a.name.toLowerCase() === tagName.toLowerCase()
                ) ||
                (state.attributes || []).find(
                  (a) => a && a.name && a.name.toLowerCase() === tagName.toLowerCase()
                );
              const acc = matchedAttr
                ? matchedAttr.accent || computeClientHexAccent(matchedAttr.hex_color)
                : computeClientHexAccent('#DC2626');
              return `<span class="prob-quick-tag-pill" style="background:${acc.softBg};border-color:${acc.borderRgba};color:var(--text-h1)">
                <span class="prob-tag-dot" style="background:${acc.hex}"></span>
                ${escapeHtml(tagName)}
              </span>`;
            })
            .join('')}
        </div>`
      : '';

  const displayBody =
    cleanInputText || (extractedTagNames.length > 0 ? '-' : fallbackText);

  return `${pillsHtml}<div class="prob-input-text">${escapeHtml(displayBody)}</div>`;
}

function renderSparklineSvg(sparkline = []) {
  const validPts = sparkline.filter((p) => p.achievement_pct !== null);
  if (validPts.length < 2) {
    return `<span style="font-size:11px;color:var(--text-caption)">Histori &lt;2 bln</span>`;
  }
  const width = 94;
  const height = 28;
  const minVal = Math.min(60, ...validPts.map((p) => p.achievement_pct));
  const maxVal = Math.max(115, ...validPts.map((p) => p.achievement_pct));
  const range = Math.max(10, maxVal - minVal);

  const coords = validPts.map((pt, idx) => {
    const x = Math.round((idx / (validPts.length - 1)) * (width - 12) + 6);
    const y = Math.round(height - 5 - ((pt.achievement_pct - minVal) / range) * (height - 10));
    return { x, y, pct: pt.achievement_pct, status: pt.status_color };
  });

  const pointsAttr = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const last = coords[coords.length - 1];
  const strokeColor =
    last.status === 'RED' ? '#DC2626' : last.status === 'YELLOW' ? '#F68400' : '#16A34A';

  return `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="overflow:visible">
      <polyline fill="none" stroke="${strokeColor}" stroke-width="2" points="${pointsAttr}" />
      ${coords
        .map(
          (c, i) =>
            `<circle cx="${c.x}" cy="${c.y}" r="${i === coords.length - 1 ? 3.5 : 2}" fill="${
              c.status === 'RED' ? '#DC2626' : c.status === 'YELLOW' ? '#F68400' : '#16A34A'
            }" />`
        )
        .join('')}
    </svg>
  `;
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.sin(rad)).toFixed(2)),
    y: Number((cy - r * Math.cos(rad)).toFixed(2))
  };
}

function buildArcPath(cx, cy, r, startDeg, endDeg) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function renderSpeedometerSvg(score = 0, composition = null) {
  const clamped = Math.max(0, Math.min(120, Number(score || 0)));
  const angleDeg = -90 + (clamped / 120) * 180;
  const barMarkerX = Math.round(20 + (clamped / 120) * 280);

  const gCount = Number(composition?.green ?? 0);
  const yCount = Number(composition?.yellow ?? 0);
  const rCount = Number(composition?.red ?? 0);
  const totalComp = gCount + yCount + rCount;

  let arcMarkup = '';
  let leftCapColor = '#fca5a5';
  let rightCapColor = '#86efac';
  let barMarkup = '';

  if (composition && totalComp > 0) {
    const segments = [
      { key: 'green', count: gCount, color: '#86efac' },
      { key: 'yellow', count: yCount, color: '#fde68a' },
      { key: 'red', count: rCount, color: '#fca5a5' }
    ].filter((s) => s.count > 0);

    leftCapColor = segments[0].color;
    rightCapColor = segments[segments.length - 1].color;

    let cursorDeg = -90;
    let cursorX = 20;
    const totalBarW = 280;

    segments.forEach((seg, idx) => {
      const ratio = seg.count / totalComp;
      const spanDeg = idx === segments.length - 1 ? 90 - cursorDeg : ratio * 180;
      const endDeg = cursorDeg + spanDeg;
      arcMarkup += `<path d="${buildArcPath(160, 132, 114, cursorDeg, endDeg)}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-linecap="butt"/>`;

      const segW = idx === segments.length - 1 ? Math.max(2, 300 - cursorX) : Math.max(2, Math.round(ratio * totalBarW));
      barMarkup += `<rect x="${cursorX}" y="6" width="${segW}" height="10" rx="4" fill="${seg.color}" />`;
      cursorDeg = endDeg;
      cursorX += segW;
    });
  } else if (composition && totalComp === 0) {
    leftCapColor = '#cbd5e1';
    rightCapColor = '#cbd5e1';
    arcMarkup = `<path d="M 46 132 A 114 114 0 0 1 274 132" fill="none" stroke="#cbd5e1" stroke-width="18" stroke-linecap="butt"/>`;
    barMarkup = `<rect x="20" y="6" width="280" height="10" rx="5" fill="#cbd5e1" />`;
  } else {
    arcMarkup = `
      <path d="M 46 132 A 114 114 0 0 1 229.4 41.6" fill="none" stroke="#fca5a5" stroke-width="18" stroke-linecap="butt"/>
      <path d="M 229.4 41.6 A 114 114 0 0 1 258.7 75" fill="none" stroke="#fde68a" stroke-width="18" stroke-linecap="butt"/>
      <path d="M 258.7 75 A 114 114 0 0 1 274 132" fill="none" stroke="#86efac" stroke-width="18" stroke-linecap="butt"/>
    `;
    barMarkup = `
      <rect x="20" y="6" width="197" height="10" rx="5" fill="#fca5a5" />
      <rect x="219" y="6" width="33" height="10" rx="4" fill="#fde68a" />
      <rect x="254" y="6" width="46" height="10" rx="5" fill="#86efac" />
    `;
  }

  const legendHtml = composition
    ? `<div style="font-size:11px;font-weight:700;color:var(--text-caption);margin-top:-4px;margin-bottom:4px;">
         Komposisi KPI: <span style="color:var(--success-text)">${gCount} Hijau</span> &bull;
         <span style="color:var(--warning-text)">${yCount} Kuning</span> &bull;
         <span style="color:var(--danger-text)">${rCount} Merah</span>
       </div>`
    : '';

  return `
    <svg width="320" height="148" viewBox="0 0 320 148" style="max-width:100%;height:auto;" aria-hidden="true">
      <circle cx="46" cy="132" r="9" fill="${leftCapColor}" />
      <circle cx="274" cy="132" r="9" fill="${rightCapColor}" />
      ${arcMarkup}
      <g class="speedometer-needle" style="transform: rotate(${angleDeg}deg); transform-origin: 160px 132px; transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);">
        <line x1="160" y1="132" x2="160" y2="42" stroke="#0F172A" stroke-width="5" stroke-linecap="round" />
        <circle cx="160" cy="132" r="8.5" fill="#0F172A" />
      </g>
    </svg>
    <div class="gauge-score-callout">${Number(score).toFixed(1)}%</div>
    ${legendHtml}
    <svg width="320" height="44" viewBox="0 0 320 44" style="max-width:100%;height:auto;" aria-hidden="true">
      ${barMarkup}
      <rect class="speedometer-marker" x="${barMarkerX - 4}" y="2" width="8" height="18" rx="4" fill="#0F172A" />
      <text x="20" y="34" font-size="11" font-weight="600" fill="var(--danger-text)">0% (&lt;85%)</text>
      <text x="218" y="34" text-anchor="middle" font-size="11" font-weight="600" fill="var(--warning-text)">85%</text>
      <text x="300" y="34" text-anchor="end" font-size="11" font-weight="600" fill="var(--success-text)">100–120%</text>
    </svg>
  `;
}

// ============================================================================
// API FETCH & STATE SYNC
// ============================================================================
function tryInstantPaintFromCache() {
  try {
    const activeId = localStorage.getItem('rahma_active_user_id');
    const rawUser = localStorage.getItem('rahma_last_offline_user');
    if (!rawUser) return false;
    const cachedUser = JSON.parse(rawUser);
    if (!cachedUser || (activeId && cachedUser.id !== activeId)) return false;

    state.currentUser = cachedUser;
    const rawSnap = localStorage.getItem(getOfflineStorageKey('snapshot'));
    if (!rawSnap) return false;
    const snap = JSON.parse(rawSnap);
    if (!snap || !snap.dashboard) return false;
    if (Number(snap.year) !== Number(state.year) || Number(snap.month) !== Number(state.month)) {
      return false;
    }

    setAuthenticatedUser(cachedUser);
    state.dashboard = snap.dashboard;
    state.departments = snap.departments || snap.dashboard.departments || [];
    state.attributes = snap.attributes || snap.dashboard.attributes || [];
    populateDepartmentSelects();
    populateAttributeSelects();
    applyPhasedRolloutUi();
    renderAllViews();
    updateOfflineStatusUi();
    return true;
  } catch {
    return false;
  }
}

function renderDashboardSkeleton() {
  const gaugeEl = document.getElementById('corporateGaugeContainer');
  if (gaugeEl) {
    gaugeEl.innerHTML = `<div class="skeleton-box" style="width:210px;height:128px;margin:8px auto;"></div>`;
  }
  const miniEl = document.getElementById('deptMiniCards');
  if (miniEl) {
    miniEl.innerHTML = [1, 2, 3]
      .map(() => `<div class="skeleton-box" style="height:82px;border-radius:15px;"></div>`)
      .join('');
  }
  const heatEl = document.getElementById('heatmapContainer');
  if (heatEl) {
    heatEl.innerHTML = `<div class="skeleton-box" style="height:170px;width:100%;"></div>`;
  }
  const tableEl = document.getElementById('execKpiTableContainer');
  if (tableEl) {
    tableEl.innerHTML = [1, 2, 3, 4]
      .map(() => `<div class="skeleton-box" style="height:64px;margin-bottom:10px;border-radius:15px;"></div>`)
      .join('');
  }
}

async function loadBootstrapAndDashboard() {
  const mainEl = document.getElementById('mainContent');
  const didInstantPaint = tryInstantPaintFromCache();
  if (!didInstantPaint) {
    renderDashboardSkeleton();
    if (mainEl) mainEl.classList.add('is-loading-soft');
  }
  try {
    state.fullAccessOverride = localStorage.getItem('rahma_full_access_override') === 'true';
    const url = `/api/dashboard?year=${state.year}&month=${state.month}&mode=${state.mode}&includeBootstrap=1`;
    const earlyPromise =
      window.__rahmaEarlyDashUrl === url && window.__rahmaEarlyDashPromise
        ? window.__rahmaEarlyDashPromise
        : null;
    window.__rahmaEarlyDashPromise = null;
    window.__rahmaEarlyDashUrl = null;
    const dashRes = await (earlyPromise || fetch(url));
    if (dashRes.status === 401) {
      showLoginOverlay();
      return;
    }
    const dashData = await dashRes.json();
    const cfg = dashData.config;
    if (cfg) {
      state.rolloutPhase = Number(cfg.rolloutPhase || 1);
      state.rolloutFeatures = cfg.features || {};
      state.fleetUrls = cfg.fleetUrls || null;
      if (typeof updateFleetSwitcherUi === 'function') updateFleetSwitcherUi();
    }
    if (dashData.currentUser) {
      try {
        localStorage.setItem('rahma_active_user_id', dashData.currentUser.id || '');
      } catch (_e) {}
      setAuthenticatedUser(dashData.currentUser);
    }
    state.dashboard = dashData;
    state.departments = dashData.departments || [];
    state.attributes = dashData.attributes || [];
    setPeriodDashboardCache(state.year, state.month, state.mode, dashData);

    populateDepartmentSelects();
    populateAttributeSelects();
    saveOfflineSnapshot();
    updateOfflineStatusUi();
    state.hasUnsavedInputChanges = false;
    applyPhasedRolloutUi();
    renderAllViews();
    syncOfflineQueue(true).catch(() => {});
    maybeStartFirstTimeTutorial();
  } catch (err) {
    if (!navigator.onLine || err instanceof TypeError) {
      if (didInstantPaint || restoreFromOfflineSnapshot()) {
        showToast('Koneksi terputus: menampilkan salinan luring terakhir.');
        return;
      }
    }
    showToast('Gagal memuat data dasbor dari server.', {
      isError: true,
      actionLabel: 'Coba Lagi',
      onAction: () => loadBootstrapAndDashboard()
    });
    throw err;
  } finally {
    if (mainEl) mainEl.classList.remove('is-loading-soft');
  }
}

const periodDashboardCache = new Map();
let dashboardFetchController = null;

function getPeriodCacheKey(year = state.year, month = state.month, mode = state.mode) {
  return `${Number(year)}:${Number(month)}:${String(mode || 'MONTHLY').toUpperCase()}`;
}

function setPeriodDashboardCache(year, month, mode, data) {
  if (!data) return;
  periodDashboardCache.set(getPeriodCacheKey(year, month, mode), {
    data,
    fetchedAt: Date.now()
  });
}

function invalidatePeriodDashboardCache() {
  periodDashboardCache.clear();
}

function classifyClientStatus(pct) {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return 'UNREPORTED';
  const n = Number(pct);
  if (n >= 100) return 'GREEN';
  if (n >= 85) return 'YELLOW';
  return 'RED';
}

function projectDashboardForPeriod(baseDash, targetYear, targetMonth, targetMode) {
  if (!baseDash || Number(baseDash.year) !== Number(targetYear) || !Array.isArray(baseDash.kpis)) {
    return null;
  }
  const mTarget = Number(targetMonth);
  const modeUpper = String(targetMode || 'MONTHLY').toUpperCase();

  const projectedKpis = baseDash.kpis.map((kpi) => {
    const history = Array.isArray(kpi.monthlyHistory) ? kpi.monthlyHistory : [];
    const h = history.find((item) => Number(item.month) === mTarget);
    const prevH = mTarget > 1 ? history.find((item) => Number(item.month) === mTarget - 1) : null;

    const current = h
      ? {
          ...(kpi.current || {}),
          kpi_id: kpi.id,
          period_year: Number(targetYear),
          period_month: mTarget,
          target_value: h.target_value,
          actual_value: h.actual_value,
          achievement_pct: h.achievement_pct,
          weighted_score: h.weighted_score,
          status_color: h.status_color,
          is_draft: Boolean(h.is_draft),
          problem_identification: h.problem_identification || '',
          corrective_action: h.corrective_action || '',
          need_support: h.need_support || '',
          mitigationTagIds: h.mitigationTagIds || [],
          mitigationTagObjects: h.mitigationTagObjects || []
        }
      : {
          kpi_id: kpi.id,
          period_year: Number(targetYear),
          period_month: mTarget,
          target_value: kpi.baseline_target,
          actual_value: null,
          achievement_pct: null,
          weighted_score: null,
          status_color: 'UNREPORTED',
          problem_identification: '',
          corrective_action: '',
          need_support: '',
          mitigationTagIds: [],
          mitigationTagObjects: [],
          action_pic: '',
          action_due_date: '',
          action_status: 'OPEN',
          is_draft: false,
          is_locked: false
        };

    let momDeltaPct = null;
    if (
      current.achievement_pct !== null &&
      current.achievement_pct !== undefined &&
      prevH &&
      prevH.achievement_pct !== null &&
      prevH.achievement_pct !== undefined
    ) {
      momDeltaPct = Number((Number(current.achievement_pct) - Number(prevH.achievement_pct)).toFixed(2));
    }

    const startSpark = Math.max(1, mTarget - 5);
    const sparkline = [];
    for (let m = startSpark; m <= mTarget; m++) {
      const r = history.find((item) => Number(item.month) === m);
      sparkline.push({
        month: m,
        achievement_pct: r && r.achievement_pct !== null ? Number(r.achievement_pct) : null,
        status_color: r ? r.status_color : 'UNREPORTED'
      });
    }

    const reportedUpTo = history.filter(
      (r) => Number(r.month) <= mTarget && r.actual_value !== null && r.actual_value !== undefined
    );
    let ytdAchPct = null;
    let ytdWeighted = 0;
    let ytdTarget = null;
    let ytdActual = null;
    if (reportedUpTo.length > 0) {
      const agg = String(kpi.ytd_aggregation || 'AVG').toUpperCase();
      if (agg === 'SUM') {
        ytdTarget = reportedUpTo.reduce((s, r) => s + Number(r.target_value || 0), 0);
        ytdActual = reportedUpTo.reduce((s, r) => s + Number(r.actual_value || 0), 0);
      } else if (agg === 'LAST_VALUE') {
        const last = reportedUpTo[reportedUpTo.length - 1];
        ytdTarget = Number(last.target_value || 0);
        ytdActual = Number(last.actual_value || 0);
      } else {
        ytdTarget = reportedUpTo.reduce((s, r) => s + Number(r.target_value || 0), 0) / reportedUpTo.length;
        ytdActual = reportedUpTo.reduce((s, r) => s + Number(r.actual_value || 0), 0) / reportedUpTo.length;
      }
      const isMin = String(kpi.polarity || 'MAXIMIZE').toUpperCase() === 'MINIMIZE';
      if (ytdTarget > 0 && ytdActual !== null) {
        const rawPct = isMin
          ? ytdActual <= 0
            ? 120
            : (ytdTarget / ytdActual) * 100
          : (ytdActual / ytdTarget) * 100;
        ytdAchPct = Number(Math.min(120, Math.max(0, rawPct)).toFixed(2));
        ytdWeighted = Number(((ytdAchPct * Number(kpi.weight || 0)) / 100).toFixed(2));
      } else {
        const avgPct = reportedUpTo.reduce((s, r) => s + Number(r.achievement_pct || 0), 0) / reportedUpTo.length;
        ytdAchPct = Number(avgPct.toFixed(2));
        ytdWeighted = Number(((ytdAchPct * Number(kpi.weight || 0)) / 100).toFixed(2));
      }
    }

    return {
      ...kpi,
      current,
      momDeltaPct,
      sparkline,
      ytd: {
        ...(kpi.ytd || {}),
        ytdTarget: ytdTarget !== null ? Number(ytdTarget.toFixed(2)) : null,
        ytdActual: ytdActual !== null ? Number(ytdActual.toFixed(2)) : null,
        ytdAchievementPct: ytdAchPct,
        ytdWeightedScore: ytdWeighted,
        ytdStatusColor: classifyClientStatus(ytdAchPct),
        reportedMonthsCount: reportedUpTo.length
      }
    };
  });

  const projectedDepts = (baseDash.departments || []).map((dept) => {
    const deptKpis = projectedKpis.filter((k) => k.department_id === dept.id);
    let mSum = 0;
    let ySum = 0;
    let reportedCount = 0;
    let submittedFinalCount = 0;
    let redCount = 0;
    let yellowCount = 0;
    let greenCount = 0;

    for (const k of deptKpis) {
      const hasActual = k.current.actual_value !== null && k.current.actual_value !== undefined;
      if (hasActual) {
        reportedCount++;
        if (!k.current.is_draft) submittedFinalCount++;
      }
      const st = modeUpper === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color;
      if (st === 'RED') redCount++;
      else if (st === 'YELLOW') yellowCount++;
      else if (st === 'GREEN') greenCount++;
      mSum += Number(k.current.weighted_score || 0);
      ySum += Number(k.ytd.ytdWeightedScore || 0);
    }

    const monthlyScore = Number(mSum.toFixed(2));
    const ytdScore = Number(ySum.toFixed(2));
    const activeScore = modeUpper === 'YTD' ? ytdScore : monthlyScore;
    let submissionStatus = 'NOT_STARTED';
    if (deptKpis.length > 0 && submittedFinalCount === deptKpis.length) submissionStatus = 'SUBMITTED';
    else if (reportedCount > 0) submissionStatus = 'DRAFT';

    return {
      ...dept,
      reportedCount,
      submittedFinalCount,
      submissionStatus,
      monthlyScore,
      ytdScore,
      activeScore,
      statusColor: classifyClientStatus(activeScore),
      counts: { green: greenCount, yellow: yellowCount, red: redCount }
    };
  });

  const activeDepts = projectedDepts.filter((d) => d.kpiCount > 0);
  const corpMonthly =
    activeDepts.length > 0
      ? Number((activeDepts.reduce((a, d) => a + d.monthlyScore, 0) / activeDepts.length).toFixed(2))
      : 0;
  const corpYtd =
    activeDepts.length > 0
      ? Number((activeDepts.reduce((a, d) => a + d.ytdScore, 0) / activeDepts.length).toFixed(2))
      : 0;
  const corpActive = modeUpper === 'YTD' ? corpYtd : corpMonthly;
  const redEscalations = projectedKpis.filter((k) => {
    const st = modeUpper === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color;
    return st === 'RED' || k.current.status_color === 'RED';
  });

  return {
    ...baseDash,
    year: Number(targetYear),
    month: mTarget,
    mode: modeUpper,
    corporate: {
      ...(baseDash.corporate || {}),
      monthlyScore: corpMonthly,
      ytdScore: corpYtd,
      activeScore: corpActive,
      statusColor: classifyClientStatus(corpActive),
      redCount: redEscalations.length
    },
    departments: projectedDepts,
    kpis: projectedKpis,
    redEscalations
  };
}

function applyDashboardData(dashData) {
  state.dashboard = dashData;
  if (Array.isArray(dashData.departments)) {
    state.departments = dashData.departments;
    populateDepartmentSelects();
  }
  if (Array.isArray(dashData.attributes)) {
    state.attributes = dashData.attributes;
  }
  populateAttributeSelects();
  saveOfflineSnapshot();
  updateOfflineStatusUi();
  state.hasUnsavedInputChanges = false;
  renderAllViews();
}

async function switchPeriodView() {
  const targetYear = Number(state.year);
  const targetMonth = Number(state.month);
  const targetMode = String(state.mode || 'MONTHLY').toUpperCase();
  const key = getPeriodCacheKey(targetYear, targetMonth, targetMode);

  const cached = periodDashboardCache.get(key);
  if (cached && cached.data) {
    applyDashboardData(cached.data);
    // If cached recently (< 60s), zero network needed
    if (Date.now() - cached.fetchedAt < 60000) {
      return;
    }
  } else {
    const projected = projectDashboardForPeriod(state.dashboard, targetYear, targetMonth, targetMode);
    if (projected) {
      state.dashboard = projected;
      if (Array.isArray(projected.departments)) {
        state.departments = projected.departments;
      }
      renderAllViews();
    }
  }

  if (dashboardFetchController) {
    dashboardFetchController.abort();
  }
  dashboardFetchController = new AbortController();
  const controller = dashboardFetchController;
  const mainEl = document.getElementById('mainContent');
  if (!cached && mainEl) mainEl.classList.add('is-loading-soft');

  try {
    const url = `/api/dashboard?year=${targetYear}&month=${targetMonth}&mode=${targetMode}`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.status === 401) {
      showLoginOverlay();
      return;
    }
    const freshData = await res.json();
    setPeriodDashboardCache(targetYear, targetMonth, targetMode, freshData);
    if (
      Number(state.year) === targetYear &&
      Number(state.month) === targetMonth &&
      String(state.mode || 'MONTHLY').toUpperCase() === targetMode
    ) {
      applyDashboardData(freshData);
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    if (!navigator.onLine || err instanceof TypeError) {
      if (!cached && restoreFromOfflineSnapshot()) {
        showToast('Mode Offline aktif: data dimuat dari cadangan otomatis lokal.');
      }
    }
  } finally {
    if (mainEl) mainEl.classList.remove('is-loading-soft');
  }
}

async function refreshDashboardData() {
  invalidatePeriodDashboardCache();
  const mainEl = document.getElementById('mainContent');
  if (mainEl) mainEl.classList.add('is-loading-soft');
  try {
    const url = `/api/dashboard?year=${state.year}&month=${state.month}&mode=${state.mode}`;
    const res = await fetch(url);
    if (res.status === 401) {
      showLoginOverlay();
      return;
    }
    const dashData = await res.json();
    if (!Array.isArray(dashData.attributes)) {
      const attrRes = await fetch('/api/attributes');
      if (attrRes.status === 401) {
        showLoginOverlay();
        return;
      }
      const attrData = await attrRes.json();
      dashData.attributes = attrData.attributes || [];
    }
    setPeriodDashboardCache(state.year, state.month, state.mode, dashData);
    applyDashboardData(dashData);
  } catch (err) {
    if (!navigator.onLine || err instanceof TypeError) {
      if (restoreFromOfflineSnapshot()) {
        showToast('Mode Luring aktif: data dimuat dari salinan otomatis lokal.');
        return;
      }
    }
    showToast('Gagal memperbarui data dasbor.', {
      isError: true,
      actionLabel: 'Coba Lagi',
      onAction: () => refreshDashboardData()
    });
    throw err;
  } finally {
    if (mainEl) mainEl.classList.remove('is-loading-soft');
  }
}

function populateDepartmentSelects() {
  const dashSel = document.getElementById('dashDeptFilter');
  const bodSel = document.getElementById('bodSupportDeptFilter');
  const inputSel = document.getElementById('inputDeptSelect');
  const dictSel = document.getElementById('dictDeptFilter');
  const formDept = document.getElementById('kpiFormDept');

  const deptOptions = state.departments
    .map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.code)} — ${escapeHtml(d.name)}</option>`)
    .join('');

  dashSel.innerHTML = `<option value="ALL">Semua Departemen (${state.departments.length})</option>` + deptOptions;
  if (bodSel) {
    bodSel.innerHTML = `<option value="ALL">Semua Departemen (${state.departments.length})</option>` + deptOptions;
    bodSel.value = state.bodSupportDeptFilter;
  }
  inputSel.innerHTML = `<option value="ALL">Semua Departemen (${state.departments.length})</option>` + deptOptions;
  dictSel.innerHTML = `<option value="ALL">Semua Departemen (${state.departments.length})</option>` + deptOptions;
  formDept.innerHTML = deptOptions;

  dashSel.value = state.dashDeptFilter;
  inputSel.value = state.inputDeptFilter;
  dictSel.value = state.dictDeptFilter;
}

function populateAttributeSelects() {
  const dashAttr = document.getElementById('dashAttrFilter');
  const currentVal = state.dashAttrFilter;
  dashAttr.innerHTML =
    `<option value="ALL">Semua Atribut &amp; Label (${state.attributes.length})</option>` +
    state.attributes
      .map(
        (a) =>
          `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`
      )
      .join('');
  dashAttr.value = currentVal;

  renderKpiFormAttributePicker();
}

const dirtyTabs = new Set(['dashboard', 'kpi-summary', 'escalation', 'bod-support', 'input', 'cpmd', 'attributes']);

function renderTabIfDirty(tab) {
  if (!state.dashboard || !dirtyTabs.has(tab)) return;
  dirtyTabs.delete(tab);
  if (tab === 'dashboard' || tab === 'kpi-summary' || tab === 'escalation') {
    dirtyTabs.delete('dashboard');
    dirtyTabs.delete('kpi-summary');
    dirtyTabs.delete('escalation');
    renderExecutiveDashboard();
  } else if (tab === 'bod-support') renderBodSupportHubView();
  else if (tab === 'input') renderSpreadsheetInputView();
  else if (tab === 'cpmd') renderCpmdHubView();
  else if (tab === 'attributes') renderAttributesStudioView();
}

// ============================================================================
// RENDER ALL VIEWS
// ============================================================================
function renderAllViews() {
  if (!state.dashboard) return;
  const d = state.dashboard;

  // Update Top & Print Meta
  const monthName = MONTH_NAMES[state.month - 1];
  document.getElementById('printReportMeta').textContent =
    `Periode: ${monthName} ${state.year} | Mode Evaluasi: ${
      state.mode === 'YTD' ? 'Akumulasi Year-to-Date (YTD)' : 'Bulan Berjalan (Monthly)'
    }`;

  // Update Red counters & BOD Support badge
  const redTotal = d.corporate.redCount;
  const navRedEl = document.getElementById('navRedBadge');
  if (navRedEl) navRedEl.innerHTML = `${redTotal}<span class="nav-pill-alert-suffix"> Merah</span>`;
  const navEscRedEl = document.getElementById('navEscalationRedBadge');
  if (navEscRedEl) navEscRedEl.innerHTML = `${redTotal}<span class="nav-pill-alert-suffix"> Merah</span>`;
  document.getElementById('spotlightCountBadge').textContent = `(${redTotal})`;

  const bodReqs = d.bodSupportRequests || [];
  const activeBodCount = bodReqs.filter((r) => r.action_status !== 'CLOSED').length;
  const navBodBtn = document.getElementById('navBodSupportBtn');
  const navBodBadge = document.getElementById('navBodSupportBadge');
  const phase3Unlocked = hasPhaseAccess(3);
  if (navBodBtn) {
    navBodBtn.style.display = phase3Unlocked ? '' : 'none';
  }
  if (navBodBadge && phase3Unlocked) {
    navBodBadge.className = 'nav-pill-alert';
    navBodBadge.textContent = `${activeBodCount} Aktif`;
  }

  dirtyTabs.add('dashboard');
  dirtyTabs.add('kpi-summary');
  dirtyTabs.add('escalation');
  dirtyTabs.add('bod-support');
  dirtyTabs.add('input');
  dirtyTabs.add('cpmd');
  dirtyTabs.add('attributes');

  renderTabIfDirty(state.activeTab || 'dashboard');
}

// ============================================================================
// VIEW 1: EXECUTIVE DASHBOARD
// ============================================================================
function renderDeptKpiHeatmapHtml(dept, deptKpis = []) {
  if (!deptKpis || deptKpis.length === 0) {
    return `<div style="padding:14px;color:var(--text-caption);font-size:13px;">Belum ada indikator KPI aktif pada Divisi ${escapeHtml(dept?.code || '')}.</div>`;
  }
  return `
    <div class="table-responsive">
      <table class="data-table dept-kpi-heatmap-table">
        <thead>
          <tr>
            <th style="min-width:210px;">Indikator KPI (${escapeHtml(dept.code)})</th>
            ${SHORT_MONTHS.map(
              (mName, idx) =>
                `<th style="text-align:center;${
                  idx + 1 === state.month ? 'background:rgba(0,123,200,0.22);color:var(--text-h1)' : ''
                }">${mName}</th>`
            ).join('')}
            <th style="text-align:center">YTD</th>
          </tr>
        </thead>
        <tbody>
          ${deptKpis
            .map((k) => {
              const historyMap = new Map((k.monthlyHistory || []).map((h) => [Number(h.month), h]));
              const ytdPct = k.ytd?.ytdAchievementPct;
              const ytdStatus = k.ytd?.ytdStatusColor || 'UNREPORTED';
              return `
                <tr class="kpi-clickable-row" data-detail-kpi="${k.id}" title="Klik untuk melihat rincian ${escapeHtml(k.code)} — ${escapeHtml(k.title)}">
                  <td>
                    <div style="display:flex;align-items:center;gap:6px;">
                      <span style="width:4px;height:18px;border-radius:3px;background:${k.primaryAccent.hex};flex-shrink:0;"></span>
                      <div>
                        <strong style="font-size:12px;color:var(--text-h1);">${escapeHtml(k.code)}</strong>
                        <div style="font-size:11.5px;color:var(--text-body);line-height:1.3;">${escapeHtml(k.title)}</div>
                      </div>
                    </div>
                  </td>
                  ${Array.from({ length: 12 }, (_, idx) => {
                    const mNum = idx + 1;
                    const rec = historyMap.get(mNum);
                    const pct = rec && rec.achievement_pct !== null && rec.achievement_pct !== undefined ? rec.achievement_pct : null;
                    const st = rec?.status_color || 'UNREPORTED';
                    const tip = rec
                      ? `${SHORT_MONTHS[idx]}: Target ${rec.target_value} | Actual ${rec.actual_value ?? '-'} | Skor ${pct !== null ? `${pct}%` : '-'}`
                      : `${SHORT_MONTHS[idx]}: Belum ada data`;
                    return `
                      <td title="${escapeHtml(tip)}">
                        <div class="heat-cell heat-${st}">
                          ${pct !== null ? `${pct}%` : '-'}
                        </div>
                      </td>
                    `;
                  }).join('')}
                  <td>
                    <div class="heat-cell heat-${ytdStatus}">
                      ${ytdPct !== null && ytdPct !== undefined ? `${ytdPct}%` : '-'}
                    </div>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderExecutiveHeatmapSection(d) {
  const heatmapEl = document.getElementById('heatmapContainer');
  if (!heatmapEl) return;
  const activeFilter = state.heatmapDeptFilter || 'ALL';
  const filterTabsHtml = `
    <div class="scope-tabs-bar" style="margin-bottom:12px;" role="tablist" aria-label="Filter Heatmap Divisi">
      <button type="button" class="scope-tab-btn ${activeFilter === 'ALL' ? 'active' : ''}" data-heatmap-dept="ALL">
        Semua Divisi (Ringkasan)
      </button>
      ${d.departments
        .map(
          (dept) => `
        <button type="button" class="scope-tab-btn ${activeFilter === dept.id ? 'active' : ''}" data-heatmap-dept="${escapeHtml(dept.id)}">
          Divisi ${escapeHtml(dept.code)}
        </button>
      `
        )
        .join('')}
    </div>
  `;

  if (activeFilter !== 'ALL') {
    const selectedDept = d.departments.find((dept) => dept.id === activeFilter);
    const deptKpis = selectedDept ? d.kpis.filter((k) => k.department_id === selectedDept.id) : [];
    heatmapEl.innerHTML = filterTabsHtml + (selectedDept ? renderDeptKpiHeatmapHtml(selectedDept, deptKpis) : '');
    bindDetailTriggerButtons(heatmapEl);
  } else {
    heatmapEl.innerHTML =
      filterTabsHtml +
      `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Divisi</th>
              ${SHORT_MONTHS.map(
                (mName, idx) =>
                  `<th style="text-align:center;${
                    idx + 1 === state.month ? 'background:rgba(0,123,200,0.22);color:var(--text-h1)' : ''
                  }">${mName}</th>`
              ).join('')}
              <th style="text-align:center">YTD</th>
            </tr>
          </thead>
          <tbody>
            ${d.departments
              .map(
                (dept) => `
              <tr class="kpi-clickable-row" data-detail-dept="${escapeHtml(dept.id)}" title="Klik untuk membuka perincian Divisi ${escapeHtml(dept.code)}">
                <td><strong style="color:var(--primary);text-decoration:underline;text-underline-offset:3px">Divisi ${escapeHtml(dept.code)}</strong></td>
                ${dept.monthlyHeatmap
                  .map(
                    (cell) => `
                  <td data-detail-dept="${escapeHtml(dept.id)}" data-detail-month="${cell.month}">
                    <div class="heat-cell heat-${cell.status_color}">
                      ${cell.score !== null ? `${cell.score}%` : '-'}
                    </div>
                  </td>
                `
                  )
                  .join('')}
                <td>
                  <div class="heat-cell heat-${classifyClientStatus(dept.ytdScore)}">
                    ${dept.ytdScore}%
                  </div>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    bindDetailTriggerButtons(heatmapEl);
  }

  heatmapEl.querySelectorAll('[data-heatmap-dept]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.heatmapDeptFilter = btn.dataset.heatmapDept || 'ALL';
      renderExecutiveHeatmapSection(state.dashboard);
    });
  });
}

function renderRoleContextStrip(d) {
  const strip = document.getElementById('roleContextStrip');
  if (!strip || !d) return;

  const corp = d.corporate || {};
  const redCount = Number(corp.redCount || 0);
  const role = state.role || 'EXECUTIVE';

  let badge = 'Executive BOD';
  let summary = `Ringkasan korporasi: <strong>${corp.activeScore ?? 0}%</strong> dengan <strong>${corp.greenCount ?? 0} Hijau</strong>, <strong>${corp.yellowCount ?? 0} Kuning</strong>, dan <strong>${redCount} Merah</strong>.`;
  let actions = `
    <button type="button" class="role-context-btn${redCount > 0 ? ' primary' : ''}" data-ctx-action="focus-red">
      ${phIcon('warning-circle', 'ph-icon-sm')} ${redCount > 0 ? `Tinjau Fokus Merah (${redCount})` : 'Semua KPI Aman'}
    </button>
    <button type="button" class="role-context-btn" data-ctx-action="export-pdf">
      ${phIcon('printer', 'ph-icon-sm')} Cetak PDF Eksekutif
    </button>
  `;

  if (role === 'DIV_LEADER') {
    const myDept = (d.departments || []).find((dept) => dept.id === state.departmentId) || d.departments?.[0];
    badge = myDept ? `Division Leader • ${escapeHtml(myDept.code)}` : 'Division Leader';
    if (myDept) {
      const deptRed = myDept.counts?.red ?? 0;
      summary = `Divisi Anda <strong>${escapeHtml(myDept.name)}</strong> berada di skor <strong>${myDept.activeScore}%</strong> (YTD ${myDept.ytdScore}%) dengan <strong>${deptRed} indikator merah</strong>.`;
    } else {
      summary = `Kelola realisasi bulanan dan mitigasi wajib untuk indikator departemen Anda.`;
    }
    actions = `
      <button type="button" class="role-context-btn primary" data-ctx-action="tab-input">
        ${phIcon('table', 'ph-icon-sm')} Input & Mitigasi Divisi
      </button>
      ${redCount > 0 ? `<button type="button" class="role-context-btn" data-ctx-action="focus-red">${phIcon('warning-circle', 'ph-icon-sm')} Fokus Merah (${redCount})</button>` : ''}
    `;
  } else if (role === 'CPMD_ADMIN') {
    const totalDepts = (d.departments || []).length;
    badge = 'CPMD Admin';
    summary = `<strong>${totalDepts} departemen</strong> aktif terpantau • <strong>${redCount} indikator merah</strong> memerlukan pengawalan mitigasi & verifikasi CPMD.`;
    actions = `
      <button type="button" class="role-context-btn primary" data-ctx-action="tab-cpmd">
        ${phIcon('books', 'ph-icon-sm')} Buka CPMD Tracker
      </button>
      <button type="button" class="role-context-btn" data-ctx-action="tab-input">
        ${phIcon('table', 'ph-icon-sm')} Input / Import
      </button>
    `;
  }

  strip.innerHTML = `
    <div class="role-context-main">
      <span class="role-context-badge">${badge}</span>
      <span class="role-context-text">${summary}</span>
    </div>
    <div class="role-context-actions">${actions}</div>
  `;
  strip.style.display = 'flex';

  strip.querySelectorAll('[data-ctx-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-ctx-action');
      if (act === 'tab-input') document.querySelector('.nav-btn[data-tab="input"]')?.click();
      else if (act === 'tab-cpmd') document.querySelector('.nav-btn[data-tab="cpmd"]')?.click();
      else if (act === 'focus-red') document.getElementById('btnFocusRed')?.click();
      else if (act === 'export-pdf') document.getElementById('btnExportPdf')?.click();
    });
  });
}

function getPicaDueUrgencyHtml(dueDateStr, status) {
  if (status === 'CLOSED' || !dueDateStr || dueDateStr === '-') return '';
  const parsed = new Date(`${dueDateStr}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) {
    return `<span class="pica-urgency-pill is-overdue">Overdue ${Math.abs(diffDays)}h</span>`;
  }
  if (diffDays <= 3) {
    return `<span class="pica-urgency-pill is-soon">${diffDays === 0 ? 'Jatuh Tempo Hari Ini' : `H-${diffDays}`}</span>`;
  }
  return '';
}

function renderPicaMonitoringReport(d = state.dashboard) {
  const summaryEl = document.getElementById('picaSummaryStrip');
  const tableEl = document.getElementById('picaMonitoringTableContainer');
  const badgeEl = document.getElementById('picaTotalBadge');
  if (!summaryEl || !tableEl || !d) return;

  const deptSel = document.getElementById('picaDeptFilter');
  if (deptSel && Array.isArray(d.departments)) {
    const prevDept = deptSel.value || 'ALL';
    deptSel.innerHTML =
      '<option value="ALL">Semua Departemen</option>' +
      d.departments
        .map((dept) => `<option value="${escapeHtml(dept.id)}">${escapeHtml(dept.code)} — ${escapeHtml(dept.name)}</option>`)
        .join('');
    deptSel.value = d.departments.some((dept) => dept.id === prevDept) ? prevDept : 'ALL';
  }

  const filterDept = deptSel?.value || 'ALL';
  const filterStatus = document.getElementById('picaStatusFilter')?.value || 'ALL';
  const searchQuery = (document.getElementById('picaSearchInput')?.value || '').trim().toLowerCase();
  const items = [];

  for (const k of d.kpis || []) {
    const cur = k.current || {};
    const hasCurPica =
      cur.status_color === 'RED' ||
      String(cur.problem_identification || '').trim().length > 0 ||
      String(cur.corrective_action || '').trim().length > 0 ||
      String(cur.pica_code || '').trim().length > 0;

    if (hasCurPica) {
      items.push({
        recordId: cur.id || null,
        departmentId: k.department_id,
        picaCode: String(cur.pica_code || '').trim() || `PICA-${k.code}-${SHORT_MONTHS[state.month - 1].toUpperCase()}`,
        deptCode: k.department_code,
        kpiCode: k.code,
        kpiTitle: k.title,
        kpiId: k.id,
        periodLabel: `${SHORT_MONTHS[state.month - 1]} ${state.year}`,
        problem: cur.problem_identification || '-',
        action: cur.corrective_action || '-',
        pic: cur.action_pic || k.leader_name || '-',
        dueDate: cur.action_due_date || '-',
        status: (cur.action_status || 'OPEN').toUpperCase(),
        isCarryOver: false
      });
    }

    for (const co of k.carryOverMitigations || []) {
      if (Number(co.period_month) === Number(state.month) && Number(co.period_year) === Number(state.year)) continue;
      items.push({
        recordId: co.recordId || null,
        departmentId: k.department_id,
        picaCode: String(co.pica_code || '').trim() || `PICA-${k.code}-${SHORT_MONTHS[(co.period_month || 1) - 1].toUpperCase()}`,
        deptCode: k.department_code,
        kpiCode: k.code,
        kpiTitle: k.title,
        kpiId: k.id,
        periodLabel: `${SHORT_MONTHS[(co.period_month || 1) - 1]} ${co.period_year}`,
        problem: co.problem_identification || '-',
        action: co.corrective_action || '-',
        pic: co.action_pic || k.leader_name || '-',
        dueDate: co.action_due_date || '-',
        status: (co.action_status || 'OPEN').toUpperCase(),
        isCarryOver: true
      });
    }
  }

  const openCnt = items.filter((i) => i.status === 'OPEN').length;
  const progCnt = items.filter((i) => i.status === 'IN_PROGRESS').length;
  const closedCnt = items.filter((i) => i.status === 'CLOSED').length;

  if (badgeEl) {
    badgeEl.textContent = `${openCnt + progCnt} PICA Aktif • ${items.length} Total`;
  }

  summaryEl.innerHTML = `
    <div class="pica-summary-pill"><span>Total Item PICA</span><strong>${items.length}</strong></div>
    <div class="pica-summary-pill"><span>Status Open</span><strong style="color:var(--danger)">${openCnt}</strong></div>
    <div class="pica-summary-pill"><span>In Progress</span><strong style="color:var(--warning)">${progCnt}</strong></div>
    <div class="pica-summary-pill"><span>Closed / Selesai</span><strong style="color:var(--success)">${closedCnt}</strong></div>
  `;

  const filtered = items.filter((i) => {
    if (filterDept !== 'ALL' && i.departmentId !== filterDept) return false;
    if (filterStatus !== 'ALL' && i.status !== filterStatus) return false;
    if (searchQuery) {
      const hay = `${i.picaCode} ${i.deptCode} ${i.kpiCode} ${i.kpiTitle} ${i.pic} ${i.problem} ${i.action}`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    tableEl.innerHTML = `<div class="empty-state">Tidak ada item PICA untuk filter/pencarian ini.</div>`;
    return;
  }

  tableEl.innerHTML = `
    <div class="pica-cards-grid">
      ${filtered
        .map((item) => {
          const stClass = item.status === 'CLOSED' ? 'GREEN' : item.status === 'IN_PROGRESS' ? 'YELLOW' : 'RED';
          const stLabel = item.status === 'CLOSED' ? 'Closed' : item.status === 'IN_PROGRESS' ? 'In Progress' : 'Open';
          const accentColor = item.status === 'CLOSED' ? '#16a34a' : item.status === 'IN_PROGRESS' ? '#f68400' : '#dc2626';
          const urgencyHtml = getPicaDueUrgencyHtml(item.dueDate, item.status);
          const canEditStatus =
            item.recordId &&
            (state.role === 'CPMD_ADMIN' || (state.role === 'DIV_LEADER' && item.departmentId === state.departmentId));
          const statusControlHtml = canEditStatus
            ? `<select class="pica-inline-status-select status-${stClass}" data-pica-record-id="${escapeHtml(item.recordId)}" aria-label="Ubah Status ${escapeHtml(item.picaCode)}">
                <option value="OPEN" ${item.status === 'OPEN' ? 'selected' : ''}>Open</option>
                <option value="IN_PROGRESS" ${item.status === 'IN_PROGRESS' ? 'selected' : ''}>In Progress</option>
                <option value="CLOSED" ${item.status === 'CLOSED' ? 'selected' : ''}>Closed</option>
              </select>`
            : `<span class="status-pill status-${stClass}">${stLabel}</span>`;
          return `
            <article class="pica-item-card is-clickable" data-detail-kpi="${escapeHtml(item.kpiId)}" title="Klik untuk membuka Drawer Perincian 12 Bulan">
              <div class="kpi-left-accent-bar" style="background:${accentColor}"></div>
              <div class="pica-card-top">
                <div class="pica-card-title-group">
                  <div class="pica-card-meta-row">
                    <span class="pica-code-badge">${escapeHtml(item.picaCode)}</span>
                    <span class="pica-period-tag">${escapeHtml(item.periodLabel)}${item.isCarryOver ? ' • Carry-Over' : ''}</span>
                    ${urgencyHtml}
                  </div>
                  <div class="pica-card-kpi-title">${escapeHtml(item.deptCode)} • ${escapeHtml(item.kpiCode)} — ${escapeHtml(item.kpiTitle)}</div>
                </div>
                ${statusControlHtml}
              </div>
              <div class="pica-card-body">
                <div class="pica-card-box">
                  <span class="pica-box-lbl">${phIcon('warning-circle', 'ph-icon-sm')} Problem Identification</span>
                  <p>${escapeHtml(item.problem)}</p>
                </div>
                <div class="pica-card-box">
                  <span class="pica-box-lbl">${phIcon('check-circle', 'ph-icon-sm')} Corrective Action</span>
                  <p>${escapeHtml(item.action)}</p>
                </div>
              </div>
              <div class="pica-card-footer">
                <div class="pica-pic-meta">
                  <strong>PIC:</strong> ${escapeHtml(item.pic)}
                  <span class="pica-due-sep">•</span>
                  <strong>Due:</strong> ${escapeHtml(item.dueDate)}
                </div>
                <span class="mini-dept-action-hint">${phIcon('magnifying-glass', 'ph-icon-sm')} Lihat Rincian</span>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  tableEl.querySelectorAll('.pica-inline-status-select').forEach((sel) => {
    sel.addEventListener('click', (e) => e.stopPropagation());
    sel.addEventListener('change', async (e) => {
      e.stopPropagation();
      const recordId = sel.dataset.picaRecordId;
      const actionStatus = sel.value;
      try {
        const res = await fetch('/api/records/action-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recordId, actionStatus })
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Gagal memperbarui status PICA.', true);
          return;
        }
        showToast(data.message || 'Status PICA diperbarui.');
        await refreshDashboardData();
      } catch (_err) {
        showToast('Gagal menghubungi server untuk memperbarui status PICA.', true);
      }
    });
  });
}

function renderExecutiveDashboard() {
  const d = state.dashboard;
  const corp = d.corporate;
  renderRoleContextStrip(d);

  // 1. Corporate Speedometer (Section 9 Row 1 Left Card)
  document.getElementById('corporateGaugeContainer').innerHTML = renderSpeedometerSvg(
    corp.activeScore,
    {
      green: corp.greenCount,
      yellow: corp.yellowCount,
      red: corp.redCount
    }
  );
  document.getElementById('corpMonthlyVal').textContent = `Bulan Ini: ${corp.monthlyScore}%`;
  document.getElementById('corpYtdVal').textContent = `YTD: ${corp.ytdScore}%`;
  const corpClaEl = document.getElementById('corpClaVal');
  if (corpClaEl) {
    corpClaEl.textContent = `★ KPI Company / CLA (*): ${corp.companyClaScore ?? 0}% (${corp.claCount ?? 0} CLA • ${corp.hybridCount ?? 0} Campuran)`;
  }

  const corpPill = document.getElementById('corpStatusPill');
  const corpUnreported = corp.unreportedCount || 0;
  const corpTotalKpis = (corp.greenCount || 0) + (corp.yellowCount || 0) + (corp.redCount || 0) + corpUnreported;
  const isCorpUnreported = corp.statusColor === 'UNREPORTED' || (corpTotalKpis > 0 && corpUnreported === corpTotalKpis);
  corpPill.className = `status-pill status-${isCorpUnreported ? 'UNREPORTED' : corp.statusColor}`;
  corpPill.textContent =
    isCorpUnreported
      ? 'Belum terisi'
      : corp.statusColor === 'GREEN'
      ? `On Track • ${corp.activeScore}%`
      : corp.statusColor === 'YELLOW'
      ? `Warning • ${corp.activeScore}%`
      : `Critical • ${corp.activeScore}%`;

  const modeBaseLabel =
    state.mode === 'YTD'
      ? `Mode: Akumulasi YTD (Jan–${SHORT_MONTHS[state.month - 1]})`
      : `Mode: Bulan ${MONTH_NAMES[state.month - 1]} ${state.year}`;
  document.getElementById('activeModeLabel').textContent =
    corpUnreported > 0 ? `${modeBaseLabel} • ${corpUnreported} Belum terisi` : modeBaseLabel;

  // Traffic Light Stats (Section 9 Row 1 Right Card Top)
  document.getElementById('statGreenCount').textContent = `${corp.greenCount} Indikator`;
  document.getElementById('statYellowCount').textContent = `${corp.yellowCount} Indikator`;
  document.getElementById('statRedCount').textContent = `${corp.redCount} Indikator`;

  // Dept Mini Gauges (Section 9 Row 1 Right Card Bottom: "Divisi FIN — 101.2%" + Bar)
  const miniContainer = document.getElementById('deptMiniGauges');
  miniContainer.innerHTML = d.departments
    .map((dept) => {
      const deptUnreported = dept.counts?.unreported ?? 0;
      const deptReported = (dept.counts?.green || 0) + (dept.counts?.yellow || 0) + (dept.counts?.red || 0);
      const isDeptEmpty = dept.statusColor === 'UNREPORTED' || (deptReported === 0 && deptUnreported > 0);
      const color =
        isDeptEmpty
          ? '#94A3B8'
          : dept.statusColor === 'GREEN'
          ? '#16A34A'
          : dept.statusColor === 'YELLOW'
          ? '#F68400'
          : '#DC2626';
      const pctWidth = isDeptEmpty ? 8 : Math.min(100, Math.max(8, dept.activeScore));
      const badgeStatus = isDeptEmpty ? 'UNREPORTED' : dept.statusColor;
      const badgeLabel =
        isDeptEmpty
          ? 'Belum terisi'
          : dept.counts.red > 0
          ? `${dept.counts.red} Critical`
          : dept.counts.yellow > 0
          ? `${dept.counts.yellow} Warning`
          : deptUnreported > 0
          ? `${deptUnreported} Belum terisi`
          : 'Aman';
      return `
        <button type="button" class="mini-dept-card is-clickable" data-detail-dept="${escapeHtml(dept.id)}" title="Klik untuk membuka perincian, speedometer, grafik bulanan interaktif &amp; cetak laporan Divisi ${escapeHtml(dept.code)}">
          <div class="mini-dept-top">
            <span style="color:var(--text-h1)">Divisi ${escapeHtml(dept.code)} — ${dept.activeScore}%</span>
            <span class="status-pill status-${badgeStatus}" style="min-height:24px;padding:2px 8px;font-size:10.5px">
              ${badgeLabel}
            </span>
          </div>
          <div class="mini-progress-track">
            <div class="mini-progress-fill" style="width:${pctWidth}%;background:${color}"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px;font-weight:600;color:var(--text-body)">
            <span>YTD: ${dept.ytdScore}%</span>
            <span class="mini-dept-action-hint">${phIcon('magnifying-glass', 'ph-icon-sm')} Detail</span>
          </div>
        </button>
      `;
    })
    .join('');

  // 2. Bar Chart Comparison (Section 9 Row 2 Full-Width Memanjang)
  const barContainer = document.getElementById('deptBarChartContainer');
  barContainer.innerHTML = d.departments
    .map((dept) => {
      const mWidth = Math.min(100, Math.max(10, (dept.monthlyScore / 115) * 100));
      const yWidth = Math.min(100, Math.max(10, (dept.ytdScore / 115) * 100));
      const mColor =
        dept.monthlyScore >= 100 ? '#16A34A' : dept.monthlyScore >= 85 ? '#F68400' : '#DC2626';
      return `
        <div class="bar-row is-clickable" data-detail-dept="${escapeHtml(dept.id)}" role="button" tabindex="0" title="Klik untuk membuka perincian Divisi ${escapeHtml(dept.code)}">
          <div class="bar-row-label" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span>${escapeHtml(dept.code)} — ${escapeHtml(dept.name)} (Bulan Ini: ${dept.monthlyScore}% | YTD: ${dept.ytdScore}%)</span>
            <span style="font-size:11.5px;font-weight:700;color:var(--primary);display:inline-flex;align-items:center;gap:4px">${phIcon('magnifying-glass', 'ph-icon-sm')} Lihat Detail Divisi</span>
          </div>
          <div class="bar-dual-tracks">
            <div class="bar-track" title="Skor Bulan Ini: ${dept.monthlyScore}%">
              <div class="bar-fill" style="width:${mWidth}%;background:${mColor}">
                Bulan Ini: ${dept.monthlyScore}%
              </div>
            </div>
            <div class="bar-track" title="Skor Akumulasi YTD: ${dept.ytdScore}%">
              <div class="bar-fill" style="width:${yWidth}%;background:#2563EB">
                Akumulasi YTD: ${dept.ytdScore}%
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  // 3. 12-Month Performance Heatmap Matrix (Section 9 Row 3 Full-Width)
  renderExecutiveHeatmapSection(d);
  renderPicaMonitoringReport(d);

  // 4. Escalation & Need Support Board (Red KPIs — Essential Headline Summary + Drill-Down Button)
  const escBoard = document.getElementById('escalationBoardContainer');
  document.getElementById('escalationCountBadge').textContent =
    `${d.redEscalations.length} Indikator Kritis (Merah)`;

  if (d.redEscalations.length === 0) {
    escBoard.innerHTML = `<div style="padding:16px;background:var(--success-bg);color:var(--success-text);border-radius:15px;font-weight:700;display:flex;align-items:center;gap:8px">
      ${phIcon('check-circle')} Seluruh KPI Pada Periode Ini Berada Di Atas Ambang Batas Merah. Tidak Ada Eskalasi Kritis.
    </div>`;
  } else {
    escBoard.innerHTML = `
      <div class="escalation-grid">
        ${d.redEscalations
          .map(
            (k) => `
          <div class="escalation-item">
            <div class="kpi-left-accent-bar" style="background:#DC2626"></div>
            <div class="esc-header">
              <div>
                <span style="font-size:12px;font-weight:700;color:var(--text-caption)">${escapeHtml(
                  k.department_code
                )} • ${escapeHtml(k.code)}</span>
                <h4 style="font-size:15px;font-weight:700;color:var(--text-h1);margin:2px 0">${escapeHtml(
                  k.title
                )}</h4>
                ${renderHexBadgesHtml(k.attributes)}
              </div>
              <div style="text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:8px">
                <span class="status-pill status-RED">
                  ${phIcon('warning-octagon', 'ph-icon-sm')} Critical • ${k.current.achievement_pct ?? 0}%
                </span>
                <button type="button" class="btn-detail-trigger" data-detail-kpi="${k.id}">
                  ${phIcon('magnifying-glass')} Rincian &amp; Histori 12 Bln
                </button>
              </div>
            </div>
            <div class="esc-boxes">
              <div class="esc-box">
                <strong>${phIcon('warning-circle', 'ph-icon-sm')} Problem Identification (Deteksi Akar Masalah)</strong>
                ${renderProblemIdentificationHtml(
                  k.current.problem_identification,
                  k.current.mitigationTagObjects,
                  'Belum dilengkapi'
                )}
              </div>
              <div class="esc-box support-box">
                <strong>${phIcon('lifebuoy', 'ph-icon-sm')} Need Support (BOD / Divisi / PIC)</strong>
                ${escapeHtml(k.current.need_support || 'Belum dilengkapi')}
              </div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  // 5. Standar Kartu Indikator KPI (Penpot Section 8: Progressive Disclosure Summary Cards)
  const countAll = d.kpis.length;
  const countCompany = d.kpis.filter(
    (k) => k.kpi_scope === 'COMPANY' || k.kpi_scope === 'HYBRID'
  ).length;
  const countDept = d.kpis.filter(
    (k) => (k.kpi_scope || 'DEPARTMENT') === 'DEPARTMENT' || k.kpi_scope === 'HYBRID'
  ).length;
  const countHybrid = d.kpis.filter((k) => k.kpi_scope === 'HYBRID').length;
  const countCla = d.kpis.filter(
    (k) => Number(k.is_cla) === 1 || String(k.title || '').includes('*')
  ).length;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  setTxt('scopeCountAll', countAll);
  setTxt('scopeCountCompany', countCompany);
  setTxt('scopeCountDept', countDept);
  setTxt('scopeCountHybrid', countHybrid);
  setTxt('scopeCountCla', countCla);

  document.querySelectorAll('#dashScopeTabs .scope-tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.scope === (state.dashScopeFilter || 'ALL'));
  });

  let filteredKpis = d.kpis.slice();
  if (state.dashScopeFilter && state.dashScopeFilter !== 'ALL') {
    if (state.dashScopeFilter === 'COMPANY') {
      filteredKpis = filteredKpis.filter(
        (k) => k.kpi_scope === 'COMPANY' || k.kpi_scope === 'HYBRID'
      );
    } else if (state.dashScopeFilter === 'DEPARTMENT') {
      filteredKpis = filteredKpis.filter(
        (k) => (k.kpi_scope || 'DEPARTMENT') === 'DEPARTMENT' || k.kpi_scope === 'HYBRID'
      );
    } else if (state.dashScopeFilter === 'CLA_ONLY') {
      filteredKpis = filteredKpis.filter(
        (k) => Number(k.is_cla) === 1 || String(k.title || '').includes('*')
      );
    } else {
      filteredKpis = filteredKpis.filter((k) => (k.kpi_scope || 'DEPARTMENT') === state.dashScopeFilter);
    }
  }
  if (state.dashDeptFilter !== 'ALL') {
    filteredKpis = filteredKpis.filter((k) => k.department_id === state.dashDeptFilter);
  }
  if (state.dashAttrFilter !== 'ALL') {
    filteredKpis = filteredKpis.filter(
      (k) =>
        k.attributes.some((a) => a.id === state.dashAttrFilter) ||
        (k.current.mitigationTagIds || []).includes(state.dashAttrFilter)
    );
  }
  if (state.redSpotlightOnly) {
    filteredKpis = filteredKpis.filter((k) => {
      const st = state.mode === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color;
      return st === 'RED' || k.current.status_color === 'RED';
    });
  }
  const dashQuery = (document.getElementById('dashSearchInput')?.value || '').trim().toLowerCase();
  if (dashQuery) {
    filteredKpis = filteredKpis.filter((k) => {
      const hay = `${k.code} ${k.title} ${k.strategic_initiative || ''} ${k.department_code || ''}`.toLowerCase();
      return hay.includes(dashQuery);
    });
  }

  const tableContainer = document.getElementById('execKpiTableContainer');
  tableContainer.innerHTML = `
    <div class="kpi-cards-stack">
      ${filteredKpis
        .map((k) => {
          const isYtd = state.mode === 'YTD';
          const activeStatus = isYtd ? k.ytd.ytdStatusColor : k.current.status_color;
          const activeAchPct = isYtd ? k.ytd.ytdAchievementPct : k.current.achievement_pct;
          const activeWeighted = isYtd ? k.ytd.ytdWeightedScore : k.current.weighted_score;
          const activePlan = isYtd ? (k.ytd?.ytdTarget ?? k.current.target_value) : k.current.target_value;
          const activeActual = isYtd ? (k.ytd?.ytdActual ?? k.current.actual_value) : k.current.actual_value;
          const isRedCard = activeStatus === 'RED';
          const hasPica =
            isRedCard ||
            k.current.status_color === 'RED' ||
            String(k.current.problem_identification || '').trim().length > 0 ||
            String(k.current.corrective_action || '').trim().length > 0 ||
            String(k.current.pica_code || '').trim().length > 0 ||
            (k.carryOverMitigations || []).length > 0;

          const mom = k.momDeltaPct;
          const momHtml =
            mom === null
              ? `<span class="mom-badge mom-flat">${phIcon('minus', 'ph-icon-sm')} 0.0% MoM</span>`
              : mom > 0
              ? `<span class="mom-badge mom-up">${phIcon('trend-up', 'ph-icon-sm')} +${mom}% MoM</span>`
              : mom < 0
              ? `<span class="mom-badge mom-down">${phIcon('trend-down', 'ph-icon-sm')} ${mom}% MoM</span>`
              : `<span class="mom-badge mom-flat">${phIcon('minus', 'ph-icon-sm')} 0.0% MoM</span>`;

          const statusText =
            activeStatus === 'GREEN'
              ? 'On Track'
              : activeStatus === 'YELLOW'
              ? 'Warning'
              : activeStatus === 'RED'
              ? 'Critical'
              : 'Belum terisi';

          return `
            <div class="kpi-standard-card ${isRedCard ? 'is-red-card' : ''}" data-detail-kpi="${k.id}" title="Klik untuk melihat perincian penuh indikator ${escapeHtml(k.code)}">
              <div class="kpi-left-accent-bar" style="background:${k.primaryAccent.hex}"></div>

              <div>
                <div class="kpi-card-title">
                  ${escapeHtml(k.code)} — ${escapeHtml(k.title)}
                </div>
                ${k.strategic_initiative ? `<div style="font-size:11.5px;color:var(--text-caption);margin-top:2px">Initiative: ${escapeHtml(k.strategic_initiative)}</div>` : ''}
                ${renderKpiScopeBadgeHtml(k)}
                ${renderHexBadgesHtml(k.attributes)}
              </div>

              <div class="kpi-metrics-ordered">
                <span class="kpi-dept-tag">Divisi: ${escapeHtml(k.department_code)}</span>
                <div class="kpi-metric-cell">
                  <span class="kpi-metric-lbl">Plan</span>
                  <strong class="kpi-metric-val">${activePlan !== null && activePlan !== undefined ? `${activePlan} <small>${escapeHtml(k.unit || '')}</small>` : '-'}</strong>
                </div>
                <div class="kpi-metric-cell">
                  <span class="kpi-metric-lbl">Actual</span>
                  <strong class="kpi-metric-val">${activeActual !== null && activeActual !== undefined ? `${activeActual} <small>${escapeHtml(k.unit || '')}</small>` : '-'}</strong>
                </div>
                <div class="kpi-metric-cell">
                  <span class="kpi-metric-lbl">Ach</span>
                  <strong class="kpi-metric-val" style="color:${isRedCard ? 'var(--danger-text)' : 'var(--text-h1)'}">${activeAchPct !== null && activeAchPct !== undefined ? `${activeAchPct}%` : '-'}</strong>
                </div>
                <div class="kpi-metric-cell">
                  <span class="kpi-metric-lbl">Bobot</span>
                  <strong class="kpi-metric-val">${k.weight}% <small>(Skor: ${activeWeighted ?? '-'})</small></strong>
                </div>
              </div>

              <div>${momHtml}</div>

              <div>
                <span class="status-pill status-${activeStatus}">
                  ${statusText}
                </span>
                ${k.current.is_draft ? `<div style="font-size:11px;color:var(--warning-text);font-weight:700;margin-top:4px;text-align:center">Draft</div>` : ''}
              </div>

              <div class="kpi-card-actions-col">
                <button type="button" class="kpi-pica-link ${hasPica ? 'has-pica' : ''}" data-pica-jump="${escapeHtml(k.id)}" title="Lompat ke Laporan Monitoring Progres PICA">
                  ${phIcon('file-text', 'ph-icon-sm')} PICA Report
                </button>
                <button type="button" class="${isRedCard ? 'btn-primary' : 'btn-outline'}" data-detail-kpi="${k.id}">
                  ${phIcon('magnifying-glass')} Lihat Rincian
                </button>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  bindDetailTriggerButtons(document.getElementById('tab-dashboard'));

  tableContainer.querySelectorAll('[data-pica-jump]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetKpiId = btn.getAttribute('data-pica-jump');
      if (state.activeTab !== 'escalation') {
        switchToTab('escalation');
      }
      const sec = document.getElementById('picaMonitoringSection');
      if (!sec) return;
      const filterEl = document.getElementById('picaStatusFilter');
      if (filterEl && filterEl.value !== 'ALL') {
        filterEl.value = 'ALL';
        renderPicaMonitoringReport(state.dashboard);
      }
      const row = sec.querySelector(`[data-detail-kpi="${targetKpiId}"]`);
      if (row) {
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        row.classList.add('pica-row-highlight');
        setTimeout(() => row.classList.remove('pica-row-highlight'), 2200);
      } else {
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

function formatStatusLabel(status) {
  if (!status || status === 'UNREPORTED') return 'Belum terisi';
  if (status === 'GREEN') return 'On Track';
  if (status === 'YELLOW') return 'Warning';
  if (status === 'RED') return 'Critical';
  return status;
}

function classifyClientStatus(score, red = 85, yellow = 100) {
  if (score === null || score === undefined) return 'UNREPORTED';
  if (score >= yellow) return 'GREEN';
  if (score >= red) return 'YELLOW';
  return 'RED';
}

// ============================================================================
// VIEW 2: INLINE SPREADSHEET INPUT & MANDATORY MITIGATION LOGIC GATE
// ============================================================================
function renderSpreadsheetInputView() {
  const d = state.dashboard;
  const container = document.getElementById('spreadsheetInputContainer');

  let kpis = d.kpis.slice();
  if (state.inputDeptFilter !== 'ALL') {
    kpis = kpis.filter((k) => k.department_id === state.inputDeptFilter);
  }
  if (state.redSpotlightOnly) {
    kpis = kpis.filter((k) => k.current.status_color === 'RED');
  }

  const mitigationQuickTags = state.attributes.filter(
    (a) => a.attribute_group === 'MITIGATION_TAG'
  );

  const isReadOnlyRole = state.role === 'EXECUTIVE';

  container.innerHTML = kpis
    .map((k, index) => {
      const isRed = k.current.status_color === 'RED';
      const isWrongDept = state.role === 'DIV_LEADER' && state.departmentId && k.department_id !== state.departmentId;
      const locked = k.current.is_locked || isReadOnlyRole || isWrongDept;
      const selectedTagIds = k.current.mitigationTagIds || [];

      return `
        <div class="kpi-input-row-card ${isRed ? 'gate-red-active' : ''}" id="row-card-${k.id}">
          <div class="kpi-left-accent-bar" style="background:${k.primaryAccent.hex}"></div>
          <div class="kpi-row-main">
            <!-- Col 1: KPI Identity & Multi-Badges (Clean Summary) -->
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--text-caption)">
                ${escapeHtml(k.department_code)} • ${escapeHtml(k.code)}
              </div>
              <div style="font-size:15px;font-weight:700;color:var(--text-h1);margin:2px 0">
                ${escapeHtml(k.title)}
              </div>
              ${renderKpiScopeBadgeHtml(k)}
              ${renderHexBadgesHtml(k.attributes)}
            </div>

            <!-- Col 2: Target Bulan Ini & Target Lock Tahunan -->
            <div>
              <span class="micro-label">Target (${escapeHtml(k.unit)})</span>
              <input
                type="number"
                step="any"
                class="input-control target-input"
                data-kpi-id="${k.id}"
                value="${k.current.target_value}"
                ${locked || k.target_locked ? 'disabled' : ''}
              />
              ${
                !locked
                  ? `<div class="target-lock-actions">
                       <button type="button" class="btn-target-lock ${k.target_locked ? 'is-locked' : ''}" data-kpi-id="${k.id}" data-locked="${k.target_locked ? '1' : '0'}" title="${k.target_locked ? 'Buka kunci target agar bisa direvisi' : 'Kunci target untuk tahun berjalan'}">
                         ${k.target_locked ? '🔒 Target Terkunci' : '🔓 Kunci Target'}
                       </button>
                       ${
                         !k.target_locked
                           ? `<button type="button" class="btn-target-revise" data-kpi-id="${k.id}" title="Revisi darurat target dari bulan ini sampai Desember ${state.year}">
                                Revisi Darurat (s/d Des)
                              </button>`
                           : ''
                       }
                     </div>`
                  : k.target_locked
                  ? `<div class="target-lock-actions"><span class="btn-target-lock is-locked" style="cursor:default;">🔒 Terkunci (${state.year})</span></div>`
                  : ''
              }
            </div>

            <!-- Col 3: Actual Spreadsheet Input -->
            <div>
              <span class="micro-label">Actual (${escapeHtml(k.unit)}) *</span>
              <input
                type="number"
                step="any"
                class="kpi-input-number actual-input"
                data-kpi-id="${k.id}"
                data-row-index="${index}"
                placeholder="Masukkan Angka..."
                value="${k.current.actual_value !== null && k.current.actual_value !== undefined ? k.current.actual_value : ''}"
                ${locked ? 'disabled' : ''}
              />
            </div>

            <!-- Col 4: Live Achievement & Weighted Score -->
            <div id="live-calc-${k.id}">
              <span class="micro-label">Capaian &amp; Skor Bobot</span>
              <div style="font-size:18px;font-weight:700;color:var(--text-h1)" class="live-ach-text">
                ${k.current.achievement_pct !== null ? `${k.current.achievement_pct}%` : '-'}
              </div>
              <div style="font-size:12px;color:var(--text-body)" class="live-weight-text">
                Skor Terbobot: <strong>${k.current.weighted_score ?? '-'}</strong>
              </div>
            </div>

            <!-- Col 5: Status Traffic Light & Perincian Trigger -->
            <div class="kpi-status-col">
              <span class="micro-label">Status &amp; Perincian</span>
              <div class="kpi-status-top">
                <span class="status-pill status-${k.current.status_color}" id="live-status-${k.id}">
                  ${formatStatusLabel(k.current.status_color)}
                </span>
                ${k.current.is_draft ? `<span style="font-size:11px;color:var(--warning-text);font-weight:700;margin-left:4px">Draft</span>` : ''}
              </div>
              <button type="button" class="btn-outline" data-detail-kpi="${k.id}">
                ${phIcon('magnifying-glass')} Lihat Rincian
              </button>
            </div>

            <!-- Col 6: Actions -->
            <div class="kpi-actions-col">
              <span class="micro-label">Aksi Simpan</span>
              <button
                type="button"
                class="btn-primary btn-submit-kpi"
                data-kpi-id="${k.id}"
                ${locked ? 'disabled' : ''}
              >
                ${phIcon('floppy-disk')} Simpan Data
              </button>
              <button
                type="button"
                class="btn-secondary btn-draft-kpi"
                data-kpi-id="${k.id}"
                ${locked ? 'disabled' : ''}
              >
                ${phIcon('note-pencil')} Simpan Draft
              </button>
            </div>
          </div>

          <!-- MANDATORY RISK MITIGATION LOGIC GATE DRAWER -->
          <div
            class="mitigation-gate-drawer"
            id="gate-drawer-${k.id}"
            style="display:${isRed ? 'block' : 'none'}"
          >
            <div class="gate-banner-header">
              <div class="gate-warning-title">
                ${phIcon('shield-warning')} Gerbang Logika Mitigasi Wajib Isi (Capaian &lt; Ambang Batas Merah ${k.red_threshold}%)
              </div>
              <span style="font-size:12px;color:var(--danger-text);font-weight:600">
                Tombol Simpan Data Akan Menolak Penyimpanan Jika Ke-3 Kolom Di Bawah Ini Kosong!
              </span>
            </div>

            <!-- Quick-Tag Mitigation Chips (HEX Color-Coded) -->
            <div class="quick-tags-bar" data-kpi-id="${k.id}">
              <span style="font-size:12px;font-weight:700;color:var(--danger-text);display:inline-flex;align-items:center;gap:6px">${phIcon('tag', 'ph-icon-sm')} Quick-Tag Akar Masalah (Klik Untuk Sisipkan):</span>
              ${mitigationQuickTags
                .map((tag) => {
                  const isSel =
                    selectedTagIds.includes(tag.id) ||
                    (k.current.problem_identification || '').includes(`[${tag.name}]`);
                  return `<button
                    type="button"
                    class="quick-tag-chip ${isSel ? 'selected' : ''}"
                    data-kpi-id="${k.id}"
                    data-tag-id="${tag.id}"
                    data-tag-name="${escapeHtml(tag.name)}"
                    style="--tag-hex:${tag.accent.hex}e6;--tag-soft:${tag.accent.softBg};--tag-border:${tag.accent.borderRgba};--tag-text:${tag.accent.textOnSolid};--tag-glow:${tag.accent.hex}66"
                  >
                    <span class="hex-dot" style="background:${tag.accent.hex}"></span>
                    <span class="tag-check-icon">${phIcon('check', 'ph-icon-sm')}</span>
                    <span>${escapeHtml(tag.name)}</span>
                  </button>`;
                })
                .join('')}
            </div>

            <div class="mitigation-fields-grid">
              <div>
                <label>1. Problem Identification (Deteksi Akar Masalah) *</label>
                <textarea
                  rows="3"
                  id="prob-${k.id}"
                  placeholder="Jelaskan Akar Penyebab Utama Mengapa Target Tidak Tercapai (Min. 10 Karakter)..."
                  ${locked ? 'disabled' : ''}
                >${escapeHtml(k.current.problem_identification || '')}</textarea>
                <span class="input-error-helper" id="err-prob-${k.id}" style="display:none">
                  ${phIcon('warning-circle', 'ph-icon-sm')} Kolom Wajib Diisi Sesuai Format Standar Sebelum Submit.
                </span>
              </div>
              <div>
                <label>2. Corrective Action (Tindakan Perbaikan + Timeline + PIC) *</label>
                <textarea
                  rows="3"
                  id="corr-${k.id}"
                  placeholder="Contoh: [Tindakan Perbaikan Konkret] Sebelum [Tanggal Target] (PIC: Kepala Divisi)..."
                  ${locked ? 'disabled' : ''}
                >${escapeHtml(k.current.corrective_action || '')}</textarea>
                <span class="input-error-helper" id="err-corr-${k.id}" style="display:none">
                  ${phIcon('warning-circle', 'ph-icon-sm')} Kolom Wajib Diisi Sesuai Format Standar Sebelum Submit.
                </span>
              </div>
              <div>
                <label>3. Need Support (BOD / Departemen / Divisi / PIC Langsung) *</label>
                <textarea
                  rows="3"
                  id="supp-${k.id}"
                  placeholder="Dukungan yang dibutuhkan dari BOD, Departemen/Divisi lain, atau PIC langsung..."
                  ${locked ? 'disabled' : ''}
                >${escapeHtml(k.current.need_support || '')}</textarea>
                <div class="support-target-chips" style="margin-top:6px;margin-bottom:0;">
                  <button type="button" class="support-target-chip" data-kpi-id="${k.id}" data-target-prefix="[BOD / Direksi]" ${locked ? 'disabled' : ''}>BOD / Direksi</button>
                  <button type="button" class="support-target-chip" data-kpi-id="${k.id}" data-target-prefix="[Departemen / Divisi]" ${locked ? 'disabled' : ''}>Departemen / Divisi</button>
                  <button type="button" class="support-target-chip" data-kpi-id="${k.id}" data-target-prefix="[PIC Langsung]" ${locked ? 'disabled' : ''}>PIC Langsung</button>
                </div>
                <span class="input-error-helper" id="err-supp-${k.id}" style="display:none">
                  ${phIcon('warning-circle', 'ph-icon-sm')} Kolom Wajib Diisi Sesuai Format Standar Sebelum Submit.
                </span>
              </div>
            </div>

            <div class="mitigation-ticket-row">
              <div>
                <label for="pica-${k.id}">0. Kode PICA</label>
                <input
                  type="text"
                  id="pica-${k.id}"
                  class="input-control"
                  placeholder="PICA-${escapeHtml(k.code)}-${SHORT_MONTHS[state.month - 1].toUpperCase()}"
                  value="${escapeHtml(k.current.pica_code || '')}"
                  ${locked ? 'disabled' : ''}
                />
              </div>
              <div>
                <label for="pic-${k.id}">4. PIC Tindak Lanjut *</label>
                <input
                  type="text"
                  id="pic-${k.id}"
                  class="input-control"
                  placeholder="Nama PIC penanggung jawab aksi..."
                  value="${escapeHtml(k.current.action_pic || k.leader_name || '')}"
                  ${locked ? 'disabled' : ''}
                />
              </div>
              <div>
                <label for="due-${k.id}">5. Due Date Tindak Lanjut *</label>
                <input
                  type="date"
                  id="due-${k.id}"
                  class="input-control"
                  value="${escapeHtml(k.current.action_due_date || '')}"
                  ${locked ? 'disabled' : ''}
                />
              </div>
              <div>
                <label for="actstatus-${k.id}">6. Status Tiket Mitigasi *</label>
                <select id="actstatus-${k.id}" class="select-control" ${locked ? 'disabled' : ''}>
                  <option value="OPEN" ${(k.current.action_status || 'OPEN') === 'OPEN' ? 'selected' : ''}>Open</option>
                  <option value="IN_PROGRESS" ${k.current.action_status === 'IN_PROGRESS' ? 'selected' : ''}>In Progress</option>
                  <option value="CLOSED" ${k.current.action_status === 'CLOSED' ? 'selected' : ''}>Closed</option>
                </select>
              </div>
            </div>
          </div>

          ${
            k.carryOverMitigations && k.carryOverMitigations.length > 0 && hasPhaseAccess(2)
              ? `<div class="carryover-banner">
                  <div class="carryover-banner-title">
                    ${phIcon('clock', 'ph-icon-sm')} PICA yang Belum Selesai (${k.carryOverMitigations.length} Tiket Belum Closed)
                  </div>
                  ${k.carryOverMitigations
                    .map(
                      (co) => `
                    <div class="carryover-ticket-item">
                      <div style="flex:1;min-width:240px;">
                        <strong>${MONTH_NAMES[co.period_month - 1]} ${co.period_year}</strong>
                        • Capaian: <strong>${co.achievement_pct ?? '-'}%</strong>
                        • PIC: <strong>${escapeHtml(co.action_pic || '-')}</strong>
                        ${co.action_due_date ? `• Due: <code>${escapeHtml(co.action_due_date)}</code>` : ''}
                        <div style="margin-top:4px;color:var(--text-body)">
                          <strong>Action:</strong> ${escapeHtml(co.corrective_action || '-')}
                          ${co.need_support ? `<br><strong>BOD Support:</strong> ${escapeHtml(co.need_support)}` : ''}
                        </div>
                      </div>
                      <div class="carryover-ticket-actions">
                        <select class="select-compact carryover-status-select" data-record-id="${escapeHtml(co.recordId)}" ${locked ? 'disabled' : ''}>
                          <option value="OPEN" ${co.action_status === 'OPEN' ? 'selected' : ''}>Open</option>
                          <option value="IN_PROGRESS" ${co.action_status === 'IN_PROGRESS' ? 'selected' : ''}>In Progress</option>
                          <option value="CLOSED" ${co.action_status === 'CLOSED' ? 'selected' : ''}>Closed</option>
                        </select>
                        <button type="button" class="btn-secondary btn-update-carryover" data-record-id="${escapeHtml(co.recordId)}" style="min-height:34px;padding:4px 12px;font-size:12px" ${locked ? 'disabled' : ''}>
                          Update Tiket
                        </button>
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  bindSpreadsheetInputEvents();
}

function bindSpreadsheetInputEvents() {
  const kpiMap = new Map(state.dashboard.kpis.map((k) => [k.id, k]));

  // Live calculation preview on typing Actual or Target
  document.querySelectorAll('.actual-input, .target-input').forEach((inputEl) => {
    inputEl.addEventListener('input', () => {
      state.hasUnsavedInputChanges = true;
      const kpiId = inputEl.dataset.kpiId;
      const kpi = kpiMap.get(kpiId);
      if (!kpi) return;

      const card = document.getElementById(`row-card-${kpiId}`);
      const targetVal = Number(card.querySelector('.target-input').value || kpi.baseline_target);
      const actualRaw = card.querySelector('.actual-input').value;

      if (actualRaw === '' || actualRaw === null) return;
      const actualVal = Number(actualRaw);

      let rawPct = 0;
      if (kpi.polarity === 'MINIMIZE') {
        rawPct = targetVal === 0 ? (actualVal <= 0 ? 100 : 0) : (2 - actualVal / targetVal) * 100;
      } else {
        rawPct = targetVal === 0 ? 100 : (actualVal / targetVal) * 100;
      }
      const achPct = Number(Math.max(0, Math.min(kpi.cap_score || 120, rawPct)).toFixed(2));
      const wScore = Number(((achPct * kpi.weight) / 100).toFixed(2));
      const status = classifyClientStatus(achPct, kpi.red_threshold, kpi.yellow_threshold);

      // Update live DOM
      const calcBox = document.getElementById(`live-calc-${kpiId}`);
      calcBox.querySelector('.live-ach-text').textContent = `${achPct}%`;
      calcBox.querySelector('.live-weight-text').innerHTML =
        `Skor Terbobot: <strong>${wScore}</strong> / ${kpi.weight}`;

      const statusBadge = document.getElementById(`live-status-${kpiId}`);
      statusBadge.className = `status-pill status-${status}`;
      statusBadge.textContent = formatStatusLabel(status);

      // Toggle Mandatory Mitigation Logic Gate Drawer
      const drawer = document.getElementById(`gate-drawer-${kpiId}`);
      if (status === 'RED') {
        drawer.style.display = 'block';
        card.classList.add('gate-red-active');
      } else {
        drawer.style.display = 'none';
        card.classList.remove('gate-red-active');
      }
    });

    // Enter key jumps to next row's Actual input like Excel
    if (inputEl.classList.contains('actual-input')) {
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const nextIdx = Number(inputEl.dataset.rowIndex) + 1;
          const nextInput = document.querySelector(`.actual-input[data-row-index="${nextIdx}"]`);
          if (nextInput) nextInput.focus();
        }
      });
    }
  });

  // Quick-Tag Mitigation Chip click -> toggles selection & adds/removes tag in Problem Identification
  document.querySelectorAll('.quick-tag-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.hasUnsavedInputChanges = true;
      const isNowSelected = chip.classList.toggle('selected');
      const kpiId = chip.dataset.kpiId;
      const tagName = chip.dataset.tagName;
      const probArea = document.getElementById(`prob-${kpiId}`);
      const tagPrefix = `[${tagName}]`;
      if (isNowSelected) {
        if (!probArea.value.includes(tagPrefix)) {
          probArea.value = `${tagPrefix} ` + probArea.value.trim();
        }
      } else {
        probArea.value = probArea.value.replace(tagPrefix, '').replace(/^\s+/, '');
      }
    });
  });

  // Need Support Target Chips (BOD / Departemen/Divisi / PIC Langsung)
  document.querySelectorAll('.support-target-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.hasUnsavedInputChanges = true;
      const isNowSelected = chip.classList.toggle('selected');
      const kpiId = chip.dataset.kpiId;
      const prefix = chip.dataset.targetPrefix;
      const suppArea = document.getElementById(`supp-${kpiId}`);
      if (!suppArea) return;
      if (isNowSelected) {
        if (!suppArea.value.includes(prefix)) {
          suppArea.value = suppArea.value.trim() ? `${prefix} ${suppArea.value}` : `${prefix} `;
        }
      } else {
        suppArea.value = suppArea.value.replace(prefix, '').trimStart();
      }
      suppArea.focus();
    });
  });

  // Target Lock / Unlock per Year
  document.querySelectorAll('.btn-target-lock').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const kpiId = btn.dataset.kpiId;
      const isCurrentlyLocked = btn.dataset.locked === '1';
      const action = isCurrentlyLocked ? 'UNLOCK' : 'LOCK';
      try {
        const res = await fetch(`/api/kpis/${kpiId}/target-lock`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, year: state.year, month: state.month })
        });
        const rawText = await res.text();
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch (_e) {
          data = {};
        }
        if (!res.ok) {
          showToast(
            data.error || `Gagal mengubah kunci target (HTTP ${res.status}). Pastikan server sudah di-restart setelah build.`,
            true
          );
          return;
        }
        await loadBootstrapAndDashboard();
        showToast(
          action === 'LOCK'
            ? `Target KPI dikunci untuk tahun ${state.year}.`
            : 'Kunci target dibuka. Anda kini dapat melakukan revisi darurat.'
        );
      } catch (_err) {
        showToast('Gagal menghubungi server untuk mengunci target.', true);
      }
    });
  });

  // Emergency Target Revision (applies from current month through December)
  document.querySelectorAll('.btn-target-revise').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const kpiId = btn.dataset.kpiId;
      const card = document.getElementById(`row-card-${kpiId}`);
      const targetInput = card?.querySelector('.target-input');
      const currentVal = targetInput ? targetInput.value : '';
      const rawNew = window.prompt(
        `Masukkan nilai Target Revisi Darurat (berlaku dari ${MONTH_NAMES[state.month - 1]} hingga Desember ${state.year}):`,
        currentVal
      );
      if (rawNew === null) return;
      const newTarget = Number(rawNew);
      if (rawNew.trim() === '' || !Number.isFinite(newTarget)) {
        showToast('Nilai target revisi harus berupa angka yang valid.', true);
        return;
      }
      try {
        const res = await fetch(`/api/kpis/${kpiId}/target-lock`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'REVISE_TARGET',
            year: state.year,
            month: state.month,
            newTarget,
            relock: true
          })
        });
        const rawText = await res.text();
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch (_e) {
          data = {};
        }
        if (!res.ok) {
          showToast(
            data.error || `Gagal menyimpan revisi target darurat (HTTP ${res.status}). Pastikan server sudah di-restart setelah build.`,
            true
          );
          return;
        }
        state.hasUnsavedInputChanges = false;
        await loadBootstrapAndDashboard();
        showToast(
          `Revisi target darurat (${newTarget}) diterapkan untuk ${MONTH_NAMES[state.month - 1]}–Desember ${state.year} & dikunci kembali.`
        );
      } catch (_err) {
        showToast('Gagal menghubungi server saat revisi target darurat.', true);
      }
    });
  });

  // Save Draft & Submit Final Buttons
  document.querySelectorAll('.btn-submit-kpi').forEach((btn) => {
    btn.addEventListener('click', () => saveKpiRecord(btn.dataset.kpiId, false));
  });
  document.querySelectorAll('.btn-draft-kpi').forEach((btn) => {
    btn.addEventListener('click', () => saveKpiRecord(btn.dataset.kpiId, true));
  });

  document.querySelectorAll('.btn-update-carryover').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const recordId = btn.dataset.recordId;
      const sel = document.querySelector(`.carryover-status-select[data-record-id="${recordId}"]`);
      const actionStatus = sel ? sel.value : 'OPEN';
      try {
        const res = await fetch('/api/records/action-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recordId, actionStatus })
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Gagal memperbarui status tiket mitigasi.', true);
          return;
        }
        showToast(data.message);
        await refreshDashboardData();
      } catch (_err) {
        showToast('Gagal menghubungi server untuk memperbarui status tiket.', true);
      }
    });
  });

  document.querySelectorAll('.btn-preview-phase2').forEach((btn) => {
    btn.addEventListener('click', () => {
      openPhasePreviewModal(
        2,
        'Action Tracker Carry-Over (Fase 2)',
        'Fitur ini menampilkan pengingat otomatis tiket mitigasi bulan-bulan sebelumnya yang belum berstatus Closed agar Division Leader dapat menindaklanjuti atau menutupnya langsung dari bulan berjalan.'
      );
    });
  });

  bindDetailTriggerButtons(document.getElementById('tab-input'));

  const dirtyKpiIds = state.dirtyKpiIds || (state.dirtyKpiIds = new Set());
  document.querySelectorAll('#tab-input .kpi-input-row-card').forEach((cardEl) => {
    const kId = cardEl.id.replace('row-card-', '');
    cardEl.classList.toggle('is-dirty-card', dirtyKpiIds.has(kId));
    cardEl.querySelectorAll('input, textarea, select').forEach((ctrl) => {
      const evtName = ctrl.tagName === 'SELECT' || ctrl.type === 'date' ? 'change' : 'input';
      ctrl.addEventListener(evtName, () => {
        markKpiDirty(kId);
      });
    });
  });
  updateUnsavedBatchBar();
}

function updateUnsavedBatchBar() {
  const dirty = state.dirtyKpiIds || new Set();
  state.hasUnsavedInputChanges = dirty.size > 0;
  const bar = document.getElementById('unsavedBatchBar');
  const txt = document.getElementById('unsavedBatchText');
  if (!bar) return;
  if (dirty.size === 0) {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  if (txt) {
    txt.textContent = `${dirty.size} KPI memiliki perubahan belum disimpan`;
  }
}

function markKpiDirty(kpiId) {
  if (!state.dirtyKpiIds) state.dirtyKpiIds = new Set();
  state.dirtyKpiIds.add(kpiId);
  document.getElementById(`row-card-${kpiId}`)?.classList.add('is-dirty-card');
  updateUnsavedBatchBar();
}

function clearKpiDirty(kpiId) {
  if (!state.dirtyKpiIds) return;
  state.dirtyKpiIds.delete(kpiId);
  document.getElementById(`row-card-${kpiId}`)?.classList.remove('is-dirty-card');
  updateUnsavedBatchBar();
}

async function saveAllDirtyKpis(isDraft = false) {
  const ids = Array.from(state.dirtyKpiIds || []);
  if (ids.length === 0) return;
  let okCount = 0;
  let failCount = 0;
  for (const id of ids) {
    const ok = await saveKpiRecord(id, isDraft, { silent: true, skipRefresh: true });
    if (ok) okCount += 1;
    else failCount += 1;
  }
  if (okCount > 0) {
    await refreshDashboardData();
  }
  if (failCount === 0) {
    showToast(`${okCount} KPI berhasil disimpan sekaligus.`);
  } else {
    showToast(`${okCount} KPI tersimpan, ${failCount} KPI perlu melengkapi Gerbang Mitigasi (<85%).`, true);
  }
}

async function saveKpiRecord(kpiId, isDraft = false, opts = {}) {
  const existingKpi = state.dashboard?.kpis?.find((k) => k.id === kpiId);
  const prevSnapshot = existingKpi?.current
    ? {
        target_value: existingKpi.current.target_value,
        actual_value: existingKpi.current.actual_value,
        problem_identification: existingKpi.current.problem_identification || '',
        corrective_action: existingKpi.current.corrective_action || '',
        need_support: existingKpi.current.need_support || '',
        pica_code: existingKpi.current.pica_code || '',
        action_pic: existingKpi.current.action_pic || '',
        action_due_date: existingKpi.current.action_due_date || '',
        action_status: existingKpi.current.action_status || 'OPEN',
        mitigationTagIds: Array.isArray(existingKpi.current.mitigationTagIds)
          ? existingKpi.current.mitigationTagIds.slice()
          : [],
        is_draft: Boolean(existingKpi.current.is_draft)
      }
    : null;

  const card = document.getElementById(`row-card-${kpiId}`);
  const targetValue = card.querySelector('.target-input').value;
  const actualValue = card.querySelector('.actual-input').value;
  const probEl = document.getElementById(`prob-${kpiId}`);
  const corrEl = document.getElementById(`corr-${kpiId}`);
  const suppEl = document.getElementById(`supp-${kpiId}`);
  const picaEl = document.getElementById(`pica-${kpiId}`);
  const picEl = document.getElementById(`pic-${kpiId}`);
  const dueEl = document.getElementById(`due-${kpiId}`);
  const statusEl = document.getElementById(`actstatus-${kpiId}`);

  const problemIdentification = probEl?.value || '';
  const correctiveAction = corrEl?.value || '';
  const needSupport = suppEl?.value || '';
  const picaCode = picaEl?.value || '';
  const actionPic = picEl?.value || '';
  const actionDueDate = dueEl?.value || '';
  const actionStatus = statusEl?.value || 'OPEN';

  // Reset inline error indicators
  [
    { el: probEl, errId: `err-prob-${kpiId}` },
    { el: corrEl, errId: `err-corr-${kpiId}` },
    { el: suppEl, errId: `err-supp-${kpiId}` }
  ].forEach(({ el, errId }) => {
    if (el) el.classList.remove('input-error');
    const errSpan = document.getElementById(errId);
    if (errSpan) errSpan.style.display = 'none';
  });

  const selectedChips = Array.from(
    card.querySelectorAll('.quick-tag-chip.selected')
  ).map((el) => el.dataset.tagId);

  const payload = {
    kpiId,
    year: state.year,
    month: state.month,
    targetValue,
    actualValue,
    problemIdentification,
    correctiveAction,
    needSupport,
    picaCode,
    actionPic,
    actionDueDate,
    actionStatus,
    mitigationTagIds: selectedChips,
    isDraft,
    updatedBy: state.role
  };

  if (!navigator.onLine) {
    queueOfflineKpiSave(payload);
    state.hasUnsavedInputChanges = false;
    showToast('Offline: perubahan KPI dicadangkan otomatis & siap disinkronkan saat online.');
    return;
  }

  let res;
  try {
    res = await fetch('/api/records/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    queueOfflineKpiSave(payload);
    showToast('Server tidak terjangkau: perubahan KPI dicadangkan otomatis di browser.', {
      isError: true,
      actionLabel: 'Coba Lagi',
      onAction: () => saveKpiRecord(kpiId, isDraft, opts)
    });
    return false;
  }

  const data = await res.json();
  if (!res.ok) {
    // Highlight specific missing mitigation fields per Design System Section 4 (Input Error)
    if (data.gateBlocked) {
      if (problemIdentification.trim().length < 10 && probEl) {
        probEl.classList.add('input-error');
        const s = document.getElementById(`err-prob-${kpiId}`);
        if (s) s.style.display = 'block';
      }
      if (correctiveAction.trim().length < 10 && corrEl) {
        corrEl.classList.add('input-error');
        const s = document.getElementById(`err-corr-${kpiId}`);
        if (s) s.style.display = 'block';
      }
      if (needSupport.trim().length < 10 && suppEl) {
        suppEl.classList.add('input-error');
        const s = document.getElementById(`err-supp-${kpiId}`);
        if (s) s.style.display = 'block';
      }
    }

    const errMsg = data.validationErrors
      ? `${data.error}\n• ${data.validationErrors.join('\n• ')}`
      : data.error;
    if (!opts.silent) {
      showToast(
        errMsg,
        res.status >= 500
          ? {
              isError: true,
              actionLabel: 'Coba Lagi',
              onAction: () => saveKpiRecord(kpiId, isDraft, opts)
            }
          : true
      );
    }
    return false;
  }

  clearKpiDirty(kpiId);
  if (!opts.silent) {
    const canUndo =
      prevSnapshot &&
      prevSnapshot.actual_value !== null &&
      prevSnapshot.actual_value !== undefined &&
      Number(prevSnapshot.actual_value) !== Number(actualValue);
    showToast(
      data.message,
      canUndo
        ? {
            actionLabel: 'Urungkan',
            onAction: async () => {
              await fetch('/api/records/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  kpiId,
                  year: state.year,
                  month: state.month,
                  targetValue: prevSnapshot.target_value,
                  actualValue: prevSnapshot.actual_value,
                  problemIdentification: prevSnapshot.problem_identification,
                  correctiveAction: prevSnapshot.corrective_action,
                  needSupport: prevSnapshot.need_support,
                  picaCode: prevSnapshot.pica_code,
                  actionPic: prevSnapshot.action_pic,
                  actionDueDate: prevSnapshot.action_due_date,
                  actionStatus: prevSnapshot.action_status,
                  mitigationTagIds: prevSnapshot.mitigationTagIds,
                  isDraft: prevSnapshot.is_draft,
                  updatedBy: state.role
                })
              });
              await refreshDashboardData();
              showToast('Perubahan KPI berhasil diurungkan.');
            }
          }
        : false
    );
  }
  if (!opts.skipRefresh) await refreshDashboardData();
  return true;
}

// ============================================================================
// VIEW 3: CPMD HUB (SUBMISSION TRACKER & KAMUS KPI CRUD)
// ============================================================================
function renderCpmdHubView() {
  const d = state.dashboard;
  const tracker = d.submissionTracker;
  loadAdminUsersAndAudit();

  document.getElementById('trackerProgressBadge').textContent =
    `${tracker.submittedCount}/${tracker.totalDepartments} Divisi Selesai Submit Final`;

  const grid = document.getElementById('submissionTrackerGrid');
  grid.innerHTML = d.departments
    .map((dept) => {
      const stColor =
        dept.submissionStatus === 'SUBMITTED'
          ? 'GREEN'
          : dept.submissionStatus === 'DRAFT'
          ? 'YELLOW'
          : 'RED';
      const stText =
        dept.submissionStatus === 'SUBMITTED'
          ? `${phIcon('check-circle', 'ph-icon-sm')} SUBMITTED FINAL`
          : dept.submissionStatus === 'DRAFT'
          ? `${phIcon('note-pencil', 'ph-icon-sm')} MASIH DRAFT`
          : `${phIcon('clock', 'ph-icon-sm')} BELUM INPUT`;
      return `
        <div class="tracker-dept-card is-clickable" data-detail-dept="${escapeHtml(dept.id)}" role="button" tabindex="0" title="Klik untuk membuka perincian Divisi ${escapeHtml(dept.code)}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <strong>${escapeHtml(dept.code)}</strong>
            <span class="status-pill status-${stColor}">${stText}</span>
          </div>
          <div style="font-size:12.5px;font-weight:700;color:var(--text-h1)">${escapeHtml(dept.name)}</div>
          <div style="font-size:11px;color:var(--text-caption);margin:4px 0">${escapeHtml(dept.leader_name)}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:var(--text-h2)">
            <span>Kelengkapan: ${dept.submittedFinalCount}/${dept.kpiCount} KPI Final</span>
            <span style="color:var(--primary)">${phIcon('magnifying-glass', 'ph-icon-sm')}</span>
          </div>
        </div>
      `;
    })
    .join('');

  // Departments Master Table (CPMD Admin)
  const deptsContainer = document.getElementById('departmentsTableContainer');
  if (deptsContainer) {
    const isReadOnlyRole = state.role === 'EXECUTIVE' || state.role === 'DIV_LEADER';
    deptsContainer.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Kode</th>
            <th>Nama Departemen &amp; Deskripsi</th>
            <th>Division Leader / PIC</th>
            <th>Jumlah KPI</th>
            <th>Aksi CRUD</th>
          </tr>
        </thead>
        <tbody>
          ${d.departments
            .map(
              (dept) => `
            <tr>
              <td><code>${escapeHtml(dept.code)}</code></td>
              <td>
                <strong>${escapeHtml(dept.name)}</strong>
                <div style="font-size:11.5px;color:var(--text-caption)">${escapeHtml(dept.description || '-')}</div>
              </td>
              <td>${escapeHtml(dept.leader_name)}</td>
              <td><strong>${dept.kpiCount} KPI</strong></td>
              <td>
                <div style="display:flex;gap:8px;align-items:center">
                  <button type="button" class="btn-ghost btn-edit-dept" data-dept-id="${dept.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px" ${isReadOnlyRole ? 'disabled' : ''}>
                    ${phIcon('pencil-simple', 'ph-icon-sm')} Ubah
                  </button>
                  <button type="button" class="btn-ghost btn-delete-dept" data-dept-id="${dept.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px;color:var(--danger-text)" ${isReadOnlyRole ? 'disabled' : ''}>
                    ${phIcon('trash', 'ph-icon-sm')} Hapus
                  </button>
                </div>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;

    deptsContainer.querySelectorAll('.btn-edit-dept').forEach((btn) => {
      btn.addEventListener('click', () => populateDeptFormForEdit(btn.dataset.deptId));
    });
    deptsContainer.querySelectorAll('.btn-delete-dept').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteDept(btn.dataset.deptId));
    });
  }

  // Weight Validation Banner
  const weightBanner = document.getElementById('weightValidationBanner');
  weightBanner.innerHTML = d.departments
    .map((dept) => {
      const ok = dept.isWeightValid;
      return `
        <span class="status-pill ${ok ? 'status-GREEN' : 'status-RED'}">
          ${ok ? phIcon('check-circle', 'ph-icon-sm') : phIcon('warning-circle', 'ph-icon-sm')} ${escapeHtml(dept.code)}: Total Bobot ${dept.totalWeight}% ${ok ? '(Valid 100%)' : '(Harus 100%)'}
        </span>
      `;
    })
    .join('');

  // Dictionary Table
  let dictKpis = d.kpis.slice();
  if (state.dictDeptFilter !== 'ALL') {
    dictKpis = dictKpis.filter((k) => k.department_id === state.dictDeptFilter);
  }

  const dictContainer = document.getElementById('dictionaryTableContainer');
  dictContainer.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Kode &amp; Nama KPI</th>
          <th>Divisi</th>
          <th>Bobot</th>
          <th>Multi-Atribut Warna HEX</th>
          <th>Aksi &amp; Perincian</th>
        </tr>
      </thead>
      <tbody>
        ${dictKpis
          .map(
            (k) => `
          <tr class="kpi-clickable-row" data-detail-kpi="${k.id}" style="border-left:4px solid ${k.primaryAccent.hex}">
            <td>
              <strong>${escapeHtml(k.code)}</strong> — ${escapeHtml(k.title)}
              ${renderKpiScopeBadgeHtml(k)}
            </td>
            <td><strong>${escapeHtml(k.department_code)}</strong></td>
            <td><strong>${k.weight}%</strong></td>
            <td>${renderHexBadgesHtml(k.attributes)}</td>
            <td>
              <div style="display:flex;gap:8px;align-items:center">
                <button type="button" class="btn-detail-trigger" data-detail-kpi="${k.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px">${phIcon('magnifying-glass', 'ph-icon-sm')} Rincian</button>
                <button type="button" class="btn-ghost btn-edit-kpi" data-kpi-id="${k.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px">${phIcon('pencil-simple', 'ph-icon-sm')} Edit</button>
                <button type="button" class="btn-ghost btn-delete-kpi" data-kpi-id="${k.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px;color:var(--danger-text)">${phIcon('trash', 'ph-icon-sm')} Hapus</button>
              </div>
            </td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;

  document.querySelectorAll('.btn-edit-kpi').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      populateKpiFormForEdit(btn.dataset.kpiId);
    });
  });
  document.querySelectorAll('.btn-delete-kpi').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleDeleteKpi(btn.dataset.kpiId);
    });
  });

  bindDetailTriggerButtons(document.getElementById('tab-cpmd'));
}

function renderKpiFormAttributePicker(selectedIds = []) {
  const picker = document.getElementById('kpiFormAttributesPicker');
  if (!picker) return;
  const nonMitigationAttrs = state.attributes.filter(
    (a) => a.attribute_group !== 'MITIGATION_TAG'
  );
  picker.innerHTML = nonMitigationAttrs
    .map((a) => {
      const checked = selectedIds.includes(a.id) ? 'checked' : '';
      return `
        <label class="attr-check-pill" style="background:${a.accent.softBg};border:1px solid ${a.accent.borderRgba};color:var(--text-h1)">
          <input type="checkbox" name="kpiAttrCheckbox" value="${a.id}" ${checked} />
          <span class="hex-dot" style="background:${a.hex_color}"></span>
          <span>${escapeHtml(a.name)}</span>
        </label>
      `;
    })
    .join('');
}

function populateKpiFormForEdit(kpiId) {
  const kpi = state.dashboard.kpis.find((item) => item.id === kpiId);
  if (!kpi) return;

  document.getElementById('kpiFormTitle').innerHTML = `${phIcon('pencil-simple')} Edit Kamus KPI: ${escapeHtml(kpi.code)}`;
  document.getElementById('kpiFormId').value = kpi.id;
  document.getElementById('kpiFormDept').value = kpi.department_id;
  document.getElementById('kpiFormCode').value = kpi.code;
  document.getElementById('kpiFormTitleInput').value = kpi.title;
  document.getElementById('kpiFormUnit').value = kpi.unit;
  document.getElementById('kpiFormWeight').value = kpi.weight;
  document.getElementById('kpiFormTarget').value = kpi.baseline_target;
  document.getElementById('kpiFormPolarity').value = kpi.polarity;
  document.getElementById('kpiFormYtdMethod').value = kpi.ytd_method;
  document.getElementById('kpiFormRedThreshold').value = kpi.red_threshold;
  const scopeEl = document.getElementById('kpiFormScope');
  const claEl = document.getElementById('kpiFormIsCla');
  const initEl = document.getElementById('kpiFormInitiative');
  if (scopeEl) scopeEl.value = kpi.kpi_scope || 'DEPARTMENT';
  if (claEl) claEl.value = Number(kpi.is_cla) === 1 ? '1' : '0';
  if (initEl) initEl.value = kpi.strategic_initiative || '';

  renderKpiFormAttributePicker(kpi.attributes.map((a) => a.id));
  openModalById('kpiCrudModalOverlay');
}

async function handleDeleteKpi(kpiId) {
  const res = await fetch(`/api/kpis/${kpiId}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || 'Gagal menghapus KPI', true);
    return;
  }
  showToast(data.message);
  await refreshDashboardData();
}

async function loadAdminUsersAndAudit() {
  const usersCard = document.getElementById('adminUsersCard');
  const auditCard = document.getElementById('adminAuditCard');
  if (state.role !== 'CPMD_ADMIN') {
    if (usersCard) usersCard.style.display = 'none';
    if (auditCard) auditCard.style.display = 'none';
    return;
  }
  if (usersCard) usersCard.style.display = '';
  if (auditCard) auditCard.style.display = '';

  const deptSel = document.getElementById('newUserDept');
  if (deptSel && state.dashboard?.departments) {
    deptSel.innerHTML = state.dashboard.departments
      .map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.code)} — ${escapeHtml(d.name)}</option>`)
      .join('');
  }

  try {
    const [uRes, aRes] = await Promise.all([
      fetch('/api/admin/users'),
      fetch('/api/admin/audit-logs?limit=60')
    ]);
    const uData = uRes.ok ? await uRes.json() : { users: [] };
    const aData = aRes.ok ? await aRes.json() : { logs: [] };

    const usersBox = document.getElementById('adminUsersTableContainer');
    if (usersBox) {
      usersBox.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Peran (RBAC)</th>
              <th>Departemen</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${(uData.users || [])
              .map(
                (u) => `
              <tr>
                <td><strong>${escapeHtml(u.name)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td><span class="micro-badge">${escapeHtml(u.role)}</span></td>
                <td>${u.department_code ? `${escapeHtml(u.department_code)} — ${escapeHtml(u.department_name || '')}` : 'Semua (Korporat)'}</td>
                <td>
                  <button type="button" class="btn-secondary btn-reset-user-pw" data-user-id="${escapeHtml(u.id)}" data-user-email="${escapeHtml(u.email)}">
                    Reset Sandi
                  </button>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
      usersBox.querySelectorAll('.btn-reset-user-pw').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const userId = btn.dataset.userId;
          const email = btn.dataset.userEmail;
          const newPassword = window.prompt(`Masukkan kata sandi baru untuk ${email} (minimal 6 karakter):`);
          if (!newPassword) return;
          const res = await fetch('/api/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'RESET_PASSWORD', userId, newPassword })
          });
          const d = await res.json();
          if (!res.ok) {
            showToast(d.error || 'Gagal mereset sandi.', true);
            return;
          }
          showToast(d.message);
          await loadAdminUsersAndAudit();
        });
      });
    }

    const auditBox = document.getElementById('adminAuditTableContainer');
    if (auditBox) {
      const logs = aData.logs || [];
      auditBox.innerHTML =
        logs.length === 0
          ? `<div class="empty-state">Belum ada catatan aktivitas audit.</div>`
          : `
        <table class="data-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Aktor</th>
              <th>Aksi</th>
              <th>Entitas</th>
              <th>Ringkasan</th>
            </tr>
          </thead>
          <tbody>
            ${logs
              .map(
                (l) => `
              <tr>
                <td style="white-space:nowrap;font-size:11.5px">${escapeHtml(String(l.created_at || '').slice(0, 19).replace('T', ' '))}</td>
                <td><strong>${escapeHtml(l.actor_name)}</strong> <span class="micro-badge">${escapeHtml(l.actor_role)}</span></td>
                <td><span class="pica-code-badge">${escapeHtml(l.action)}</span></td>
                <td>${escapeHtml(l.entity_id || l.entity_type)}</td>
                <td style="white-space:normal;font-size:12px">${escapeHtml(l.summary)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
    }
  } catch (_err) {
    // non-fatal
  }
}

// ============================================================================
// VIEW 4: CRUD NAMA ATRIBUT KPI & WARNA AKSEN TINGKAT HEX (#RRGGBB)
// ============================================================================
function renderAttributesStudioView() {
  const catalog = document.getElementById('attributesCatalogContainer');
  const isPhase2Unlocked = hasPhaseAccess(2);
  let attrs = state.attributes.slice();
  if (state.attrGroupFilter !== 'ALL') {
    attrs = attrs.filter((a) => a.attribute_group === state.attrGroupFilter);
  }

  catalog.innerHTML = attrs
    .map((a) => {
      const acc = a.accent || computeClientHexAccent(a.hex_color);
      const borderStyle = `border-left:6px solid ${acc.hex}`;
      const badgeMarkup = isPhase2Unlocked
        ? `
              <span class="attr-badge-solid" style="background:${acc.hex};color:${acc.textOnSolid}">
                ${escapeHtml(a.name)}
              </span>
              <span class="hex-badge" style="background:${acc.softBg};border-color:${acc.borderRgba};color:var(--text-h1)">
                <span class="hex-dot" style="background:${acc.hex}"></span>
                Soft Badge
              </span>`
        : `
              <span class="attr-badge-solid" style="background:${acc.hex};color:${acc.textOnSolid}">
                ${escapeHtml(a.name)}
              </span>`;
      const actionMarkup = isPhase2Unlocked
        ? `
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" class="btn-ghost btn-edit-attr" data-attr-id="${a.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px">
                ${phIcon('pencil-simple', 'ph-icon-sm')} Ubah Nama / HEX
              </button>
              <button type="button" class="btn-ghost btn-delete-attr" data-attr-id="${a.id}" style="min-height:36px;height:auto;padding:6px 14px;font-size:12px;color:var(--danger-text)">
                ${phIcon('trash', 'ph-icon-sm')} Hapus
              </button>
            </div>`
        : ``;

      return `
        <div class="attr-catalog-card" style="${borderStyle}">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <span style="font-size:10.5px;font-weight:800;color:var(--text-caption);text-transform:uppercase">${escapeHtml(
                a.attribute_group
              )}</span>
              ${
                isPhase2Unlocked
                  ? `<code style="font-weight:700;font-size:11px;padding:2px 7px;border-radius:6px">AKTIF</code>`
                  : `<code style="font-weight:700;font-size:11px;padding:2px 7px;border-radius:6px">STANDAR</code>`
              }
            </div>

            <div style="margin:8px 0;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              ${badgeMarkup}
            </div>

            <p style="font-size:12px;color:var(--text-body);line-height:1.5">${escapeHtml(
              a.description || 'Tidak ada deskripsi tambahan.'
            )}</p>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:8px">
            <span style="font-size:11.5px;color:var(--text-caption);font-weight:600">
              Digunakan: <strong style="color:var(--text-h1)">${a.usage_count || 0} KPI</strong>
            </span>
            ${actionMarkup}
          </div>
        </div>
      `;
    })
    .join('');

  if (isPhase2Unlocked) {
    document.querySelectorAll('.btn-edit-attr').forEach((btn) => {
      btn.addEventListener('click', () => populateAttrFormForEdit(btn.dataset.attrId));
    });
    document.querySelectorAll('.btn-delete-attr').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteAttr(btn.dataset.attrId));
    });
  }

  updateHexLivePreview();
}

function updateHexLivePreview() {
  const nameVal = document.getElementById('attrFormName').value.trim() || 'Contoh Atribut KPI';
  const hexInput = document.getElementById('attrFormHexInput').value;
  const meta = computeClientHexAccent(hexInput);

  const statusEl = document.getElementById('hexValidStatus');
  if (meta.isValid) {
    statusEl.innerHTML = `${phIcon('check-circle', 'ph-icon-sm')} Warna Valid`;
    statusEl.style.background = 'var(--success-bg)';
    statusEl.style.color = 'var(--success-text)';
    document.getElementById('attrFormColorPicker').value = meta.hex;
  } else {
    statusEl.innerHTML = `${phIcon('warning-circle', 'ph-icon-sm')} Pilih Warna`;
    statusEl.style.background = 'var(--danger-bg)';
    statusEl.style.color = 'var(--danger-text)';
  }

  const solidBadge = document.getElementById('previewSolidBadge');
  solidBadge.textContent = nameVal;
  solidBadge.style.background = meta.hex;
  solidBadge.style.color = meta.textOnSolid;

  const tintBadge = document.getElementById('previewTintBadge');
  tintBadge.textContent = `${nameVal} (Soft Accent)`;
  tintBadge.style.background = meta.softBg;
  tintBadge.style.border = `1px solid ${meta.borderRgba}`;
  tintBadge.style.color = 'var(--text-h1)';

  const rowBar = document.getElementById('previewRowAccent');
  rowBar.style.borderLeftColor = meta.hex;
  document.getElementById('previewContrastMeta').textContent =
    `Kontras Teks: ${meta.textOnSolid === '#FFFFFF' ? 'Putih' : 'Gelap'}`;
}

function populateAttrFormForEdit(attrId) {
  const attr = state.attributes.find((a) => a.id === attrId);
  if (!attr) return;
  document.getElementById('attrFormHeading').innerHTML = `${phIcon('pencil-simple')} Edit Atribut &amp; Label: ${escapeHtml(attr.name)}`;
  document.getElementById('attrFormId').value = attr.id;
  document.getElementById('attrFormName').value = attr.name;
  document.getElementById('attrFormGroup').value = attr.attribute_group;
  document.getElementById('attrFormHexInput').value = attr.hex_color;
  document.getElementById('attrFormColorPicker').value = attr.hex_color;
  document.getElementById('attrFormDesc').value = attr.description || '';
  updateHexLivePreview();
  openModalById('attrCrudModalOverlay');
}

async function handleDeleteAttr(attrId) {
  const res = await fetch(`/api/attributes/${attrId}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || 'Gagal menghapus atribut', true);
    return;
  }
  showToast(data.message);
  await refreshDashboardData();
}

async function loadAdminUsersAndAudit() {
  const usersCard = document.getElementById('adminUsersCard');
  const auditCard = document.getElementById('adminAuditCard');
  if (state.role !== 'CPMD_ADMIN') {
    if (usersCard) usersCard.style.display = 'none';
    if (auditCard) auditCard.style.display = 'none';
    return;
  }
  if (usersCard) usersCard.style.display = '';
  if (auditCard) auditCard.style.display = '';

  const deptSel = document.getElementById('newUserDept');
  if (deptSel && state.dashboard?.departments) {
    deptSel.innerHTML = state.dashboard.departments
      .map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.code)} — ${escapeHtml(d.name)}</option>`)
      .join('');
  }

  try {
    const [uRes, aRes] = await Promise.all([
      fetch('/api/admin/users'),
      fetch('/api/admin/audit-logs?limit=60')
    ]);
    const uData = uRes.ok ? await uRes.json() : { users: [] };
    const aData = aRes.ok ? await aRes.json() : { logs: [] };

    const usersBox = document.getElementById('adminUsersTableContainer');
    if (usersBox) {
      usersBox.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Peran (RBAC)</th>
              <th>Departemen</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${(uData.users || [])
              .map(
                (u) => `
              <tr>
                <td><strong>${escapeHtml(u.name)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td><span class="micro-badge">${escapeHtml(u.role)}</span></td>
                <td>${u.department_code ? `${escapeHtml(u.department_code)} — ${escapeHtml(u.department_name || '')}` : 'Semua (Korporat)'}</td>
                <td>
                  <button type="button" class="btn-secondary btn-reset-user-pw" data-user-id="${escapeHtml(u.id)}" data-user-email="${escapeHtml(u.email)}">
                    Reset Sandi
                  </button>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
      usersBox.querySelectorAll('.btn-reset-user-pw').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const userId = btn.dataset.userId;
          const email = btn.dataset.userEmail;
          const newPassword = window.prompt(`Masukkan kata sandi baru untuk ${email} (minimal 6 karakter):`);
          if (!newPassword) return;
          const res = await fetch('/api/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'RESET_PASSWORD', userId, newPassword })
          });
          const d = await res.json();
          if (!res.ok) {
            showToast(d.error || 'Gagal mereset sandi.', true);
            return;
          }
          showToast(d.message);
          await loadAdminUsersAndAudit();
        });
      });
    }

    const auditBox = document.getElementById('adminAuditTableContainer');
    if (auditBox) {
      const logs = aData.logs || [];
      auditBox.innerHTML =
        logs.length === 0
          ? `<div class="empty-state">Belum ada catatan aktivitas audit.</div>`
          : `
        <table class="data-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Aktor</th>
              <th>Aksi</th>
              <th>Entitas</th>
              <th>Ringkasan</th>
            </tr>
          </thead>
          <tbody>
            ${logs
              .map(
                (l) => `
              <tr>
                <td style="white-space:nowrap;font-size:11.5px">${escapeHtml(String(l.created_at || '').slice(0, 19).replace('T', ' '))}</td>
                <td><strong>${escapeHtml(l.actor_name)}</strong> <span class="micro-badge">${escapeHtml(l.actor_role)}</span></td>
                <td><span class="pica-code-badge">${escapeHtml(l.action)}</span></td>
                <td>${escapeHtml(l.entity_id || l.entity_type)}</td>
                <td style="white-space:normal;font-size:12px">${escapeHtml(l.summary)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
    }
  } catch (_err) {
    // non-fatal
  }
}

// ============================================================================
// GLOBAL EVENT LISTENERS & INITIALIZATION
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  const topbarEl = document.querySelector('.topbar');
  if (topbarEl) {
    const syncTopbarOffset = () => {
      const h = Math.ceil(topbarEl.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--topbar-sticky-bottom', `${h + 26}px`);
      }
    };
    syncTopbarOffset();
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(syncTopbarOffset).observe(topbarEl);
    }
    window.addEventListener('resize', syncTopbarOffset);
  }
  // Sidebar Tab Switching (with Unsaved Changes Guard)
  function switchToTab(tab) {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    state.activeTab = tab;
    renderTabIfDirty(tab);
    const panel = document.getElementById(`tab-${tab}`);
    if (panel) panel.classList.add('active');
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab;
      if (targetTab === 'bod-support' && !hasPhaseAccess(3)) {
        openPhasePreviewModal(
          3,
          'BOD Support Hub (Fase 3)',
          'Tab khusus Direksi (BOD) yang menghimpun seluruh permintaan Need Support BOD dari semua departemen beserta status tiket tindak lanjutnya dalam satu layar terpusat.',
          () => switchToTab('bod-support')
        );
        return;
      }
      if (
        state.activeTab === 'input' &&
        state.hasUnsavedInputChanges &&
        targetTab !== 'input' &&
        getAccountPrefs().confirmUnsaved !== false
      ) {
        state.pendingNavTab = targetTab;
        openModalById('unsavedNavModalOverlay');
        return;
      }
      switchToTab(targetTab);
    });
  });

  const btnCancelNavLeave = document.getElementById('btnCancelNavLeave');
  const btnConfirmNavLeave = document.getElementById('btnConfirmNavLeave');
  if (btnCancelNavLeave) {
    btnCancelNavLeave.addEventListener('click', () => {
      state.pendingNavTab = null;
      closeModalById('unsavedNavModalOverlay');
    });
  }
  if (btnConfirmNavLeave) {
    btnConfirmNavLeave.addEventListener('click', () => {
      const nextTab = state.pendingNavTab;
      state.pendingNavTab = null;
      state.hasUnsavedInputChanges = false;
      closeModalById('unsavedNavModalOverlay');
      if (nextTab) {
        switchToTab(nextTab);
      }
    });
  }

  // Logout -> clear session and redirect to dedicated Login page
  document.getElementById('btnLogout').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.replace('/login.html?reason=logged_out');
  });

  // Month Selector
  const monthSelectEl = document.getElementById('monthSelect');
  if (monthSelectEl) {
    Array.from(monthSelectEl.options).forEach((opt) => {
      const m = Number(opt.value);
      if (m >= 1 && m <= 12) {
        opt.textContent = `Periode: ${MONTH_NAMES[m - 1]} ${state.year}`;
      }
    });
    monthSelectEl.value = String(state.month);
    monthSelectEl.addEventListener('change', async (e) => {
      state.month = Number(e.target.value);
      await switchPeriodView();
    });
  }

  // Monthly vs YTD Mode Toggle
  document.querySelectorAll('#calcModeToggle .seg-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('#calcModeToggle .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      await switchPeriodView();
    });
  });

  // Red-Only Spotlight Toggle
  document.getElementById('btnRedSpotlight').addEventListener('click', (e) => {
    state.redSpotlightOnly = !state.redSpotlightOnly;
    e.currentTarget.classList.toggle('active', state.redSpotlightOnly);
    renderAllViews();
    showToast(
      state.redSpotlightOnly
        ? '🔴 Mode Fokus Indikator Merah aktif: hanya menampilkan KPI berstatus Merah.'
        : 'Menampilkan kembali seluruh indikator KPI (Hijau, Kuning, Merah).'
    );
  });

  // Universal A4 Print Lifecycle (supports Ctrl+P on active modal or active tab)
  window.addEventListener('beforeprint', () => {
    const deptModal = document.getElementById('deptDetailModalOverlay');
    if (deptModal && deptModal.classList.contains('open')) {
      document.body.classList.add('printing-dept-modal');
    }
  });

  window.addEventListener('afterprint', () => {
    document.body.classList.remove(
      'printing-dept-modal',
      'printing-executive',
      'printing-pica-only',
      'with-fleet-annex'
    );
  });

  // One-Click Executive PDF Report (A4 Landscape + Optional Fleet Annex)
  document.getElementById('btnExportPdf').addEventListener('click', () => {
    renderTabIfDirty('dashboard');
    const includeAnnex = hasPhaseAccess(4) && document.getElementById('chkIncludeFleetAnnex')?.checked !== false;
    if (includeAnnex) {
      renderPrintFleetAnnex();
    }
    document.body.classList.add('printing-executive');
    document.body.classList.toggle('with-fleet-annex', includeAnnex);
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-executive', 'with-fleet-annex');
    }, 300);
  });

  document.getElementById('dashSearchInput')?.addEventListener('input', () => {
    renderExecutiveDashboard();
  });

  document.getElementById('picaStatusFilter')?.addEventListener('change', () => {
    renderPicaMonitoringReport();
  });

  document.getElementById('picaDeptFilter')?.addEventListener('change', () => {
    renderPicaMonitoringReport();
  });

  document.getElementById('picaSearchInput')?.addEventListener('input', () => {
    renderPicaMonitoringReport();
  });

  document.getElementById('btnSaveAllDirty')?.addEventListener('click', () => saveAllDirtyKpis(false));
  document.getElementById('btnSaveAllDirtyDraft')?.addEventListener('click', () => saveAllDirtyKpis(true));

  window.addEventListener('beforeunload', (e) => {
    if (state.dirtyKpiIds && state.dirtyKpiIds.size > 0) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  document.getElementById('btnPrintPicaReport')?.addEventListener('click', () => {
    renderTabIfDirty('dashboard');
    document.body.classList.add('printing-executive', 'printing-pica-only');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-executive', 'printing-pica-only');
    }, 300);
  });

  // Backup JSON Export (supports offline local snapshot download)
  document.getElementById('btnExportBackup').addEventListener('click', () => {
    if (!navigator.onLine) {
      downloadOfflineSnapshotFile();
      return;
    }
    window.open('/api/export/backup', '_blank');
  });

  // Restore Backup (.JSON) — CPMD_ADMIN
  const btnRestore = document.getElementById('btnRestoreBackup');
  const restoreInput = document.getElementById('restoreBackupFileInput');
  if (btnRestore && restoreInput) {
    btnRestore.addEventListener('click', () => restoreInput.click());
    restoreInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      restoreInput.value = '';
      if (!file) return;
      if (!window.confirm(`Pulihkan database dari snapshot "${file.name}"? Data yang cocok akan ditimpa.`)) {
        return;
      }
      try {
        const text = await file.text();
        const snapshot = JSON.parse(text);
        const res = await fetch('/api/import/backup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ snapshot })
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Gagal memulihkan backup JSON.', true);
          return;
        }
        showToast(data.message);
        await refreshDashboardData();
      } catch (_err) {
        showToast('Berkas JSON tidak valid atau gagal diunggah.', true);
      }
    });
  }

  // Export Rekap KPI & PICA (.xlsx)
  document.getElementById('btnExportPicaExcel')?.addEventListener('click', () => {
    const url = `/api/export/excel?year=${encodeURIComponent(state.year)}&month=${encodeURIComponent(state.month)}&mode=${encodeURIComponent(state.mode)}`;
    window.open(url, '_blank');
  });

  // Admin User Management & Audit Log listeners
  document.getElementById('formCreateUser')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      action: 'CREATE',
      name: document.getElementById('newUserName')?.value || '',
      email: document.getElementById('newUserEmail')?.value || '',
      role: document.getElementById('newUserRole')?.value || 'DIV_LEADER',
      departmentId: document.getElementById('newUserDept')?.value || '',
      password: document.getElementById('newUserPassword')?.value || ''
    };
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Gagal membuat akun pengguna.', true);
      return;
    }
    showToast(data.message);
    e.target.reset();
    await loadAdminUsersAndAudit();
  });

  document.getElementById('btnRefreshAuditLogs')?.addEventListener('click', () => {
    loadAdminUsersAndAudit();
  });

  // Offline Auto-Backup & Sync Listeners
  initOfflineAutoBackup();

  // Filters
  document.getElementById('dashDeptFilter').addEventListener('change', (e) => {
    state.dashDeptFilter = e.target.value;
    renderExecutiveDashboard();
  });
  document.querySelectorAll('#dashScopeTabs .scope-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dashScopeFilter = btn.dataset.scope || 'ALL';
      renderExecutiveDashboard();
    });
  });
  const bodDeptSel = document.getElementById('bodSupportDeptFilter');
  if (bodDeptSel) {
    bodDeptSel.addEventListener('change', (e) => {
      state.bodSupportDeptFilter = e.target.value;
      renderBodSupportHubView();
    });
  }
  const bodStatusSel = document.getElementById('bodSupportStatusFilter');
  if (bodStatusSel) {
    bodStatusSel.addEventListener('change', (e) => {
      state.bodSupportStatusFilter = e.target.value;
      renderBodSupportHubView();
    });
  }
  document.getElementById('dashAttrFilter').addEventListener('change', (e) => {
    state.dashAttrFilter = e.target.value;
    renderExecutiveDashboard();
  });
  document.getElementById('inputDeptSelect').addEventListener('change', (e) => {
    state.inputDeptFilter = e.target.value;
    renderSpreadsheetInputView();
  });
  document.getElementById('dictDeptFilter').addEventListener('change', (e) => {
    state.dictDeptFilter = e.target.value;
    renderCpmdHubView();
  });
  document.getElementById('attrGroupFilter').addEventListener('change', (e) => {
    state.attrGroupFilter = e.target.value;
    renderAttributesStudioView();
  });

  // 1-Click Copy Follow-Up Reminder (Anti-Debt-Collector for CPMD)
  document.getElementById('btnCopyFollowUp').addEventListener('click', async () => {
    const pending = state.dashboard?.submissionTracker?.pendingDepartments || [];
    const monthName = MONTH_NAMES[state.month - 1];
    let text = '';
    if (pending.length === 0) {
      text = `[RAHMA KPI PT GSI] Seluruh departemen telah menyelesaikan Submit Final laporan KPI periode ${monthName} ${state.year}. Terima kasih.`;
    } else {
      text =
        `📢 *[REMINDER PELAPORAN KPI RAHMA — PT GLOBAL SERVICE INDONESIA]*\n` +
        `Periode: *${monthName} ${state.year}*\n\n` +
        `Yth. Bapak/Ibu Division Leader, mohon kesediaannya untuk menyelesaikan Submit Final realisasi KPI beserta rencana mitigasi (jika ada indikator Merah) pada sistem RAHMA untuk divisi berikut:\n` +
        pending
          .map(
            (p, idx) =>
              `${idx + 1}. *${p.code} (${p.name})* — PIC: ${p.leader_name} [Status: ${p.status} | ${p.progress}]`
          )
          .join('\n') +
        `\n\nTerima kasih atas kerja samanya.\n— *Divisi CPMD PT GSI*`;
    }

    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 Teks pengingat WhatsApp/Email berhasil disalin ke Clipboard!');
    } catch {
      showToast(text);
    }
  });

  // Lock Period Toggle
  let periodLocked = false;
  document.getElementById('btnLockPeriod').addEventListener('click', async (e) => {
    periodLocked = !periodLocked;
    const res = await fetch('/api/records/lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year: state.year,
        month: state.month,
        locked: periodLocked
      })
    });
    const data = await res.json();
    e.currentTarget.innerHTML = periodLocked
      ? `${phIcon('lock-key-open')} Buka Kunci Periode Pelaporan`
      : `${phIcon('lock-key')} Kunci Periode Pelaporan`;
    showToast(data.message);
    await refreshDashboardData();
  });

  // CRUD Kamus KPI Form Submit
  document.getElementById('kpiCrudForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('kpiFormId').value;
    const selectedAttrIds = Array.from(
      document.querySelectorAll('input[name="kpiAttrCheckbox"]:checked')
    ).map((cb) => cb.value);

    const payload = {
      department_id: document.getElementById('kpiFormDept').value,
      code: document.getElementById('kpiFormCode').value,
      title: document.getElementById('kpiFormTitleInput').value,
      unit: document.getElementById('kpiFormUnit').value,
      weight: Number(document.getElementById('kpiFormWeight').value),
      baseline_target: Number(document.getElementById('kpiFormTarget').value),
      polarity: document.getElementById('kpiFormPolarity').value,
      ytd_method: document.getElementById('kpiFormYtdMethod').value,
      red_threshold: Number(document.getElementById('kpiFormRedThreshold').value),
      kpi_scope: document.getElementById('kpiFormScope')?.value || 'DEPARTMENT',
      is_cla: document.getElementById('kpiFormIsCla')?.value === '1' ? 1 : 0,
      strategic_initiative: document.getElementById('kpiFormInitiative')?.value || '',
      attributeIds: selectedAttrIds
    };

    const url = editId ? `/api/kpis/${editId}` : '/api/kpis';
    const method = editId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Gagal menyimpan Kamus KPI', true);
      return;
    }

    showToast(data.message);
    resetKpiCrudForm();
    closeModalById('kpiCrudModalOverlay');
    await refreshDashboardData();
  });

  document.getElementById('btnResetKpiForm').addEventListener('click', () => {
    resetKpiCrudForm();
    closeModalById('kpiCrudModalOverlay');
  });

  // HEX Studio Live Sync
  const colorPicker = document.getElementById('attrFormColorPicker');
  const hexInput = document.getElementById('attrFormHexInput');
  const attrNameInput = document.getElementById('attrFormName');

  colorPicker.addEventListener('input', (e) => {
    hexInput.value = e.target.value.toUpperCase();
    updateHexLivePreview();
  });

  hexInput.addEventListener('input', () => {
    updateHexLivePreview();
  });

  attrNameInput.addEventListener('input', () => {
    updateHexLivePreview();
  });

  document.querySelectorAll('#hexPresetSwatches .swatch-btn').forEach((sw) => {
    sw.addEventListener('click', () => {
      const hex = sw.dataset.hex;
      hexInput.value = hex;
      colorPicker.value = hex;
      updateHexLivePreview();
    });
  });

  // CRUD Attribute Form Submit
  document.getElementById('attributeCrudForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('attrFormId').value;
    const payload = {
      name: document.getElementById('attrFormName').value,
      attribute_group: document.getElementById('attrFormGroup').value,
      hex_color: document.getElementById('attrFormHexInput').value,
      description: document.getElementById('attrFormDesc').value
    };

    const url = editId ? `/api/attributes/${editId}` : '/api/attributes';
    const method = editId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Gagal menyimpan atribut KPI', true);
      return;
    }

    showToast(data.message);
    resetAttrCrudForm();
    closeModalById('attrCrudModalOverlay');
    await refreshDashboardData();
  });

  document.getElementById('btnResetAttrForm').addEventListener('click', () => {
    resetAttrCrudForm();
    closeModalById('attrCrudModalOverlay');
  });

  // CRUD Master Departemen Form Submit (CPMD Admin)
  const deptForm = document.getElementById('deptCrudForm');
  if (deptForm) {
    deptForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.role !== 'CPMD_ADMIN') {
        showToast('Hanya role CPMD Admin yang dapat mengubah Master Departemen.', true);
        return;
      }
      const editId = document.getElementById('deptFormId').value;
      const payload = {
        code: document.getElementById('deptFormCode').value,
        name: document.getElementById('deptFormName').value,
        leader_name: document.getElementById('deptFormLeader').value,
        description: document.getElementById('deptFormDesc').value
      };

      const url = editId ? `/api/departments/${editId}` : '/api/departments';
      const method = editId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menyimpan departemen', true);
        return;
      }

      showToast(data.message);
      resetDeptCrudForm();
      closeModalById('deptCrudModalOverlay');
      await refreshDashboardData();
    });
  }
  const btnResetDept = document.getElementById('btnResetDeptForm');
  if (btnResetDept) {
    btnResetDept.addEventListener('click', () => {
      resetDeptCrudForm();
      closeModalById('deptCrudModalOverlay');
    });
  }

  // Modal Open Triggers (+ Tambah Departemen / + Tambah KPI / + Tambah Atribut HEX)
  const btnNewDept = document.getElementById('btnOpenNewDeptModal');
  if (btnNewDept) {
    btnNewDept.addEventListener('click', () => {
      resetDeptCrudForm();
      openModalById('deptCrudModalOverlay');
    });
  }
  const btnNewKpi = document.getElementById('btnOpenNewKpiModal');
  if (btnNewKpi) {
    btnNewKpi.addEventListener('click', () => {
      resetKpiCrudForm();
      openModalById('kpiCrudModalOverlay');
    });
  }
  const btnNewAttr = document.getElementById('btnOpenNewAttrModal');
  if (btnNewAttr) {
    btnNewAttr.addEventListener('click', () => {
      if (!hasPhaseAccess(2)) {
        openPhasePreviewModal(
          2,
          'Studio Atribut Label Warna',
          'Pada Fase 1, warna atribut dikunci menggunakan palet standar sistem agar tampilan tetap sederhana dan seragam. Aktifkan Pratinjau Fase 2 untuk membuka Studio Label Warna.'
        );
        return;
      }
      resetAttrCrudForm();
      openModalById('attrCrudModalOverlay');
    });
  }

  // Unified Modal Close Listeners (Close button, Overlay Backdrop click, Esc key)
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModalById(btn.dataset.closeModal));
  });
  const btnDismissAdvisory = document.getElementById('btnDismissMobileAdvisory');
  const mobileAdvisory = document.getElementById('mobileDesktopAdvisory');
  if (mobileAdvisory) {
    try {
      if (sessionStorage.getItem('rahma_hide_mobile_advisory') === '1') {
        mobileAdvisory.classList.add('is-dismissed');
      }
    } catch (_e) {}
    btnDismissAdvisory?.addEventListener('click', () => {
      mobileAdvisory.classList.add('is-dismissed');
      try {
        sessionStorage.setItem('rahma_hide_mobile_advisory', '1');
      } catch (_e) {}
    });
  }
  const btnShortcuts = document.getElementById('btnShortcutsModal');
  if (btnShortcuts) {
    btnShortcuts.addEventListener('click', () => {
      const modal = document.getElementById('shortcutsModalOverlay');
      if (modal) {
        openModalWithFocusTrap(modal);
      }
    });
  }
  document.getElementById('btnCloseKpiModal').addEventListener('click', closeKpiDetailModal);
  document.querySelectorAll('.kpi-modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModalById(overlay.id);
      }
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      const openModals = Array.from(document.querySelectorAll('.kpi-modal-overlay.open'));
      if (openModals.length > 0) {
        const topModal = openModals.sort(
          (a, b) => (Number(a.style.zIndex || 0) - Number(b.style.zIndex || 0))
        )[openModals.length - 1];
        const focusables = Array.from(
          topModal.querySelectorAll(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          } else if (!topModal.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
    }
    if (e.key === 'Escape') {
      document.body.classList.remove('mobile-sidebar-open');
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.id === 'dashSearchInput' || activeEl.id === 'picaSearchInput')) {
        activeEl.blur();
      }
      closeAllModals();
      return;
    }
    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '?' || e.key === '/')) {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      const modal = document.getElementById('shortcutsModalOverlay');
      if (modal) {
        const isOpen = modal.classList.contains('open');
        if (isOpen) {
          closeModalById('shortcutsModalOverlay');
        } else {
          openModalWithFocusTrap(modal);
        }
      }
      return;
    }
    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'F' || e.key === 'f')) {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      const anyModalOpen = document.querySelector('.kpi-modal-overlay.open, .tutorial-overlay.open');
      if (anyModalOpen) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.activeTab !== 'kpi-summary') {
        switchToTab('kpi-summary');
      }
      const searchEl = document.getElementById('dashSearchInput');
      if (searchEl) {
        searchEl.focus();
        searchEl.select();
        searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  });

  // Retractable Sidebar Toggle (Desktop: collapse/expand, Mobile <= 960px: left slide-in drawer)
  const sidebarToggleBtn = document.getElementById('btnToggleSidebar');
  const mobileSidebarBackdrop = document.getElementById('mobileSidebarBackdrop');
  const isMobileViewport = () => window.matchMedia('(max-width: 960px)').matches;
  const closeMobileSidebar = () => {
    document.body.classList.remove('mobile-sidebar-open');
    if (sidebarToggleBtn && isMobileViewport()) {
      sidebarToggleBtn.setAttribute('aria-expanded', 'false');
    }
  };
  if (sidebarToggleBtn) {
    const savedCollapsed = localStorage.getItem('rahma_sidebar_collapsed') === '1';
    if (savedCollapsed && !isMobileViewport()) {
      document.body.classList.add('sidebar-collapsed');
      sidebarToggleBtn.setAttribute('aria-expanded', 'false');
    } else if (isMobileViewport()) {
      sidebarToggleBtn.setAttribute('aria-expanded', 'false');
    }
    sidebarToggleBtn.addEventListener('click', () => {
      if (isMobileViewport()) {
        const isOpen = document.body.classList.toggle('mobile-sidebar-open');
        sidebarToggleBtn.setAttribute('aria-expanded', String(isOpen));
        return;
      }
      const isCollapsed = document.body.classList.toggle('sidebar-collapsed');
      sidebarToggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
      localStorage.setItem('rahma_sidebar_collapsed', isCollapsed ? '1' : '0');
    });
  }
  if (mobileSidebarBackdrop) {
    mobileSidebarBackdrop.addEventListener('click', closeMobileSidebar);
  }
  document.querySelectorAll('#appSidebar .nav-btn').forEach((navBtn) => {
    navBtn.addEventListener('click', () => {
      if (isMobileViewport()) closeMobileSidebar();
    });
  });

  initThemeController();
  initWallpaperStudio();
  initAccountSettingsModal();
  initExcelImportModal();
  initQuickTutorial();
  checkAuthAndBoot();
});

// ============================================================================
// NIGHT-COMFORT DARK MODE CONTROLLER (SYNCED VIA LOCALSTORAGE: rahma_theme)
// ============================================================================
let refreshGlassDensityForTheme = () => {};

function applyThemeMode(theme) {
  const isDark = theme === 'dark';
  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  try {
    localStorage.setItem('rahma_theme', isDark ? 'dark' : 'light');
  } catch (_e) {}

  const toggleBtn = document.getElementById('btnThemeToggle');
  if (toggleBtn) {
    toggleBtn.innerHTML = isDark
      ? `${phIcon('sun', 'ph-icon-sm')} <span class="topbar-btn-label" id="themeToggleLabel">Mode Terang</span>`
      : `${phIcon('moon', 'ph-icon-sm')} <span class="topbar-btn-label" id="themeToggleLabel">Mode Malam</span>`;
    toggleBtn.setAttribute('aria-pressed', String(isDark));
  }

  const prefThemeSelect = document.getElementById('prefThemeMode');
  if (prefThemeSelect) {
    prefThemeSelect.value = isDark ? 'dark' : 'light';
  }

  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeChoice === (isDark ? 'dark' : 'light'));
  });

  refreshGlassDensityForTheme();
}

function initThemeController() {
  const savedTheme = localStorage.getItem('rahma_theme') === 'dark' ? 'dark' : 'light';
  applyThemeMode(savedTheme);

  const toggleBtn = document.getElementById('btnThemeToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const nextTheme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyThemeMode(nextTheme);
      showToast(
        nextTheme === 'dark'
          ? 'Mode Malam (Dark Mode) diaktifkan untuk kenyamanan mata.'
          : 'Mode Terang (Light Mode) diaktifkan.'
      );
    });
  }

  initFleetSwitcher();

  const prefThemeSelect = document.getElementById('prefThemeMode');
  if (prefThemeSelect) {
    prefThemeSelect.addEventListener('change', () => {
      applyThemeMode(prefThemeSelect.value);
      showToast(
        prefThemeSelect.value === 'dark'
          ? 'Mode Malam (Dark Mode) diaktifkan.'
          : 'Mode Terang (Light Mode) diaktifkan.'
      );
    });
  }

  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyThemeMode(btn.dataset.themeChoice);
      showToast(
        btn.dataset.themeChoice === 'dark'
          ? 'Mode Malam (Dark Mode) diaktifkan untuk kenyamanan mata.'
          : 'Mode Terang (Light Mode) diaktifkan.'
      );
    });
  });
}

async function launchFleetSsoHandoff(targetApp, targetPath = '') {
  const res = await fetch('/api/auth/sso-handoff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetApp, targetPath })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.redirectUrl) {
    throw new Error(data.error || `Gagal menyiapkan perpindahan SSO ke ${targetApp}.`);
  }
  window.location.href = data.redirectUrl;
}

function isRahmaAdminRole(role) {
  return role === 'CPMD_ADMIN' || role === 'SUPER_ADMIN';
}

function getFleetRoleBadgesForUser(user) {
  const canonical =
    user?.canonical_role ||
    (user?.role === 'SUPER_ADMIN'
      ? 'SYSTEM_ADMIN'
      : user?.role === 'CPMD_ADMIN' || user?.role === 'DIV_LEADER'
        ? 'HC_OFFICER'
        : user?.role === 'EXECUTIVE'
          ? 'EXECUTIVE_BOD'
          : user?.role === 'MENTOR'
            ? 'DIVISION_MENTOR'
            : user?.role === 'INTERN_READONLY'
              ? 'INTERN'
              : 'DIV_STAFF');
  const map = {
    SYSTEM_ADMIN: { RAHMA: 'SUPER_ADMIN', PRESTON: 'ADMIN', DERBY: 'SUPER_ADMIN' },
    EXECUTIVE_BOD: { RAHMA: 'EXECUTIVE', PRESTON: 'BOD', DERBY: 'BOD' },
    HC_OFFICER: {
      RAHMA: user?.department_code ? `DIV_LEADER (${user.department_code})` : 'DIV_LEADER',
      PRESTON: 'HR_MANAGER',
      DERBY: 'HC_ADMIN'
    },
    DIVISION_MENTOR: { RAHMA: 'MENTOR', PRESTON: 'MENTOR', DERBY: 'MENTOR' },
    DIV_STAFF: { RAHMA: 'DIV_STAFF', PRESTON: 'EMPLOYEE', DERBY: 'DIV_STAFF' },
    INTERN: { RAHMA: 'INTERN_READONLY', PRESTON: 'INTERN', DERBY: 'INTERN' }
  };
  return map[canonical] || map.DIV_STAFF;
}

function updateFleetSwitcherUi() {
  const wrap = document.getElementById('gsiFleetSwitcher');
  if (!wrap) return;
  const enabled = hasPhaseAccess(4);
  wrap.hidden = !enabled;
  if (!enabled) return;

  const badges = getFleetRoleBadgesForUser(state.currentUser);
  wrap.querySelectorAll('[data-fleet-role]').forEach((el) => {
    const app = el.dataset.fleetRole;
    if (app && badges[app]) el.textContent = badges[app];
  });
}

async function probeFleetHealth() {
  try {
    const manifestRes = await fetch('/api/v1/fleet/manifest', {
      signal: AbortSignal.timeout(2200)
    });
    if (manifestRes.ok) {
      const mJson = await manifestRes.json();
      const apps = mJson?.data?.apps || [];
      if (Array.isArray(apps) && apps.length > 0) {
        apps.forEach((app) => {
          const dot = document.querySelector(`[data-fleet-health="${app.id}"]`);
          if (!dot) return;
          const ok = Boolean(app?.health?.ok);
          dot.classList.toggle('is-online', ok);
          dot.classList.toggle('is-offline', !ok);
          if (typeof app?.health?.latencyMs === 'number') {
            dot.title = `${app.health.status || (ok ? 'HEALTHY' : 'OFFLINE')} (${app.health.latencyMs}ms)`;
          }
        });
        return;
      }
    }
  } catch {
    // Fallback to direct /api/health probes
  }

  const urls = state.fleetUrls || {
    RAHMA: window.location.origin,
    PRESTON: 'http://localhost:3000',
    DERBY: 'http://localhost:3001'
  };
  for (const app of ['RAHMA', 'PRESTON', 'DERBY']) {
    const dot = document.querySelector(`[data-fleet-health="${app}"]`);
    if (!dot) continue;
    const base = String(urls[app] || '').replace(/\/+$/, '');
    if (!base) continue;
    try {
      const res = await fetch(`${base}/api/health`, {
        signal: AbortSignal.timeout(1800)
      });
      dot.classList.toggle('is-online', res.ok);
      dot.classList.toggle('is-offline', !res.ok);
    } catch {
      dot.classList.remove('is-online');
      dot.classList.add('is-offline');
    }
  }
}

function initFleetSwitcher() {
  const wrap = document.getElementById('gsiFleetSwitcher');
  const trigger = document.getElementById('btnFleetSwitcher');
  const menu = document.getElementById('fleetSwitcherMenu');
  const globalLogoutBtn = document.getElementById('btnFleetGlobalLogout');
  if (!wrap || !trigger || !menu) return;

  updateFleetSwitcherUi();

  function setOpen(open) {
    if (Number(state.rolloutPhase || 1) < 4) return;
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      updateFleetSwitcherUi();
      void probeFleetHealth();
    }
  }

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(menu.hidden);
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'g' && Number(state.rolloutPhase || 1) >= 4) {
      e.preventDefault();
      setOpen(menu.hidden);
      return;
    }
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });

  if (globalLogoutBtn) {
    globalLogoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/auth/logout?global=1', { method: 'POST' });
      } finally {
        showLoginOverlay('logged_out');
      }
    });
  }

  menu.querySelectorAll('.fleet-menu-item').forEach((item) => {
    item.addEventListener('click', async () => {
      const targetApp = String(item.dataset.fleetApp || '').toUpperCase();
      if (!targetApp || targetApp === 'RAHMA') {
        setOpen(false);
        return;
      }
      try {
        item.disabled = true;
        await launchFleetSsoHandoff(targetApp);
      } catch (err) {
        showToast(err.message || `Gagal berpindah ke ${targetApp}.`, 'error');
      } finally {
        item.disabled = false;
        setOpen(false);
      }
    });
  });
}

// ============================================================================
// REAL AUTHENTICATION & STRICT RBAC UI ENFORCEMENT
// ============================================================================
function showLoginOverlay(reason = '') {
  const qs = reason === 'logged_out' ? '?reason=logged_out' : '';
  window.location.replace(`/login.html${qs}`);
}

function hideLoginOverlay() {
  // No-op: login is a standalone page (/login.html)
}

function getUserInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (parts[0] || '?').slice(0, 2).toUpperCase();
}

function getAvatarStorageKey() {
  const userKey = state.currentUser?.id || state.currentUser?.email || 'guest';
  return `rahma_avatar_${userKey}`;
}

function renderUserAvatar() {
  const miniEl = document.getElementById('userAvatarMini');
  const modalEl = document.getElementById('accountModalAvatarPreview');
  const resetBtn = document.getElementById('btnResetAvatar');
  const savedAvatar = state.currentUser?.avatar_url || localStorage.getItem(getAvatarStorageKey());
  const initials = getUserInitials(state.currentUser?.name);

  [miniEl, modalEl].forEach((el) => {
    if (!el) return;
    if (savedAvatar) {
      el.style.backgroundImage = `url("${savedAvatar}")`;
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
      el.textContent = '';
    } else {
      el.style.backgroundImage = '';
      el.textContent = initials;
    }
  });

  if (savedAvatar && !savedAvatar.startsWith('data:')) {
    const probe = new Image();
    probe.onerror = () => {
      [miniEl, modalEl].forEach((el) => {
        if (!el) return;
        el.style.backgroundImage = '';
        el.textContent = initials;
      });
    };
    probe.src = savedAvatar;
  }

  if (resetBtn) {
    resetBtn.style.display = savedAvatar ? '' : 'none';
  }
}

function compressAvatarImage(dataUrl, size = 256, quality = 0.85) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const minDim = Math.min(img.width, img.height);
      const sx = Math.round((img.width - minDim) / 2);
      const sy = Math.round((img.height - minDim) / 2);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function getAccountPrefsKey() {
  const userKey = state.currentUser?.id || state.currentUser?.email || 'guest';
  return `rahma_prefs_${userKey}`;
}

function getAccountPrefs() {
  try {
    return {
      defaultMode: 'MONTHLY',
      confirmUnsaved: true,
      ...JSON.parse(localStorage.getItem(getAccountPrefsKey()) || '{}')
    };
  } catch {
    return { defaultMode: 'MONTHLY', confirmUnsaved: true };
  }
}

function saveAccountPrefs(nextPrefs) {
  try {
    localStorage.setItem(getAccountPrefsKey(), JSON.stringify(nextPrefs));
  } catch {
    // Ignore storage quota errors
  }
}

function initAccountSettingsModal() {
  const profileCard = document.getElementById('userProfileCard');
  const uploadBtn = document.getElementById('btnUploadAvatar');
  const resetBtn = document.getElementById('btnResetAvatar');
  const fileInput = document.getElementById('avatarFileInput');

  // Branch tab switching inside modal
  document.querySelectorAll('.settings-branch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.branch;
      document.querySelectorAll('.settings-branch-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.settings-branch-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const panel = document.getElementById(`branch-${target}`);
      if (panel) panel.classList.add('active');
    });
  });

  if (profileCard) {
    profileCard.addEventListener('click', () => {
      renderUserAvatar();
      const prefs = getAccountPrefs();
      const defModeEl = document.getElementById('prefDefaultMode');
      const confirmUnsavedEl = document.getElementById('prefConfirmUnsaved');
      const fullAccessEl = document.getElementById('prefFullAccessOverride');
      if (defModeEl) defModeEl.value = prefs.defaultMode || 'MONTHLY';
      if (confirmUnsavedEl) confirmUnsavedEl.checked = prefs.confirmUnsaved !== false;
      if (fullAccessEl) fullAccessEl.checked = state.fullAccessOverride === true;
      openModalById('accountSettingsModalOverlay');
    });
  }

  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const res = await fetch(`/api/avatar/upload?filename=${encodeURIComponent(file.name)}`, {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'image/png' },
          body: file
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.viewUrl) {
          if (state.currentUser) state.currentUser.avatar_url = data.viewUrl;
          localStorage.removeItem(getAvatarStorageKey());
          renderUserAvatar();
          showToast('Foto avatar akun berhasil disimpan ke Vercel Blob.');
          fileInput.value = '';
          return;
        }
        if (res.status !== 503) {
          showToast(data.error || 'Gagal mengunggah foto avatar.', true);
          fileInput.value = '';
          return;
        }
      } catch {
        // Fallback ke penyimpanan lokal browser jika offline / belum ada token Vercel Blob
      }

      const reader = new FileReader();
      reader.onload = async () => {
        const avatarUrl = await compressAvatarImage(reader.result);
        try {
          localStorage.setItem(getAvatarStorageKey(), avatarUrl);
          renderUserAvatar();
          showToast('Foto avatar akun berhasil diperbarui (lokal).');
        } catch {
          showToast('Ukuran foto avatar terlalu besar untuk disimpan di browser.', true);
        }
        fileInput.value = '';
      };
      reader.readAsDataURL(file);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', async () => {
      localStorage.removeItem(getAvatarStorageKey());
      if (state.currentUser) state.currentUser.avatar_url = null;
      try {
        await fetch('/api/auth/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clearAvatar: true })
        });
      } catch {
        // Abaikan jika offline
      }
      renderUserAvatar();
      showToast('Avatar dikembalikan ke inisial nama akun.');
    });
  }

  // Branch 1: Profile Name & Title Edit
  const profileEditForm = document.getElementById('profileEditForm');
  if (profileEditForm) {
    profileEditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('editProfileName').value.trim();
      const title = document.getElementById('editProfileTitle').value.trim();
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, title })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal memperbarui profil.', true);
        return;
      }
      setAuthenticatedUser(data.user);
      showToast(data.message);
    });
  }

  // Branch 2: Email Change with Email OTP
  const btnRequestEmailOtp = document.getElementById('btnRequestEmailOtp');
  const emailOtpBanner = document.getElementById('emailOtpBanner');
  if (btnRequestEmailOtp) {
    btnRequestEmailOtp.addEventListener('click', async () => {
      const targetEmail = document.getElementById('secNewEmail').value.trim();
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'email', targetEmail })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengirim OTP.', true);
        return;
      }
      emailOtpBanner.innerHTML = data.devOtpPreview
        ? `${escapeHtml(data.message)}<br><strong>Kode OTP (Mode Lokal):</strong> <code>${escapeHtml(data.devOtpPreview)}</code>`
        : escapeHtml(data.message);
      emailOtpBanner.style.display = 'block';
      showToast(`Kode OTP dikirim ke ${data.targetEmail}`);
    });
  }

  const changeEmailForm = document.getElementById('changeEmailForm');
  if (changeEmailForm) {
    changeEmailForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newEmail = document.getElementById('secNewEmail').value.trim();
      const currentPassword = document.getElementById('secEmailCurrentPass').value;
      const otpCode = document.getElementById('secEmailOtpInput').value.trim();
      const res = await fetch('/api/auth/email/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newEmail, currentPassword, otpCode })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengubah email.', true);
        return;
      }
      setAuthenticatedUser(data.user);
      changeEmailForm.reset();
      emailOtpBanner.style.display = 'none';
      showToast(data.message);
    });
  }

  // Branch 2: Password Change with Email OTP
  const btnRequestPassOtp = document.getElementById('btnRequestPassOtp');
  const passOtpBanner = document.getElementById('passOtpBanner');
  if (btnRequestPassOtp) {
    btnRequestPassOtp.addEventListener('click', async () => {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'password' })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengirim OTP.', true);
        return;
      }
      passOtpBanner.innerHTML = data.devOtpPreview
        ? `${escapeHtml(data.message)}<br><strong>Kode OTP (Mode Lokal):</strong> <code>${escapeHtml(data.devOtpPreview)}</code>`
        : escapeHtml(data.message);
      passOtpBanner.style.display = 'block';
      showToast(`Kode OTP dikirim ke ${data.targetEmail}`);
    });
  }

  const changePasswordForm = document.getElementById('changePasswordForm');
  if (changePasswordForm) {
    changePasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('secOldPassword').value;
      const newPassword = document.getElementById('secNewPassword').value;
      const otpCode = document.getElementById('secPassOtpInput').value.trim();
      const res = await fetch('/api/auth/password/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, otpCode })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengubah kata sandi.', true);
        return;
      }
      changePasswordForm.reset();
      passOtpBanner.style.display = 'none';
      showToast(data.message);
    });
  }

  // Branch 4: Functional Preferences & Offline Data Actions
  const defModeEl = document.getElementById('prefDefaultMode');
  const confirmUnsavedEl = document.getElementById('prefConfirmUnsaved');
  if (defModeEl) {
    defModeEl.addEventListener('change', () => {
      const prefs = getAccountPrefs();
      prefs.defaultMode = defModeEl.value;
      saveAccountPrefs(prefs);
      showToast(`Mode default disimpan: ${defModeEl.value === 'YTD' ? 'Akumulasi YTD' : 'Bulan Berjalan'}.`);
    });
  }
  if (confirmUnsavedEl) {
    confirmUnsavedEl.addEventListener('change', () => {
      const prefs = getAccountPrefs();
      prefs.confirmUnsaved = confirmUnsavedEl.checked;
      saveAccountPrefs(prefs);
      showToast(
        confirmUnsavedEl.checked
          ? 'Konfirmasi perubahan belum disimpan diaktifkan.'
          : 'Konfirmasi pindah menu dinonaktifkan.'
      );
    });
  }
  const fullAccessEl = document.getElementById('prefFullAccessOverride');
  if (fullAccessEl) {
    fullAccessEl.addEventListener('change', () => {
      state.fullAccessOverride = fullAccessEl.checked;
      try {
        localStorage.setItem('rahma_full_access_override', fullAccessEl.checked ? 'true' : 'false');
        localStorage.setItem('rahma_preview_phase2', fullAccessEl.checked ? 'true' : 'false');
      } catch (_e) {}
      applyPhasedRolloutUi();
      renderAllViews();
      const nextPhase = Math.min(3, Number(state.rolloutPhase || 1) + 1);
      showToast(
        fullAccessEl.checked
          ? `Pratinjau Fase ${nextPhase} diaktifkan: fitur Fase ${nextPhase} kini terbuka.`
          : `Pratinjau dimatikan: kembali ke tampilan Fase ${state.rolloutPhase || 1}.`
      );
    });
  }

  const btnSettingsSyncOffline = document.getElementById('btnSettingsSyncOffline');
  const btnSettingsDownloadSnapshot = document.getElementById('btnSettingsDownloadSnapshot');
  if (btnSettingsSyncOffline) {
    btnSettingsSyncOffline.addEventListener('click', () => syncOfflineQueue(false));
  }
  if (btnSettingsDownloadSnapshot) {
    btnSettingsDownloadSnapshot.addEventListener('click', () => downloadOfflineSnapshotFile());
  }
}

function setAuthenticatedUser(user) {
  state.currentUser = user;
  state.role = user.role;
  state.departmentId = user.department_id || null;

  document.getElementById('userProfileName').textContent = user.name;
  const modalName = document.getElementById('accountModalName');
  const modalMeta = document.getElementById('accountModalMeta');
  const modalEmail = document.getElementById('accountModalEmail');
  const editName = document.getElementById('editProfileName');
  const editTitle = document.getElementById('editProfileTitle');
  if (modalName) modalName.textContent = user.name;
  if (modalMeta) modalMeta.textContent = user.title || user.email;
  if (modalEmail) modalEmail.textContent = user.email;
  if (editName) editName.value = user.name || '';
  if (editTitle) editTitle.value = user.title || '';

  const isPhase4Identity = Number(state.rolloutPhase || 1) >= 4;
  const staffordBase = (state.fleetUrls && state.fleetUrls.STAFFORD) || 'http://localhost:3002';
  const localProfileWrap = document.getElementById('localProfileEditWrap');
  const localSecWrap = document.getElementById('localSecurityEditWrap');
  const p4ProfileBanner = document.getElementById('phase4ProfileBanner');
  const p4SecBanner = document.getElementById('phase4SecurityBanner');
  const p4ProfileLink = document.getElementById('phase4ProfileStaffordLink');
  const p4SecLink = document.getElementById('phase4SecurityStaffordLink');
  if (localProfileWrap) localProfileWrap.style.display = isPhase4Identity ? 'none' : '';
  if (localSecWrap) localSecWrap.style.display = isPhase4Identity ? 'none' : '';
  if (p4ProfileBanner) p4ProfileBanner.style.display = isPhase4Identity ? 'block' : 'none';
  if (p4SecBanner) p4SecBanner.style.display = isPhase4Identity ? 'block' : 'none';
  if (p4ProfileLink) p4ProfileLink.href = `${staffordBase}/profile`;
  if (p4SecLink) p4SecLink.href = `${staffordBase}/security`;

  const prefs = getAccountPrefs();
  if (prefs.defaultMode === 'YTD' || prefs.defaultMode === 'MONTHLY') {
    state.mode = prefs.defaultMode;
    document.querySelectorAll('#calcModeToggle .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === state.mode);
    });
  }

  const rolePill = document.getElementById('userProfileRolePill');
  const modalRolePill = document.getElementById('accountModalRolePill');
  const hint = document.getElementById('roleHintText');

  let pillText = 'BOD (EXECUTIVE)';
  let pillClass = 'pill-badge neutral user-role-pill';
  let hintText = 'Mode Direksi (BOD): Read-Only Executive Dashboard & PDF Report.';

  if (user.role === 'SUPER_ADMIN') {
    pillText = 'SUPER ADMIN';
    pillClass = 'pill-badge green user-role-pill';
    hintText = 'Super Admin Sistem: Manajemen user, departemen, audit, dan tata kelola penuh.';
  } else if (user.role === 'CPMD_ADMIN') {
    pillText = 'CPMD ADMIN';
    pillClass = 'pill-badge green user-role-pill';
    hintText = 'Admin CPMD: Kamus KPI, Departemen, Label Atribut, Lock Periode & Backup.';
  } else if (user.role === 'DIV_LEADER') {
    pillText = user.department_code ? `HEAD DEPT (${user.department_code})` : 'HEAD DEPT';
    pillClass = 'pill-badge yellow user-role-pill';
    hintText = 'Head Departemen: Input Actual & Mitigasi Wajib untuk departemen sendiri.';
    if (state.departmentId) {
      state.inputDeptFilter = state.departmentId;
    }
  } else if (user.role === 'DIV_STAFF') {
    pillText = 'KARYAWAN REGULER';
    pillClass = 'pill-badge neutral user-role-pill';
    hintText = 'Karyawan Reguler: Akses baca dashboard KPI & progres departemen.';
  } else if (user.role === 'MENTOR') {
    pillText = 'MENTOR';
    pillClass = 'pill-badge neutral user-role-pill';
    hintText = 'Mentor: Akses baca dashboard KPI & pembinaan divisi.';
  } else if (user.role === 'INTERN_READONLY') {
    pillText = 'INTERN';
    pillClass = 'pill-badge neutral user-role-pill';
    hintText = 'Intern: Akses baca terbatas dashboard KPI publik internal.';
  }

  if (rolePill) {
    rolePill.textContent = pillText;
    rolePill.className = pillClass;
  }
  if (modalRolePill) {
    modalRolePill.textContent = pillText;
    modalRolePill.className = pillClass;
  }
  if (hint) {
    hint.textContent = hintText;
  }

  applyRbacUiVisibility();
  loadWallpaperForCurrentUser();
  renderUserAvatar();
}

function applyRbacUiVisibility() {
  const role = state.role;
  const isCpmd = isRahmaAdminRole(role);
  const isReadOnlyRole = ['EXECUTIVE', 'DIV_STAFF', 'MENTOR', 'INTERN_READONLY'].includes(role);

  const navBodSupport = document.getElementById('navBodSupportBtn');
  const navInput = document.querySelector('.nav-btn[data-tab="input"]');
  const navCpmd = document.querySelector('.nav-btn[data-tab="cpmd"]');
  const navAttrs = document.querySelector('.nav-btn[data-tab="attributes"]');
  const btnBackup = document.getElementById('btnExportBackup');
  const inputDeptSel = document.getElementById('inputDeptSelect');

  if (navBodSupport) navBodSupport.style.display = role === 'EXECUTIVE' || isCpmd ? '' : 'none';
  if (navInput) navInput.style.display = isReadOnlyRole ? 'none' : '';
  if (navCpmd) navCpmd.style.display = isCpmd ? '' : 'none';
  if (navAttrs) navAttrs.style.display = isCpmd ? '' : 'none';
  if (btnBackup) btnBackup.style.display = isCpmd ? '' : 'none';
  const btnRestore = document.getElementById('btnRestoreBackup');
  if (btnRestore) btnRestore.style.display = isCpmd ? '' : 'none';
  if (isCpmd) loadAdminUsersAndAudit();

  if (inputDeptSel) {
    if (role === 'DIV_LEADER' && state.departmentId) {
      inputDeptSel.value = state.departmentId;
      inputDeptSel.disabled = true;
    } else {
      inputDeptSel.disabled = false;
    }
  }

  // If current active tab is not permitted for the user's role, redirect to dashboard
  const activeNav = document.querySelector(`.nav-btn[data-tab="${state.activeTab}"]`);
  if (activeNav && activeNav.style.display === 'none') {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    const dashBtn = document.querySelector('.nav-btn[data-tab="dashboard"]');
    if (dashBtn) dashBtn.classList.add('active');
    state.activeTab = 'dashboard';
    document.getElementById('tab-dashboard').classList.add('active');
  }
}

async function checkAuthAndBoot() {
  try {
    await loadBootstrapAndDashboard();
  } catch (_err) {
    showLoginOverlay('Tidak dapat memeriksa sesi aktif. Silakan masuk.');
  }
}

// ============================================================================
// WALLPAPER & BEVELED FROSTED GLASS STUDIO (PERSISTED IN LOCALSTORAGE)
// ============================================================================
function compressWallpaperImage(dataUrl, maxWidth = 1920, quality = 0.82) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

let loadWallpaperForCurrentUser = () => {};

function getWallpaperStoragePrefix() {
  const userKey = state.currentUser?.id || state.currentUser?.email || 'guest';
  return `rahma_wp_${userKey}_`;
}

function initWallpaperStudio() {
  const backdrop = document.getElementById('wallpaperBackdrop');
  const presets = document.querySelectorAll('#wallpaperPresets .wp-preset-card');
  const densityBtns = document.querySelectorAll('#glassDensityGroup .glass-density-btn');
  const openModalBtn = document.getElementById('btnOpenWallpaperModal');
  const triggerSwatch = document.getElementById('wpTriggerSwatch');
  const uploadBtn = document.getElementById('btnUploadWallpaper');
  const applySavedBtn = document.getElementById('btnApplySavedPcWallpaper');
  const clearSavedBtn = document.getElementById('btnClearSavedPcWallpaper');
  const fileInput = document.getElementById('wallpaperFileInput');
  const savedThumb = document.getElementById('savedPcThumb');
  const savedNameEl = document.getElementById('savedPcName');
  const savedMetaEl = document.getElementById('savedPcMeta');
  if (!backdrop) return;

  const PRESET_SWATCHES = {
    nordic: 'linear-gradient(135deg,#dbeafe,#eff6ff,#cbd5e1)',
    sand: 'linear-gradient(135deg,#fef3c7,#f1f5f9,#e2e8f0)',
    emerald: 'linear-gradient(135deg,#d1fae5,#e0f2fe,#cbd5e1)',
    slate: 'linear-gradient(135deg,#0f172a,#1e3a5f,#334155)',
    ocean: 'linear-gradient(135deg,#0c4a6e,#0284c7,#0f172a)'
  };

  function applyGlassDensity(density) {
    const prefix = getWallpaperStoragePrefix();
    const root = document.documentElement;
    const isDark = root.getAttribute('data-theme') === 'dark';
    if (density === 'clear') {
      root.style.setProperty('--glass-bg', isDark ? 'rgba(15, 23, 42, 0.54)' : 'rgba(255, 255, 255, 0.34)');
      root.style.setProperty('--glass-bg-strong', isDark ? 'rgba(15, 23, 42, 0.66)' : 'rgba(255, 255, 255, 0.44)');
      root.style.setProperty('--glass-sidebar', isDark ? 'rgba(15, 23, 42, 0.64)' : 'rgba(248, 250, 252, 0.40)');
      root.style.setProperty('--glass-blur', 'blur(20px) saturate(175%)');
    } else if (density === 'solid') {
      root.style.setProperty('--glass-bg', isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.74)');
      root.style.setProperty('--glass-bg-strong', isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.84)');
      root.style.setProperty('--glass-sidebar', isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(248, 250, 252, 0.78)');
      root.style.setProperty('--glass-blur', 'blur(34px) saturate(200%)');
    } else {
      root.style.setProperty('--glass-bg', isDark ? 'rgba(15, 23, 42, 0.70)' : 'rgba(255, 255, 255, 0.48)');
      root.style.setProperty('--glass-bg-strong', isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.56)');
      root.style.setProperty('--glass-sidebar', isDark ? 'rgba(15, 23, 42, 0.80)' : 'rgba(248, 250, 252, 0.54)');
      root.style.setProperty('--glass-blur', 'blur(28px) saturate(190%)');
    }
    densityBtns.forEach((b) => b.classList.toggle('active', b.dataset.density === density));
    localStorage.setItem(`${prefix}glass_density`, density);
  }

  refreshGlassDensityForTheme = () => {
    const prefix = getWallpaperStoragePrefix();
    const savedDensity = localStorage.getItem(`${prefix}glass_density`) || 'balanced';
    applyGlassDensity(savedDensity);
  };

  function refreshSavedPcCard() {
    const prefix = getWallpaperStoragePrefix();
    const savedCustom = localStorage.getItem(`${prefix}custom_url`);
    const savedName = localStorage.getItem(`${prefix}custom_name`) || 'Wallpaper PC Tersimpan';
    const savedAt = localStorage.getItem(`${prefix}custom_saved_at`);
    if (savedCustom && savedThumb && savedNameEl && savedMetaEl) {
      savedThumb.style.backgroundImage = `url("${savedCustom}")`;
      savedThumb.textContent = '';
      savedNameEl.textContent = savedName;
      savedMetaEl.textContent = savedAt
        ? `Tersimpan untuk akun ini: ${savedAt}`
        : 'Tersimpan di browser untuk akun ini dan siap diterapkan kapan saja.';
      if (applySavedBtn) applySavedBtn.style.display = '';
      if (clearSavedBtn) clearSavedBtn.style.display = '';
    } else if (savedThumb && savedNameEl && savedMetaEl) {
      savedThumb.style.backgroundImage = '';
      savedThumb.textContent = 'Belum ada foto';
      savedNameEl.textContent = 'Belum ada foto komputer tersimpan';
      savedMetaEl.textContent =
        'Pilih foto (.jpg/.png/.webp) untuk disimpan khusus bagi akun Anda tanpa memengaruhi pengguna lain.';
      if (applySavedBtn) applySavedBtn.style.display = 'none';
      if (clearSavedBtn) clearSavedBtn.style.display = 'none';
    }
  }

  function applyWallpaperPreset(wpKey) {
    const prefix = getWallpaperStoragePrefix();
    const key = wpKey || 'nordic';
    backdrop.className = 'wallpaper-backdrop';
    backdrop.style.backgroundImage = '';
    if (key !== 'nordic') {
      backdrop.classList.add(`wp-${key}`);
    }
    presets.forEach((btn) => btn.classList.toggle('active', btn.dataset.wp === key));
    if (triggerSwatch) {
      triggerSwatch.style.background = PRESET_SWATCHES[key] || PRESET_SWATCHES.nordic;
    }
    localStorage.setItem(`${prefix}mode`, 'preset');
    localStorage.setItem(`${prefix}preset`, key);
  }

  function applyCustomWallpaper(dataUrl, fileName = null) {
    const prefix = getWallpaperStoragePrefix();
    backdrop.className = 'wallpaper-backdrop';
    backdrop.style.backgroundImage = `url("${dataUrl}")`;
    presets.forEach((btn) => btn.classList.remove('active'));
    if (triggerSwatch) {
      triggerSwatch.style.background = `url("${dataUrl}") center/cover no-repeat`;
    }
    localStorage.setItem(`${prefix}mode`, 'custom');
    try {
      localStorage.setItem(`${prefix}custom_url`, dataUrl);
      if (fileName) {
        localStorage.setItem(`${prefix}custom_name`, fileName);
        localStorage.setItem(
          `${prefix}custom_saved_at`,
          new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
        );
      }
      refreshSavedPcCard();
    } catch {
      showToast('Gambar wallpaper terlalu besar untuk disimpan permanen di browser, namun aktif di sesi ini.', true);
    }
  }

  loadWallpaperForCurrentUser = () => {
    const prefix = getWallpaperStoragePrefix();
    const savedDensity = localStorage.getItem(`${prefix}glass_density`) || 'balanced';
    applyGlassDensity(savedDensity);

    const savedMode = localStorage.getItem(`${prefix}mode`);
    const savedCustom = localStorage.getItem(`${prefix}custom_url`);
    const savedPreset = localStorage.getItem(`${prefix}preset`) || 'nordic';
    if (savedMode === 'custom' && savedCustom) {
      applyCustomWallpaper(savedCustom);
    } else {
      applyWallpaperPreset(savedPreset);
    }
    refreshSavedPcCard();
  };

  loadWallpaperForCurrentUser();

  if (openModalBtn) {
    openModalBtn.addEventListener('click', () => {
      refreshSavedPcCard();
      openModalById('wallpaperModalOverlay');
    });
  }

  presets.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyWallpaperPreset(btn.dataset.wp);
      showToast(`Tema latar "${btn.querySelector('strong')?.textContent || btn.dataset.wp}" diterapkan untuk akun Anda.`);
    });
  });

  densityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyGlassDensity(btn.dataset.density);
    });
  });

  if (applySavedBtn) {
    applySavedBtn.addEventListener('click', () => {
      const prefix = getWallpaperStoragePrefix();
      const url = localStorage.getItem(`${prefix}custom_url`);
      if (url) {
        applyCustomWallpaper(url);
        showToast('Foto wallpaper komputer terakhir Anda kembali diterapkan.');
      }
    });
  }

  if (clearSavedBtn) {
    clearSavedBtn.addEventListener('click', () => {
      const prefix = getWallpaperStoragePrefix();
      localStorage.removeItem(`${prefix}custom_url`);
      localStorage.removeItem(`${prefix}custom_name`);
      localStorage.removeItem(`${prefix}custom_saved_at`);
      if (localStorage.getItem(`${prefix}mode`) === 'custom') {
        applyWallpaperPreset(localStorage.getItem(`${prefix}preset`) || 'nordic');
      }
      refreshSavedPcCard();
      showToast('Foto komputer tersimpan untuk akun Anda telah dihapus.');
    });
  }

  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const compressedUrl = await compressWallpaperImage(reader.result);
        applyCustomWallpaper(compressedUrl, file.name);
        showToast(`Wallpaper "${file.name}" disimpan khusus untuk akun Anda!`);
        fileInput.value = '';
      };
      reader.readAsDataURL(file);
    });
  }
}

// ============================================================================
// INDIVIDUAL KPI & DIVISION DEEP-DIVE MODAL / DRAWER (PROGRESSIVE DISCLOSURE)
// ============================================================================
function bindDetailTriggerButtons(rootEl = document) {
  rootEl.querySelectorAll('[data-detail-kpi]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const kpiId = el.dataset.detailKpi;
      openKpiDetailModal(kpiId);
    });
  });

  rootEl.querySelectorAll('[data-detail-dept]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const deptId = el.dataset.detailDept;
      const monthAttr = el.dataset.detailMonth ? Number(el.dataset.detailMonth) : state.month;
      openDeptDetailModal(deptId, monthAttr);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        const deptId = el.dataset.detailDept;
        const monthAttr = el.dataset.detailMonth ? Number(el.dataset.detailMonth) : state.month;
        openDeptDetailModal(deptId, monthAttr);
      }
    });
  });
}

let activeDeptModalId = null;
let activeDeptModalSelectedMonth = null;

function renderDept12MonthBarChartSvg(dept, deptKpis, selectedMonth) {
  const heatmap = dept.monthlyHeatmap || [];
  const width = 820;
  const height = 210;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const maxScale = 120;

  const yForPct = (pct) =>
    Math.round(padTop + chartH - (Math.min(maxScale, Math.max(0, pct)) / maxScale) * chartH);

  const redY = yForPct(85);
  const targetY = yForPct(100);

  const barsHtml = SHORT_MONTHS.map((mLabel, idx) => {
    const m = idx + 1;
    const cell = heatmap.find((c) => c.month === m) || { month: m, score: null, status_color: 'UNREPORTED' };
    const pct = cell.score !== null && cell.score !== undefined ? Number(cell.score) : null;
    const colW = chartW / 12;
    const xCenter = Math.round(padLeft + idx * colW + colW / 2);
    const barW = 34;
    const isSelected = m === Number(selectedMonth);

    // Count warning & red KPIs in that month
    let mRedCount = 0;
    let mWarnCount = 0;
    for (const k of deptKpis) {
      const h = (k.monthlyHistory || []).find((item) => item.month === m);
      if (h) {
        if (h.status_color === 'RED') mRedCount++;
        else if (h.status_color === 'YELLOW') mWarnCount++;
      }
    }
    const alertBadgeCount = mRedCount + mWarnCount;

    if (pct === null) {
      return `
        <g class="dept-month-bar-group ${isSelected ? 'is-selected' : ''}" data-select-dept-month="${m}" style="cursor:pointer">
          <rect x="${xCenter - barW / 2 - 6}" y="${padTop - 8}" width="${barW + 12}" height="${chartH + 34}" fill="${isSelected ? 'rgba(0,123,200,0.16)' : 'transparent'}" rx="8"/>
          <rect x="${xCenter - barW / 2}" y="${padTop}" width="${barW}" height="${chartH}" fill="var(--bg-subtle)" rx="5"/>
          <text x="${xCenter}" y="${height - 14}" text-anchor="middle" font-size="11.5" font-weight="${isSelected ? '800' : '600'}" fill="${isSelected ? 'var(--primary)' : 'var(--text-caption)'}">${mLabel}</text>
        </g>
      `;
    }

    const barTop = yForPct(pct);
    const barH = Math.max(6, padTop + chartH - barTop);
    const fill =
      cell.status_color === 'RED'
        ? '#dc2626'
        : cell.status_color === 'YELLOW'
        ? '#f68400'
        : '#16a34a';

    return `
      <g class="dept-month-bar-group ${isSelected ? 'is-selected' : ''}" data-select-dept-month="${m}" style="cursor:pointer">
        <title>Klik untuk melihat rincian KPI Warning &amp; Merah bulan ${MONTH_NAMES[idx]} ${state.year} (Skor: ${pct}%)</title>
        <rect class="dept-month-hit" x="${xCenter - barW / 2 - 7}" y="${padTop - 16}" width="${barW + 14}" height="${chartH + 46}" fill="${isSelected ? 'rgba(0,123,200,0.16)' : 'transparent'}" stroke="${isSelected ? 'var(--primary)' : 'transparent'}" stroke-width="1.5" rx="9"/>
        <rect class="chart-bar-anim" x="${xCenter - barW / 2}" y="${barTop}" width="${barW}" height="${barH}" fill="${fill}" rx="6"/>
        <text x="${xCenter}" y="${barTop - 6}" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--text-h1)">${pct}%</text>
        ${
          alertBadgeCount > 0
            ? `<circle cx="${xCenter + barW / 2 - 2}" cy="${Math.max(padTop + 8, barTop + 8)}" r="8" fill="${mRedCount > 0 ? '#dc2626' : '#f68400'}" stroke="#ffffff" stroke-width="1.5"/>
               <text x="${xCenter + barW / 2 - 2}" y="${Math.max(padTop + 8, barTop + 8) + 3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">${alertBadgeCount}</text>`
            : ''
        }
        <text x="${xCenter}" y="${height - 14}" text-anchor="middle" font-size="11.5" font-weight="${isSelected ? '800' : '600'}" fill="${isSelected ? 'var(--primary)' : 'var(--text-body)'}">${mLabel}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="display:block;user-select:none;">
      <!-- Target 100% Dashed Line -->
      <line x1="${padLeft}" y1="${targetY}" x2="${width - padRight}" y2="${targetY}" stroke="#16a34a" stroke-dasharray="4,4" stroke-width="1.5"/>
      <text x="${padLeft - 6}" y="${targetY + 4}" text-anchor="end" font-size="10" font-weight="700" fill="var(--success-text)">100%</text>

      <!-- Red Threshold 85% Dashed Line -->
      <line x1="${padLeft}" y1="${redY}" x2="${width - padRight}" y2="${redY}" stroke="#dc2626" stroke-dasharray="4,4" stroke-width="1.5"/>
      <text x="${padLeft - 6}" y="${redY + 4}" text-anchor="end" font-size="10" font-weight="700" fill="var(--danger-text)">85%</text>

      <!-- Baseline 0% -->
      <line x1="${padLeft}" y1="${padTop + chartH}" x2="${width - padRight}" y2="${padTop + chartH}" stroke="var(--border-color)" stroke-width="1"/>
      ${barsHtml}
    </svg>
  `;
}

function renderDeptMonthDrilldownHtml(dept, deptKpis, selectedMonth) {
  const mNum = Number(selectedMonth);
  const mName = MONTH_NAMES[mNum - 1] || `Bulan ${mNum}`;
  const heatCell = (dept.monthlyHeatmap || []).find((c) => c.month === mNum) || {
    month: mNum,
    score: null,
    status_color: 'UNREPORTED'
  };

  const monthKpiItems = deptKpis.map((k) => {
    const rec = (k.monthlyHistory || []).find((h) => h.month === mNum) || {
      month: mNum,
      target_value: k.baseline_target,
      actual_value: null,
      achievement_pct: null,
      weighted_score: null,
      status_color: 'UNREPORTED',
      is_draft: false,
      problem_identification: '',
      corrective_action: '',
      need_support: '',
      mitigationTagObjects: []
    };
    return { kpi: k, rec };
  });

  const redItems = monthKpiItems.filter((item) => item.rec.status_color === 'RED');
  const yellowItems = monthKpiItems.filter((item) => item.rec.status_color === 'YELLOW');
  const greenItems = monthKpiItems.filter((item) => item.rec.status_color === 'GREEN');
  const unreportedItems = monthKpiItems.filter((item) => !item.rec.status_color || item.rec.status_color === 'UNREPORTED');
  const alertItems = [...redItems, ...yellowItems];

  const alertCardsHtml =
    alertItems.length === 0
      ? unreportedItems.length === monthKpiItems.length && monthKpiItems.length > 0
        ? `<div style="padding:14px 16px;background:var(--bg-subtle);color:var(--text-caption);border:1px solid var(--border-color);border-radius:var(--radius-ui);font-weight:700;display:flex;align-items:center;gap:8px">
            ${phIcon('clock')} Seluruh indikator KPI Divisi ${escapeHtml(dept.code)} pada bulan ${mName} ${state.year} masih berstatus <strong>Belum terisi</strong>.
          </div>`
        : `<div style="padding:14px 16px;background:var(--success-bg);color:var(--success-text);border:1px solid var(--success-border);border-radius:var(--radius-ui);font-weight:700;display:flex;align-items:center;gap:8px">
            ${phIcon('check-circle')} Seluruh indikator KPI Divisi ${escapeHtml(dept.code)} pada bulan ${mName} ${state.year} berstatus Hijau (On Track)${unreportedItems.length > 0 ? ` (${unreportedItems.length} Belum terisi)` : ''}.
          </div>`
      : `<div style="display:flex;flex-direction:column;gap:12px">
          ${alertItems
            .map(({ kpi, rec }) => {
              const isRed = rec.status_color === 'RED';
              const pillLabel = isRed
                ? `${phIcon('warning-octagon', 'ph-icon-sm')} Critical • ${rec.achievement_pct ?? 0}%`
                : `${phIcon('warning', 'ph-icon-sm')} Warning • ${rec.achievement_pct ?? 0}%`;
              return `
                <div class="dept-month-alert-card ${isRed ? 'is-red' : 'is-yellow'}" style="border-left:5px solid ${isRed ? '#dc2626' : '#f68400'}">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
                    <div>
                      <div style="font-size:11.5px;font-weight:700;color:var(--text-caption)">
                        ${escapeHtml(kpi.code)} • Bobot ${kpi.weight}% • Polaritas ${kpi.polarity === 'MINIMIZE' ? 'Minimize' : 'Maximize'}
                      </div>
                      <div style="font-size:15px;font-weight:700;color:var(--text-h1);margin:2px 0">
                        ${escapeHtml(kpi.title)}
                      </div>
                      ${renderHexBadgesHtml(kpi.attributes)}
                    </div>
                    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                      <span class="status-pill status-${rec.status_color}">${pillLabel}</span>
                      <div style="font-size:12px;font-weight:700;color:var(--text-body)">
                        Actual: <strong>${rec.actual_value ?? '-'}</strong> / Target: <strong>${rec.target_value}</strong> ${escapeHtml(kpi.unit)} (Skor Bobot: <strong>${rec.weighted_score ?? '-'}</strong>)
                      </div>
                      <button type="button" class="btn-detail-trigger" data-detail-kpi="${kpi.id}" style="min-height:32px;padding:4px 12px;font-size:11.5px">
                        ${phIcon('magnifying-glass', 'ph-icon-sm')} Buka Histori KPI Ini
                      </button>
                    </div>
                  </div>
                  ${
                    isRed || rec.problem_identification || rec.corrective_action || rec.need_support
                      ? `<div class="esc-boxes" style="margin-top:10px">
                          <div class="esc-box">
                            <strong>${phIcon('warning-circle', 'ph-icon-sm')} Problem Identification (${mName})</strong>
                            ${renderProblemIdentificationHtml(
                              rec.problem_identification,
                              rec.mitigationTagObjects,
                              isRed ? 'Wajib diisi pada menu Input KPI' : 'Tidak ada catatan kendala'
                            )}
                          </div>
                          <div class="esc-box">
                            <strong>${phIcon('check-circle', 'ph-icon-sm')} Corrective Action</strong>
                            <div class="prob-input-text">${escapeHtml(rec.corrective_action || (isRed ? 'Belum dilengkapi' : '-'))}</div>
                          </div>
                          <div class="esc-box support-box">
                            <strong>${phIcon('lifebuoy', 'ph-icon-sm')} Need Support (BOD / Divisi / PIC)</strong>
                            <div class="prob-input-text">${escapeHtml(rec.need_support || (isRed ? 'Belum dilengkapi' : '-'))}</div>
                          </div>
                        </div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>`;

  return `
    <div class="dept-month-drilldown-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border-color)">
        <div>
          <span class="micro-label" style="color:var(--primary)">Rincian Bulan Terpilih (Klik Batang Grafik Di Atas Untuk Mengganti Bulan)</span>
          <h4 style="margin:2px 0 0;font-size:16px;color:var(--text-h1)">
            Bulan ${mName} ${state.year} — Skor Divisi ${escapeHtml(dept.code)}: ${heatCell.score !== null ? `${heatCell.score}%` : 'Belum Input'}
          </h4>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="status-pill status-GREEN" style="min-height:30px;padding:4px 10px;font-size:11.5px">${greenItems.length} Hijau</span>
          <span class="status-pill status-YELLOW" style="min-height:30px;padding:4px 10px;font-size:11.5px">${yellowItems.length} Warning</span>
          <span class="status-pill status-RED" style="min-height:30px;padding:4px 10px;font-size:11.5px">${redItems.length} Merah</span>
        </div>
      </div>
      ${alertCardsHtml}
    </div>
  `;
}

function openDeptDetailModal(deptId, initialMonth = state.month) {
  const d = state.dashboard;
  if (!d) return;
  const dept = (d.departments || []).find((item) => item.id === deptId);
  if (!dept) return;

  activeDeptModalId = dept.id;
  activeDeptModalSelectedMonth = Number(initialMonth || state.month);

  const deptKpis = (d.kpis || []).filter((k) => k.department_id === dept.id);
  const overlay = document.getElementById('deptDetailModalOverlay');
  const headerBar = document.getElementById('deptModalHeaderBar');
  const statusAccent =
    dept.statusColor === 'RED'
      ? '#dc2626'
      : dept.statusColor === 'YELLOW'
      ? '#f68400'
      : '#16a34a';
  headerBar.style.borderTopColor = statusAccent;

  document.getElementById('modalDeptEyebrow').textContent =
    `DIVISI ${dept.code} • TOTAL BOBOT: ${dept.totalWeight}% (${dept.isWeightValid ? 'VALID 100%' : 'PERLU PENYESUAIAN'}) • ${dept.kpiCount} INDIKATOR KPI`;
  document.getElementById('modalDeptTitle').textContent =
    `Divisi ${dept.code} — ${dept.name}`;
  document.getElementById('modalDeptLeader').textContent =
    `Division Leader (PIC): ${dept.leader_name} | Status Pelaporan ${MONTH_NAMES[state.month - 1]} ${state.year}: ${dept.submittedFinalCount}/${dept.kpiCount} KPI Final (${dept.submissionStatus})`;

  const deptUnreported = dept.counts?.unreported ?? 0;
  const deptReported = (dept.counts?.green || 0) + (dept.counts?.yellow || 0) + (dept.counts?.red || 0);
  const isDeptEmpty = dept.statusColor === 'UNREPORTED' || (deptReported === 0 && deptUnreported > 0);
  const statusPill = document.getElementById('modalDeptStatusPill');
  statusPill.className = `status-pill status-${isDeptEmpty ? 'UNREPORTED' : dept.statusColor}`;
  statusPill.textContent =
    isDeptEmpty
      ? 'Belum terisi'
      : dept.statusColor === 'GREEN'
      ? `On Track • ${dept.activeScore}%`
      : dept.statusColor === 'YELLOW'
      ? `Warning • ${dept.activeScore}%`
      : `Critical • ${dept.activeScore}%`;

  // Jump to Input KPI for this division
  const jumpBtn = document.getElementById('btnDeptJumpInput');
  const isReadOnlyRole =
    state.role === 'EXECUTIVE' ||
    (state.role === 'DIV_LEADER' && state.departmentId && state.departmentId !== dept.id);
  if (jumpBtn) {
    jumpBtn.style.display = isReadOnlyRole ? 'none' : '';
    jumpBtn.onclick = () => {
      closeModalById('deptDetailModalOverlay');
      state.inputDeptFilter = dept.id;
      const inputSel = document.getElementById('inputDeptSelect');
      if (inputSel) inputSel.value = dept.id;
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'input'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      state.activeTab = 'input';
      dirtyTabs.add('input');
      renderTabIfDirty('input');
      const panel = document.getElementById('tab-input');
      if (panel) panel.classList.add('active');
    };
  }

  // Print Division Report button
  const printDeptBtn = document.getElementById('btnPrintDeptReport');
  if (printDeptBtn) {
    printDeptBtn.onclick = () => {
      document.body.classList.add('printing-dept-modal');
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-dept-modal');
      }, 300);
    };
  }

  // Filter current period Warning & Red KPIs
  const isYtd = state.mode === 'YTD';
  const warningRedKpis = deptKpis.filter((k) => {
    const st = isYtd ? k.ytd.ytdStatusColor : k.current.status_color;
    return st === 'RED' || st === 'YELLOW' || k.current.status_color === 'RED' || k.current.status_color === 'YELLOW';
  });

  const bodyEl = document.getElementById('deptModalBodyContent');
  bodyEl.innerHTML = `
    <!-- PRINT-ONLY DIVISION REPORT HEADER -->
    <div class="dept-print-only-banner">
      <div style="display:flex;align-items:center;gap:12px">
        <img src="/images/rahma-logo.svg" alt="Rahma" style="height:26px;width:auto;">
        <span style="width:1px;height:22px;background:#cbd5e1;display:inline-block;"></span>
        <img src="/images/gsi-logo.png" alt="PT Global Service Indonesia" style="height:26px;width:auto;">
        <div>
          <strong style="font-size:14px;color:#0f172a;display:block">LAPORAN EKSEKUTIF PERFORMA &amp; MITIGASI KPI DIVISI ${escapeHtml(dept.code)}</strong>
          <span style="font-size:11px;color:#475569">${escapeHtml(dept.name)} • PIC: ${escapeHtml(dept.leader_name)}</span>
        </div>
      </div>
      <div style="font-family:var(--font-code);font-size:10.5px;font-weight:700;color:#0f172a;border:1px solid #cbd5e1;padding:4px 10px;border-radius:8px">
        Periode: ${MONTH_NAMES[state.month - 1]} ${state.year} | Mode: ${state.mode}
      </div>
    </div>

    <!-- 1. TOP ROW: DIVISION SPEEDOMETER + GAUGE METER & TRAFFIC LIGHT SUMMARY -->
    <div class="dept-modal-hero-grid">
      <div class="detail-section-card" style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center">
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span class="micro-label">Speedometer &amp; Gauge Meter Divisi ${escapeHtml(dept.code)}</span>
          <span class="pill-badge neutral" style="min-height:26px;padding:2px 10px;font-size:11px">${state.mode === 'YTD' ? 'Mode YTD' : `Bulan ${SHORT_MONTHS[state.month - 1]}`}</span>
        </div>
        <div class="gauge-wrapper" style="width:100%;margin-bottom:10px">
          ${renderSpeedometerSvg(dept.activeScore, dept.counts)}
        </div>
        <div class="gauge-Compare-row" style="width:100%">
          <div class="gauge-metric-box">
            <div class="gm-inline-val">Bulan Ini: ${dept.monthlyScore}%</div>
          </div>
          <div class="gauge-metric-box">
            <div class="gm-inline-val ytd-accent">Akumulasi YTD: ${dept.ytdScore}%</div>
          </div>
        </div>
      </div>

      <div class="detail-section-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h4 style="margin:0">${phIcon('squares-four')} Ringkasan Distribusi &amp; Tata Kelola Divisi ${escapeHtml(dept.code)}</h4>
            <span class="status-pill ${dept.isWeightValid ? 'status-GREEN' : 'status-RED'}" style="min-height:28px;padding:3px 10px;font-size:11.5px">
              Total Bobot: ${dept.totalWeight}% ${dept.isWeightValid ? '(Valid 100%)' : '(Belum 100%)'}
            </span>
          </div>
          <p style="font-size:13px;color:var(--text-body);margin:0 0 12px">
            ${escapeHtml(dept.description || 'Pemantauan indikator kinerja utama dan mitigasi risiko operasional departemen.')}
          </p>

          <div class="traffic-cards-row" style="margin-bottom:0">
            <div class="traffic-stat green">
              <div class="ts-label">${phIcon('check-circle', 'ph-icon-sm')} On Track</div>
              <div class="ts-number">${dept.counts.green} KPI</div>
              <div class="ts-sub">Capaian &ge; 100%</div>
            </div>
            <div class="traffic-stat yellow">
              <div class="ts-label">${phIcon('warning', 'ph-icon-sm')} Warning (Kuning)</div>
              <div class="ts-number">${dept.counts.yellow} KPI</div>
              <div class="ts-sub">Capaian 85% &ndash; 99.9%</div>
            </div>
            <div class="traffic-stat red">
              <div class="ts-label">${phIcon('warning-octagon', 'ph-icon-sm')} Critical</div>
              <div class="ts-number">${dept.counts.red} KPI</div>
              <div class="ts-sub">Capaian &lt; 85% (Wajib Mitigasi)</div>
            </div>
          </div>
        </div>

        <div class="tech-specs-grid">
          <div class="tech-spec-item">
            <span>Division Leader (PIC)</span>
            <strong>${escapeHtml(dept.leader_name)}</strong>
          </div>
          <div class="tech-spec-item">
            <span>Progres Submit Final</span>
            <strong>${dept.submittedFinalCount} dari ${dept.kpiCount} KPI (${dept.submissionStatus})</strong>
          </div>
          <div class="tech-spec-item">
            <span>Perlu Perhatian (Warning/Merah)</span>
            <strong style="color:${warningRedKpis.length > 0 ? 'var(--danger-text)' : 'var(--success-text)'}">
              ${warningRedKpis.length} Indikator Aktif
            </strong>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. INTERACTIVE 12-MONTH PROGRESS BAR CHART (CLICK MONTH TO INSPECT WARNING/RED KPIS) -->
    <div class="detail-section-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px">
        <h4 style="margin:0;display:inline-flex;align-items:center;gap:6px">
          ${phIcon('chart-bar-horizontal')} Grafik Bar Progres Per Bulan (Januari &ndash; Desember ${state.year})
        </h4>
        <span style="font-size:12px;font-weight:700;color:var(--primary)">
          💡 Klik batang bulan mana pun untuk melihat KPI yang Warning atau Merah pada bulan tersebut
        </span>
      </div>

      <div id="deptInteractiveChartWrap">
        ${renderDept12MonthBarChartSvg(dept, deptKpis, activeDeptModalSelectedMonth)}
      </div>

      <div id="deptMonthDrilldownContainer" style="margin-top:12px">
        ${renderDeptMonthDrilldownHtml(dept, deptKpis, activeDeptModalSelectedMonth)}
      </div>
    </div>

    <!-- 3. DAFTAR KPI WARNING ATAU MERAH (PERIODE AKTIF) -->
    <div class="detail-section-card" style="border-left:5px solid ${warningRedKpis.some((k) => k.current.status_color === 'RED') ? '#dc2626' : warningRedKpis.length > 0 ? '#f68400' : '#16a34a'}">
      <h4>
        <span style="display:inline-flex;align-items:center;gap:6px">
          ${phIcon('shield-warning')} Daftar KPI Warning &amp; Merah Divisi ${escapeHtml(dept.code)} (Periode ${MONTH_NAMES[state.month - 1]} ${state.year})
        </span>
        <span class="status-pill ${warningRedKpis.length > 0 ? 'status-RED' : 'status-GREEN'}">
          ${warningRedKpis.length} Indikator Warning / Merah
        </span>
      </h4>

      ${
        warningRedKpis.length === 0
          ? `<div style="padding:14px 16px;background:var(--success-bg);color:var(--success-text);border-radius:var(--radius-ui);font-weight:700;display:flex;align-items:center;gap:8px">
              ${phIcon('check-circle')} Seluruh KPI Divisi ${escapeHtml(dept.code)} berada dalam kondisi On Track pada periode ini.
            </div>`
          : `<div style="display:flex;flex-direction:column;gap:12px">
              ${warningRedKpis
                .map((k) => {
                  const activeSt = isYtd ? k.ytd.ytdStatusColor : k.current.status_color;
                  const isRed = activeSt === 'RED' || k.current.status_color === 'RED';
                  return `
                    <div class="escalation-item" style="border-color:${isRed ? '#fca5a5' : '#fde68a'};background:${isRed ? '' : 'var(--warning-bg)'}">
                      <div class="kpi-left-accent-bar" style="background:${isRed ? '#DC2626' : '#F68400'}"></div>
                      <div class="esc-header">
                        <div>
                          <span style="font-size:12px;font-weight:700;color:var(--text-caption)">
                            ${escapeHtml(k.code)} • Bobot ${k.weight}% • Target: ${k.current.target_value} ${escapeHtml(k.unit)} | Actual: ${k.current.actual_value ?? '-'} ${escapeHtml(k.unit)}
                          </span>
                          <h4 style="font-size:15px;font-weight:700;color:var(--text-h1);margin:2px 0">${escapeHtml(k.title)}</h4>
                          ${renderHexBadgesHtml(k.attributes)}
                        </div>
                        <div style="text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:8px">
                          <span class="status-pill status-${isRed ? 'RED' : 'YELLOW'}">
                            ${isRed ? phIcon('warning-octagon', 'ph-icon-sm') : phIcon('warning', 'ph-icon-sm')} ${isRed ? 'Critical' : 'Warning'} • Bulan: ${k.current.achievement_pct ?? 0}% | YTD: ${k.ytd.ytdAchievementPct ?? 0}%
                          </span>
                          <button type="button" class="btn-detail-trigger" data-detail-kpi="${k.id}">
                            ${phIcon('magnifying-glass')} Rincian KPI 12 Bulan
                          </button>
                        </div>
                      </div>
                      <div class="esc-boxes">
                        <div class="esc-box">
                          <strong>${phIcon('warning-circle', 'ph-icon-sm')} Problem Identification (Akar Masalah)</strong>
                          ${renderProblemIdentificationHtml(
                            k.current.problem_identification,
                            k.current.mitigationTagObjects,
                            isRed ? 'Belum dilengkapi (Wajib diisi)' : 'Tidak ada kendala kritis tercatat'
                          )}
                        </div>
                        <div class="esc-box">
                          <strong>${phIcon('check-circle', 'ph-icon-sm')} Corrective Action (Tindakan Perbaikan)</strong>
                          <div class="prob-input-text">${escapeHtml(k.current.corrective_action || (isRed ? 'Belum dilengkapi' : 'Pemantauan berkala oleh kepala divisi'))}</div>
                        </div>
                        <div class="esc-box support-box">
                          <strong>${phIcon('lifebuoy', 'ph-icon-sm')} Need Support (BOD / Divisi / PIC)</strong>
                          <div class="prob-input-text">${escapeHtml(k.current.need_support || (isRed ? 'Belum dilengkapi' : 'Tidak memerlukan eskalasi direksi'))}</div>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>

    <!-- 3B. HEATMAP SKOR PER KPI DIVISI (12 BULAN) -->
    <div class="detail-section-card">
      <h4>
        <span style="display:inline-flex;align-items:center;gap:6px">
          ${phIcon('squares-four')} Heatmap Skor KPI Bulanan Divisi ${escapeHtml(dept.code)} (Jan–Des ${state.year})
        </span>
        <span class="print-hide-hint" style="font-size:12px;color:var(--text-caption)">Klik baris KPI untuk membuka detail individu</span>
      </h4>
      ${renderDeptKpiHeatmapHtml(dept, deptKpis)}
    </div>

    <!-- 4. SCORECARD LENGKAP SELURUH KPI DIVISI -->
    <div class="detail-section-card scorecard-section-card">
      <h4>
        <span style="display:inline-flex;align-items:center;gap:6px">
          ${phIcon('table')} Tabel Scorecard Lengkap Seluruh Indikator KPI Divisi ${escapeHtml(dept.code)} (${deptKpis.length} KPI)
        </span>
        <span class="print-hide-hint" style="display:inline-flex;align-items:center;gap:10px;font-size:12px;color:var(--text-caption)">
          <button type="button" class="btn-secondary" id="btnToggleDeptTags" style="min-height:30px;padding:4px 10px;font-size:11.5px;">
            ${state.showDeptModalTags === false ? 'Tampilkan Tagging' : 'Sembunyikan Tagging'}
          </button>
          <span>Klik baris KPI untuk membuka detail individu</span>
        </span>
      </h4>
      <div class="dept-scorecard-list">
        ${deptKpis
          .map((k) => {
            const st = isYtd ? k.ytd.ytdStatusColor : k.current.status_color;
            return `
              <div class="dept-scorecard-item kpi-clickable-row" data-detail-kpi="${k.id}" style="border-left:5px solid ${k.primaryAccent.hex}">
                <div class="dept-scorecard-head">
                  <div class="dept-scorecard-title-row">
                    <strong>${escapeHtml(k.code)}</strong>
                    <span>&mdash; ${escapeHtml(k.title)}</span>
                  </div>
                  <div class="dept-modal-attr-tags" style="display:${state.showDeptModalTags === false ? 'none' : 'flex'};flex-wrap:wrap;align-items:center;gap:6px;">
                    ${renderKpiScopeBadgeHtml(k)}
                    ${renderHexBadgesHtml(k.attributes)}
                  </div>
                </div>
                <div class="dept-scorecard-metrics">
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Bobot</span>
                    <span class="m-val">${k.weight}%</span>
                  </div>
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Target</span>
                    <span class="m-val">${k.current.target_value} ${escapeHtml(k.unit)}</span>
                  </div>
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Actual</span>
                    <span class="m-val">${k.current.actual_value ?? '-'} ${escapeHtml(k.unit)}</span>
                  </div>
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Capaian (${SHORT_MONTHS[state.month - 1]})</span>
                    <span class="m-val">${k.current.achievement_pct !== null ? `${k.current.achievement_pct}%` : '-'}</span>
                  </div>
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Skor Bobot</span>
                    <span class="m-val">${k.current.weighted_score ?? '-'}</span>
                  </div>
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Capaian YTD</span>
                    <span class="m-val">${k.ytd.ytdAchievementPct !== null ? `${k.ytd.ytdAchievementPct}%` : '-'} (${k.ytd.ytdWeightedScore ?? '-'})</span>
                  </div>
                  <div class="dept-scorecard-metric">
                    <span class="m-lbl">Tren 6 Bln</span>
                    <span class="m-val">${renderSparklineSvg(k.sparkline)}</span>
                  </div>
                  <div class="dept-scorecard-metric" style="align-items:flex-end;">
                    <span class="m-lbl">Status</span>
                    <span class="status-pill status-${st}" style="min-height:26px;padding:2px 10px;font-size:11px">${formatStatusLabel(st)}</span>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  // Bind interactive month bar clicks inside the division modal
  function bindDeptMonthBarListeners() {
    bodyEl.querySelectorAll('[data-select-dept-month]').forEach((barEl) => {
      barEl.addEventListener('click', () => {
        const nextMonth = Number(barEl.dataset.selectDeptMonth);
        activeDeptModalSelectedMonth = nextMonth;
        const chartWrap = document.getElementById('deptInteractiveChartWrap');
        const drillWrap = document.getElementById('deptMonthDrilldownContainer');
        if (chartWrap) {
          chartWrap.innerHTML = renderDept12MonthBarChartSvg(dept, deptKpis, nextMonth);
        }
        if (drillWrap) {
          drillWrap.innerHTML = renderDeptMonthDrilldownHtml(dept, deptKpis, nextMonth);
          bindDetailTriggerButtons(drillWrap);
        }
        bindDeptMonthBarListeners();
  const btnToggleDeptTags = document.getElementById('btnToggleDeptTags');
  if (btnToggleDeptTags) {
    btnToggleDeptTags.addEventListener('click', () => {
      state.showDeptModalTags = state.showDeptModalTags === false;
      const show = state.showDeptModalTags !== false;
      bodyEl.querySelectorAll('.dept-modal-attr-tags').forEach((el) => {
        el.style.display = show ? 'flex' : 'none';
      });
      btnToggleDeptTags.textContent = show ? 'Sembunyikan Tagging' : 'Tampilkan Tagging';
    });
  }
      });
    });
  }

  bindDeptMonthBarListeners();
  const btnToggleDeptTags = document.getElementById('btnToggleDeptTags');
  if (btnToggleDeptTags) {
    btnToggleDeptTags.addEventListener('click', () => {
      state.showDeptModalTags = state.showDeptModalTags === false;
      const show = state.showDeptModalTags !== false;
      bodyEl.querySelectorAll('.dept-modal-attr-tags').forEach((el) => {
        el.style.display = show ? 'flex' : 'none';
      });
      btnToggleDeptTags.textContent = show ? 'Sembunyikan Tagging' : 'Tampilkan Tagging';
    });
  }
  bindDetailTriggerButtons(bodyEl);

  openModalById(overlay);
}

function render12MonthChartSvg(kpi) {
  const history = kpi.monthlyHistory || [];
  const width = 780;
  const height = 185;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 30;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const maxScale = 120;

  const yForPct = (pct) =>
    Math.round(padTop + chartH - (Math.min(maxScale, Math.max(0, pct)) / maxScale) * chartH);

  const redY = yForPct(kpi.red_threshold || 85);
  const targetY = yForPct(kpi.yellow_threshold || 100);

  const barsHtml = SHORT_MONTHS.map((mLabel, idx) => {
    const m = idx + 1;
    const rec = history.find((h) => h.month === m);
    const pct = rec && rec.achievement_pct !== null ? Number(rec.achievement_pct) : null;
    const colW = chartW / 12;
    const xCenter = Math.round(padLeft + idx * colW + colW / 2);
    const barW = 28;
    const isSelectedMonth = m === state.month;

    if (pct === null) {
      return `
        <g>
          <rect x="${xCenter - barW / 2}" y="${padTop}" width="${barW}" height="${chartH}" fill="var(--bg-subtle)" rx="4"/>
          <text x="${xCenter}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${isSelectedMonth ? '900' : '600'}" fill="var(--text-caption)">${mLabel}</text>
        </g>
      `;
    }

    const barTop = yForPct(pct);
    const barH = Math.max(4, padTop + chartH - barTop);
    const fill =
      rec.status_color === 'RED'
        ? '#ef4444'
        : rec.status_color === 'YELLOW'
        ? '#f59e0b'
        : '#10b981';

    return `
      <g>
        ${isSelectedMonth ? `<rect x="${xCenter - barW / 2 - 5}" y="${padTop - 6}" width="${barW + 10}" height="${chartH + 10}" fill="rgba(56,189,248,0.14)" rx="6"/>` : ''}
        <rect class="chart-bar-anim" x="${xCenter - barW / 2}" y="${barTop}" width="${barW}" height="${barH}" fill="${fill}" rx="5"/>
        <text x="${xCenter}" y="${barTop - 6}" text-anchor="middle" font-size="10" font-weight="800" fill="var(--text-h1)">${pct}%</text>
        <text x="${xCenter}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${isSelectedMonth ? '900' : '600'}" fill="${isSelectedMonth ? 'var(--primary)' : 'var(--text-body)'}">${mLabel}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="display:block">
      <!-- Target 100% Dashed Line -->
      <line x1="${padLeft}" y1="${targetY}" x2="${width - padRight}" y2="${targetY}" stroke="#10b981" stroke-dasharray="4,4" stroke-width="1.5"/>
      <text x="${padLeft - 6}" y="${targetY + 4}" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--success-text)">${kpi.yellow_threshold}%</text>

      <!-- Red Threshold Dashed Line -->
      <line x1="${padLeft}" y1="${redY}" x2="${width - padRight}" y2="${redY}" stroke="#ef4444" stroke-dasharray="4,4" stroke-width="1.5"/>
      <text x="${padLeft - 6}" y="${redY + 4}" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--danger-text)">${kpi.red_threshold}%</text>

      <!-- Baseline 0% -->
      <line x1="${padLeft}" y1="${padTop + chartH}" x2="${width - padRight}" y2="${padTop + chartH}" stroke="var(--border-color)" stroke-width="1"/>
      ${barsHtml}
    </svg>
  `;
}

function openKpiDetailModal(kpiId) {
  const kpi = state.dashboard?.kpis?.find((item) => item.id === kpiId);
  if (!kpi) return;

  const overlay = document.getElementById('kpiDetailModalOverlay');
  const headerBar = document.getElementById('kpiModalHeaderBar');
  headerBar.style.borderTopColor = kpi.primaryAccent.hex;

  document.getElementById('modalKpiEyebrow').textContent =
    `${kpi.department_code} — ${kpi.department_name} • Kode Indikator: ${kpi.code}`;
  document.getElementById('modalKpiTitle').textContent = kpi.title;
  document.getElementById('modalKpiLeader').textContent =
    `Penanggung Jawab (PIC): ${kpi.leader_name} | Periode Evaluasi: ${MONTH_NAMES[state.month - 1]} ${state.year}`;

  const activeStatus =
    state.mode === 'YTD' ? kpi.ytd.ytdStatusColor : kpi.current.status_color;
  const statusPill = document.getElementById('modalKpiStatusPill');
  statusPill.className = `status-pill status-${activeStatus}`;
  statusPill.textContent = `${formatStatusLabel(activeStatus)} (${state.mode})`;

  // Jump to Input button handler (hidden for EXECUTIVE & cross-department DIV_LEADER)
  const jumpBtn = document.getElementById('btnModalJumpInput');
  const isReadOnlyKpi =
    state.role === 'EXECUTIVE' ||
    (state.role === 'DIV_LEADER' && state.departmentId && state.departmentId !== kpi.department_id);
  if (jumpBtn) {
    jumpBtn.style.display = isReadOnlyKpi ? 'none' : '';
    jumpBtn.onclick = () => {
      if (isReadOnlyKpi) return;
      closeKpiDetailModal();
      // Switch to input tab and focus this KPI's actual input
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      document.querySelector('.nav-btn[data-tab="input"]').classList.add('active');
      document.getElementById('tab-input').classList.add('active');
      state.activeTab = 'input';
      state.inputDeptFilter = kpi.department_id;
      document.getElementById('inputDeptSelect').value = kpi.department_id;
      renderSpreadsheetInputView();
      setTimeout(() => {
        const card = document.getElementById(`row-card-${kpi.id}`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const inputEl = card.querySelector('.actual-input');
          if (inputEl && !inputEl.disabled) inputEl.focus();
        }
      }, 100);
    };
  }

  const momText =
    kpi.momDeltaPct === null
      ? 'Belum ada pembanding bulan lalu'
      : kpi.momDeltaPct > 0
      ? `▲ Naik +${kpi.momDeltaPct}% vs Bulan Lalu`
      : kpi.momDeltaPct < 0
      ? `▼ Turun ${kpi.momDeltaPct}% vs Bulan Lalu`
      : 'Stabil (0.0% vs Bulan Lalu)';

  const bodyEl = document.getElementById('kpiModalBodyContent');
  bodyEl.innerHTML = `
    <!-- 1. 4 CORE METRIC SUMMARY BOXES -->
    <div class="detail-metrics-grid">
      <div class="detail-stat-box" style="border-top:3px solid ${kpi.primaryAccent.hex}">
        <div class="ds-label">Performa Bulan ${SHORT_MONTHS[state.month - 1]} ${state.year}</div>
        <div class="ds-val">${kpi.current.achievement_pct !== null ? `${kpi.current.achievement_pct}%` : 'Belum Input'}</div>
        <div class="ds-sub">
          Actual: <strong>${kpi.current.actual_value ?? '-'}</strong> / Target: <strong>${kpi.current.target_value}</strong> ${escapeHtml(kpi.unit)}
        </div>
      </div>

      <div class="detail-stat-box" style="border-top:3px solid #2563eb">
        <div class="ds-label">Skor Terbobot Bulan Ini</div>
        <div class="ds-val">${kpi.current.weighted_score ?? '-'} <span style="font-size:13px;color:var(--text-caption)">/ ${kpi.weight}</span></div>
        <div class="ds-sub">Bobot Indikator: <strong>${kpi.weight}%</strong> dari Divisi ${escapeHtml(kpi.department_code)}</div>
      </div>

      <div class="detail-stat-box" style="border-top:3px solid #0d9488">
        <div class="ds-label">Akumulasi Year-to-Date (YTD)</div>
        <div class="ds-val">${kpi.ytd.ytdAchievementPct !== null ? `${kpi.ytd.ytdAchievementPct}%` : '-'}</div>
        <div class="ds-sub">
          ${kpi.ytd_method}: <strong>${kpi.ytd.ytdActualNominal ?? '-'}</strong> / <strong>${kpi.ytd.ytdTargetNominal}</strong> ${escapeHtml(kpi.unit)} (Skor YTD: ${kpi.ytd.ytdWeightedScore ?? '-'})
        </div>
      </div>

      <div class="detail-stat-box" style="border-top:3px solid #7c3aed">
        <div class="ds-label">Dinamika Tren Bulanan (MoM)</div>
        <div class="ds-val" style="font-size:15px;margin-top:7px">${momText}</div>
        <div class="ds-sub">Status Saat Ini: <strong>${kpi.current.status_color}</strong> ${kpi.current.is_draft ? '(Masih Draft)' : '(Final)'}</div>
      </div>
    </div>

    <!-- 2. 12-MONTH PERFORMANCE TREND VISUALIZATION & LOG TABLE -->
    <div class="detail-section-card">
      <h4>
        <span style="display:inline-flex;align-items:center;gap:6px">${phIcon('chart-line-up')} Grafik Tren Performa 12 Bulan (Januari &ndash; Desember ${state.year})</span>
        <span style="font-size:11px;font-weight:600;color:var(--text-caption)">Garis Hijau = Target (${kpi.yellow_threshold}%) | Garis Merah = Batas Mitigasi (${kpi.red_threshold}%)</span>
      </h4>
      ${render12MonthChartSvg(kpi)}

      <div class="table-responsive" style="margin-top:12px">
        <table class="data-table">
          <thead>
            <tr>
              <th>Parameter</th>
              ${SHORT_MONTHS.map(
                (m, i) =>
                  `<th style="text-align:center;${i + 1 === state.month ? 'background:rgba(0,123,200,0.22);color:var(--text-h1)' : ''}">${m}</th>`
              ).join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Target (${escapeHtml(kpi.unit)})</strong></td>
              ${kpi.monthlyHistory
                .map((h) => `<td style="text-align:center">${h.target_value}</td>`)
                .join('')}
            </tr>
            <tr>
              <td><strong>Actual (${escapeHtml(kpi.unit)})</strong></td>
              ${kpi.monthlyHistory
                .map(
                  (h) =>
                    `<td style="text-align:center;font-weight:800">${
                      h.actual_value !== null && h.actual_value !== undefined ? h.actual_value : '-'
                    }</td>`
                )
                .join('')}
            </tr>
            <tr>
              <td><strong>Capaian (%)</strong></td>
              ${kpi.monthlyHistory
                .map(
                  (h) => `
                  <td style="text-align:center">
                    <span class="heat-cell heat-${h.status_color}" style="min-width:62px;min-height:32px;padding:4px 10px">
                      ${h.achievement_pct !== null ? `${h.achievement_pct}%` : '-'}
                    </span>
                  </td>`
                )
                .join('')}
            </tr>
            <tr>
              <td><strong>Skor Terbobot</strong></td>
              ${kpi.monthlyHistory
                .map(
                  (h) =>
                    `<td style="text-align:center;font-size:11.5px;color:var(--text-body)">${
                      h.weighted_score !== null ? h.weighted_score : '-'
                    }</td>`
                )
                .join('')}
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 2B. EVIDENCE DRILL-DOWN (KPI TERINTEGRASI PRESTON / DERBY) -->
    ${(() => {
      if (!hasPhaseAccess(4)) return '';
      const ev = kpi.current.bridge_evidence || {};
      const src = String(kpi.current.bridge_source || ev.source || '').toUpperCase();
      const items = Array.isArray(ev.items) ? ev.items : [];
      const isIntegratedDept = ['HCGA', 'DS', 'ITDT'].includes(String(kpi.department_code || '').toUpperCase());
      if (!src && items.length === 0 && !isIntegratedDept) return '';
      const displaySrc = src || (kpi.department_code === 'HCGA' ? 'PRESTON' : 'DERBY');
      const accentHex = displaySrc === 'PRESTON' ? '#0A7B83' : '#D9810D';
      const targetPath = ev.targetPath || '';
      return `
        <div class="detail-section-card evidence-drilldown-card" style="border-left-color:${accentHex};margin-bottom:14px;">
          <h4 style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span style="display:inline-flex;align-items:center;gap:6px">
              ${phIcon('database')} Evidence Drill-Down &mdash; Sumber Metrik ${escapeHtml(displaySrc)}
            </span>
            <button type="button" class="btn-secondary btn-bridge-sso-jump"
              data-target-app="${escapeHtml(displaySrc)}"
              data-target-path="${escapeHtml(targetPath)}"
              style="min-height:32px;padding:4px 12px;font-size:12px;border-color:${accentHex};color:${accentHex};">
              Buka Catatan Pemicu di ${escapeHtml(displaySrc)} &#8599;
            </button>
          </h4>
          ${
            ev.anomalySummary
              ? `<div style="margin-top:8px;padding:8px 12px;border-radius:10px;background:rgba(220,38,38,0.08);color:var(--danger-text);font-size:12.5px;font-weight:600;">
                  Anomali Lintas Aplikasi: ${escapeHtml(ev.anomalySummary)}
                </div>`
              : ''
          }
          ${
            items.length > 0
              ? `<ul class="evidence-items-list">
                  ${items
                    .map(
                      (it) =>
                        `<li><strong>${escapeHtml(it.label || '')}</strong>${it.detail ? ` &mdash; ${escapeHtml(it.detail)}` : ''}</li>`
                    )
                    .join('')}
                </ul>`
              : `<p style="margin:8px 0 0;font-size:12.5px;color:var(--text-caption);">
                  Indikator ini terhubung dengan suplai snapshot otomatis dari <strong>${escapeHtml(displaySrc)}</strong>. Klik tombol di kanan atas untuk meninjau catatan sumber via SSO.
                </p>`
          }
        </div>
      `;
    })()}

    <!-- 3. MITIGATION & ESCALATION DEEP-DIVE -->
    <div class="detail-section-card" style="border-left:5px solid ${
      kpi.current.status_color === 'RED' ? '#ef4444' : '#10b981'
    }">
      <h4>
        <span style="display:inline-flex;align-items:center;gap:6px">${phIcon(kpi.current.status_color === 'RED' ? 'shield-warning' : 'shield-check')} Dokumen Mitigasi Risiko &amp; Eskalasi Manajemen (Periode ${MONTH_NAMES[state.month - 1]} ${state.year})</span>
        <span class="status-pill status-${kpi.current.status_color}">
          ${kpi.current.status_color === 'RED' ? 'WAJIB MITIGASI AKTIF' : kpi.current.status_color === 'UNREPORTED' ? 'BELUM TERISI' : 'OPSIONAL / AMAN'}
        </span>
      </h4>

      <div class="esc-boxes">
        <div class="esc-box">
          <strong>${phIcon('warning-circle', 'ph-icon-sm')} 1. Problem Identification (Deteksi Akar Masalah)</strong>
          ${renderProblemIdentificationHtml(
            kpi.current.problem_identification,
            kpi.current.mitigationTagObjects,
            'Tidak ada catatan akar masalah pada periode ini (Performa di atas ambang batas merah).'
          )}
        </div>
        <div class="esc-box">
          <strong>${phIcon('check-circle', 'ph-icon-sm')} 2. Corrective Action (Tindakan Perbaikan Konkret)</strong>
          ${escapeHtml(
            kpi.current.corrective_action || 'Tidak ada tindakan korektif khusus yang tercatat.'
          )}
        </div>
        <div class="esc-box support-box">
          <strong>${phIcon('lifebuoy', 'ph-icon-sm')} 3. Need Support (BOD / Departemen / Divisi / PIC Langsung)</strong>
          ${escapeHtml(
            kpi.current.need_support || 'Tidak memerlukan eskalasi dukungan khusus dari Direksi.'
          )}
        </div>
      </div>
    </div>

    <!-- 4. TECHNICAL FORMULA PARAMETERS & MULTI-ATTRIBUTE HEX DETAILS (NON-ESSENTIAL ON MAIN TABLE) -->
    <div class="detail-section-card">
      <h4 style="display:flex;align-items:center;gap:6px">${phIcon('sliders-horizontal')} Parameter Kalkulasi &amp; Spesifikasi Label Atribut</h4>
      <div class="tech-specs-grid">
        <div class="tech-spec-item">
          <span>Kode Indikator</span>
          <strong>${escapeHtml(kpi.code)}</strong>
        </div>
        <div class="tech-spec-item">
          <span>Polaritas Formula</span>
          <strong>${kpi.polarity === 'MINIMIZE' ? `${phIcon('trend-down', 'ph-icon-sm')} Minimize (Semakin Rendah Semakin Baik)` : `${phIcon('trend-up', 'ph-icon-sm')} Maximize (Semakin Tinggi Semakin Baik)`}</strong>
        </div>
        <div class="tech-spec-item">
          <span>Metode Agregasi YTD</span>
          <strong>${kpi.ytd_method} (${kpi.ytd_method === 'SUM' ? 'Akumulasi Total' : kpi.ytd_method === 'AVG' ? 'Rata-Rata Bulanan' : 'Nilai Posisi Akhir'})</strong>
        </div>
        <div class="tech-spec-item">
          <span>Ambang Batas Warna</span>
          <strong>Merah &lt; ${kpi.red_threshold}% | Hijau &ge; ${kpi.yellow_threshold}%</strong>
        </div>
        <div class="tech-spec-item">
          <span>Plafon Skor Maksimum (Cap)</span>
          <strong>Maks. ${kpi.cap_score}%</strong>
        </div>
        <div class="tech-spec-item">
          <span>Status Kunci &amp; Audit</span>
          <strong>${kpi.current.is_locked ? `${phIcon('lock-key', 'ph-icon-sm')} Terkunci CPMD` : `${phIcon('lock-key-open', 'ph-icon-sm')} Terbuka`} • Oleh: ${escapeHtml(kpi.current.updated_by || 'System')}</strong>
        </div>
      </div>

      <div style="margin-top:14px">
        <span class="micro-label">RINCIAN MULTI-ATRIBUT &amp; LABEL WARNA KPI</span>
        <div class="attr-detail-list">
          ${kpi.attributes
            .map(
              (attr) => `
            <div class="attr-detail-item" style="border-left:5px solid ${attr.hex_color}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <strong style="font-size:12.5px;color:var(--text-h1)">${escapeHtml(attr.name)}</strong>
              </div>
              <div style="font-size:10px;font-weight:800;color:var(--text-caption);margin-bottom:4px">${escapeHtml(attr.attribute_group)}</div>
              <p style="font-size:11.5px;color:var(--text-body)">${escapeHtml(attr.description || '-')}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  bodyEl.querySelectorAll('.btn-bridge-sso-jump').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetApp = btn.dataset.targetApp;
      const targetPath = btn.dataset.targetPath || '';
      try {
        btn.disabled = true;
        await launchFleetSsoHandoff(targetApp, targetPath);
      } catch (err) {
        showToast(err.message || `Gagal membuka catatan sumber di ${targetApp}.`, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  });

  openModalById(overlay);
}

function renderBodContinuityPanel(d) {
  const panel = document.getElementById('bodContinuityPanel');
  const container = document.getElementById('bodContinuityContainer');
  const badge = document.getElementById('bodContinuityCountBadge');
  if (!panel || !container) return;

  const isAllowed =
    hasPhaseAccess(4) && (state.role === 'EXECUTIVE' || state.role === 'CPMD_ADMIN');
  panel.style.display = isAllowed ? '' : 'none';
  if (!isAllowed) return;

  const alerts = Array.isArray(d?.continuityAlerts) ? d.continuityAlerts : [];
  if (badge) {
    badge.textContent = `${alerts.length} Risiko Kritis`;
    badge.className = alerts.length > 0 ? 'badge-danger' : 'status-pill status-GREEN';
  }

  if (alerts.length === 0) {
    container.innerHTML = `<div style="padding:14px;background:var(--success-bg);color:var(--success-text);border-radius:14px;font-weight:700;">
      ${phIcon('check-circle', 'ph-icon-sm')} Tidak ada pemagang proyek strategis dengan sisa kontrak &le; 30 hari yang serah terimanya belum VERIFIED &amp; LOCKED.
    </div>`;
    return;
  }

  container.innerHTML = `
    <div class="continuity-grid">
      ${alerts
        .map(
          (c) => `
        <div class="continuity-card">
          <div class="continuity-card-top">
            <div>
              <strong style="font-size:14px;color:var(--text-h1);">${escapeHtml(c.person_name)}</strong>
              <div style="font-size:12px;color:var(--text-caption);margin-top:2px;">
                Proyek: <strong>${escapeHtml(c.project_name)}</strong> &bull; Divisi ${escapeHtml(c.department_code)}
              </div>
            </div>
            <span class="status-pill status-RED">Sisa ${Number(c.contract_days_left)} Hari</span>
          </div>
          <div style="font-size:12.5px;color:var(--text-body);line-height:1.45;">
            ${escapeHtml(c.risk_summary)}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <code style="font-size:11px;font-weight:700;">DERBY: ${escapeHtml(c.handover_code || '-')} (${escapeHtml(c.handover_status)})</code>
            <div class="continuity-card-actions">
              <button type="button" class="btn-secondary btn-continuity-sso"
                data-target-app="PRESTON"
                data-target-path="/interns"
                style="min-height:30px;padding:4px 10px;font-size:11.5px;border-color:#0A7B83;color:#0A7B83;">
                Kontrak PRESTON &#8599;
              </button>
              <button type="button" class="btn-secondary btn-continuity-sso"
                data-target-app="DERBY"
                data-target-path="${escapeHtml(c.target_path || '')}"
                style="min-height:30px;padding:4px 10px;font-size:11.5px;border-color:#D9810D;color:#D9810D;">
                Handover DERBY &#8599;
              </button>
            </div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;

  container.querySelectorAll('.btn-continuity-sso').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetApp = btn.dataset.targetApp;
      const targetPath = btn.dataset.targetPath || '';
      try {
        btn.disabled = true;
        await launchFleetSsoHandoff(targetApp, targetPath);
      } catch (err) {
        showToast(err.message || `Gagal membuka ${targetApp}.`, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  });
}

function renderPrintFleetAnnex() {
  const sec = document.getElementById('printFleetAnnexSection');
  const d = state.dashboard;
  if (!sec || !d) return;

  const summary = d.fleetExecutiveSummary || {};
  const preston = summary.preston || {};
  const derby = summary.derby || {};
  const alerts = Array.isArray(d.continuityAlerts) ? d.continuityAlerts : [];
  const monthName = MONTH_NAMES[state.month - 1] || '';

  sec.innerHTML = `
    <div style="border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:flex-end;">
      <div>
        <div style="font-size:11px;font-weight:700;color:#0084D1;text-transform:uppercase;letter-spacing:0.06em;">
          Lampiran Eksekutif Terpadu &bull; GSI Fleet Bridge
        </div>
        <h3 style="margin:2px 0 0;font-size:18px;color:#0f172a;">
          Ringkasan Efektivitas Rekrutmen/Magang (PRESTON) &amp; Transfer Pengetahuan (DERBY)
        </h3>
      </div>
      <div style="font-size:12px;color:#475569;font-weight:600;">
        Periode: ${escapeHtml(monthName)} ${state.year}
      </div>
    </div>

    <div class="print-fleet-annex-grid">
      <div class="print-annex-box" style="border-left:5px solid #0A7B83 !important;">
        <div style="font-size:11px;font-weight:700;color:#0A7B83;text-transform:uppercase;">PRESTON &bull; Rekrutmen &amp; Magang (HCGA)</div>
        <div style="font-size:22px;font-weight:800;color:#0f172a;margin:4px 0;">
          ${preston.scorePct !== null && preston.scorePct !== undefined ? `${preston.scorePct}%` : '-'}
          <span style="font-size:12px;font-weight:600;color:#64748b;">(YTD: ${preston.ytdPct ?? '-'}%)</span>
        </div>
        <div style="font-size:12px;color:#334155;">${escapeHtml(preston.slaSummary || '-')}</div>
        <div style="font-size:12px;color:#b91c1c;font-weight:700;margin-top:6px;">
          Pemagang Kontrak &le; 30 Hari Perlu Perhatian: ${Number(preston.expiringInternsCount || 0)} orang
        </div>
      </div>

      <div class="print-annex-box" style="border-left:5px solid #D9810D !important;">
        <div style="font-size:11px;font-weight:700;color:#D9810D;text-transform:uppercase;">DERBY &bull; Kesehatan Transfer Pengetahuan (${escapeHtml(derby.departmentCode || 'ITDT')})</div>
        <div style="font-size:22px;font-weight:800;color:#0f172a;margin:4px 0;">
          ${derby.scorePct !== null && derby.scorePct !== undefined ? `${derby.scorePct}%` : '-'}
          <span style="font-size:12px;font-weight:600;color:#64748b;">(YTD: ${derby.ytdPct ?? '-'}%)</span>
        </div>
        <div style="font-size:12px;color:#334155;">${escapeHtml(derby.transferSummary || '-')}</div>
        <div style="font-size:12px;color:#b91c1c;font-weight:700;margin-top:6px;">
          Paket Serah Terima Belum VERIFIED &amp; LOCKED: ${Number(derby.unverifiedHandoversCount || 0)} paket
        </div>
      </div>
    </div>

    <div class="print-annex-box">
      <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:8px;">
        Daftar Sinyal Risiko Talent &amp; Knowledge Continuity (Kontrak &le; 30 Hari &amp; Belum VERIFIED &amp; LOCKED)
      </div>
      ${
        alerts.length === 0
          ? '<div style="font-size:12px;color:#047857;font-weight:600;">Seluruh paket serah terima proyek strategis telah berstatus VERIFIED &amp; LOCKED.</div>'
          : `<table class="data-table" style="width:100%;font-size:11.5px;">
              <thead>
                <tr>
                  <th>Personil / Pemagang</th>
                  <th>Proyek Strategis</th>
                  <th>Divisi</th>
                  <th>Sisa Kontrak</th>
                  <th>Status DERBY</th>
                  <th>Ringkasan Risiko</th>
                </tr>
              </thead>
              <tbody>
                ${alerts
                  .map(
                    (a) => `
                  <tr>
                    <td><strong>${escapeHtml(a.person_name)}</strong></td>
                    <td>${escapeHtml(a.project_name)}</td>
                    <td>${escapeHtml(a.department_code)}</td>
                    <td style="color:#b91c1c;font-weight:700;">${Number(a.contract_days_left)} hari</td>
                    <td><code>${escapeHtml(a.handover_status)}</code></td>
                    <td>${escapeHtml(a.risk_summary)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>`
      }
    </div>
  `;
}

let modalStackTopZ = 200;

function openModalById(overlayId) {
  const overlay = typeof overlayId === 'string' ? document.getElementById(overlayId) : overlayId;
  if (overlay) {
    modalStackTopZ += 2;
    overlay.style.zIndex = String(modalStackTopZ);
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }
}

let lastFocusedBeforeModal = null;

function openModalWithFocusTrap(overlay) {
  if (!overlay) return;
  if (!document.querySelector('.kpi-modal-overlay.open')) {
    lastFocusedBeforeModal = document.activeElement;
  }
  closeAllModals({ keepFocusHistory: true });
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  const firstFocusable = overlay.querySelector(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (firstFocusable) {
    requestAnimationFrame(() => firstFocusable.focus());
  }
}

function closeModalById(overlayId, opts = {}) {
  const overlay = typeof overlayId === 'string' ? document.getElementById(overlayId) : overlayId;
  if (overlay) {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.zIndex = '';
  }
  if (!opts.keepFocusHistory && !document.querySelector('.kpi-modal-overlay.open') && lastFocusedBeforeModal) {
    const el = lastFocusedBeforeModal;
    lastFocusedBeforeModal = null;
    if (typeof el.focus === 'function' && document.contains(el)) {
      el.focus();
    }
  }
}

function closeAllModals(opts = {}) {
  document.querySelectorAll('.kpi-modal-overlay.open').forEach((overlay) => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.zIndex = '';
  });
  if (!opts.keepFocusHistory && lastFocusedBeforeModal) {
    const el = lastFocusedBeforeModal;
    lastFocusedBeforeModal = null;
    if (typeof el.focus === 'function' && document.contains(el)) {
      el.focus();
    }
  }
}

function closeKpiDetailModal() {
  closeModalById('kpiDetailModalOverlay');
}

function populateDeptFormForEdit(deptId) {
  const dept = state.dashboard?.departments?.find((item) => item.id === deptId);
  if (!dept) return;
  document.getElementById('deptFormHeading').innerHTML = `${phIcon('pencil-simple')} Ubah Departemen: ${escapeHtml(dept.code)}`;
  document.getElementById('deptFormId').value = dept.id;
  document.getElementById('deptFormCode').value = dept.code;
  document.getElementById('deptFormName').value = dept.name;
  document.getElementById('deptFormLeader').value = dept.leader_name;
  document.getElementById('deptFormDesc').value = dept.description || '';
  openModalById('deptCrudModalOverlay');
  document.getElementById('deptFormName').focus();
}

async function handleDeleteDept(deptId) {
  if (state.role !== 'CPMD_ADMIN') {
    showToast('Hanya role CPMD Admin yang dapat menghapus departemen.', true);
    return;
  }
  const res = await fetch(`/api/departments/${deptId}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || 'Gagal menghapus departemen', true);
    return;
  }
  showToast(data.message);
  resetDeptCrudForm();
  await refreshDashboardData();
}

function resetDeptCrudForm() {
  document.getElementById('deptFormHeading').innerHTML =
    `${phIcon('buildings')} Manajemen Master Departemen (CPMD)`;
  document.getElementById('deptFormId').value = '';
  document.getElementById('deptFormCode').value = '';
  document.getElementById('deptFormName').value = '';
  document.getElementById('deptFormLeader').value = '';
  document.getElementById('deptFormDesc').value = '';
}

function resetKpiCrudForm() {
  document.getElementById('kpiFormTitle').innerHTML = `${phIcon('plus')} Tambah / Konfigurasi Kamus KPI`;
  document.getElementById('kpiFormId').value = '';
  document.getElementById('kpiFormCode').value = '';
  document.getElementById('kpiFormTitleInput').value = '';
  document.getElementById('kpiFormUnit').value = '%';
  document.getElementById('kpiFormWeight').value = '20';
  document.getElementById('kpiFormTarget').value = '95';
  renderKpiFormAttributePicker([]);
}

function resetAttrCrudForm() {
  document.getElementById('attrFormHeading').innerHTML =
    `${phIcon('palette')} Studio Atribut KPI &amp; Label Warna`;
  document.getElementById('attrFormId').value = '';
  document.getElementById('attrFormName').value = '';
  document.getElementById('attrFormHexInput').value = '#2563EB';
  document.getElementById('attrFormColorPicker').value = '#2563EB';
  document.getElementById('attrFormDesc').value = '';
  updateHexLivePreview();
}

// ============================================================================
// OFFLINE AUTO-BACKUP & QUEUE SYNCHRONIZATION ENGINE
// ============================================================================
function getOfflineStorageKey(suffix) {
  const userKey = state.currentUser?.id || state.currentUser?.email || 'guest';
  return `rahma_offline_${userKey}_${suffix}`;
}

function getOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem(getOfflineStorageKey('queue')) || '[]');
  } catch {
    return [];
  }
}

function setOfflineQueue(queue) {
  try {
    localStorage.setItem(getOfflineStorageKey('queue'), JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors cleanly
  }
  updateOfflineStatusUi();
}

function saveOfflineSnapshot() {
  if (!state.dashboard) return;
  const snapshot = {
    savedAt: new Date().toISOString(),
    user: state.currentUser,
    year: state.year,
    month: state.month,
    mode: state.mode,
    departments: state.departments,
    attributes: state.attributes,
    dashboard: state.dashboard
  };
  try {
    localStorage.setItem(getOfflineStorageKey('snapshot'), JSON.stringify(snapshot));
    if (state.currentUser) {
      localStorage.setItem('rahma_last_offline_user', JSON.stringify(state.currentUser));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function restoreFromOfflineSnapshot() {
  try {
    const raw = localStorage.getItem(getOfflineStorageKey('snapshot'));
    if (!raw) return false;
    const snapshot = JSON.parse(raw);
    if (!snapshot || !snapshot.dashboard) return false;
    state.departments = snapshot.departments || [];
    state.attributes = snapshot.attributes || [];
    state.dashboard = snapshot.dashboard;
    populateDepartmentSelects();
    populateAttributeSelects();
    renderAllViews();
    updateOfflineStatusUi();
    return true;
  } catch {
    return false;
  }
}

function queueOfflineKpiSave(payload) {
  const queue = getOfflineQueue();
  const idx = queue.findIndex(
    (item) =>
      item.kpiId === payload.kpiId &&
      Number(item.year) === Number(payload.year) &&
      Number(item.month) === Number(payload.month)
  );
  const entry = { ...payload, queuedAt: new Date().toISOString() };
  if (idx >= 0) {
    queue[idx] = entry;
  } else {
    queue.push(entry);
  }
  setOfflineQueue(queue);

  // Also reflect the offline change in the local dashboard snapshot immediately
  if (state.dashboard?.kpis) {
    const kpi = state.dashboard.kpis.find((k) => k.id === payload.kpiId);
    if (kpi && kpi.current) {
      kpi.current.target_value = Number(payload.targetValue);
      kpi.current.actual_value = Number(payload.actualValue);
      kpi.current.problem_identification = payload.problemIdentification;
      kpi.current.corrective_action = payload.correctiveAction;
      kpi.current.need_support = payload.needSupport;
      kpi.current.mitigationTagIds = payload.mitigationTagIds || [];
      saveOfflineSnapshot();
    }
  }
}

async function syncOfflineQueue(silent = false) {
  if (!navigator.onLine) {
    updateOfflineStatusUi();
    return;
  }
  const queue = getOfflineQueue();
  if (!queue.length) {
    updateOfflineStatusUi();
    return;
  }

  const remaining = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      const res = await fetch('/api/records/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
      if (res.ok) {
        syncedCount += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  setOfflineQueue(remaining);
  if (syncedCount > 0) {
    showToast(`${syncedCount} perubahan offline berhasil disinkronkan ke SQLite server!`);
    await refreshDashboardData();
  } else if (!silent && remaining.length > 0) {
    showToast('Sebagian antrean offline belum dapat disinkronkan (cek validasi atau koneksi).', true);
  }
}

function downloadOfflineSnapshotFile() {
  const raw = localStorage.getItem(getOfflineStorageKey('snapshot'));
  const queue = getOfflineQueue();
  const payload = raw
    ? { ...JSON.parse(raw), pendingOfflineQueue: queue }
    : {
        exportedAt: new Date().toISOString(),
        offlineMode: true,
        user: state.currentUser,
        pendingOfflineQueue: queue,
        departments: state.departments,
        attributes: state.attributes,
        dashboard: state.dashboard
      };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rahma-offline-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Snapshot cadangan offline (.JSON) berhasil diunduh!');
}

function updateOfflineStatusUi() {
  const dot = document.getElementById('archStatusDot');
  const text = document.getElementById('archStatusText');
  const syncBtn = document.getElementById('btnSyncOfflineQueue');
  const countSpan = document.getElementById('offlineQueueCount');
  const queue = getOfflineQueue();

  if (dot && text) {
    if (navigator.onLine) {
      dot.className = 'status-dot-online';
      text.textContent =
        queue.length > 0
          ? `Online • ${queue.length} Antrean Menunggu Sync`
          : 'PostgreSQL & Auto-Backup Offline Aktif';
    } else {
      dot.className = 'status-dot-offline';
      text.textContent = 'Mode Offline • Cadangan Lokal Aktif';
    }
  }

  if (syncBtn && countSpan) {
    countSpan.textContent = String(queue.length);
    syncBtn.style.display = queue.length > 0 ? '' : 'none';
  }
}

function initOfflineAutoBackup() {
  const syncBtn = document.getElementById('btnSyncOfflineQueue');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => syncOfflineQueue(false));
  }

  window.addEventListener('online', () => {
    updateOfflineStatusUi();
    showToast('Koneksi internet kembali aktif. Menyinkronkan cadangan offline...');
    syncOfflineQueue(false);
  });

  window.addEventListener('offline', () => {
    saveOfflineSnapshot();
    updateOfflineStatusUi();
    showToast('Mode Offline: perubahan akan dicadangkan otomatis di browser.');
  });

  updateOfflineStatusUi();
}

let rahTapCount = 0;
let rahTapTimer = null;
let rahTypewriterTimer = null;

function bindAboutSecretTap() {
  const aboutLogo = document.getElementById('aboutRahmaLogo');
  const aboutVersion = document.getElementById('aboutVersionBadge');
  if (!aboutLogo && !aboutVersion) return;

  function handleAboutSecretTap() {
    if (document.getElementById('rah-blackout-stage')) return;
    rahTapCount += 1;
    clearTimeout(rahTapTimer);
    rahTapTimer = setTimeout(() => {
      rahTapCount = 0;
    }, 1500);

    if (rahTapCount >= 3) {
      rahTapCount = 0;
      clearTimeout(rahTapTimer);
      closeModalById('accountSettingsModalOverlay');
      initRAHProtocol();
    }
  }

  if (aboutLogo && !aboutLogo.dataset.rahBound) {
    aboutLogo.dataset.rahBound = '1';
    aboutLogo.addEventListener('click', handleAboutSecretTap);
  }
  if (aboutVersion && !aboutVersion.dataset.rahBound) {
    aboutVersion.dataset.rahBound = '1';
    aboutVersion.addEventListener('click', handleAboutSecretTap);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindAboutSecretTap);
} else {
  bindAboutSecretTap();
}

function initRAHProtocol() {
  if (document.getElementById('rah-blackout-stage')) return;

  console.log(
    '%cRAHMA Engine v1.0 | Authorized by R.A.H (Est. 2006). Operation P. Secured.',
    'color: #007BC8; font-weight: 700; font-size: 13px;'
  );

  // Inject CSS for Pitch-Black CLI Booting + 16:9 CRT Monitor + Reset Button
  if (!document.getElementById('rah-protocol-style')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'rah-protocol-style';
    styleEl.textContent = `
      @keyframes rahCursorBlink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0; }
      }
      @keyframes rahCrtPop {
        0% { opacity: 0; transform: scale(0.95); }
        100% { opacity: 1; transform: scale(1); }
      }
      #rah-blackout-stage {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: #000000;
        color: #00FF00;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 28px;
        opacity: 1;
        transition: opacity 0.35s ease;
      }
      #rah-blackout-stage.is-closing {
        opacity: 0;
        pointer-events: none;
      }
      .rah-cli-boot {
        position: fixed;
        top: 28px;
        left: 32px;
        right: 32px;
        font-family: 'IBM Plex Mono', 'Courier New', Consolas, monospace;
        font-size: 15px;
        line-height: 1.75;
        color: #00FF00;
        text-shadow: 0 0 8px rgba(0, 255, 0, 0.55);
        white-space: pre-wrap;
        word-break: break-word;
      }
      .rah-crt-cursor {
        display: inline-block;
        width: 9px;
        height: 16px;
        background: #00FF00;
        vertical-align: -2px;
        margin-left: 3px;
        animation: rahCursorBlink 0.85s steps(1) infinite;
      }
      .rah-esc-btn {
        position: fixed;
        top: 22px;
        right: 26px;
        z-index: 10001;
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(0, 255, 0, 0.42);
        color: #00FF00;
        font-family: 'IBM Plex Mono', 'Courier New', Consolas, monospace;
        font-size: 12.5px;
        font-weight: 700;
        padding: 8px 14px;
        border-radius: 6px;
        cursor: pointer;
        letter-spacing: 0.4px;
        transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
      }
      .rah-esc-btn:hover {
        background: rgba(0, 255, 0, 0.16);
        border-color: #00FF00;
        color: #ffffff;
      }
      /* 16:9 CRT Monitor Container */
      .rah-crt-shell {
        width: min(80vw, 960px);
        display: flex;
        flex-direction: column;
        align-items: center;
        animation: rahCrtPop 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .rah-crt-monitor {
        width: 100%;
        background: linear-gradient(160deg, #d6d0c4 0%, #b5ad9c 100%);
        border-radius: 22px 22px 16px 16px;
        padding: 20px 22px 16px;
        border: 2px solid #8c8476;
        box-shadow:
          inset 0 2px 0 rgba(255, 255, 255, 0.7),
          inset 0 -6px 0 rgba(0, 0, 0, 0.28),
          0 28px 80px rgba(0, 0, 0, 0.9);
      }
      .rah-crt-bezel {
        background: #1c1e21;
        border-radius: 14px;
        padding: 12px;
        box-shadow: inset 0 4px 14px rgba(0, 0, 0, 0.92);
      }
      .rah-crt-screen-16x9 {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        background: #020903;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: inset 0 0 28px rgba(0, 0, 0, 0.9);
      }
      .rah-crt-screen-16x9 iframe {
        width: 100%;
        height: 100%;
        border: 0;
        display: block;
      }
      .rah-crt-screen-16x9::after {
        content: '';
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(
          0deg,
          rgba(0, 0, 0, 0.14) 0px,
          rgba(0, 0, 0, 0.14) 1px,
          transparent 1px,
          transparent 3px
        );
        pointer-events: none;
      }
      .rah-crt-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        padding: 0 6px;
      }
      .rah-crt-badge {
        font-family: 'IBM Plex Mono', monospace;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 1.5px;
        color: #4a453c;
      }
      .rah-crt-led-group {
        display: flex;
        align-items: center;
        gap: 7px;
        font-family: 'IBM Plex Mono', monospace;
        font-size: 10px;
        color: #5a5449;
      }
      .rah-crt-led {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 8px #22c55e;
      }
      .rah-crt-stand {
        width: 220px;
        height: 20px;
        background: linear-gradient(180deg, #9d9586 0%, #7d7668 100%);
        border-radius: 0 0 12px 12px;
        box-shadow: 0 12px 24px rgba(0, 0, 0, 0.7);
      }
    `;
    document.head.appendChild(styleEl);
  }

  // Fase 2: Pitch-Black Overlay (#000; z-index: 9999) + Top-Left CLI Booting Typewriter
  const stage = document.createElement('div');
  stage.id = 'rah-blackout-stage';
  stage.innerHTML = `
    <button type="button" class="rah-esc-btn" id="rahEscResetBtn">[ ESC ] Return to System</button>
    <div class="rah-cli-boot" id="rahCliBootBox"><span id="rahCliTypedText"></span><span class="rah-crt-cursor"></span></div>
  `;
  document.body.appendChild(stage);

  let videoDelayTimer = null;

  const cleanup = () => {
    clearInterval(rahTypewriterTimer);
    rahTypewriterTimer = null;
    clearTimeout(videoDelayTimer);
    rahTapCount = 0;
    clearTimeout(rahTapTimer);
    document.removeEventListener('keydown', onEscKey);
    stage.classList.add('is-closing');
    setTimeout(() => stage.remove(), 350);
  };

  const onEscKey = (ev) => {
    if (ev.key === 'Escape') cleanup();
  };

  stage.querySelector('#rahEscResetBtn').addEventListener('click', cleanup);
  document.addEventListener('keydown', onEscKey);

  const bootLines = [
    '> System Override Initiated...',
    '> Bypassing RAHMA Security Protocols... [OK]',
    "> Decrypting The Developer's Message...",
    '> Loading Video Payload...'
  ];
  const fullBootText = bootLines.join('\n');
  const typedEl = stage.querySelector('#rahCliTypedText');
  let charPos = 0;

  clearInterval(rahTypewriterTimer);
  rahTypewriterTimer = setInterval(() => {
    charPos += 1;
    typedEl.textContent = fullBootText.slice(0, charPos);
    if (charPos >= fullBootText.length) {
      clearInterval(rahTypewriterTimer);
      rahTypewriterTimer = null;

      // Fase 3: Jeda 1 detik -> hilangkan teks CLI -> tampilkan CRT 16:9 memutar YouTube autoplay
      videoDelayTimer = setTimeout(() => {
        const cliBox = stage.querySelector('#rahCliBootBox');
        if (cliBox) cliBox.remove();

        const crtShell = document.createElement('div');
        crtShell.className = 'rah-crt-shell';
        crtShell.innerHTML = `
          <div class="rah-crt-monitor">
            <div class="rah-crt-bezel">
              <div class="rah-crt-screen-16x9">
                <iframe
                  src="https://www.youtube.com/embed/rT62tHlAiGQ?autoplay=1&playsinline=1&rel=0"
                  title="RAHMA Secret Developer Message"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowfullscreen
                ></iframe>
              </div>
            </div>
            <div class="rah-crt-footer">
              <span class="rah-crt-badge">RAHMA-CRT // 16:9 WIDE</span>
              <span class="rah-crt-led-group"><span class="rah-crt-led"></span>SIGNAL LOCKED</span>
            </div>
          </div>
          <div class="rah-crt-stand"></div>
        `;
        stage.appendChild(crtShell);
      }, 1000);
    }
  }, 26);
}

// ============================================================================
// SMART EXCEL IMPORT (.XLSX) & DRY-RUN VALIDATION CONTROLLER
// ============================================================================
function initExcelImportModal() {
  const btnDownloadTemplate = document.getElementById('btnDownloadExcelTemplate');
  const btnModalDownload = document.getElementById('btnModalDownloadTemplate');
  const btnOpenModal = document.getElementById('btnOpenExcelImportModal');
  const fileInput = document.getElementById('excelFileInput');
  const btnChooseFile = document.getElementById('btnChooseExcelFile');
  const btnRunDryRun = document.getElementById('btnRunExcelDryRun');
  const btnCommit = document.getElementById('btnCommitExcelImport');
  const dropzone = document.getElementById('excelDropzone');
  const selectedNameEl = document.getElementById('excelSelectedFileName');
  const resultContainer = document.getElementById('excelDryRunResultContainer');
  const bannerEl = document.getElementById('excelDryRunBanner');
  const summaryGridEl = document.getElementById('excelSummaryGrid');
  const tbodyEl = document.getElementById('excelDryRunTbody');
  const subtitleEl = document.getElementById('excelImportPeriodSubtitle');

  let pendingFileBase64 = '';
  let pendingFileName = '';

  function downloadTemplate() {
    const deptParam =
      state.role === 'DIV_LEADER' && state.departmentId
        ? state.departmentId
        : state.inputDeptFilter || 'ALL';
    const url = `/api/excel/template?year=${state.year}&month=${state.month}&departmentId=${encodeURIComponent(
      deptParam
    )}`;
    window.location.href = url;
    showToast('Mengunduh Template Excel (.xlsx) untuk periode aktif...');
  }

  function resetExcelImportState() {
    pendingFileBase64 = '';
    pendingFileName = '';
    if (fileInput) fileInput.value = '';
    if (selectedNameEl) {
      selectedNameEl.textContent = 'Pilih atau jatuhkan berkas Excel (.xlsx) di sini';
    }
    if (btnRunDryRun) btnRunDryRun.disabled = true;
    if (btnCommit) btnCommit.disabled = true;
    if (resultContainer) resultContainer.style.display = 'none';
  }

  function handleSelectedFile(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      showToast('Format berkas tidak didukung. Harap unggah berkas Excel (.xlsx).', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingFileBase64 = String(reader.result || '');
      pendingFileName = file.name;
      if (selectedNameEl) {
        selectedNameEl.textContent = `Berkas dipilih: ${file.name} (${Math.max(
          1,
          Math.round(file.size / 1024)
        )} KB)`;
      }
      if (btnRunDryRun) btnRunDryRun.disabled = false;
      if (btnCommit) btnCommit.disabled = true;
      if (resultContainer) resultContainer.style.display = 'none';
      runDryRunValidation();
    };
    reader.readAsDataURL(file);
  }

  function renderDryRunResult(data) {
    const s = data.summary;
    resultContainer.style.display = 'flex';

    bannerEl.className = `excel-dryrun-banner ${s.canCommit ? 'ok' : 'fail'}`;
    bannerEl.textContent = data.message;

    summaryGridEl.innerHTML = `
      <div class="excel-summary-stat"><span>Total Baris</span><strong>${s.totalRows}</strong></div>
      <div class="excel-summary-stat"><span>Siap Impor (Valid)</span><strong style="color:var(--success-text)">${s.validCount}</strong></div>
      <div class="excel-summary-stat"><span>Gagal Validasi</span><strong style="color:${
        s.errorCount > 0 ? 'var(--danger-text)' : 'var(--text-h1)'
      }">${s.errorCount}</strong></div>
      <div class="excel-summary-stat"><span>Dilewati (Kosong)</span><strong>${s.skippedCount}</strong></div>
      <div class="excel-summary-stat"><span>Zona Merah (&lt;85%)</span><strong style="color:${
        s.redCount > 0 ? 'var(--danger-text)' : 'var(--text-h1)'
      }">${s.redCount}</strong></div>
    `;

    tbodyEl.innerHTML = (data.rows || [])
      .map((r) => {
        const badgeCls =
          r.status === 'VALID'
            ? 'status-GREEN'
            : r.status === 'ERROR'
            ? 'status-RED'
            : 'status-UNREPORTED';
        const perfCls =
          r.statusColor === 'RED'
            ? 'status-RED'
            : r.statusColor === 'YELLOW'
            ? 'status-YELLOW'
            : r.statusColor === 'GREEN'
            ? 'status-GREEN'
            : 'status-UNREPORTED';

        const notes = [];
        if (r.errors && r.errors.length > 0) {
          notes.push(
            `<ul style="margin:0;padding-left:16px;color:var(--danger-text);font-weight:600">${r.errors
              .map((e) => `<li>${escapeHtml(e)}</li>`)
              .join('')}</ul>`
          );
        }
        if (r.warnings && r.warnings.length > 0) {
          notes.push(
            `<div style="color:var(--warning-text);font-size:11.5px">${r.warnings
              .map((w) => escapeHtml(w))
              .join('<br>')}</div>`
          );
        }
        if (notes.length === 0) {
          notes.push(
            `<span style="color:var(--success-text);font-weight:600">Valid (Tipe data, polaritas &amp; mitigasi sesuai)</span>`
          );
        }

        return `
          <tr>
            <td><strong>#${r.rowNumber}</strong></td>
            <td>
              <strong>${escapeHtml(r.code)}</strong>
              <div style="font-size:11px;color:var(--text-caption)">${escapeHtml(r.departmentCode)} • ${escapeHtml(
          r.title
        )}</div>
            </td>
            <td><code>${escapeHtml(r.polarity)}</code></td>
            <td style="text-align:right">${r.targetValue ?? '-'}</td>
            <td style="text-align:right"><strong>${r.actualValue ?? '-'}</strong></td>
            <td style="text-align:center">
              <span class="status-pill ${perfCls}" style="min-height:26px;padding:2px 8px;font-size:11px">
                ${r.achievementPct !== null ? `${r.achievementPct}%` : '-'}
              </span>
            </td>
            <td style="text-align:center">
              <span class="status-pill ${badgeCls}" style="min-height:26px;padding:2px 8px;font-size:11px">
                ${escapeHtml(r.status)}
              </span>
            </td>
            <td style="white-space:normal;min-width:240px;font-size:12px">${notes.join('')}</td>
          </tr>
        `;
      })
      .join('');

    btnCommit.disabled = !s.canCommit;
  }

  async function runDryRunValidation() {
    if (!pendingFileBase64) return;
    btnRunDryRun.disabled = true;
    btnCommit.disabled = true;
    try {
      const res = await fetch('/api/excel/dry-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: state.year,
          month: state.month,
          fileName: pendingFileName,
          fileBase64: pendingFileBase64
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menjalankan Dry-Run Validation.', true);
        return;
      }
      renderDryRunResult(data);
    } catch (_err) {
      showToast('Terjadi kesalahan jaringan saat menjalankan Dry-Run Validation.', true);
    } finally {
      btnRunDryRun.disabled = false;
    }
  }

  async function commitExcelImport() {
    if (!pendingFileBase64) return;
    btnCommit.disabled = true;
    try {
      const res = await fetch('/api/excel/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: state.year,
          month: state.month,
          fileName: pendingFileName,
          fileBase64: pendingFileBase64
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menyimpan data Excel ke PostgreSQL.', true);
        return;
      }
      showToast(data.message);
      closeModalById('excelImportModalOverlay');
      resetExcelImportState();
      await refreshDashboardData();
    } catch (_err) {
      showToast('Terjadi kesalahan jaringan saat menyimpan impor Excel.', true);
    }
  }

  if (btnDownloadTemplate) btnDownloadTemplate.addEventListener('click', downloadTemplate);
  if (btnModalDownload) btnModalDownload.addEventListener('click', downloadTemplate);
  if (btnOpenModal) {
    btnOpenModal.addEventListener('click', () => {
      resetExcelImportState();
      if (subtitleEl) {
        subtitleEl.textContent = `Periode: ${MONTH_NAMES[state.month - 1]} ${state.year} • Cek tipe data, polaritas, & gerbang < 85% sebelum masuk ke PostgreSQL`;
      }
      openModalById('excelImportModalOverlay');
    });
  }
  if (btnChooseFile && fileInput) {
    btnChooseFile.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      handleSelectedFile(e.target.files?.[0]);
    });
  }
  if (dropzone) {
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('is-dragover');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      handleSelectedFile(e.dataTransfer?.files?.[0]);
    });
  }
  if (btnRunDryRun) btnRunDryRun.addEventListener('click', runDryRunValidation);
  if (btnCommit) btnCommit.addEventListener('click', commitExcelImport);
}

// ============================================================================
// VIEW 1B: BOD SUPPORT ESCALATION HUB (KHUSUS EXECUTIVE & CPMD)
// ============================================================================
function renderBodSupportHubView() {
  const d = state.dashboard;
  if (!d) return;

  const allReqs = d.bodSupportRequests || [];
  let filtered = allReqs.slice();
  if (state.bodSupportDeptFilter !== 'ALL') {
    filtered = filtered.filter((r) => r.department_id === state.bodSupportDeptFilter);
  }
  if (state.bodSupportStatusFilter !== 'ALL') {
    filtered = filtered.filter((r) => r.action_status === state.bodSupportStatusFilter);
  }

  const openCount = allReqs.filter((r) => r.action_status === 'OPEN').length;
  const inProgCount = allReqs.filter((r) => r.action_status === 'IN_PROGRESS').length;
  const closedCount = allReqs.filter((r) => r.action_status === 'CLOSED').length;
  const carryOverCount = allReqs.filter((r) => r.isCarryOver).length;

  const badgeEl = document.getElementById('bodSupportCountBadge');
  if (badgeEl) {
    badgeEl.textContent = `${openCount + inProgCount} Permintaan Aktif (${allReqs.length} Total)`;
  }

  const summaryRow = document.getElementById('bodSupportSummaryRow');
  if (summaryRow) {
    summaryRow.innerHTML = `
      <div class="excel-summary-stat"><span>Total Permintaan BOD</span><strong>${allReqs.length}</strong></div>
      <div class="excel-summary-stat"><span>Status Open</span><strong style="color:var(--danger-text)">${openCount}</strong></div>
      <div class="excel-summary-stat"><span>Status In Progress</span><strong style="color:var(--warning-text)">${inProgCount}</strong></div>
      <div class="excel-summary-stat"><span>Status Closed</span><strong style="color:var(--success-text)">${closedCount}</strong></div>
      <div class="excel-summary-stat"><span>Carry-Over Bln Lalu</span><strong>${carryOverCount}</strong></div>
    `;
  }

  const container = document.getElementById('bodSupportHubContainer');
  if (!container) return;

  renderBodContinuityPanel(d);

  if (filtered.length === 0) {
    container.innerHTML = `<div style="padding:16px;background:var(--success-bg);color:var(--success-text);border-radius:15px;font-weight:700;display:flex;align-items:center;gap:8px">
      ${phIcon('check-circle')} Tidak ada permintaan Need Support BOD yang sesuai filter saat ini.
    </div>`;
    return;
  }

  container.innerHTML = `
    <div class="escalation-grid">
      ${filtered
        .map((r) => {
          const ticketPillCls =
            r.action_status === 'CLOSED'
              ? 'status-GREEN'
              : r.action_status === 'IN_PROGRESS'
              ? 'status-YELLOW'
              : 'status-RED';
          const ticketLabel =
            r.action_status === 'CLOSED'
              ? 'Closed'
              : r.action_status === 'IN_PROGRESS'
              ? 'In Progress'
              : 'Open';
          return `
            <div class="escalation-item">
              <div class="kpi-left-accent-bar" style="background:${r.status_color === 'RED' ? '#DC2626' : '#007BC8'}"></div>
              <div class="esc-header">
                <div>
                  <span style="font-size:12px;font-weight:700;color:var(--text-caption)">
                    ${escapeHtml(r.department_code)} • ${escapeHtml(r.code)} • ${MONTH_NAMES[r.period_month - 1]} ${r.period_year}
                    ${r.isCarryOver ? ' • <strong style="color:var(--warning-text)">Carry-Over</strong>' : ''}
                  </span>
                  <h4 style="font-size:15px;font-weight:700;color:var(--text-h1);margin:2px 0">${escapeHtml(r.title)}</h4>
                  <div style="font-size:11.5px;color:var(--text-body)">
                    PIC: <strong>${escapeHtml(r.action_pic || '-')}</strong>
                    ${r.action_due_date ? ` • Due: <code>${escapeHtml(r.action_due_date)}</code>` : ''}
                  </div>
                </div>
                <div style="text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                  <span class="status-pill ${ticketPillCls}" style="min-height:28px;padding:3px 10px;font-size:11px">
                    Tiket: ${ticketLabel} • ${r.achievement_pct ?? '-'}%
                  </span>
                  <button type="button" class="btn-detail-trigger" data-detail-kpi="${r.kpiId}">
                    ${phIcon('magnifying-glass')} Rincian KPI
                  </button>
                </div>
              </div>
              <div class="esc-boxes">
                <div class="esc-box support-box">
                  <strong>${phIcon('lifebuoy', 'ph-icon-sm')} Need Support (BOD / Divisi / PIC)</strong>
                  <div class="prob-input-text">${escapeHtml(r.need_support)}</div>
                </div>
                <div class="esc-box">
                  <strong>${phIcon('check-circle', 'ph-icon-sm')} Corrective Action &amp; Akar Masalah</strong>
                  <div class="prob-input-text">
                    <strong>Action:</strong> ${escapeHtml(r.corrective_action || '-')}<br/>
                    <strong>Problem:</strong> ${escapeHtml(r.problem_identification || '-')}
                  </div>
                </div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  bindDetailTriggerButtons(container);
}

// ============================================================================
// NON-DESTRUCTIVE PHASED ROLLOUT CONTROLLER
// ============================================================================
function getEffectiveRolloutPhase() {
  const base = Number(state.rolloutPhase || 1);
  if (state.fullAccessOverride === true) {
    return Math.min(3, base + 1);
  }
  return base;
}

function hasPhaseAccess(requiredPhase = 1) {
  return getEffectiveRolloutPhase() >= Number(requiredPhase || 1);
}

function enableNextPhasePreview(callback = null) {
  state.fullAccessOverride = true;
  try {
    localStorage.setItem('rahma_full_access_override', 'true');
    localStorage.setItem('rahma_preview_phase2', 'true');
  } catch (_e) {}
  applyPhasedRolloutUi();
  renderAllViews();
  const nextPhase = Math.min(3, Number(state.rolloutPhase || 1) + 1);
  showToast(`Pratinjau Fase ${nextPhase} diaktifkan: fitur Fase ${nextPhase} kini terbuka.`);
  if (typeof callback === 'function') {
    callback();
  }
}

function applyPhasedRolloutUi() {
  const phase2Unlocked = hasPhaseAccess(2);
  const phase3Unlocked = hasPhaseAccess(3);
  const phase4Unlocked = hasPhaseAccess(4);
  document.documentElement.classList.toggle('phase1-solid-mode', !phase2Unlocked);
  document.documentElement.classList.toggle('phase2-preview-active', phase2Unlocked);

  const fleetAnnexToggle = document.getElementById('pdfFleetAnnexToggle');
  if (fleetAnnexToggle) {
    fleetAnnexToggle.style.display = phase4Unlocked ? '' : 'none';
  }
  const bodContinuityPanel = document.getElementById('bodContinuityPanel');
  if (bodContinuityPanel && !phase4Unlocked) {
    bodContinuityPanel.style.display = 'none';
  }
  updateFleetSwitcherUi();

  // Hide future-phase teasers instead of showing "Segera Hadir" or "Preview Fitur"
  const appearanceNotice = document.getElementById('appearancePhase1Notice');
  if (appearanceNotice) {
    appearanceNotice.style.display = 'none';
  }
  const navAttrBadge = document.getElementById('navAttrPhaseBadge');
  if (navAttrBadge) {
    navAttrBadge.style.display = 'none';
  }
  const attrNotice = document.getElementById('attrPhase1Notice');
  if (attrNotice) {
    attrNotice.style.display = 'none';
  }
  const btnNewAttr = document.getElementById('btnOpenNewAttrModal');
  if (btnNewAttr) {
    btnNewAttr.style.display = phase2Unlocked ? '' : 'none';
    btnNewAttr.title = 'Tambah Atribut Warna Baru';
  }

  const navBodBtn = document.getElementById('navBodSupportBtn');
  if (navBodBtn) {
    navBodBtn.style.display = phase3Unlocked ? '' : 'none';
  }
  const navBodBadge = document.getElementById('navBodSupportBadge');
  if (navBodBadge && phase3Unlocked && state.dashboard) {
    const bodReqs = state.dashboard.bodSupportRequests || [];
    const activeBodCount = bodReqs.filter((r) => r.action_status !== 'CLOSED').length;
    navBodBadge.className = 'nav-pill-alert';
    navBodBadge.textContent = `${activeBodCount} Aktif`;
  }
  const fullAccessRow = document.getElementById('prefFullAccessRow');
  if (fullAccessRow) {
    fullAccessRow.style.display = 'none';
  }
  const fullAccessEl = document.getElementById('prefFullAccessOverride');
  if (fullAccessEl) {
    fullAccessEl.checked = state.fullAccessOverride === true;
  }
}

let pendingPhasePreviewAction = null;

function openPhasePreviewModal(phaseNumber, title, description, onEnableCallback = null) {
  const eyebrow = document.getElementById('phasePreviewEyebrow');
  const titleEl = document.getElementById('phasePreviewTitle');
  const descEl = document.getElementById('phasePreviewDesc');
  const btnEnable = document.getElementById('btnEnablePhasePreview');
  const basePhase = Number(state.rolloutPhase || 1);
  const blockedPhase3 = Number(phaseNumber) >= 3 && basePhase < 2;

  if (eyebrow) {
    eyebrow.textContent = blockedPhase3
      ? `Phased Rollout • Terkunci Hingga Fase 2 Rilis`
      : `Phased Rollout • Segera Hadir di Fase ${phaseNumber}`;
  }
  if (titleEl) titleEl.textContent = title;
  if (descEl) {
    descEl.textContent = blockedPhase3
      ? `${description} (Catatan: Fitur Fase 3 belum dapat dibuka dari Fase 1 sebelum Fase 2 diimplementasikan terlebih dahulu.)`
      : description;
  }

  pendingPhasePreviewAction = onEnableCallback;
  if (btnEnable) {
    if (blockedPhase3 && state.fullAccessOverride === true) {
      btnEnable.style.display = 'none';
    } else {
      btnEnable.style.display = '';
      btnEnable.textContent = blockedPhase3
        ? 'Preview Fitur Fase Selanjutnya (Fase 2)'
        : 'Preview Fitur Fase Selanjutnya';
      btnEnable.onclick = () => {
        closeModalById('phasePreviewModalOverlay');
        enableNextPhasePreview(blockedPhase3 ? null : pendingPhasePreviewAction);
        pendingPhasePreviewAction = null;
      };
    }
  }
  openModalById('phasePreviewModalOverlay');
}

// ============================================================================
// FIRST-TIME INTERACTIVE QUICK TUTORIAL (ROLE-BASED ONBOARDING TOUR)
// ============================================================================
const tutorialState = {
  active: false,
  steps: [],
  index: 0
};

function getTutorialStepsForRole(role) {
  if (role === 'CPMD_ADMIN') {
    return [
      {
        title: '1. Selamat Datang di RAHMA ("Gaspol Datamu!")',
        body: 'Anda masuk sebagai CPMD Admin. Pada Fase 1, antarmuka dibuat bersih hanya dengan Mode Terang & Mode Malam (Dark Mode) untuk kenyamanan fokus. Klik kartu profil Anda kapan saja untuk mengatur tema, default mode YTD/Monthly, dan pratinjau fitur.',
        target: '#userProfileCard'
      },
      {
        title: '2. Scope Tabs: Company (*CLA), Campuran & Departemen',
        body: 'Gunakan Tab Scope di Dashboard untuk membedakan KPI Perusahaan (*CLA GSI 2026), KPI Departemen, dan KPI Campuran (yang otomatis masuk ke tampilan Company maupun Departemen).',
        target: '#dashScopeTabs'
      },
      {
        title: '3. Role Context Strip, Speedometer & Fokus Merah',
        body: 'Gunakan Role Context Strip di atas dashboard untuk membuka CPMD Tracker atau Input/Import dalam 1 klik. Pantau skor pada Speedometer, aktifkan Fokus Merah untuk KPI kritis, dan klik KPI mana pun untuk Drawer Perincian 12 Bulan.',
        target: '#roleContextStrip'
      },
      {
        title: '4. Input KPI & Smart Excel Import (.xlsx)',
        body: 'Di menu Input KPI & Mitigasi, unduh Template .XLSX 2-sheet (Data Input + Kamus KPI), isi realisasi di Excel, lalu unggah untuk Validasi Dry-Run otomatis (cek tipe data, polaritas, dan gerbang <85%) sebelum commit ke PostgreSQL.',
        target: '.nav-btn[data-tab="input"]'
      },
      {
        title: '5. Katalog KPI & Atribut Sederhana (Fase 1)',
        body: 'Kelola perspektif strategis (termasuk Learning & Growth), polaritas Maximize/Minimize, serta validasi total bobot 100% di CPMD Hub. Pada Fase 1, warna atribut dikunci ke palet standar agar tetap konsisten.',
        target: '.nav-btn[data-tab="cpmd"]'
      },
      {
        title: '6. Rollout Bertahap & Preview Fitur Fase Selanjutnya',
        body: 'Fitur lanjutan seperti Latar Atmosfer, Studio Label Warna, dan Tracker lanjutan tersedia mulai Fase 2. Anda dapat mengaktifkan "Preview Fitur Fase Selanjutnya" di Pengaturan Akun untuk melihat pratinjau Fase 2 (sedangkan Fase 3 terbuka setelah Fase 2 dirilis).',
        target: '#btnQuickTutorial'
      }
    ];
  }

  if (role === 'DIV_LEADER') {
    return [
      {
        title: '1. Workspace Divisi Terisolasi (RBAC)',
        body: 'Anda masuk sebagai Division Leader. Tampilan dan hak input Anda otomatis terfokus hanya pada departemen yang Anda pimpin agar data antar-divisi tetap aman dan terisolasi.',
        target: '#userProfileCard'
      },
      {
        title: '2. Scope Company, Campuran & Speedometer Divisi',
        body: 'Pantau capaian bulanan (Monthly) maupun akumulasi YTD pada Speedometer divisi. Gunakan Tab Scope untuk melihat kontribusi KPI Departemen dan KPI Campuran terhadap target Perusahaan.',
        target: '#corporateGaugeContainer'
      },
      {
        title: '3. Input Cepat via Smart Excel (.xlsx) Dry-Run',
        body: 'Buka menu Input KPI & Mitigasi untuk mengunduh Template .XLSX khusus divisi Anda. Setelah diisi di Excel, unggah kembali untuk pengecekan otomatis (Dry-Run) sebelum disimpan ke database.',
        target: '.nav-btn[data-tab="input"]'
      },
      {
        title: '4. Gerbang Logika Mitigasi Wajib (< 85%)',
        body: 'Jika capaian indikator masuk zona Merah (<85%), lengkapi Problem Identification, Corrective Action, Need Support BOD, PIC, dan Due Date. Gunakan Quick-Tag Chips agar pengisian akar masalah lebih cepat.',
        target: '#navRedBadge'
      },
      {
        title: '5. Cetak Laporan A4 & Mode Malam',
        body: 'Klik PDF Eksekutif atau Cetak Laporan Divisi untuk ekspor A4 Landscape rapi per bagian (tanpa kartu/tabel terpotong), atau aktifkan Mode Malam di bilah atas. Pratinjau fitur Fase 2 juga dapat dilihat melalui Pengaturan Akun.',
        target: '#btnExportPdf'
      }
    ];
  }

  // EXECUTIVE / BOD
  return [
    {
      title: '1. Kokpit Eksekutif & *CLA GSI 2026',
      body: 'Selamat datang di tampilan Direksi (Executive). Pantau capaian *CLA GSI 2026, Skor Korporat pada Speedometer, serta matriks Heatmap 12 Bulan untuk melihat tren tiap departemen secara real-time.',
      target: '#corporateGaugeContainer'
    },
    {
      title: '2. Filter Scope Company, Campuran & Departemen',
      body: 'Gunakan Tab Scope untuk memilah KPI tingkat Perusahaan (Company), KPI Departemen, maupun KPI Campuran secara instan tanpa mengubah data.',
      target: '#dashScopeTabs'
    },
    {
      title: '3. Fokus Merah & Drawer Perincian 12 Bulan',
      body: 'Aktifkan Fokus Merah untuk menyorot indikator kritis (<85%), atau gunakan pintasan di Role Context Strip untuk langsung meninjau eskalasi. Klik kartu indikator mana pun untuk membuka Drawer Perincian 12 Bulan.',
      target: '#btnFocusRed'
    },
    {
      title: '4. Mode Malam, PDF A4 1-Klik & Peta Jalan Fase',
      body: 'Gunakan Mode Malam untuk kenyamanan baca dan PDF Eksekutif untuk laporan A4 Landscape rapi per halaman (setiap bagian tidak terpotong). Tab BOD Support Hub akan aktif penuh pada Fase 3 setelah Fase 2 selesai diterapkan.',
      target: '#btnExportPdf'
    }
  ];
}

function positionTutorialStep() {
  const overlay = document.getElementById('tutorialOverlay');
  const spotlight = document.getElementById('tutorialSpotlightBox');
  const card = document.getElementById('tutorialCard');
  const dimTop = document.getElementById('tutDimTop');
  const dimBottom = document.getElementById('tutDimBottom');
  const dimLeft = document.getElementById('tutDimLeft');
  const dimRight = document.getElementById('tutDimRight');
  if (!overlay || !card) return;

  const step = tutorialState.steps[tutorialState.index];
  if (!step) return;

  document.getElementById('tutorialProgressLabel').textContent =
    `Langkah ${tutorialState.index + 1} dari ${tutorialState.steps.length}`;
  document.getElementById('tutorialStepTitle').textContent = step.title;
  document.getElementById('tutorialStepBody').textContent = step.body;

  const prevBtn = document.getElementById('btnTutorialPrev');
  const nextBtn = document.getElementById('btnTutorialNext');
  if (prevBtn) prevBtn.disabled = tutorialState.index === 0;
  if (nextBtn) {
    nextBtn.textContent =
      tutorialState.index === tutorialState.steps.length - 1 ? 'Selesai' : 'Lanjut';
  }

  let targetEl = step.target ? document.querySelector(step.target) : null;

  // Auto-switch tab if target lives inside an inactive tab panel
  if (targetEl) {
    const tabPanel = targetEl.closest('.tab-panel');
    if (tabPanel && !tabPanel.classList.contains('active') && tabPanel.id.startsWith('tab-')) {
      const targetTab = tabPanel.id.replace('tab-', '');
      if (typeof switchTab === 'function') {
        switchTab(targetTab);
      }
    }
    // Auto-expand sidebar if target is inside sidebar and sidebar is collapsed
    if (targetEl.closest('.sidebar')) {
      const shell = document.querySelector('.app-shell');
      if (shell && shell.classList.contains('sidebar-collapsed')) {
        shell.classList.remove('sidebar-collapsed');
      }
    }
  }

  let rect = targetEl ? targetEl.getBoundingClientRect() : null;
  if (
    targetEl &&
    rect &&
    rect.width > 0 &&
    rect.height > 0 &&
    (rect.top < 76 || rect.bottom > window.innerHeight - 24 || rect.left < 0 || rect.right > window.innerWidth)
  ) {
    targetEl.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
    rect = targetEl.getBoundingClientRect();
  }

  const isVisible =
    rect &&
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth;

  if (isVisible && spotlight) {
    const pad = 6;
    const sTop = Math.max(4, rect.top - pad);
    const sLeft = Math.max(4, rect.left - pad);
    const sWidth = Math.min(window.innerWidth - sLeft - 4, rect.width + pad * 2);
    const sHeight = Math.min(window.innerHeight - sTop - 4, rect.height + pad * 2);
    const sBottom = sTop + sHeight;
    const sRight = sLeft + sWidth;

    spotlight.style.display = 'block';
    spotlight.style.top = `${sTop}px`;
    spotlight.style.left = `${sLeft}px`;
    spotlight.style.width = `${sWidth}px`;
    spotlight.style.height = `${sHeight}px`;

    // Use an evenodd rounded-rect clip-path cutout on a single full-screen blur pane
    // so the unblurred clear area matches the rounded spotlight border-radius (15px)
    if (dimTop) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const r = Math.min(15, sWidth / 2, sHeight / 2);
      const x = sLeft;
      const y = sTop;
      const w = sWidth;
      const h = sHeight;
      const outer = `M0,0 H${vw} V${vh} H0 Z`;
      const inner =
        `M${x + r},${y} H${x + w - r} ` +
        `A${r},${r} 0 0 1 ${x + w},${y + r} ` +
        `V${y + h - r} ` +
        `A${r},${r} 0 0 1 ${x + w - r},${y + h} ` +
        `H${x + r} ` +
        `A${r},${r} 0 0 1 ${x},${y + h - r} ` +
        `V${y + r} ` +
        `A${r},${r} 0 0 1 ${x + r},${y} Z`;
      dimTop.style.display = 'block';
      dimTop.style.clipPath = `path(evenodd, "${outer} ${inner}")`;
    }
    if (dimBottom) dimBottom.style.display = 'none';
    if (dimLeft) dimLeft.style.display = 'none';
    if (dimRight) dimRight.style.display = 'none';

    const cardWidth = Math.min(440, window.innerWidth * 0.92);
    const cardHeight = card.offsetHeight || 220;
    let top = sBottom + 14;
    if (top + cardHeight > window.innerHeight - 16) {
      top = Math.max(16, sTop - cardHeight - 14);
    }
    let left = sLeft;
    if (left + cardWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - cardWidth - 16);
    }
    card.style.top = `${top}px`;
    card.style.left = `${left}px`;
    card.style.transform = 'none';
  } else {
    if (spotlight) spotlight.style.display = 'none';
    if (dimTop) {
      dimTop.style.display = 'block';
      dimTop.style.clipPath = 'none';
    }
    if (dimBottom) dimBottom.style.display = 'none';
    if (dimLeft) dimLeft.style.display = 'none';
    if (dimRight) dimRight.style.display = 'none';
    card.style.top = '50%';
    card.style.left = '50%';
    card.style.transform = 'translate(-50%, -50%)';
  }
}

function closeQuickTutorial(markDone = true) {
  const overlay = document.getElementById('tutorialOverlay');
  if (!overlay) return;
  tutorialState.active = false;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  if (markDone && state.currentUser?.id) {
    try {
      localStorage.setItem(
        `rahma_tutorial_done_${state.currentUser.id}_phase_${state.rolloutPhase || 1}`,
        '1'
      );
    } catch (_e) {}
  }
}

function startQuickTutorial() {
  const overlay = document.getElementById('tutorialOverlay');
  if (!overlay) return;
  tutorialState.steps = getTutorialStepsForRole(state.role || 'EXECUTIVE');
  tutorialState.index = 0;
  tutorialState.active = true;
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  positionTutorialStep();
}

function maybeStartFirstTimeTutorial() {
  if (!state.currentUser?.id) return;
  const key = `rahma_tutorial_done_${state.currentUser.id}_phase_${state.rolloutPhase || 1}`;
  const params = new URLSearchParams(window.location.search);
  const forceReset = params.has('reset') || params.has('resetTutorial');
  if (forceReset) {
    try {
      localStorage.removeItem(key);
      localStorage.removeItem('rahma_full_access_override');
      localStorage.removeItem('rahma_preview_phase2');
    } catch (_e) {}
    state.fullAccessOverride = false;
    applyPhasedRolloutUi();
    renderAllViews();
    params.delete('reset');
    params.delete('resetTutorial');
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
  }
  let seen = false;
  try {
    seen = localStorage.getItem(key) === '1';
  } catch (_e) {}
  if (!seen || forceReset) {
    setTimeout(() => {
      if (!tutorialState.active) {
        startQuickTutorial();
      }
    }, 450);
  }
}

function initQuickTutorial() {
  const btnOpen = document.getElementById('btnQuickTutorial');
  const btnPrev = document.getElementById('btnTutorialPrev');
  const btnNext = document.getElementById('btnTutorialNext');
  const btnSkip = document.getElementById('btnTutorialSkip');
  const overlay = document.getElementById('tutorialOverlay');

  if (btnOpen) btnOpen.addEventListener('click', startQuickTutorial);
  if (btnSkip) btnSkip.addEventListener('click', () => closeQuickTutorial(true));
  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      if (tutorialState.index > 0) {
        tutorialState.index -= 1;
        positionTutorialStep();
      }
    });
  }
  if (btnNext) {
    btnNext.addEventListener('click', () => {
      if (tutorialState.index < tutorialState.steps.length - 1) {
        tutorialState.index += 1;
        positionTutorialStep();
      } else {
        closeQuickTutorial(true);
      }
    });
  }
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeQuickTutorial(true);
    });
  }
  window.addEventListener('resize', () => {
    if (tutorialState.active) positionTutorialStep();
  });
  document.addEventListener('keydown', (e) => {
    if (!tutorialState.active) return;
    if (e.key === 'Escape') {
      closeQuickTutorial(true);
    } else if (e.key === 'ArrowRight') {
      if (tutorialState.index < tutorialState.steps.length - 1) {
        tutorialState.index += 1;
        positionTutorialStep();
      } else {
        closeQuickTutorial(true);
      }
    } else if (e.key === 'ArrowLeft') {
      if (tutorialState.index > 0) {
        tutorialState.index -= 1;
        positionTutorialStep();
      }
    }
  });
}
