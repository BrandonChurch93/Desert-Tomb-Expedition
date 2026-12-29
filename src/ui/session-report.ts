// Per-area headset session performance report (real Quest 3 diagnostics).
// Pure 2D DOM + localStorage on the normal page after a session ends (or escape finishes);
// never touches WebGL, Three.js, materials, draws, or the headset view.

export const SESSION_REPORT_STORAGE_KEY = 'dte.xrSessionReport.v1';

export const AREA_NAMES: Record<string, string> = {
  '1': 'Dig Camp',
  '2': 'Tomb Front',
  '3': 'Entry Ramp',
  '4': 'Hall of Pillars',
  '4a': 'Side Treasury',
  '5': 'Blade Bridge',
  '6': 'Key Room',
  '7': 'Gallery of Kings',
  '8': 'Burial Chamber',
  '9': 'Escape',
};

const AREA_ORDER = ['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9'];

export interface AreaReportRow {
  areaId: string;
  name: string;
  seconds: number;
  avgFps: number;
  slowestMs: number;
  over50ms: number;
  over1000ms: number;
  frames: number;
}

export interface SessionReport {
  version: 1;
  recordedAtIso: string;
  reason: 'session_end' | 'escape_finished';
  userAgent: string;
  reportedFrameRate: number | null;
  renderScale?: number | null;
  areas: AreaReportRow[];
}

interface AreaBucket {
  frames: number;
  totalMs: number;
  slowestMs: number;
  over50ms: number;
  over1000ms: number;
}

/**
 * Enable the Session report only in normal live play (not test rigs or desktop-only walk),
 * unless a test explicitly requests it via `?sessionReport=1`.
 */
export function isSessionReportEnabled(opts: {
  mode: string;
  search: string;
  webdriver?: boolean;
}): boolean {
  if (opts.mode !== 'live') return false;
  try {
    const q = new URLSearchParams(opts.search);
    const flag = q.get('sessionReport');
    if (flag === '0') return false;
    if (flag === '1') return true;
  } catch {
    // ignore malformed query strings
  }
  return opts.webdriver !== true;
}

function areaSortKey(areaId: string): number {
  const idx = AREA_ORDER.indexOf(areaId);
  return idx >= 0 ? idx : 1000;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export class SessionReportRecorder {
  private buckets = new Map<string, AreaBucket>();
  private lastTimeMs: number | null = null;
  private reportedFrameRate: number | null = null;
  private renderScale: number | null = null;
  private userAgent: string;

  constructor(userAgent: string, reportedFrameRate?: number | null, renderScale?: number | null) {
    this.userAgent = userAgent || 'unknown';
    this.setReportedFrameRate(reportedFrameRate);
    this.setRenderScale(renderScale);
  }

  reset(userAgent?: string, reportedFrameRate?: number | null, renderScale?: number | null): void {
    this.buckets.clear();
    this.lastTimeMs = null;
    this.reportedFrameRate = null;
    this.renderScale = null;
    if (typeof userAgent === 'string' && userAgent.length > 0) this.userAgent = userAgent;
    this.setReportedFrameRate(reportedFrameRate);
    this.setRenderScale(renderScale);
  }

  setRenderScale(scale?: number | null): void {
    if (typeof scale === 'number' && Number.isFinite(scale) && scale > 0) {
      this.renderScale = Math.round(scale * 1000) / 1000;
    } else {
      this.renderScale = null;
    }
  }

  setReportedFrameRate(rate?: number | null): void {
    if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
      this.reportedFrameRate = round1(rate);
    }
  }

  recordFrame(timeMs: number, areaId: string, reportedFrameRate?: number | null): void {
    if (typeof timeMs !== 'number' || !Number.isFinite(timeMs)) return;
    this.setReportedFrameRate(reportedFrameRate);
    if (this.lastTimeMs === null) {
      this.lastTimeMs = timeMs;
      return;
    }
    const dtMs = timeMs - this.lastTimeMs;
    this.lastTimeMs = timeMs;
    if (!Number.isFinite(dtMs) || dtMs <= 0) return;

    const id = areaId && areaId.length > 0 ? areaId : '1';
    let b = this.buckets.get(id);
    if (!b) {
      b = { frames: 0, totalMs: 0, slowestMs: 0, over50ms: 0, over1000ms: 0 };
      this.buckets.set(id, b);
    }
    b.frames += 1;
    b.totalMs += dtMs;
    if (dtMs > b.slowestMs) b.slowestMs = dtMs;
    if (dtMs > 50) b.over50ms += 1;
    if (dtMs > 1000) b.over1000ms += 1;
  }

  hasFrames(): boolean {
    for (const b of this.buckets.values()) {
      if (b.frames > 0) return true;
    }
    return false;
  }

  snapshot(reason: 'session_end' | 'escape_finished', nowIso?: string): SessionReport {
    const entries = [...this.buckets.entries()].sort((a, b) => {
      const d = areaSortKey(a[0]) - areaSortKey(b[0]);
      return d !== 0 ? d : a[0].localeCompare(b[0]);
    });
    const areas: AreaReportRow[] = entries.map(([areaId, b]) => {
      const seconds = b.totalMs / 1000;
      const avgFps = seconds > 0 ? b.frames / seconds : 0;
      return {
        areaId,
        name: AREA_NAMES[areaId] ?? `Area ${areaId}`,
        seconds: round1(seconds),
        avgFps: round1(avgFps),
        slowestMs: round1(b.slowestMs),
        over50ms: b.over50ms,
        over1000ms: b.over1000ms,
        frames: b.frames,
      };
    });
    return {
      version: 1,
      recordedAtIso: nowIso ?? new Date().toISOString(),
      reason,
      userAgent: this.userAgent,
      reportedFrameRate: this.reportedFrameRate,
      renderScale: this.renderScale,
      areas,
    };
  }
}

export function formatAreaReportLine(row: AreaReportRow): string {
  return `Area ${row.areaId} (${row.name}): ${row.seconds.toFixed(1)} s | ${row.avgFps.toFixed(1)} fps | slowest ${row.slowestMs.toFixed(1)} ms | >50ms: ${row.over50ms} | >1s: ${row.over1000ms}`;
}

export function formatSessionReportText(report: SessionReport): string {
  const rate = report.reportedFrameRate !== null ? `${report.reportedFrameRate.toFixed(1)} Hz` : 'unknown';
  const scale = typeof report.renderScale === 'number' && Number.isFinite(report.renderScale)
    ? `${report.renderScale}`
    : 'default';
  const header = [
    `Session report (${report.reason === 'escape_finished' ? 'escape finished' : 'session ended'}, ${report.recordedAtIso})`,
    `Device: ${report.userAgent}`,
    `Headset rate: ${rate}`,
    `Render scale: ${scale}`,
  ];
  const areaLines = report.areas.length > 0
    ? report.areas.map(formatAreaReportLine)
    : ['No headset frames recorded.'];
  return [...header, ...areaLines].join('\n');
}

export function saveSessionReport(
  report: SessionReport,
  storage?: Pick<Storage, 'setItem'> | null,
): boolean {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return false;
    s.setItem(SESSION_REPORT_STORAGE_KEY, JSON.stringify(report));
    return true;
  } catch {
    return false;
  }
}

export function loadSessionReport(
  storage?: Pick<Storage, 'getItem'> | null,
): SessionReport | null {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return null;
    const raw = s.getItem(SESSION_REPORT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionReport>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.areas)) return null;
    const areas: AreaReportRow[] = parsed.areas
      .filter((r): r is AreaReportRow =>
        Boolean(r) &&
        typeof r.areaId === 'string' &&
        typeof r.name === 'string' &&
        typeof r.seconds === 'number' &&
        typeof r.avgFps === 'number' &&
        typeof r.slowestMs === 'number' &&
        typeof r.over50ms === 'number' &&
        typeof r.over1000ms === 'number' &&
        typeof r.frames === 'number',
      );
    return {
      version: 1,
      recordedAtIso: typeof parsed.recordedAtIso === 'string' ? parsed.recordedAtIso : '',
      reason: parsed.reason === 'escape_finished' ? 'escape_finished' : 'session_end',
      userAgent: typeof parsed.userAgent === 'string' ? parsed.userAgent : 'unknown',
      reportedFrameRate:
        typeof parsed.reportedFrameRate === 'number' && Number.isFinite(parsed.reportedFrameRate)
          ? parsed.reportedFrameRate
          : null,
      renderScale:
        typeof parsed.renderScale === 'number' && Number.isFinite(parsed.renderScale)
          ? parsed.renderScale
          : null,
      areas,
    };
  } catch {
    return null;
  }
}

export interface PanelBounds {
  bottomPx: number;
  maxHeightPx: number;
}

/**
 * Compute panel bottom offset and max-height so the opened Session report stays
 * completely inside the viewport at any window height (e.g. 320x180 as well as 1280x720).
 */
export function computeSessionReportPanelBounds(winH: number, needsTop: number | null): PanelBounds {
  const safeWinH = Number.isFinite(winH) && winH > 0 ? winH : 720;
  const margin = 8;
  let bottomPx = 74;
  if (needsTop !== null && Number.isFinite(needsTop)) {
    bottomPx = Math.max(74, Math.ceil(safeWinH - needsTop + margin));
  }
  const minUsableHeight = Math.min(120, Math.max(48, safeWinH - margin * 2));
  if (safeWinH - bottomPx - margin < minUsableHeight) {
    bottomPx = margin;
  }
  const maxHeightPx = Math.max(40, Math.floor(safeWinH - bottomPx - margin));
  return { bottomPx, maxHeightPx };
}

export interface SessionReportWidget {
  show(report: SessionReport): void;
  setOpen(open: boolean): void;
  destroy(): void;
}

/**
 * Small collapsed "Session report" text link placed under the Enter VR card (`#xr-needs`),
 * expanding into a one-line-per-area panel with a Copy button.
 */
export function createSessionReportWidget(doc: Document = document): SessionReportWidget {
  let currentReport: SessionReport | null = null;
  let isOpen = false;
  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  const toggle = doc.createElement('button');
  toggle.id = 'xr-session-report-link';
  toggle.type = 'button';
  toggle.textContent = 'Session report';
  toggle.setAttribute('aria-expanded', 'false');
  Object.assign(toggle.style, {
    display: 'none',
    position: 'fixed',
    right: '14px',
    bottom: '52px',
    zIndex: '21',
    padding: '1px 4px',
    background: 'rgba(20, 16, 12, 0.72)',
    color: '#E9DFC9',
    border: 'none',
    textDecoration: 'underline',
    font: '12px/1.3 Georgia, "Times New Roman", serif',
    cursor: 'pointer',
  });

  const panel = doc.createElement('section');
  panel.id = 'xr-session-report-panel';
  panel.setAttribute('aria-label', 'Session report');
  Object.assign(panel.style, {
    display: 'none',
    position: 'fixed',
    right: '14px',
    bottom: '74px',
    zIndex: '25',
    maxWidth: 'min(680px, calc(100vw - 28px))',
    maxHeight: 'calc(100vh - 96px)',
    overflowY: 'auto',
    boxSizing: 'border-box',
    padding: '10px 12px',
    background: 'rgba(20, 16, 12, 0.94)',
    color: '#F6EFE0',
    border: '1px solid rgba(246, 239, 224, 0.35)',
    font: '12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    textAlign: 'left',
  });

  const headerRow = doc.createElement('div');
  Object.assign(headerRow.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    marginBottom: '6px',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: '13px',
  });

  const title = doc.createElement('span');
  title.textContent = 'Session report';

  const actions = doc.createElement('span');
  Object.assign(actions.style, { display: 'inline-flex', gap: '6px' });

  const copyBtn = doc.createElement('button');
  copyBtn.id = 'xr-session-report-copy';
  copyBtn.type = 'button';
  copyBtn.textContent = 'Copy';
  Object.assign(copyBtn.style, {
    padding: '2px 8px',
    background: 'rgba(246, 239, 224, 0.14)',
    color: '#F6EFE0',
    border: '1px solid rgba(246, 239, 224, 0.35)',
    font: '12px Georgia, "Times New Roman", serif',
    cursor: 'pointer',
  });

  const closeBtn = doc.createElement('button');
  closeBtn.id = 'xr-session-report-close';
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  Object.assign(closeBtn.style, {
    padding: '2px 8px',
    background: 'transparent',
    color: '#E9DFC9',
    border: '1px solid rgba(246, 239, 224, 0.25)',
    font: '12px Georgia, "Times New Roman", serif',
    cursor: 'pointer',
  });

  actions.appendChild(copyBtn);
  actions.appendChild(closeBtn);
  headerRow.appendChild(title);
  headerRow.appendChild(actions);

  const body = doc.createElement('pre');
  body.id = 'xr-session-report-body';
  Object.assign(body.style, {
    margin: '0',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    font: 'inherit',
  });

  panel.appendChild(headerRow);
  panel.appendChild(body);
  doc.body.appendChild(toggle);
  doc.body.appendChild(panel);

  const positionPanel = (): void => {
    const winH = doc.defaultView?.innerHeight ?? 720;
    const needs = doc.getElementById('xr-needs');
    const needsTop =
      needs && typeof needs.getBoundingClientRect === 'function'
        ? needs.getBoundingClientRect().top
        : null;
    const { bottomPx, maxHeightPx } = computeSessionReportPanelBounds(winH, needsTop);
    panel.style.bottom = `${bottomPx}px`;
    panel.style.maxHeight = `${maxHeightPx}px`;
  };

  const onResize = (): void => {
    if (isOpen) positionPanel();
  };
  doc.defaultView?.addEventListener?.('resize', onResize);

  const setOpen = (open: boolean): void => {
    isOpen = Boolean(open && currentReport);
    if (isOpen) positionPanel();
    panel.style.display = isOpen ? 'block' : 'none';
    if (isOpen) panel.scrollTop = 0;
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  };

  toggle.addEventListener('click', () => {
    setOpen(!isOpen);
  });

  closeBtn.addEventListener('click', () => {
    setOpen(false);
  });

  copyBtn.addEventListener('click', () => {
    if (!currentReport) return;
    const text = formatSessionReportText(currentReport);
    const markCopied = () => {
      copyBtn.textContent = 'Copied';
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1600);
    };
    try {
      const nav = typeof navigator !== 'undefined' ? navigator : undefined;
      if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
        void nav.clipboard.writeText(text).then(markCopied).catch(() => {
          fallbackCopy(doc, text);
          markCopied();
        });
        return;
      }
      fallbackCopy(doc, text);
      markCopied();
    } catch {
      // Never throw from UI copy handler
    }
  });

  return {
    show(report: SessionReport): void {
      currentReport = report;
      body.textContent = formatSessionReportText(report);
      toggle.style.display = 'block';
    },
    setOpen,
    destroy(): void {
      if (copyTimer) clearTimeout(copyTimer);
      doc.defaultView?.removeEventListener?.('resize', onResize);
      toggle.remove();
      panel.remove();
    },
  };
}

function fallbackCopy(doc: Document, text: string): void {
  const ta = doc.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  Object.assign(ta.style, { position: 'fixed', left: '-9999px', top: '0' });
  doc.body.appendChild(ta);
  ta.select();
  try {
    doc.execCommand?.('copy');
  } finally {
    ta.remove();
  }
}
