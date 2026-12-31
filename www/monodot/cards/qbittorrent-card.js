// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, MonodotEditor, BASE_CSS, esc, register, registerEditor } from './shared.js';

const KEYS = ['download_speed', 'upload_speed', 'current_status', 'connection_status', 'active_torrents', 'completed_torrents', 'paused_torrents', 'errored_torrents', 'all_torrents', 'alternative_speed'];
const UNITS = { 'B/s': 1, 'kB/s': 1e3, 'KB/s': 1e3, 'KiB/s': 1024, 'MB/s': 1e6, 'MiB/s': 1048576, 'GB/s': 1e9, 'GiB/s': 1073741824, 'bit/s': 1 / 8, 'kbit/s': 125, 'Mbit/s': 125000, 'Gbit/s': 125e6 };
const STATUS = { up_down: 'Bajando y subiendo', downloading: 'Bajando', seeding: 'Subiendo', idle: 'Sin actividad' };
const LABEL = {
  downloading: 'Bajando', forcedDL: 'Bajando', metaDL: 'Buscando datos', forcedMetaDL: 'Buscando datos', stalledDL: 'Sin fuentes', queuedDL: 'En cola',
  checkingDL: 'Comprobando', checkingUP: 'Comprobando', checkingResumeData: 'Comprobando', moving: 'Moviendo',
  stoppedDL: 'En pausa', pausedDL: 'En pausa', uploading: 'Compartiendo', forcedUP: 'Compartiendo',
  stalledUP: 'Completado', queuedUP: 'Completado', stoppedUP: 'Completado', pausedUP: 'Completado', error: 'Error', missingFiles: 'Faltan archivos',
};
const ORDER = s => /^(downloading|forcedDL|metaDL|forcedMetaDL)$/.test(s) ? 0 : /^(error|missingFiles)$/.test(s) ? 1
  : /DL$|^checking|^moving/.test(s) && !/^(stoppedDL|pausedDL)$/.test(s) ? 2 : /^(stoppedDL|pausedDL)$/.test(s) ? 3 : /^(uploading|forcedUP)$/.test(s) ? 4 : 5;
const COLS = 40, ROWS = 8, DOTS = 24;

const bytes = st => {
  const v = parseFloat(st?.state);
  return Number.isFinite(v) ? v * (UNITS[st.attributes.unit_of_measurement] ?? 1) : null;
};
const rate = b => {
  if (b == null) return ['—', ''];
  const [n, u] = b >= 1e9 ? [b / 1e9, 'GB/s'] : b >= 1e6 ? [b / 1e6, 'MB/s'] : b >= 1e3 ? [b / 1e3, 'kB/s'] : [b, 'B/s'];
  return [n.toLocaleString('es-ES', { maximumFractionDigits: n < 10 ? 1 : 0, minimumFractionDigits: n < 10 && u !== 'B/s' ? 1 : 0 }), u];
};
const eta = s => {
  const m = /^(\d+):(\d+):(\d+)$/.exec(s || '');
  if (!m) return '';
  const h = +m[1], min = +m[2];
  return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : h ? `${h} h ${min} min` : min ? `${min} min` : 'menos de 1 min';
};

const CSS = BASE_CSS + `
.card{padding:16px;container-type:inline-size}
.top{display:flex;align-items:center;gap:10px;margin-bottom:16px}
.top h2{flex:1;margin:0;font-size:22px;line-height:1}
.status{display:inline-flex;align-items:center;gap:7px;font-size:13px}
.status i{width:8px;height:8px;border-radius:50%;background:var(--secondary-text-color,#8c8c8c)}
.status.busy i{background:var(--accent-color,#d71921)}
.r{width:38px;height:38px;flex:none;display:grid;place-items:center;padding:0;border-radius:50%;cursor:pointer;background:none;color:inherit;border:1px solid var(--divider-color,#262626)}
.r ha-icon{--mdc-icon-size:20px}
.r.on{background:var(--primary-text-color,#f2f2f2);border-color:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111)}
.speeds{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.sp{cursor:pointer;min-width:0}
.sp .lbl{display:flex;align-items:center;gap:6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase}
.sp .lbl ha-icon{--mdc-icon-size:16px}
.sp .val{display:flex;align-items:baseline;gap:8px;margin:4px 0 10px}
.sp .val b{font:900 44px/1 Doto,'Space Mono',monospace;letter-spacing:-.02em}
.sp .val span{font-size:14px}
.chart{display:grid;grid-template-columns:repeat(${COLS},1fr);gap:2px;height:${ROWS * 7}px;align-items:end}
.chart i{display:flex;flex-direction:column-reverse;gap:2px;height:100%}
.chart u{display:block;width:100%;aspect-ratio:1;max-width:6px;margin:0 auto;border-radius:50%;background:var(--divider-color,#232323)}
.chart u.on{background:var(--primary-text-color,#f2f2f2)}
.up .chart u.on{background:#8c8c8c}
.chart u.on.lt{background:var(--accent-color,#d71921)}
.axis{display:flex;justify-content:space-between;margin-top:6px;font:600 11px 'Space Mono',monospace}
.limited{display:inline-flex;align-items:center;gap:6px;margin-top:12px;padding:4px 10px;border-radius:9999px;border:1px solid var(--divider-color,#262626);font-size:12px}
.limited ha-icon{--mdc-icon-size:16px}
.limited[hidden]{display:none}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:18px 0}
.stat{padding:12px;border-radius:14px;border:1px solid var(--divider-color,#262626)}
.stat b{display:block;font:900 28px/1 Doto,'Space Mono',monospace}
.stat span{display:block;margin-top:6px;font-size:12px}
.stat.err{border-color:var(--accent-color,#d71921)}
.stat.err b{color:var(--accent-color,#d71921)}
.list{border-top:1px solid var(--divider-color,#262626)}
.t{padding:12px 0;border-bottom:1px solid var(--divider-color,#1f1f1f)}
.t .row{display:flex;align-items:baseline;gap:12px}
.t .name{flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t .pct{font:600 13px 'Space Mono',monospace}
.t .bar{display:flex;gap:3px;margin:8px 0 6px}
.t .bar u{flex:1;height:6px;border-radius:3px;background:var(--divider-color,#2a2a2a)}
.t .bar u.on{background:var(--primary-text-color,#f2f2f2)}
.t .bar u.head{background:var(--accent-color,#d71921)}
.t.done .bar u.on{background:#6b6b6b}
.t.stop .bar u.on{background:#8c8c8c}
.t.err .bar u{background:rgba(215,25,33,.22)}
.t.err .bar u.on{background:var(--accent-color,#d71921)}
.t .meta{display:flex;justify-content:space-between;font-size:12px}
.t .meta .live{display:inline-flex;align-items:center;gap:6px;color:var(--primary-text-color,#f2f2f2)}
.t .meta .live i{width:6px;height:6px;border-radius:50%;background:var(--accent-color,#d71921)}
.t.err .meta .state{color:var(--accent-color,#d71921)}
.more{width:100%;margin-top:12px;height:38px;border-radius:9999px;border:1px solid var(--divider-color,#262626);background:none;color:inherit;font:600 13px var(--primary-font-family,sans-serif);cursor:pointer}
.empty{padding:26px 0;text-align:center}
.empty b{display:block;font-size:22px;margin-bottom:6px}
.empty span{font-size:13px}
@container (max-width:560px){
  .speeds{gap:14px}
  .sp .val b{font-size:30px}
  .sp .val span{font-size:12px}
  .chart{grid-template-columns:repeat(${COLS / 2},1fr)}
  .chart i:nth-child(odd){display:none}
  .stats{grid-template-columns:repeat(2,1fr)}
}
`;

class MonodotQbittorrentCard extends MonodotCard {
  static getConfigElement() { return document.createElement('monodot-qbittorrent-card-editor'); }
  static getStubConfig() { return {}; }

  normalize(c) { return { title: 'Descargas', max: 5, history: 10, ...c }; }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  onConnect() {
    this._poll = setInterval(() => this.fetchTorrents(), 15000);
    this._hist = setInterval(() => this.fetchHistory(), Math.max(15000, this._config.history * 60000 / COLS));
  }

  onDisconnect() {
    clearInterval(this._poll);
    clearInterval(this._hist);
  }

  render() {
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="card"></div>`;
    this._card = this.shadowRoot.querySelector('.card');
    this._card.addEventListener('click', e => this.click(e));
    this._series = null;
    this._torrents = null;
    this._built = false;
    this.update();
  }

  ents() {
    const h = this._hass, out = {};
    Object.values(h.entities || {}).forEach(e => {
      if (e.platform === 'qbittorrent' && KEYS.includes(e.translation_key) && !out[e.translation_key]) out[e.translation_key] = e.entity_id;
    });
    return out;
  }

  update() {
    if (!this._hass || !this._card) return;
    const e = this._e = this.ents();
    if (!e.download_speed) {
      this._built = false;
      this._card.innerHTML = `<div class="top"><h2 class="dot">${esc(this._config.title)}</h2></div><div class="empty"><b class="dot">SIN QBITTORRENT</b><span class="mute">Añade la integración qBittorrent en Home Assistant</span></div>`;
      return;
    }
    if (!this._built) this.build();
    const h = this._hass, st = k => h.states[e[k]];
    const status = st('current_status')?.state, online = st('connection_status')?.state !== 'disconnected';
    const stEl = this._card.querySelector('.status');
    stEl.classList.toggle('busy', /down|up/.test(status || ''));
    stEl.lastElementChild.textContent = online ? STATUS[status] || '—' : 'Desconectado';
    const alt = st('alternative_speed')?.state === 'on';
    const turtle = this._card.querySelector('[data-alt]');
    if (turtle) { turtle.classList.toggle('on', alt); turtle.setAttribute('aria-pressed', alt); }
    this._card.querySelector('.limited').hidden = !alt;
    ['download_speed', 'upload_speed'].forEach(k => {
      const [n, u] = rate(bytes(st(k)));
      const el = this._card.querySelector(`[data-sp="${k}"] .val`);
      el.firstElementChild.textContent = n;
      el.lastElementChild.textContent = u;
    });
    [['active_torrents', 'Activos'], ['completed_torrents', 'Completados'], ['paused_torrents', 'En pausa'], ['errored_torrents', 'Con error']].forEach(([k]) => {
      const v = parseInt(st(k)?.state, 10), el = this._card.querySelector(`[data-stat="${k}"]`);
      if (!el) return;
      el.firstElementChild.textContent = Number.isFinite(v) ? v : '—';
      if (k === 'errored_torrents') el.classList.toggle('err', v > 0);
    });
    this.live();
  }

  build() {
    this._built = true;
    const e = this._e, c = this._config;
    const chart = '<div class="chart">' + `<i>${'<u></u>'.repeat(ROWS)}</i>`.repeat(COLS) + '</div>';
    this._card.innerHTML = `
      <div class="top"><h2 class="dot">${esc(c.title)}</h2><span class="status"><i></i><span></span></span>
        ${e.alternative_speed ? `<button class="r" data-alt aria-label="Velocidad alternativa" title="Velocidad alternativa"><ha-icon icon="mdi:turtle"></ha-icon></button>` : ''}</div>
      <div class="speeds">
        ${[['download_speed', 'mdi:arrow-down', 'Bajada', ''], ['upload_speed', 'mdi:arrow-up', 'Subida', ' up']].map(([k, i, l, cls]) => `
          <div class="sp${cls}" data-sp="${k}" data-info="${e[k]}">
            <div class="lbl mute"><ha-icon icon="${i}"></ha-icon>${l}</div>
            <div class="val"><b></b><span class="mute"></span></div>
            ${chart}
            <div class="axis mute"><span>−${c.history} min</span><span>ahora</span></div>
          </div>`).join('')}
      </div>
      <span class="limited mute" hidden><ha-icon icon="mdi:turtle"></ha-icon>Velocidad limitada</span>
      <div class="stats">
        ${[['active_torrents', 'Activos'], ['completed_torrents', 'Completados'], ['paused_torrents', 'En pausa'], ['errored_torrents', 'Con error']].filter(([k]) => e[k])
          .map(([k, l]) => `<div class="stat" data-stat="${k}"><b></b><span class="mute">${l}</span></div>`).join('')}
      </div>
      <div class="list"></div>`;
    this.fetchHistory();
    this.fetchTorrents();
  }

  async fetchHistory() {
    const e = this._e;
    if (!e?.download_speed || !this._hass) return;
    const end = new Date(), start = new Date(end - this._config.history * 60000);
    try {
      const r = await this._hass.callWS({
        type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        entity_ids: [e.download_speed, e.upload_speed], minimal_response: true, no_attributes: true, significant_changes_only: false,
      });
      this._series = {};
      [e.download_speed, e.upload_speed].forEach(id => {
        const unit = UNITS[this._hass.states[id]?.attributes.unit_of_measurement] ?? 1;
        const pts = (r[id] || []).map(p => [((p.lu ?? p.lc) * 1000), parseFloat(p.s) * unit]).filter(p => Number.isFinite(p[1]));
        const cols = Array(COLS).fill(null), step = (end - start) / COLS;
        let last = null, j = 0;
        for (let i = 0; i < COLS; i++) {
          const until = +start + step * (i + 1);
          let max = null;
          while (j < pts.length && pts[j][0] <= until) { max = Math.max(max ?? 0, pts[j][1]); last = pts[j][1]; j++; }
          cols[i] = max ?? last;
        }
        this._series[id] = cols;
      });
    } catch {
      this._series = null;
    }
    this.live();
  }

  live() {
    if (!this._series) return;
    ['download_speed', 'upload_speed'].forEach(k => {
      const id = this._e[k], cols = [...(this._series[id] || [])];
      if (!cols.length) return;
      cols[COLS - 1] = bytes(this._hass.states[id]) ?? cols[COLS - 1];
      const top = Math.max(...cols.map(v => v || 0), 1);
      this._card.querySelectorAll(`[data-sp="${k}"] .chart i`).forEach((col, i) => {
        const n = cols[i] ? Math.max(1, Math.round(cols[i] / top * ROWS)) : 0;
        [...col.children].forEach((u, r) => { u.classList.toggle('on', r < n); u.classList.toggle('lt', i === COLS - 1 && r === n - 1); });
      });
    });
  }

  async fetchTorrents() {
    if (!this._e?.download_speed || !this._hass) return;
    try {
      const r = await this._hass.callWS({ type: 'call_service', domain: 'qbittorrent', service: 'get_all_torrents', service_data: { torrent_filter: 'all' }, return_response: true });
      const all = Object.values(r.response?.all_torrents || {}).flatMap(group => Object.entries(group).map(([name, t]) => ({ name, ...t })));
      this._torrents = all.sort((a, b) => ORDER(a.status) - ORDER(b.status) || parseFloat(b.percent_done) - parseFloat(a.percent_done));
    } catch {
      this._torrents = null;
    }
    this.drawList();
  }

  drawList() {
    const list = this._card.querySelector('.list');
    if (!list) return;
    const all = this._torrents;
    if (!all) { list.innerHTML = ''; return; }
    if (!all.length) { list.innerHTML = `<div class="empty"><span class="mute">No hay descargas</span></div>`; return; }
    const shown = this._all ? all : all.slice(0, this._config.max);
    list.innerHTML = shown.map(t => {
      const p = Math.min(100, parseFloat(t.percent_done) || 0), k = ORDER(t.status), on = Math.round(p / 100 * DOTS);
      const cls = k === 0 ? 'dl' : k === 1 ? 'err' : k === 3 ? 'stop' : k >= 4 ? 'done' : 'wait';
      const left = k === 0 ? eta(t.eta) : '';
      return `<div class="t ${cls}">
        <div class="row"><span class="name" title="${esc(t.name)}">${esc(t.name)}</span><span class="pct">${p >= 100 ? '100' : p.toFixed(p < 10 ? 1 : 0)} %</span></div>
        <div class="bar">${Array.from({ length: DOTS }, (_, i) => `<u class="${i < on ? 'on' : ''}${k === 0 && i === on - 1 ? ' head' : ''}"></u>`).join('')}</div>
        <div class="meta mute">${k === 0 ? `<span class="live"><i></i>${LABEL[t.status] || t.status}</span>` : `<span class="state">${LABEL[t.status] || t.status}</span>`}<span>${left ? `Quedan ${left}` : k >= 4 ? `Ratio ${t.ratio}` : ''}</span></div>
      </div>`;
    }).join('') + (all.length > this._config.max ? `<button class="more" data-more>${this._all ? 'Ver menos' : `Ver las ${all.length}`}</button>` : '');
  }

  click(e) {
    const t = e.target.closest('[data-alt],[data-info],[data-more]');
    if (!t) return;
    if ('alt' in t.dataset) this._hass.callService('switch', 'toggle', { entity_id: this._e.alternative_speed });
    else if ('more' in t.dataset) { this._all = !this._all; this.drawList(); }
    else if (t.dataset.info) this.moreInfo(t.dataset.info);
  }
}

class MonodotQbittorrentCardEditor extends MonodotEditor {
  static schema = [
    { name: 'title', selector: { text: {} } },
    {
      type: 'grid', name: '', schema: [
        { name: 'max', selector: { number: { min: 1, max: 50, mode: 'box' } } },
        { name: 'history', selector: { select: { mode: 'dropdown', options: [[2, '2 minutos'], [5, '5 minutos'], [10, '10 minutos'], [15, '15 minutos'], [30, '30 minutos'], [60, '1 hora'], [120, '2 horas']].map(([value, label]) => ({ value: String(value), label })) } } },
      ],
    },
  ];
  static labels = { title: 'Título', max: 'Descargas en la lista', history: 'Gráfica de velocidad' };
  toForm(c) { return { max: 5, ...c, history: String(c.history ?? 10) }; }
  fromForm(v) { return { ...v, history: v.history ? Number(v.history) : undefined }; }
}

registerEditor('monodot-qbittorrent-card-editor', MonodotQbittorrentCardEditor);
register('monodot-qbittorrent-card', MonodotQbittorrentCard, 'Monodot · Descargas', 'Velocidad, historial y progreso de qBittorrent');
