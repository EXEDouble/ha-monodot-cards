// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, MonodotEditor, BASE_CSS, TIME_ZONES, esc, icon, register, registerEditor } from './shared.js';
import { sunState } from './sun.js';

const CONDITIONS = {
  'clear-night': ['Despejado', 'moon'], cloudy: ['Nublado', 'cloud'], fog: ['Niebla', 'fog'], hail: ['Granizo', 'snow'],
  lightning: ['Tormenta', 'storm'], 'lightning-rainy': ['Tormenta', 'storm'], partlycloudy: ['Algo nublado', 'partly'],
  pouring: ['Lluvia fuerte', 'rain'], rainy: ['Lluvia', 'rain'], snowy: ['Nieve', 'snow'], 'snowy-rainy': ['Aguanieve', 'snow'],
  sunny: ['Soleado', 'sun'], windy: ['Viento', 'wind'], 'windy-variant': ['Viento', 'wind'], exceptional: ['Aviso', 'storm'],
};

const CSS = BASE_CSS + `
.wrap{container-type:inline-size}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px}
.pill{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--divider-color,#262626);border-radius:9999px;padding:4px 10px;font-size:12px}
.pill i{width:7px;height:7px;border-radius:50%;background:var(--accent-color,#d71921)}
.main{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;margin-top:12px}
.clock{font-size:clamp(44px,15cqi,84px);line-height:.9}
.date{margin-top:6px;font-size:14px}
.now{text-align:right}
.now .t{display:flex;align-items:center;justify-content:flex-end;gap:8px;font-size:clamp(30px,9cqi,44px);line-height:1}
.now small{display:block;margin-top:6px;font-size:13px}
.days{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:12px;padding-top:10px;border-top:1px solid var(--divider-color,#262626)}
.days[hidden]{display:none}
.days div{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;text-transform:capitalize}
.days b{font-weight:600}
@container (max-width:420px){
  .days{grid-template-columns:repeat(4,minmax(0,1fr))}
  .days div:nth-child(5){display:none}
}
`;

class MonodotWeatherCard extends MonodotCard {
  normalize(c) {
    return { place: '', forecast: true, ...c };
  }
  static getConfigElement() { return document.createElement('monodot-weather-card-editor'); }
  static getStubConfig(hass) {
    const weather = Object.keys(hass?.states || {}).find(k => k.startsWith('weather.'));
    return weather ? { weather } : {};
  }
  getCardSize() { return this._config?.forecast ? 5 : 3; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  get tz() { return this._config.time_zone || this._hass?.config?.time_zone; }

  onConnect() { this._tick = setInterval(() => this.clock(), 10000); this.subscribe(); }
  onDisconnect() { clearInterval(this._tick); this.unsubscribe(); }
  onFirstHass() { this.subscribe(); }

  unsubscribe() { this._unsub?.then(u => u?.()); this._unsub = null; this._forecast = null; }
  subscribe() {
    const h = this._hass, c = this._config;
    if (this._unsub && this._subFor !== c?.weather) this.unsubscribe();
    if (!h?.connection || !c?.weather || !c.forecast || this._unsub || !this.isConnected) return;
    this._subFor = c.weather;
    this._unsub = h.connection.subscribeMessage(ev => { this._forecast = ev.forecast || []; this.update(); },
      { type: 'weather/subscribe_forecast', forecast_type: 'daily', entity_id: c.weather }).catch(() => null);
  }

  render() {
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="wrap"><div class="card">
      <div class="top"><span class="mute">${esc(this._config.place)}</span><span class="pill"><i></i><span id="sun"></span></span></div>
      <div class="main">
        <div><div class="clock dot" id="clock">--:--</div><div class="date" id="date"></div></div>
        <div class="now" id="now"></div>
      </div>
      <div class="days" id="days" hidden></div>
    </div></div>`;
    this.subscribe();
    this.clock();
    this.update();
  }

  sun() {
    const h = this._hass, zone = h.states[this._config.zone || 'zone.home']?.attributes;
    const own = zone?.latitude != null && sunState(zone.latitude, zone.longitude);
    if (own) return own;
    const s = h.states['sun.sun'];
    return s && { night: s.state === 'below_horizon', nextRise: s.attributes.next_rising, nextSet: s.attributes.next_setting };
  }

  clock() {
    const r = this.shadowRoot;
    if (!r?.getElementById('clock')) return;
    const now = new Date(), timeZone = this.tz;
    r.getElementById('clock').textContent = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone });
    const d = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short', timeZone }).replace(/\.$/, '');
    r.getElementById('date').textContent = d.charAt(0).toUpperCase() + d.slice(1);
  }

  update() {
    const r = this.shadowRoot, h = this._hass, c = this._config;
    if (!r?.getElementById('now') || !h) return;
    const timeZone = this.tz;
    const hm = d => (d ? new Date(d).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone }) : '--:--');

    const sun = this.sun(), night = sun?.night;
    r.getElementById('sun').textContent = !sun ? 'Sin datos del sol'
      : night ? `Noche · amanece ${hm(sun.nextRise)}` : `Día · anochece ${hm(sun.nextSet)}`;

    const w = c.weather && h.states[c.weather];
    if (!w) { r.getElementById('now').innerHTML = `<small class="mute">${c.weather ? `No encuentro ${esc(c.weather)}` : 'Elige una entidad del tiempo'}</small>`; return; }

    const [label, ic] = CONDITIONS[w.state] || [w.state, 'cloud'], a = w.attributes;
    const days = this._forecast || [];
    r.getElementById('now').innerHTML = `<div class="t dot">${icon(night && ic === 'sun' ? 'moon' : ic, 30)}${Math.round(a.temperature)}°</div>
      <small class="mute">${esc(label)}${a.humidity != null ? ` · ${a.humidity} %` : ''}</small>`;

    const el = r.getElementById('days');
    el.hidden = !c.forecast || !days.length;
    el.innerHTML = days.slice(0, 5).map((d, i) => `<div>
      <span class="mute">${i ? new Date(d.datetime).toLocaleDateString('es-ES', { weekday: 'short', timeZone }) : 'Hoy'}</span>
      ${icon((CONDITIONS[d.condition] || [])[1] || 'cloud', 20)}
      <span><b>${Math.round(d.temperature)}°</b> <span class="mute">${d.templow != null ? `${Math.round(d.templow)}°` : ''}</span></span>
    </div>`).join('');
  }
}

class MonodotWeatherCardEditor extends MonodotEditor {
  static schema = [
    { name: 'weather', required: true, selector: { entity: { domain: 'weather' } } },
    { name: 'place', selector: { text: {} } },
    { name: 'zone', selector: { entity: { domain: 'zone' } } },
    { name: 'time_zone', selector: { select: { options: TIME_ZONES, mode: 'dropdown', custom_value: true } } },
    { name: 'forecast', selector: { boolean: {} } },
  ];
  static labels = {
    weather: 'Tiempo',
    place: 'Nombre del sitio',
    zone: 'Zona del amanecer y el atardecer',
    time_zone: 'Zona horaria',
    forecast: 'Previsión de 5 días',
  };
  static helpers = {
    weather: 'Entidad del tiempo, por ejemplo la de Met.no',
    zone: 'Por defecto, la ubicación de Home Assistant',
    time_zone: 'Por defecto, la de Home Assistant',
  };
  toForm(c) { return { ...c, forecast: c.forecast !== false }; }
  fromForm(v) { const { forecast, ...rest } = v; return forecast ? rest : { ...rest, forecast: false }; }
}

registerEditor('monodot-weather-card-editor', MonodotWeatherCardEditor);
register('monodot-weather-card', MonodotWeatherCard, 'Monodot · Hora y tiempo', 'Hora, fecha, tiempo actual y previsión de 5 días');
