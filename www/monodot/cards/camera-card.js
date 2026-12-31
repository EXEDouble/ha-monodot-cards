// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, MonodotEditor, BASE_CSS, esc, icon, register, registerEditor } from './shared.js';

const SNAPSHOT_MS = 10000;
let playerReady = null;
function loadPlayer(hass, entity) {
  if (customElements.get('ha-camera-stream')) return Promise.resolve(true);
  playerReady ??= (async () => {
    const helpers = await window.loadCardHelpers?.();
    if (!helpers) return false;
    const probe = await helpers.createCardElement({ type: 'picture-entity', entity, camera_view: 'live', show_name: false, show_state: false });
    probe.hass = hass;
    probe.style.cssText = 'position:fixed;left:-9999px;top:0;width:320px;height:180px;opacity:0;pointer-events:none';
    document.body.appendChild(probe);
    const ok = await Promise.race([
      customElements.whenDefined('ha-camera-stream').then(() => true),
      new Promise(done => setTimeout(() => done(false), 15000)),
    ]);
    probe.remove();
    if (!ok) playerReady = null;
    return ok;
  })();
  return playerReady;
}

const TPLINK = { pan_left: 'left', pan_right: 'right', tilt_up: 'up', tilt_down: 'down' };

const CSS = BASE_CSS + `
.card{padding:0;overflow:hidden}
.view{position:relative;aspect-ratio:var(--ratio,16/9);background:#000;cursor:pointer}
.view > *:not(.layer){position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.view ha-camera-stream{--video-max-height:100%;display:flex;align-items:center;justify-content:center}
.view img[hidden]{display:none}
.layer{position:absolute;inset:0;pointer-events:none}
.status{position:absolute;top:12px;left:12px;display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:9999px;background:rgba(0,0,0,.62);backdrop-filter:blur(8px);font-size:12px;font-weight:600;letter-spacing:.06em}
.status i{width:8px;height:8px;border-radius:50%;background:var(--accent-color,#d71921)}
.status.off i{background:var(--secondary-text-color,#8c8c8c)}
.live .status i{animation:blink 1.6s steps(2) infinite}
@keyframes blink{50%{opacity:.25}}
.veil{position:absolute;inset:0;display:none;place-items:center;text-align:center;background:#000}
.veil b{display:block;font-size:26px}
.veil span{font-size:13px}
.is-off .veil{display:grid}
.pad{position:absolute;right:12px;bottom:12px;display:grid;grid-template:repeat(3,38px)/repeat(3,38px);gap:2px;pointer-events:auto}
.pad button{border-radius:50%}
.pad [data-ptz=up]{grid-area:1/2}.pad [data-ptz=left]{grid-area:2/1}.pad [data-ptz=right]{grid-area:2/3}.pad [data-ptz=down]{grid-area:3/2}
.is-off .pad{display:none}
.bar{display:flex;align-items:center;gap:8px;padding:12px 14px}
.bar h3{flex:1;margin:0;font:900 18px var(--ha-card-header-font-family,monospace);letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
button.r{width:38px;height:38px;flex:none;display:grid;place-items:center;padding:0;border-radius:50%;cursor:pointer;color:#cfcfcf;background:rgba(0,0,0,.62);backdrop-filter:blur(8px);border:1px solid var(--divider-color,#262626)}
.bar button.r{background:none;color:var(--primary-text-color,#f2f2f2)}
button.r.on{background:var(--primary-text-color,#f2f2f2);border-color:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111)}
button.r ha-state-icon{--mdc-icon-size:20px}
.view:fullscreen{aspect-ratio:auto}
.card{container-type:inline-size}
@container (max-width:480px){
  .pad{right:8px;bottom:8px;grid-template:repeat(3,30px)/repeat(3,30px)}
  .pad button.r{width:30px;height:30px}
  .pad svg{width:15px;height:15px}
}
.view:fullscreen .pad{right:32px;bottom:32px;gap:8px;grid-template:repeat(3,64px)/repeat(3,64px)}
.view:fullscreen .pad button.r{width:64px;height:64px;background:rgba(0,0,0,.55)}
.view:fullscreen .pad svg{width:28px;height:28px}
@media (prefers-reduced-motion:reduce){.live .status i{animation:none}}
`;

class MonodotCameraCard extends MonodotCard {
  normalize(c) { return { ratio: '16:9', ptz: true, toggles: [], ...c }; }
  static getConfigElement() { return document.createElement('monodot-camera-card-editor'); }
  static getStubConfig(hass) {
    const entity = Object.keys(hass?.states || {}).find(k => k.startsWith('camera.'));
    return entity ? { entity } : {};
  }
  getCardSize() { return 5; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  onConnect() { this._snap = setInterval(() => this.refreshSnapshot(), SNAPSHOT_MS); }
  onDisconnect() { clearInterval(this._snap); }

  found() {
    const h = this._hass, c = this._config, out = { ptz: {}, power: c.power, privacy: c.privacy };
    const device = c.entity && h.entities?.[c.entity]?.device_id;
    if (device) {
      for (const e of Object.values(h.entities)) {
        if (e.device_id !== device || e.platform !== 'tplink') continue;
        if (TPLINK[e.translation_key]) out.ptz[TPLINK[e.translation_key]] ??= e.entity_id;
        if (e.entity_id.startsWith('switch.') && e.translation_key === 'state') out.power ??= e.entity_id;
      }
    }
    Object.assign(out.ptz, c.ptz_entities || {});
    const p = out.ptz;
    if (c.invert_pan) [p.left, p.right] = [p.right, p.left];
    if (c.invert_tilt) [p.up, p.down] = [p.down, p.up];
    return out;
  }

  render() {
    const c = this._config, [w, h] = String(c.ratio).split(':').map(Number);
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="card">
      <div class="view" id="view" style="--ratio:${w || 16}/${h || 9}">
        <img id="still" alt="">
        <div class="layer">
          <span class="status" id="status"><i></i><span></span></span>
          <div class="veil"><div><b class="dot" id="veil-title"></b><span class="mute" id="veil-text"></span></div></div>
          <div class="pad" id="pad"></div>
        </div>
      </div>
      <div class="bar"><h3 id="title"></h3><div id="toggles" style="display:contents"></div>
        <button class="r" data-a="power" id="power" hidden></button>
        <button class="r" data-a="full" aria-label="Pantalla completa" title="Pantalla completa">${icon('fullscreen', 18)}</button>
      </div>
    </div>`;
    this.shadowRoot.querySelector('.card').addEventListener('click', e => this.onClick(e));
    this._stream = null;
    this._found = null;
    this.update();
  }

  onClick(e) {
    const b = e.target.closest('button'), c = this._config, f = this._found || {};
    if (!b) { if (e.target.closest('#view') && c.entity && !document.fullscreenElement) this.moreInfo(c.entity); return; }
    if (b.dataset.ptz) { const id = f.ptz[b.dataset.ptz]; this.refreshSoon(); return this._hass.callService(id.split('.')[0], 'press', { entity_id: id }); }
    if (b.dataset.toggle) return this._hass.callService('homeassistant', 'toggle', { entity_id: b.dataset.toggle });
    if (b.dataset.a === 'power') return this._hass.callService('homeassistant', 'toggle', { entity_id: f.power || f.privacy });
    if (b.dataset.a === 'full') {
      const v = this.shadowRoot.getElementById('view');
      if (document.fullscreenElement) document.exitFullscreen(); else v.requestFullscreen?.();
    }
  }

  async attachStream(stateObj) {
    if (this._stream) { this._stream.hass = this._hass; this._stream.stateObj = stateObj; return; }
    if (this._loading || Date.now() < (this._retryAt || 0)) return;
    this._loading = true;
    const ok = await loadPlayer(this._hass, stateObj.entity_id);
    this._loading = false;
    if (!ok) { this._retryAt = Date.now() + 30000; return; }
    const s = document.createElement('ha-camera-stream');
    s.hass = this._hass; s.stateObj = stateObj; s.muted = true; s.controls = false; s.allowExoPlayer = true;
    const still = this.shadowRoot.getElementById('still');
    still.after(s);
    still.hidden = true;
    this._stream = s;
    this.update();
  }

  refreshSoon() { [1500, 4000].forEach(ms => setTimeout(() => this.refreshSnapshot(), ms)); }

  refreshSnapshot() {
    const st = this._config?.entity && this._hass?.states[this._config.entity], img = this.shadowRoot?.getElementById('still');
    if (st && img && !this._stream) img.src = `${st.attributes.entity_picture}&t=${Date.now()}`;
  }

  update() {
    const r = this.shadowRoot, h = this._hass, c = this._config;
    if (!r?.getElementById('view') || !h) return;
    const st = c.entity && h.states[c.entity];
    const f = this._found = this.found();
    const name = c.title || st?.attributes.friendly_name || 'Cámara';
    r.getElementById('title').textContent = name;

    const powerEnt = f.power || f.privacy, power = powerEnt && h.states[powerEnt];
    const camOff = power ? (f.power ? power.state === 'off' : power.state === 'on') : false;
    const missing = !camOff && (!st || st.state === 'unavailable');
    const card = r.querySelector('.card'), view = r.getElementById('view');
    card.classList.toggle('is-off', camOff || missing);
    view.classList.toggle('live', !camOff && !missing && !!this._stream);

    const status = r.getElementById('status');
    status.classList.toggle('off', camOff || missing);
    status.lastElementChild.textContent = !c.entity ? 'SIN CÁMARA' : missing ? 'SIN CONEXIÓN' : camOff ? 'APAGADA' : this._stream ? 'EN DIRECTO' : 'IMAGEN FIJA';
    r.getElementById('veil-title').textContent = !c.entity ? 'SIN CÁMARA' : missing ? 'SIN CONEXIÓN' : 'CÁMARA APAGADA';
    r.getElementById('veil-text').textContent = !c.entity ? 'Elige una cámara en la configuración de la tarjeta.'
      : missing ? 'Home Assistant no recibe imagen de esta cámara.' : 'Pulsa el botón del ojo para volver a encenderla.';

    const pb = r.getElementById('power');
    pb.hidden = !power;
    if (power) {
      pb.classList.toggle('on', !camOff);
      pb.innerHTML = icon(camOff ? 'eye-off' : 'eye', 18);
      pb.setAttribute('aria-label', camOff ? 'Encender cámara' : 'Apagar cámara');
      pb.title = pb.getAttribute('aria-label');
    }

    const dirs = c.ptz ? ['up', 'left', 'right', 'down'].filter(d => f.ptz[d]) : [];
    const pad = r.getElementById('pad'), padSig = dirs.join();
    if (pad.dataset.sig !== padSig) {
      pad.dataset.sig = padSig;
      const label = { up: 'Arriba', down: 'Abajo', left: 'Izquierda', right: 'Derecha' };
      pad.innerHTML = dirs.map(d => `<button class="r" data-ptz="${d}" aria-label="${label[d]}" title="${label[d]}">${icon(d, 18)}</button>`).join('');
    }

    const tg = r.getElementById('toggles'), tSig = c.toggles.join();
    if (tg.dataset.sig !== tSig) {
      tg.dataset.sig = tSig;
      tg.innerHTML = c.toggles.map(id => `<button class="r" data-toggle="${esc(id)}"><ha-state-icon></ha-state-icon></button>`).join('');
    }
    tg.querySelectorAll('button').forEach(b => {
      const s = h.states[b.dataset.toggle], n = s?.attributes.friendly_name || b.dataset.toggle;
      b.classList.toggle('on', s?.state === 'on');
      b.setAttribute('aria-label', n); b.title = n;
      const i = b.firstElementChild; i.hass = h; i.stateObj = s;
    });

    if (st && !missing && !camOff) this.attachStream(st);
    if (!this._stream) this.refreshSnapshot();
  }
}

class MonodotCameraCardEditor extends MonodotEditor {
  static schema = [
    { name: 'entity', required: true, selector: { entity: { domain: 'camera' } } },
    { name: 'title', selector: { text: {} } },
    { name: 'ratio', selector: { select: { mode: 'dropdown', options: [
      { value: '16:9', label: '16:9' }, { value: '4:3', label: '4:3' }, { value: '1:1', label: '1:1' }, { value: '9:16', label: '9:16 (vertical)' },
    ] } } },
    { name: 'ptz', selector: { boolean: {} } },
    { name: 'invert_pan', selector: { boolean: {} } },
    { name: 'invert_tilt', selector: { boolean: {} } },
    { name: 'toggles', selector: { entity: { domain: ['switch', 'input_boolean', 'light', 'siren'], multiple: true } } },
    { name: 'power', selector: { entity: { domain: ['switch', 'input_boolean'] } } },
  ];
  static labels = {
    entity: 'Cámara',
    title: 'Título',
    ratio: 'Formato',
    ptz: 'Flechas de movimiento',
    invert_pan: 'Invertir izquierda y derecha',
    invert_tilt: 'Invertir arriba y abajo',
    toggles: 'Botones extra',
    power: 'Interruptor de encendido',
  };
  static helpers = {
    title: 'Por defecto, el nombre de la cámara',
    ptz: 'Solo aparecen si la cámara se puede mover',
    invert_pan: 'Si la cámara gira al revés de la flecha que pulsas',
    invert_tilt: 'Por ejemplo, si la cámara está montada boca abajo',
    toggles: 'Interruptores que salen como botones redondos, por ejemplo la detección de movimiento',
    power: 'Solo si no es una cámara TP-Link: se detecta sola',
  };
  toForm(c) { return { ratio: '16:9', ...c, ptz: c.ptz !== false }; }
  fromForm(v) {
    const { ptz, invert_pan, invert_tilt, ...rest } = v;
    return { ...rest, ...(ptz ? {} : { ptz: false }), ...(invert_pan ? { invert_pan } : {}), ...(invert_tilt ? { invert_tilt } : {}) };
  }
}

registerEditor('monodot-camera-card-editor', MonodotCameraCardEditor);
register('monodot-camera-card', MonodotCameraCard, 'Monodot · Cámara', 'Cámara en directo con privacidad, flechas de movimiento y botones');
