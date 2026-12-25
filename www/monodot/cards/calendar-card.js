// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, MonodotEditor, BASE_CSS, TIME_ZONES, esc, icon, register, registerEditor } from './shared.js';

const COLORS = ['#f2f2f2', '#d71921', '#f5b82e', '#5fd16e', '#8c8c8c'];
const DAY = 86400000;
const REFRESH_MS = 5 * 60 * 1000;
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const CSS = BASE_CSS + `
.wrap{container-type:inline-size}
.head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px}
h3{margin:0;font:900 20px var(--ha-card-header-font-family,monospace);letter-spacing:.02em}
.head span{font-size:13px}

.month{display:none;gap:24px}
.side{border-left:1px solid var(--divider-color,#262626);padding-left:24px}
.v-month .month{display:grid;grid-template-columns:1fr;gap:16px}
.v-month .side{border-left:0;padding-left:0;border-top:1px solid var(--divider-color,#262626);padding-top:14px}
.v-month .agenda,.v-month .head span{display:none}
@container (min-width:640px){
  .v-auto .month,.v-month .month{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px}
  .v-auto .agenda,.v-auto .head span{display:none}
  .v-month .side{border-top:0;padding-top:0;border-left:1px solid var(--divider-color,#262626);padding-left:24px}
}

.nav{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.nav b{flex:1;font:900 18px var(--ha-card-header-font-family,monospace);letter-spacing:.02em;text-transform:uppercase}
.nav button{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;padding:0;background:none;color:inherit;border:1px solid var(--divider-color,#262626);cursor:pointer}
.nav button.today{width:auto;padding:0 14px;border-radius:9999px;font:600 13px var(--primary-font-family,sans-serif)}
.grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.wd{text-align:center;font-size:12px;padding-bottom:6px}
.cell{position:relative;aspect-ratio:1/.82;border:0;border-radius:12px;background:none;color:inherit;font:500 15px var(--primary-font-family,sans-serif);cursor:pointer;display:grid;place-items:center}
.cell:hover{background:var(--secondary-background-color,#0d0d0d)}
.cell.out{color:var(--disabled-text-color,#4d4d4d)}
.cell.is-today{color:var(--accent-color,#d71921);font-weight:700}
.cell.sel{background:var(--primary-color,#f2f2f2);color:var(--text-primary-color,#000)}
.cell.sel.is-today{color:var(--accent-color,#d71921)}
.cell i{position:absolute;bottom:14%;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--accent-color,#d71921)}
.side h4{margin:4px 0 2px;font-size:28px;line-height:1}
.side .sub{font-size:13px;margin-bottom:14px;text-transform:capitalize}
.none{font-size:14px;padding-top:4px}

.day{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;padding:12px 0;border-top:1px solid var(--divider-color,#262626)}
.day:first-of-type{border-top:0}
.num{font-size:30px;line-height:1}
.lbl{display:block;font-size:12px;margin-top:4px;text-transform:capitalize}
.day.is-today .num{color:var(--accent-color,#d71921)}
.ev{display:grid;grid-template-columns:10px minmax(0,1fr);gap:10px;align-items:start;padding:3px 0;cursor:pointer}
.ev + .ev{margin-top:6px}
.ev i{width:8px;height:8px;border-radius:50%;margin-top:6px}
.ev b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev small{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev.past{opacity:.45}
.live{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:9999px;background:var(--accent-color,#d71921);color:#fff;font-size:11px;font-weight:600;vertical-align:1px}
.empty{padding:14px 0 4px}
.empty b{display:block;font-size:22px;line-height:1.1;margin-bottom:4px}
`;

const keyOf = d => d.toISOString().slice(0, 10);
const fromKey = k => new Date(`${k}T12:00:00Z`);
const addDays = (k, n) => keyOf(new Date(fromKey(k).getTime() + n * DAY));

class MonodotCalendarCard extends MonodotCard {
  normalize(c) {
    const list = c.entities || (c.entity ? [c.entity] : []);
    const entities = list.map((e, i) => {
      const o = typeof e === 'string' ? { entity: e } : e;
      return { ...o, color: o.color || COLORS[i % COLORS.length] };
    });
    const view = ['month', 'agenda'].includes(c.view) ? c.view : 'auto';
    return { title: 'AGENDA', days: 7, max: 8, ...c, entities, view };
  }
  static getConfigElement() { return document.createElement('monodot-calendar-card-editor'); }
  static getStubConfig(hass) {
    const cal = Object.keys(hass?.states || {}).find(k => k.startsWith('calendar.'));
    return { entities: cal ? [cal] : [] };
  }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  get tz() { return this._config.time_zone || this._hass?.config?.time_zone; }
  today() { return this.dayOf(new Date()); }
  dayOf(date) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: this.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }

  onConnect() {
    this._timer = setInterval(() => this.load(), REFRESH_MS);
    this._tick = setInterval(() => this.draw(), 60000);
  }
  onDisconnect() { clearInterval(this._timer); clearInterval(this._tick); }

  render() {
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="wrap v-${this._config.view}"><div class="card">
      <div class="head"><h3>${esc(this._config.title)}</h3><span class="mute" id="range"></span></div>
      <div class="month">
        <div>
          <div class="nav">
            <b class="dot" id="mname"></b>
            <button class="today" data-nav="0">Hoy</button>
            <button data-nav="-1" aria-label="Mes anterior">${icon('left', 18)}</button>
            <button data-nav="1" aria-label="Mes siguiente">${icon('right', 18)}</button>
          </div>
          <div class="grid" id="grid"></div>
        </div>
        <div class="side" id="side"></div>
      </div>
      <div class="agenda" id="agenda"></div>
    </div></div>`;
    this.shadowRoot.querySelector('.card').addEventListener('click', e => this.onClick(e));
    this._events = null;
    this._selected = null;
    this._month = null;
    this.load();
  }

  onClick(e) {
    const ev = e.target.closest('.ev');
    if (ev) return this.moreInfo(ev.dataset.e);
    const cell = e.target.closest('.cell');
    if (cell) {
      this._selected = cell.dataset.k;
      if (!cell.classList.contains('out')) return this.drawMonth();
      this._month = cell.dataset.k.slice(0, 7);
      return this.load();
    }
    const nav = e.target.closest('[data-nav]');
    if (!nav) return;
    const n = Number(nav.dataset.nav);
    if (!n) { this._month = null; this._selected = null; }
    else {
      const [y, m] = this.month().split('-').map(Number);
      const d = new Date(Date.UTC(y, m - 1 + n, 1));
      this._month = keyOf(d).slice(0, 7);
    }
    this.load();
  }

  update() {
    const h = this._hass;
    if (!h || !this._config) return;
    const sig = this._config.entities.map(e => h.states[e.entity]?.last_updated).join('|');
    if (sig !== this._sig) { this._sig = sig; this.load(); }
  }

  month() { return this._month || this.today().slice(0, 7); }
  gridStart() {
    const first = fromKey(`${this.month()}-01`);
    return addDays(keyOf(first), -((first.getUTCDay() + 6) % 7));
  }

  async load() {
    const h = this._hass, c = this._config;
    if (!h || !c || !this.shadowRoot?.getElementById('grid')) return;
    if (!c.entities.length) return this.draw();
    const today = this.today(), gs = this.gridStart();
    const from = [today, gs].sort()[0], to = [addDays(today, c.days), addDays(gs, 42)].sort()[1];
    const q = `start=${encodeURIComponent(fromKey(addDays(from, -1)).toISOString())}&end=${encodeURIComponent(fromKey(addDays(to, 1)).toISOString())}`;
    const seq = this._seq = (this._seq || 0) + 1;
    const lists = await Promise.all(c.entities.map(cal =>
      h.callApi('GET', `calendars/${cal.entity}?${q}`).then(evs => evs.map(ev => ({ ...ev, cal }))).catch(() => [])));
    if (seq !== this._seq) return;
    this._events = lists.flat();
    this.draw();
  }

  byDay() {
    const map = new Map();
    const add = (k, item) => { if (!map.has(k)) map.set(k, []); map.get(k).push(item); };
    for (const ev of this._events || []) {
      if (ev.start.date) {
        for (let k = ev.start.date; k < ev.end.date; k = addDays(k, 1)) add(k, { ev, allDay: true, sort: '' });
      } else {
        const s = new Date(ev.start.dateTime), e = new Date(ev.end.dateTime);
        const last = this.dayOf(new Date(e.getTime() - 1));
        for (let k = this.dayOf(s); k <= last; k = addDays(k, 1)) add(k, { ev, s, e, sort: s.toISOString() });
      }
    }
    for (const items of map.values()) items.sort((a, b) => a.sort.localeCompare(b.sort));
    return map;
  }

  item({ ev, allDay, s, e }) {
    const now = new Date(), timeZone = this.tz;
    const hm = d => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone });
    const live = !allDay && s <= now && now < e, past = !allDay && e <= now;
    return `<div class="ev${past ? ' past' : ''}" data-e="${esc(ev.cal.entity)}"><i style="background:${esc(ev.cal.color)}"></i><div>
      <b>${esc(ev.summary)}${live ? '<span class="live">Ahora</span>' : ''}</b>
      <small class="mute">${allDay ? 'Todo el día' : `${hm(s)} – ${hm(e)}`}${ev.location ? ` · ${esc(ev.location)}` : ''}</small>
    </div></div>`;
  }

  draw() {
    const r = this.shadowRoot;
    if (!r?.getElementById('grid')) return;
    if (!this._config.entities.length) {
      r.getElementById('range').textContent = '';
      r.querySelector('.month').style.display = 'none';
      r.getElementById('agenda').style.display = 'block';
      r.getElementById('agenda').innerHTML = '<div class="empty"><b class="dot">SIN CALENDARIO</b><span class="mute">Elige uno o más calendarios en la configuración de la tarjeta.</span></div>';
      return;
    }
    if (!this._events) return;
    this._days = this.byDay();
    this.drawMonth();
    this.drawAgenda();
  }

  drawMonth() {
    const r = this.shadowRoot, today = this.today(), month = this.month(), gs = this.gridStart();
    const sel = this._selected || (month === today.slice(0, 7) ? today : `${month}-01`);
    r.getElementById('mname').textContent = `${fromKey(`${month}-01`).toLocaleDateString('es-ES', { month: 'long', timeZone: 'UTC' })} ${month.slice(0, 4)}`;
    const cells = Array.from({ length: 42 }, (_, i) => {
      const k = addDays(gs, i), cls = ['cell'];
      if (k.slice(0, 7) !== month) cls.push('out');
      if (k === today) cls.push('is-today');
      if (k === sel) cls.push('sel');
      return `<button class="${cls.join(' ')}" data-k="${k}" aria-label="${k}">${Number(k.slice(8))}${this._days.has(k) ? '<i></i>' : ''}</button>`;
    });
    r.getElementById('grid').innerHTML = WEEKDAYS.map(d => `<span class="wd mute">${d}</span>`).join('') + cells.join('');

    const date = fromKey(sel), items = this._days.get(sel) || [];
    const name = sel === today ? 'Hoy' : sel === addDays(today, 1) ? 'Mañana' : date.toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'UTC' });
    r.getElementById('side').innerHTML = `<h4 class="dot">${date.getUTCDate()}</h4>
      <div class="sub mute">${name} · ${date.toLocaleDateString('es-ES', { month: 'long', timeZone: 'UTC' })}</div>
      ${items.length ? items.map(i => this.item(i)).join('') : '<div class="none mute">Sin eventos este día.</div>'}`;
  }

  drawAgenda() {
    const r = this.shadowRoot, c = this._config, today = this.today(), last = addDays(today, c.days);
    const keys = [...this._days.keys()].filter(k => k >= today && k < last).sort();

    let left = c.max;
    const html = [];
    for (const k of keys) {
      if (left <= 0) break;
      const items = this._days.get(k).slice(0, left);
      left -= items.length;
      const date = fromKey(k);
      const label = k === today ? 'Hoy' : k === addDays(today, 1) ? 'Mañana' : date.toLocaleDateString('es-ES', { weekday: 'short', timeZone: 'UTC' });
      html.push(`<div class="day${k === today ? ' is-today' : ''}">
        <div><span class="num dot">${date.getUTCDate()}</span><span class="lbl mute">${label}</span></div>
        <div>${items.map(i => this.item(i)).join('')}</div>
      </div>`);
    }
    r.getElementById('range').textContent = `Próximos ${c.days} días`;
    r.getElementById('agenda').innerHTML = html.join('')
      || `<div class="empty"><b class="dot">NADA A LA VISTA</b><span class="mute">No hay eventos en los próximos ${c.days} días.</span></div>`;
  }
}

class MonodotCalendarCardEditor extends MonodotEditor {
  static schema = [
    { name: 'entities', required: true, selector: { entity: { domain: 'calendar', multiple: true } } },
    { name: 'view', selector: { select: { mode: 'dropdown', options: [
      { value: 'auto', label: 'Automática, según el ancho' },
      { value: 'month', label: 'Mes' },
      { value: 'agenda', label: 'Agenda' },
    ] } } },
    { name: 'title', selector: { text: {} } },
    { name: 'days', selector: { number: { min: 1, max: 31, mode: 'box' } } },
    { name: 'max', selector: { number: { min: 1, max: 30, mode: 'box' } } },
    { name: 'time_zone', selector: { select: { options: TIME_ZONES, mode: 'dropdown', custom_value: true } } },
  ];
  static labels = {
    entities: 'Calendarios',
    view: 'Vista',
    title: 'Título',
    days: 'Días de la agenda',
    max: 'Máximo de eventos en la agenda',
    time_zone: 'Zona horaria',
  };
  static helpers = {
    title: 'Por defecto, AGENDA',
    days: 'Por defecto, 7',
    max: 'Por defecto, 8',
    time_zone: 'Por defecto, la de Home Assistant',
  };
  toForm(c) {
    const list = c.entities || (c.entity ? [c.entity] : []);
    return { ...c, view: c.view || 'auto', entities: list.map(e => (typeof e === 'string' ? e : e.entity)) };
  }
  fromForm(v, old) {
    const colors = Object.fromEntries((old.entities || []).filter(e => typeof e === 'object').map(e => [e.entity, e]));
    const { entity, ...rest } = v;
    return { ...rest, view: v.view === 'auto' ? undefined : v.view, entities: (v.entities || []).map(e => colors[e] || e) };
  }
}

registerEditor('monodot-calendar-card-editor', MonodotCalendarCardEditor);
register('monodot-calendar-card', MonodotCalendarCard, 'Monodot · Calendario', 'Mes con eventos en pantallas grandes y agenda de los próximos días en el móvil');
