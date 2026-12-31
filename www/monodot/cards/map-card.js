// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, MonodotEditor, BASE_CSS, esc, register, registerEditor } from './shared.js';

const OSM = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const SOURCES = {
  ha: { url: '/api/map_tiles/raster/{z}/{x}/{y}.png?token={token}', attribution: OSM, maxZoom: 20, maxNativeZoom: 19, look: 'invert' },
  carto: { url: 'https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key={key}', attribution: `${OSM} · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>`, maxZoom: 20, look: 'dark' },
};
const LEAFLET_CSS = new URL('../vendor/leaflet.css', import.meta.url).href;

const initials = name => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const MAX = 6;

const CSS = BASE_CSS + `
.card{position:relative;padding:0;overflow:hidden}
.stage{position:relative;background:#0b0b0b}
.map{position:absolute;inset:0;background:#0b0b0b}
.map .leaflet-tile-pane{filter:grayscale(1) contrast(1.15) brightness(.95)}
.map.invert .leaflet-tile-pane{filter:invert(1) grayscale(1) brightness(.62) contrast(1.35)}
.map .leaflet-container{background:#0b0b0b;font:inherit}
.leaflet-container{background:#0b0b0b}
.leaflet-control-attribution{background:rgba(0,0,0,.55)!important;color:#6b6b6b!important;font-size:10px!important;padding:2px 8px!important;border-radius:8px 0 0 0}
.leaflet-control-attribution a{color:#8c8c8c!important}
.leaflet-control-attribution .leaflet-attribution-flag{display:none!important}
.grain{position:absolute;left:-5000px;top:-5000px;width:10000px;height:10000px;pointer-events:none;background-image:radial-gradient(rgba(0,0,0,.55) .8px,transparent 1.2px);background-size:4px 4px;opacity:.5}
.vignette{position:absolute;inset:0;z-index:401;pointer-events:none;background:radial-gradient(120% 90% at 50% 55%,transparent 55%,rgba(0,0,0,.55))}
.head{position:absolute;z-index:500;top:14px;left:16px;right:16px;display:flex;align-items:flex-start;gap:10px;pointer-events:none}
.head b{flex:1;font:900 22px/1.1 var(--ha-card-header-font-family,monospace);letter-spacing:.02em;text-shadow:0 1px 8px #000}
.who{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:9999px;background:rgba(0,0,0,.7);backdrop-filter:blur(8px);border:1px solid #262626;font-size:13px;white-space:nowrap}
.who i{width:8px;height:8px;border-radius:50%;background:#8c8c8c}
.who.in i{background:var(--accent-color,#d71921)}
.home{position:relative;width:18px;height:18px}
.home i{position:absolute;inset:0;border-radius:50%;background:var(--accent-color,#d71921);box-shadow:0 0 0 3px #0b0b0b,0 0 14px var(--accent-color,#d71921)}
.home u{position:absolute;inset:-14px;border-radius:50%;border:1.5px solid var(--accent-color,#d71921);opacity:0;animation:ping 2.6s ease-out infinite}
@keyframes ping{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.6);opacity:0}}
@media (prefers-reduced-motion:reduce){.home u{animation:none;opacity:.5}}
.people{position:absolute;left:50%;top:50%;width:0;height:0}
.av{position:absolute;margin:-21px 0 0 -21px;pointer-events:auto;width:42px;height:42px;display:grid;place-items:center;padding:0;border-radius:50%;overflow:hidden;cursor:pointer;border:2px solid #f2f2f2;background:#1a1a1a;color:#f2f2f2;font:800 15px var(--primary-font-family,sans-serif);box-shadow:0 4px 14px rgba(0,0,0,.6);animation:pop .35s cubic-bezier(.2,1.4,.4,1)}
.av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.av.more{cursor:default;font-size:13px;background:#0b0b0b}
@keyframes pop{from{transform:scale(.4);opacity:0}}
.leaflet-div-icon{background:none;border:0}
.veil{position:absolute;inset:0;z-index:600;display:none;place-items:center;text-align:center;padding:24px;background:#0b0b0b}
.veil b{display:block;font-size:24px;margin-bottom:6px}
.veil span{font-size:13px}
.empty .veil{display:grid}
`;

class MonodotMapCard extends MonodotCard {
  static getConfigElement() { return document.createElement('monodot-map-card-editor'); }
  static getStubConfig() { return { zone: 'zone.home' }; }

  normalize(c) { return { zone: 'zone.home', zoom: 16, height: 300, people: true, interactive: false, ...c }; }
  getCardSize() { return Math.ceil(this._config.height / 50); }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  onDisconnect() { this.teardown(); }

  async attachTiles() {
    const layer = this._pending, token = this._token;
    if (!layer || !this._hass) return;
    this._pending = null;
    layer.options.token = await this.mapToken();
    if (token !== this._token) return;
    layer.addTo(this._map);
    this._renew = setInterval(async () => { layer.options.token = await this.mapToken(); }, 20 * 60000);
  }

  async mapToken() {
    try { return (await this._hass.callWS({ type: 'map_tiles/access_token' })).token; } catch { return ''; }
  }

  teardown() {
    this._token = null;
    this._pending = null;
    clearInterval(this._renew);
    this._ro?.disconnect();
    this._map?.remove();
    this._map = null;
  }

  async render() {
    this.teardown();
    const c = this._config, token = this._token = {};
    this.shadowRoot.innerHTML = `<link rel="stylesheet" href="${LEAFLET_CSS}"><style>${CSS}</style>
      <div class="card">
        <div class="stage" style="height:${Number(c.height) || 300}px">
          <div class="map"></div><div class="vignette"></div>
          <div class="head"><b class="dot"></b><span class="who"><i></i><span></span></span></div>
          <div class="veil"><div><b class="dot">SIN UBICACIÓN</b><span class="mute"></span></div></div>
        </div>
      </div>`;
    this._card = this.shadowRoot.querySelector('.card');
    this._card.addEventListener('click', e => {
      const av = e.target.closest('[data-person]');
      if (av) this.moreInfo(av.dataset.person);
    });
    const L = await import('../vendor/leaflet.js');
    if (token !== this._token) return;
    this._L = L;
    const el = this.shadowRoot.querySelector('.map'), free = !!c.interactive;
    const map = this._map = L.map(el, {
      zoomControl: false, attributionControl: true, dragging: free, scrollWheelZoom: free, doubleClickZoom: free,
      touchZoom: free, boxZoom: false, keyboard: free, tap: false, zoomSnap: 0.5,
    });
    map.attributionControl.setPrefix(false);
    const grain = map.createPane('grain');
    grain.style.zIndex = 250;
    grain.style.pointerEvents = 'none';
    grain.innerHTML = '<div class="grain"></div>';
    const src = c.tiles ? { url: c.tiles, attribution: '', maxZoom: 20, look: 'dark' } : c.api_key ? SOURCES.carto : SOURCES.ha;
    el.classList.toggle('invert', src.look === 'invert');
    const layer = L.tileLayer(src.url, { maxZoom: src.maxZoom, maxNativeZoom: src.maxNativeZoom, attribution: src.attribution, key: c.api_key, token: '' });
    if (src === SOURCES.ha) this._pending = layer;
    else layer.addTo(map);
    this._ro = new ResizeObserver(() => { map.invalidateSize(); this.center(); });
    this._ro.observe(el);
    this._sig = null;
    this.update();
  }

  zone() { return this._hass?.states[this._config.zone]; }

  center() {
    const z = this.zone();
    if (!this._map || !z?.attributes.latitude) return;
    this._map.setView([z.attributes.latitude, z.attributes.longitude], Number(this._config.zoom) || 16, { animate: false });
  }

  update() {
    if (!this._hass || !this._map) return;
    this.attachTiles();
    const c = this._config, z = this.zone(), L = this._L;
    const lat = z?.attributes.latitude, lon = z?.attributes.longitude;
    this._card.classList.toggle('empty', lat == null);
    if (lat == null) {
      this.shadowRoot.querySelector('.veil span').textContent = z ? 'Esta zona no tiene coordenadas' : `No encuentro ${c.zone}`;
      return;
    }
    const here = c.zone === 'zone.home' ? 'home' : z.attributes.friendly_name;
    const ids = c.persons?.length ? c.persons : Object.keys(this._hass.states).filter(id => id.startsWith('person.'));
    const inside = c.people === false ? [] : ids.map(id => this._hass.states[id])
      .filter(p => p && (p.attributes.in_zones ? p.attributes.in_zones.includes(c.zone) : p.state === here));
    this.shadowRoot.querySelector('.head b').textContent = c.title || z.attributes.friendly_name;
    const who = this.shadowRoot.querySelector('.who');
    who.hidden = c.people === false;
    who.classList.toggle('in', inside.length > 0);
    who.lastElementChild.textContent = !inside.length ? 'Nadie en casa'
      : inside.length === 1 ? `${inside[0].attributes.friendly_name} en casa` : `${inside.length} en casa`;

    const sig = [lat, lon, z.attributes.radius, inside.map(p => p.entity_id + p.attributes.entity_picture).join()].join('|');
    if (sig === this._sig) return;
    const moved = !this._sig || this._sig.split('|').slice(0, 2).join() !== `${lat},${lon}`;
    this._sig = sig;
    if (moved) this.center();
    this._circle?.remove();
    this._marker?.remove();
    if (z.attributes.radius) {
      this._circle = L.circle([lat, lon], { radius: z.attributes.radius, color: '#f2f2f2', weight: 1.5, opacity: 0.45, dashArray: '1 7', lineCap: 'round', fill: true, fillColor: '#f2f2f2', fillOpacity: 0.03, interactive: false }).addTo(this._map);
    }
    const shown = inside.length > MAX ? inside.slice(0, MAX - 1) : inside;
    const extra = inside.length - shown.length;
    const count = shown.length + (extra ? 1 : 0);
    const step = 360 / count, start = -90 - (count - 1) * step / 2;
    const r = Math.max(46, Math.ceil(count * 50 / (2 * Math.PI)));
    const at = i => {
      const a = (count === 1 ? -90 : start + i * step) * Math.PI / 180;
      return `left:${Math.round(Math.cos(a) * r)}px;top:${Math.round(Math.sin(a) * r)}px`;
    };
    const people = shown.map((p, i) => {
      const pic = p.attributes.entity_picture, name = p.attributes.friendly_name;
      return `<button class="av" style="${at(i)}" data-person="${esc(p.entity_id)}" title="${esc(name)}" aria-label="${esc(name)}">${pic ? `<img src="${esc(pic)}" alt="">` : esc(initials(name))}</button>`;
    }).join('') + (extra ? `<span class="av more" style="${at(shown.length)}">+${extra}</span>` : '');
    this._marker = L.marker([lat, lon], {
      interactive: false, keyboard: false,
      icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: `<div class="home"><u></u><i></i>${people ? `<div class="people">${people}</div>` : ''}</div>` }),
    }).addTo(this._map);
  }
}

class MonodotMapCardEditor extends MonodotEditor {
  static schema = [
    { name: 'zone', required: true, selector: { entity: { filter: { domain: 'zone' } } } },
    { name: 'title', selector: { text: {} } },
    {
      type: 'grid', name: '', schema: [
        { name: 'zoom', selector: { number: { min: 10, max: 19, step: 0.5, mode: 'box' } } },
        { name: 'height', selector: { number: { min: 160, max: 800, step: 20, unit_of_measurement: 'px', mode: 'box' } } },
      ],
    },
    { name: 'people', selector: { boolean: {} } },
    { name: 'interactive', selector: { boolean: {} } },
    { name: 'api_key', selector: { text: {} } },
  ];
  static labels = { zone: 'Casa (zona)', title: 'Título', zoom: 'Zoom', height: 'Altura', people: 'Mostrar quién está en casa', interactive: 'Permitir mover y hacer zoom', api_key: 'Clave de CARTO (opcional)' };
  static helpers = { title: 'Vacío para usar el nombre de la zona', zoom: 'Más alto, más cerca: 16 enseña el barrio', api_key: 'Sin clave se usa el mapa de Home Assistant en oscuro. Con clave, el mapa oscuro de CARTO' };
  toForm(c) { return { zone: 'zone.home', zoom: 16, height: 300, people: true, interactive: false, ...c }; }
}

registerEditor('monodot-map-card-editor', MonodotMapCardEditor);
register('monodot-map-card', MonodotMapCard, 'Monodot · Mapa', 'Tu casa en el mapa y quién está dentro');
