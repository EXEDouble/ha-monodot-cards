// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, BASE_CSS, esc, register, registerEditor } from './shared.js';

const TOGGLE = ['light', 'switch', 'fan', 'input_boolean', 'siren', 'humidifier'];
const ACTIVE = ['on', 'playing', 'open', 'opening', 'unlocked', 'home', 'cleaning', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'streaming', 'recording'];
const NUMERIC = ['sensor', 'number', 'input_number'];

const ICONS = {
  view: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  cut: '<rect x="3" y="12" width="18" height="8" rx="1"/><path d="M3 16h18M9 12v4M15 16v4"/>',
  devices: '<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
};
const tool = (name, label, on) => `<button class="r${on ? ' on' : ''}" data-tool="${name}" aria-pressed="${!!on}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24">${ICONS[name]}</svg></button>`;

const CSS = BASE_CSS + `
.card{position:relative;padding:0;overflow:hidden}
.stage{position:relative;touch-action:none;background:radial-gradient(110% 90% at 50% 25%,#242424,#060606)}
.stage canvas{display:block;width:100%;height:100%}
.head{position:absolute;top:14px;left:16px;pointer-events:none}
.head b{display:block;font:900 20px var(--ha-card-header-font-family,monospace);letter-spacing:.02em}
.head span{font-size:12px}
.dv{position:absolute;left:0;top:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;min-width:34px;padding:0 8px;border-radius:9999px;cursor:pointer;color:#e6e6e6;background:rgba(0,0,0,.72);backdrop-filter:blur(8px);border:1px solid #333;font:600 12px var(--primary-font-family,sans-serif)}
.dv ha-state-icon{--mdc-icon-size:18px;display:flex}
.dv span:empty{display:none}
.dv.on{background:#f2f2f2;border-color:#f2f2f2;color:#000}
.dv.na{opacity:.4}
.nodev .dv{visibility:hidden}
.tools{position:absolute;right:12px;bottom:12px;display:flex;flex-direction:column;gap:8px}
button.r{width:40px;height:40px;display:grid;place-items:center;padding:0;border-radius:50%;cursor:pointer;color:#cfcfcf;background:rgba(0,0,0,.72);backdrop-filter:blur(8px);border:1px solid var(--ha-card-border-color,#262626)}
button.r:hover{color:#fff}
button.r.on{background:#f2f2f2;border-color:#f2f2f2;color:#000}
button.r svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.placing canvas{cursor:crosshair}
.placing .dv{pointer-events:none;opacity:.35}
.veil{position:absolute;inset:0;display:none;place-items:center;text-align:center;padding:24px}
.veil b{display:block;font-size:24px;margin-bottom:6px}
.veil span{font-size:13px;word-break:break-all}
.empty .veil{display:grid}
.empty .tools,.empty .head{display:none}
`;

class MonodotHomeCard extends MonodotCard {
  static getConfigElement() { return document.createElement('monodot-home-card-editor'); }
  static getStubConfig() { return { model: '/local/casa.glb' }; }

  normalize(c) {
    return {
      title: 'Casa',
      view: '3d',
      height: 520,
      cut: 1.1,
      ...c,
      devices: (c.devices || []).map(d => (typeof d === 'string' ? { entity: d } : d)).filter(d => d?.entity),
    };
  }

  getCardSize() { return Math.ceil(this._config.height / 50); }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  set preview(v) { this._preview = v; }
  set editMode(v) { this.preview = v; }

  onConnect() {
    this._onPlace ||= e => { if (this._preview) this.setPlacing(e.detail); };
    window.addEventListener('monodot-home-place', this._onPlace);
  }

  onDisconnect() {
    window.removeEventListener('monodot-home-place', this._onPlace);
    this.teardown();
  }

  setPlacing(on) {
    this._placing = on;
    this._card?.classList.toggle('placing', on);
    if (!on) this._scene?.mark(null);
  }

  teardown() {
    this._token = null;
    this._scene?.dispose();
    this._scene = null;
  }

  async render() {
    this.teardown();
    const c = this._config, token = this._token = {};
    this.shadowRoot.innerHTML = `<style>${CSS}</style>
      <div class="card${c.model ? '' : ' empty'}">
        <div class="stage" style="height:${Number(c.height) || 520}px">
          <div class="head"><b class="dot">${esc(c.title)}</b>${c.subtitle ? `<span class="mute">${esc(c.subtitle)}</span>` : ''}</div>
          <div class="tools">
            ${tool('view', 'Vista 3D o planta', c.view === '3d')}
            ${tool('cut', 'Cortar paredes', !!c.cut)}
            ${c.devices.length ? tool('devices', 'Dispositivos', true) : ''}
          </div>
          <div class="veil"><div><b class="dot">SIN MODELO</b><span class="mute">Indica la ruta de tu modelo en «model»</span></div></div>
        </div>
      </div>`;
    if (!c.model) return;
    const $ = s => this.shadowRoot.querySelector(s);
    this._card = $('.card');
    this._stage = $('.stage');
    this.setPlacing(!!this._placing);

    const { createScene } = await import('./home-scene.js');
    if (token !== this._token) return;
    const sc = this._scene = createScene(this._stage);
    this._stage.prepend(sc.canvas);
    sc.view(c.view);
    sc.setCut(c.cut);

    this._devs = c.devices.map(d => {
      const el = document.createElement('button');
      el.className = 'dv';
      el.innerHTML = '<ha-state-icon></ha-state-icon><span></span>';
      el.addEventListener('click', () => this.press(d.entity));
      this._stage.appendChild(el);
      return { ...d, el };
    });
    sc.onFrame(() => this.place());

    let down = null;
    sc.canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    sc.canvas.addEventListener('pointerup', e => {
      if (!this._placing || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const hit = sc.pick(e.clientX, e.clientY);
      if (!hit) return;
      const p = hit.map(n => Math.round(n * 100) / 100);
      window.dispatchEvent(new CustomEvent('monodot-home-picked', { detail: p }));
      sc.mark(hit);
    });
    $('.tools').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const on = b.classList.toggle('on');
      b.setAttribute('aria-pressed', on);
      if (b.dataset.tool === 'view') sc.view(on ? '3d' : 'top');
      if (b.dataset.tool === 'cut') sc.setCut(on ? (Number(c.cut) || 1.1) : null);
      if (b.dataset.tool === 'devices') this._stage.classList.toggle('nodev', !on);
    });

    try {
      this._bounds = await sc.load(c.model);
    } catch {
      if (token !== this._token) return;
      this._card.classList.add('empty');
      $('.veil b').textContent = 'NO SE PUDO CARGAR';
      $('.veil span').textContent = c.model;
      return;
    }
    if (token !== this._token) return;
    this.anchor();
    this.update();
  }

  anchor() {
    const { min, max } = this._bounds, loose = this._devs.filter(d => !d.pos);
    const cols = Math.ceil(Math.sqrt(loose.length)), rows = Math.ceil(loose.length / cols);
    loose.forEach((d, i) => {
      d.p = [
        min[0] + ((i % cols) + 1) * (max[0] - min[0]) / (cols + 1),
        min[1] + 0.9,
        min[2] + (Math.floor(i / cols) + 1) * (max[2] - min[2]) / (rows + 1),
      ];
    });
    this._devs.filter(d => d.pos).forEach(d => { d.p = d.pos; });
  }

  update() {
    const h = this._hass;
    if (!h || !this._scene || !this._devs) return;
    const sun = h.states['sun.sun'];
    if (sun) this._scene.setDark(sun.state === 'below_horizon');
    this._devs.forEach(d => {
      const st = h.states[d.entity], [domain] = d.entity.split('.');
      const [icon, value] = d.el.children;
      icon.hass = h;
      icon.stateObj = st;
      icon.icon = d.icon;
      const numeric = st && NUMERIC.includes(domain) && !isNaN(parseFloat(st.state));
      const unit = st?.attributes.unit_of_measurement;
      value.textContent = numeric ? `${Math.round(parseFloat(st.state) * 10) / 10}${unit ? ' ' + unit : ''}` : '';
      d.el.classList.toggle('on', !!st && ACTIVE.includes(st.state));
      d.el.classList.toggle('na', !st || st.state === 'unavailable');
      const name = d.name || st?.attributes.friendly_name || d.entity;
      d.el.title = name;
      d.el.setAttribute('aria-label', name);
    });
  }

  place() {
    this._devs.forEach(d => {
      if (!d.p) return;
      const p = this._scene.project(d.p);
      d.el.style.display = p.visible ? '' : 'none';
      d.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`;
    });
  }

  press(entity) {
    const [domain] = entity.split('.');
    if (TOGGLE.includes(domain)) this._hass?.callService('homeassistant', 'toggle', { entity_id: entity });
    else this.moreInfo(entity);
  }
}

const GENERAL = [
  { name: 'model', required: true, selector: { text: {} } },
  { name: 'title', selector: { text: {} } },
  { name: 'subtitle', selector: { text: {} } },
  {
    type: 'grid', name: '', schema: [
      { name: 'view', selector: { select: { mode: 'dropdown', options: [{ value: '3d', label: '3D inclinada' }, { value: 'top', label: 'Planta' }] } } },
      { name: 'height', selector: { number: { min: 300, max: 1000, step: 20, unit_of_measurement: 'px', mode: 'box' } } },
      { name: 'cut', selector: { number: { min: 0, max: 3, step: 0.1, unit_of_measurement: 'm', mode: 'box' } } },
    ],
  },
];
const DEVICE = [
  { name: 'entity', required: true, selector: { entity: {} } },
  { type: 'grid', name: '', schema: [{ name: 'name', selector: { text: {} } }, { name: 'icon', selector: { icon: {} } }] },
];
const LABELS = {
  model: 'Modelo 3D (.glb)', title: 'Título', subtitle: 'Subtítulo', view: 'Vista inicial', height: 'Altura', cut: 'Cortar paredes a',
  entity: 'Entidad', name: 'Nombre', icon: 'Icono',
};
const HELPERS = { model: 'Ruta del archivo dentro de www, por ejemplo /local/casa.glb', cut: '0 para ver las paredes enteras' };

const EDITOR_CSS = `
.devices{margin-top:24px}
.devices h3{margin:0 0 4px;font-size:16px;font-weight:500}
.devices p{margin:0 0 12px;font-size:13px;color:var(--secondary-text-color)}
.dev{border:1px solid var(--divider-color);border-radius:12px;padding:12px;margin-bottom:12px}
.dev.active{border-color:var(--accent-color,#d71921)}
.row{display:flex;align-items:center;gap:8px;margin-top:8px}
.row span{flex:1;font-size:13px;color:var(--secondary-text-color)}
.row span.set{color:var(--primary-text-color);font-family:'Space Mono',monospace}
.devices button{min-height:34px;padding:0 14px;border-radius:18px;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);font:500 13px var(--primary-font-family,sans-serif);cursor:pointer}
.devices button.on{background:var(--accent-color,#d71921);border-color:var(--accent-color,#d71921);color:#fff}
.devices button.add{width:100%;border-style:dashed}
`;

const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null));

class MonodotHomeCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    const incoming = (config.devices || []).map(d => (typeof d === 'string' ? { entity: d } : { ...d }));
    if (!this._devices || JSON.stringify(this.filled()) !== JSON.stringify(incoming)) this._devices = incoming;
    this.draw();
  }

  filled() { return this._devices.filter(d => d.entity).map(clean); }

  set hass(h) { this._hass = h; this.draw(); }

  connectedCallback() {
    this._onPick ||= e => this.picked(e.detail);
    window.addEventListener('monodot-home-picked', this._onPick);
  }

  disconnectedCallback() {
    window.removeEventListener('monodot-home-picked', this._onPick);
    this.placing(null);
  }

  emit() {
    const devices = this.filled();
    const { devices: _, ...rest } = this._config;
    this._config = clean({ ...rest, ...(devices.length ? { devices } : {}) });
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config }, bubbles: true, composed: true }));
  }

  form(schema, data, onChange) {
    const f = document.createElement('ha-form');
    f.computeLabel = s => LABELS[s.name] ?? s.name;
    f.computeHelper = s => HELPERS[s.name];
    f.schema = schema;
    f.addEventListener('value-changed', e => { e.stopPropagation(); onChange(e.detail.value); });
    f.hass = this._hass;
    f.data = data;
    return f;
  }

  draw() {
    if (!this._config || !this._hass) return;
    if (!this._general) {
      this.innerHTML = `<style>${EDITOR_CSS}</style><div class="general"></div>
        <div class="devices"><h3>Dispositivos</h3><p>Pulsa «Colocar» y toca el modelo en la vista previa, donde quieras el icono.</p><div class="list"></div><button class="add">Añadir dispositivo</button></div>`;
      this._general = this.form(GENERAL, {}, v => {
        const { devices } = this._config;
        this._config = clean({ ...v, devices });
        this.emit();
      });
      this.querySelector('.general').appendChild(this._general);
      this.querySelector('.add').addEventListener('click', () => { this._devices.push({ entity: '' }); this.drawDevices(); });
    }
    this._general.hass = this._hass;
    this._general.data = { view: '3d', height: 520, cut: 1.1, ...this._config };
    if (this._rows?.length !== this._devices.length) this.drawDevices();
    else this._rows.forEach((r, i) => { r.form.hass = this._hass; r.form.data = this._devices[i]; this.drawPos(r, i); });
  }

  drawDevices() {
    const list = this.querySelector('.list');
    list.innerHTML = '';
    this._rows = this._devices.map((d, i) => {
      const el = document.createElement('div');
      el.className = 'dev';
      const form = this.form(DEVICE, d, v => { this._devices[i] = { ...v, pos: this._devices[i].pos }; this.emit(); });
      el.appendChild(form);
      el.insertAdjacentHTML('beforeend', '<div class="row"><span></span><button class="place">Colocar</button><button class="del">Quitar</button></div>');
      el.querySelector('.place').addEventListener('click', () => this.placing(this._active === i ? null : i));
      el.querySelector('.del').addEventListener('click', () => { this.placing(null); this._devices.splice(i, 1); this.drawDevices(); this.emit(); });
      list.appendChild(el);
      const row = { el, form };
      this.drawPos(row, i);
      return row;
    });
  }

  drawPos(row, i) {
    const pos = this._devices[i].pos, span = row.el.querySelector('.row span'), active = this._active === i;
    span.textContent = active ? 'Toca el modelo…' : pos ? pos.join(', ') : 'Sin colocar';
    span.classList.toggle('set', !!pos && !active);
    row.el.classList.toggle('active', active);
    row.el.querySelector('.place').classList.toggle('on', active);
  }

  placing(i) {
    this._active = i;
    window.dispatchEvent(new CustomEvent('monodot-home-place', { detail: i !== null && i !== undefined }));
    this._rows?.forEach((r, n) => this.drawPos(r, n));
  }

  picked(pos) {
    const i = this._active;
    if (i === null || i === undefined || !this._devices[i]) return;
    this._devices[i] = { ...this._devices[i], pos };
    this.placing(null);
    this.emit();
  }
}

registerEditor('monodot-home-card-editor', MonodotHomeCardEditor);
register('monodot-home-card', MonodotHomeCard, 'Monodot · Casa 3D', 'Tu modelo 3D de la casa con los dispositivos encima, listos para tocar');
