// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import { MonodotCard, MonodotEditor, BASE_CSS, esc, register, registerEditor } from './shared.js';

const ACTIVE = ['playing', 'paused'];
const ROOT = 'media-source://jellyfin';
const F = { SEEK: 2, VOLUME_SET: 4, VOLUME_MUTE: 8 };
const REMOTE = { up: 'MoveUp', down: 'MoveDown', left: 'MoveLeft', right: 'MoveRight', ok: 'Select', back: 'Back', home: 'GoHome', menu: 'ToggleContextMenu', info: 'ToggleOsd', voldown: 'VolumeDown', mute: 'ToggleMute', volup: 'VolumeUp' };

const fmt = s => {
  if (!Number.isFinite(s)) return '';
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
const ic = (icon, label = '') => `<ha-icon icon="${icon}"${label ? ` title="${label}"` : ''}></ha-icon>`;
const deviceIcon = model => /tv/i.test(model) ? 'mdi:television' : /web|desktop|windows|mac/i.test(model) ? 'mdi:laptop' : /android|ios|iphone|mobile/i.test(model) ? 'mdi:cellphone' : 'mdi:play-network';

const CSS = BASE_CSS + `
.card{padding:16px;container-type:inline-size}
.top{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.top h2{flex:1;margin:0;font-size:22px;line-height:1}
.count{display:inline-flex;align-items:center;gap:7px;font-size:13px}
.count i{width:8px;height:8px;border-radius:50%;background:var(--accent-color,#d71921)}
.count.zero i{background:var(--secondary-text-color,#8c8c8c)}
button{font:inherit;color:inherit}
.r{width:38px;height:38px;flex:none;display:grid;place-items:center;padding:0;border-radius:50%;cursor:pointer;background:none;border:1px solid var(--divider-color,#262626)}
.r ha-icon{--mdc-icon-size:20px}
.r.on{background:var(--primary-text-color,#f2f2f2);border-color:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111)}
.r.big{width:54px;height:54px;background:var(--primary-text-color,#f2f2f2);border-color:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111)}
.r.big ha-icon{--mdc-icon-size:28px}
.r:disabled{opacity:.3;cursor:default}
.chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin-bottom:14px}
.chip{display:inline-flex;align-items:center;gap:7px;flex:none;height:34px;padding:0 14px 0 10px;border-radius:9999px;border:1px solid var(--divider-color,#262626);background:none;cursor:pointer;font-size:13px;font-weight:600}
.chip ha-icon{--mdc-icon-size:18px}
.chip.on{background:var(--primary-text-color,#f2f2f2);border-color:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111)}
.chip .live{width:7px;height:7px;border-radius:50%;background:var(--accent-color,#d71921)}
.chip.on .live{background:var(--accent-color,#d71921)}
.hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px;align-items:center}
.art{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;cursor:pointer}
.art.square{aspect-ratio:1;max-width:340px;justify-self:center;width:100%}
.art img{width:100%;height:100%;object-fit:cover;display:block}
.art .state{position:absolute;top:10px;left:10px;display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:9999px;background:rgba(0,0,0,.65);backdrop-filter:blur(8px);font-size:11px;font-weight:700;letter-spacing:.08em;color:#f2f2f2}
.art .state i{width:7px;height:7px;border-radius:50%;background:var(--accent-color,#d71921)}
.paused .art .state i{background:#8c8c8c}
.kind{font-size:12px;letter-spacing:.08em;text-transform:uppercase}
.title{margin:6px 0 2px;font-size:28px;line-height:1.05;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sub{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar{display:flex;gap:3px;margin:18px 0 6px;cursor:pointer;height:10px;align-items:center}
.bar i{flex:1;height:6px;border-radius:3px;background:var(--divider-color,#2a2a2a)}
.bar i.f{background:var(--primary-text-color,#f2f2f2)}
.bar i.h{background:var(--accent-color,#d71921);height:10px}
.times{display:flex;justify-content:space-between;font:600 12px 'Space Mono',monospace}
.ctl{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:14px}
.sp{flex:1}
.vol{display:flex;align-items:center;gap:8px;margin-top:14px}
.vol input{flex:3;accent-color:var(--primary-text-color,#f2f2f2)}
.idle{display:flex;align-items:center;gap:10px;padding:14px 16px;border:1px dashed var(--divider-color,#2a2a2a);border-radius:14px;margin-bottom:16px;font-size:13px}
.idle b{font-size:15px}
.lib{margin-top:18px}
.played .lib{border-top:1px solid var(--divider-color,#262626);padding-top:16px}
.libhead{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.tabs{display:flex;gap:6px;flex:1;overflow-x:auto;scrollbar-width:none}
.tab{flex:none;height:32px;padding:0 14px;border-radius:9999px;border:0;background:none;cursor:pointer;font-weight:600;font-size:13px;color:var(--secondary-text-color,#8c8c8c)}
.tab.on{background:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111)}
.crumb{display:flex;align-items:center;gap:8px;flex:1;min-width:0;font-weight:600}
.crumb span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.search{flex:1;height:34px;border-radius:9999px;border:1px solid var(--divider-color,#262626);background:none;padding:0 14px;color:inherit;font:inherit;outline:none}
.shelf{display:grid;grid-auto-flow:column;grid-auto-columns:var(--tile,220px);gap:12px;overflow-x:auto;padding-bottom:6px;scrollbar-width:thin}
.shelf.square{--tile:150px}
.tile{display:block;padding:0;border:0;background:none;text-align:left;cursor:pointer}
.tile .img{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#0b0b0b;border:1px solid var(--divider-color,#1f1f1f)}
.square .tile .img{aspect-ratio:1}
.tile img{width:100%;height:100%;object-fit:cover;display:block}
.tile .img ha-icon{position:absolute;inset:0;margin:auto;width:28px;height:28px;color:var(--secondary-text-color,#8c8c8c)}
.tile .play{position:absolute;right:8px;bottom:8px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111);opacity:0;transition:opacity .15s}
.tile .play ha-icon{position:static;width:auto;height:auto;color:inherit;--mdc-icon-size:18px}
.tile:hover .play,.tile:focus-visible .play{opacity:1}
.tile b{display:block;margin-top:7px;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.list{display:flex;flex-direction:column}
.row{display:flex;align-items:center;gap:12px;padding:10px 4px;border:0;border-bottom:1px solid var(--divider-color,#1f1f1f);background:none;text-align:left;cursor:pointer;width:100%}
.row .n{flex:none;width:28px;font:600 13px 'Space Mono',monospace;color:var(--secondary-text-color,#8c8c8c)}
.row span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.row ha-icon{--mdc-icon-size:20px}
.empty{padding:22px 0;text-align:center;font-size:13px}
.sheet{position:fixed;inset:0;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);z-index:20;overflow-y:auto}
.sheet.show{display:flex}
.panel{width:100%;max-width:400px;margin:auto;padding:18px;border-radius:18px;background:var(--ha-card-background,#111);border:1px solid var(--divider-color,#262626)}
.panel h3{margin:0 0 4px;font-size:16px}
.panel p{margin:0 0 14px;font-size:13px}
.targets{display:flex;flex-direction:column;gap:8px}
.targets .chip{justify-content:flex-start;height:44px;font-size:14px}
.panel .close{margin-top:12px;width:100%;height:38px;border-radius:9999px;border:1px solid var(--divider-color,#262626);background:none;cursor:pointer;font-weight:600}
.sheet.bottom{align-items:flex-end;padding:0}
.panel.remote-ui{width:300px;max-width:100%;margin:0 auto;padding:16px 22px 26px;border-radius:48px 48px 0 0;border-bottom:0;max-height:94vh;overflow-y:auto;background:linear-gradient(#181818,#0f0f0f);animation:up .28s ease-out}
@keyframes up{from{transform:translateY(40px);opacity:0}}
.rtop{position:relative;height:34px;display:flex;justify-content:center;align-items:center}
.led{width:8px;height:8px;border-radius:50%;background:var(--accent-color,#d71921);box-shadow:0 0 10px var(--accent-color,#d71921)}
.rtop .x{position:absolute;right:-8px;top:0;width:34px;height:34px;border-radius:50%;border:0;background:none;cursor:pointer;color:var(--secondary-text-color,#8c8c8c);display:grid;place-items:center}
.remote-ui .chips{justify-content:center;flex-wrap:wrap;overflow:visible;margin:6px 0 16px}
.remote-ui .chip{height:30px;font-size:12px;padding:0 12px 0 8px}
.wheel{position:relative;width:224px;height:224px;margin:6px auto 22px;border-radius:50%;background:radial-gradient(circle,#202020 0,#151515 72%);border:1px solid var(--divider-color,#2a2a2a);box-shadow:inset 0 2px 0 rgba(255,255,255,.04)}
.wheel .arrow{position:absolute;width:72px;height:72px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;color:var(--primary-text-color,#f2f2f2)}
.wheel .arrow ha-icon{--mdc-icon-size:28px}
.wheel .arrow:active{background:rgba(255,255,255,.08)}
.wheel [data-key=up]{top:4px;left:75px}.wheel [data-key=down]{bottom:4px;left:75px}.wheel [data-key=left]{left:4px;top:75px}.wheel [data-key=right]{right:4px;top:75px}
.wheel .ok{position:absolute;inset:0;margin:auto;width:88px;height:88px;border-radius:50%;border:0;cursor:pointer;background:var(--primary-text-color,#f2f2f2);color:var(--card-background-color,#111);font:900 20px Doto,'Space Mono',monospace;letter-spacing:.06em}
.wheel .ok:active{transform:scale(.96)}
.keys{display:grid;grid-template-columns:repeat(2,58px);justify-content:space-around;row-gap:16px;margin-bottom:22px}
.key{width:58px;height:58px;display:grid;place-items:center;padding:0;border-radius:50%;border:1px solid var(--divider-color,#2a2a2a);background:#151515;cursor:pointer;color:var(--primary-text-color,#f2f2f2)}
.key ha-icon{--mdc-icon-size:24px}
.key:active,.rk:active{background:rgba(255,255,255,.1)}
.lower{display:flex;justify-content:space-around;align-items:center}
.rocker{display:flex;flex-direction:column;align-items:center;width:58px;padding:4px 0;border-radius:30px;border:1px solid var(--divider-color,#2a2a2a);background:#151515}
.rocker span{font:700 10px 'Space Mono',monospace;letter-spacing:.1em;color:var(--secondary-text-color,#8c8c8c);margin:6px 0}
.rk{width:50px;height:50px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;color:var(--primary-text-color,#f2f2f2)}
.brand{margin-top:26px;text-align:center;font-size:13px;letter-spacing:.3em;color:#3a3a3a}
.card{position:relative}
@container (max-width:620px){
  .hero{grid-template-columns:1fr;gap:14px}
  .title{font-size:22px}
  .shelf{--tile:170px}
  .shelf.square{--tile:130px}
  .vol input,.vol [data-mute]{display:none}
}
`;

class MonodotJellyfinCard extends MonodotCard {
  static getConfigElement() { return document.createElement('monodot-jellyfin-card-editor'); }
  static getStubConfig() { return {}; }

  normalize(c) { return { title: 'Jellyfin', idle: 'library', library: true, ...c }; }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  onConnect() { this._timer = setInterval(() => this.tick(), 1000); }
  onDisconnect() { clearInterval(this._timer); }

  render() {
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="card"><div class="top"><h2 class="dot"></h2><span class="count"><i></i><span></span></span><button class="r remote" aria-label="Mando">${ic('mdi:remote-tv')}</button></div><div class="now"></div><div class="lib"></div></div><div class="sheet"><div class="panel"></div></div>`;
    const $ = s => this.shadowRoot.querySelector(s);
    this._card = $('.card');
    this._now = $('.now');
    this._lib = $('.lib');
    this._sheet = $('.sheet');
    this._panel = $('.panel');
    $('h2').textContent = this._config.title;
    this._card.addEventListener('click', e => this.click(e));
    this._sheet.addEventListener('click', e => this.click(e));
    this._sheet.addEventListener('click', e => { if (e.target === this._sheet) this.closeSheet(); });
    this._nowKey = null;
    this._libState = null;
    this.update();
  }

  players() {
    const h = this._hass, c = this._config;
    const ids = c.entities?.length ? c.entities
      : Object.values(h.entities || {}).filter(e => e.platform === 'jellyfin' && e.entity_id.startsWith('media_player.')).map(e => e.entity_id);
    return ids.map(id => h.states[id]).filter(Boolean);
  }

  model(id) {
    const dev = this._hass.devices?.[this._hass.entities?.[id]?.device_id];
    return dev?.model || '';
  }

  remoteFor(id) {
    const h = this._hass, dev = h.entities?.[id]?.device_id, name = h.states[id]?.attributes.friendly_name;
    const r = Object.values(h.entities || {}).find(e => e.platform === 'jellyfin' && e.entity_id.startsWith('remote.')
      && (dev ? e.device_id === dev : h.states[e.entity_id]?.attributes.friendly_name === name));
    return r && h.states[r.entity_id]?.state === 'on' ? r.entity_id : null;
  }

  update() {
    if (!this._hass || !this._card) return;
    const all = this.players(), live = all.filter(s => ACTIVE.includes(s.state));
    this._online = all.filter(s => s.state !== 'unavailable');
    this._live = live;
    if (!live.some(s => s.entity_id === this._sel)) this._sel = (live.find(s => s.state === 'playing') || live[0])?.entity_id;
    const hide = !live.length && this._config.idle === 'hide';
    this.style.display = hide ? 'none' : '';
    const count = this.shadowRoot.querySelector('.count');
    count.classList.toggle('zero', !live.length);
    count.lastElementChild.textContent = live.length ? `${live.length} en reproducción` : 'Nada en reproducción';
    this.shadowRoot.querySelector('.top .remote').hidden = !this._online.some(s => this.remoteFor(s.entity_id));
    this._card.classList.toggle('played', !!live.length);
    this.drawNow();
    const showLib = this._config.library !== false && (!live.length || this._libOpen);
    this._lib.hidden = !showLib;
    if (showLib && !this._libState) this.openLibrary();
    if (this._sheetKind === 'remote' || this._sheetKind === 'play') this.drawSheet();
  }

  drawNow() {
    const live = this._live;
    if (!live.length) {
      this._nowKey = null;
      this._now.innerHTML = this._config.library === false
        ? `<div class="idle mute"><b class="dot">NADA EN REPRODUCCIÓN</b></div>` : '';
      return;
    }
    const s = this._hass.states[this._sel], a = s.attributes, f = a.supported_features || 0;
    const key = [live.map(x => x.entity_id).join(), this._sel, a.media_content_id, a.entity_picture, s.state, a.is_volume_muted].join('|');
    if (key !== this._nowKey) {
      this._nowKey = key;
      const music = a.media_content_type === 'music';
      const kind = a.media_content_type === 'tvshow'
        ? `Serie${a.media_season != null ? ` · T${a.media_season}` : ''}${a.media_episode != null ? ` · E${a.media_episode}` : ''}`
        : music ? 'Música' : a.media_content_type === 'movie' ? 'Película' : 'Reproduciendo';
      const sub = a.media_series_title || [a.media_artist, a.media_album_name].filter(Boolean).join(' · ');
      const remote = this.remoteFor(s.entity_id);
      this._now.innerHTML = `
        ${live.length > 1 ? `<div class="chips">${live.map(x => `<button class="chip${x.entity_id === this._sel ? ' on' : ''}" data-sel="${x.entity_id}">${ic(deviceIcon(this.model(x.entity_id)))}${esc(x.attributes.friendly_name)}${x.state === 'playing' ? '<i class="live"></i>' : ''}</button>`).join('')}</div>` : ''}
        <div class="hero ${s.state}">
          <div class="art${music ? ' square' : ''}" data-info="${s.entity_id}">
            ${a.entity_picture ? `<img src="${esc(a.entity_picture)}" alt="">` : ''}
            <span class="state"><i></i>${s.state === 'playing' ? 'EN DIRECTO' : 'EN PAUSA'} · ${esc(a.friendly_name)}</span>
          </div>
          <div>
            <div class="kind mute">${esc(kind)}</div>
            <div class="title">${esc(a.media_title || '')}</div>
            <div class="sub mute">${esc(sub)}</div>
            <div class="bar" data-seek>${'<i></i>'.repeat(32)}</div>
            <div class="times"><span class="pos"></span><span class="dur mute"></span></div>
            <div class="ctl">
              ${music || a.media_content_type === 'tvshow' ? `<button class="r" data-step="-1" aria-label="Anterior" disabled>${ic('mdi:skip-previous')}</button>` : ''}
              ${f & F.SEEK ? `<button class="r" data-jump="-10" aria-label="Atrás 10 s">${ic('mdi:rewind-10')}</button>` : ''}
              <button class="r big" data-cmd="media_play_pause" aria-label="${s.state === 'playing' ? 'Pausar' : 'Reproducir'}">${ic(s.state === 'playing' ? 'mdi:pause' : 'mdi:play')}</button>
              ${f & F.SEEK ? `<button class="r" data-jump="30" aria-label="Adelante 30 s">${ic('mdi:fast-forward-30')}</button>` : ''}
              ${music || a.media_content_type === 'tvshow' ? `<button class="r" data-step="1" aria-label="Siguiente" disabled>${ic('mdi:skip-next')}</button>` : ''}
            </div>
            <div class="vol">
              ${f & F.VOLUME_MUTE ? `<button class="r${a.is_volume_muted ? ' on' : ''}" data-mute aria-label="Silenciar">${ic(a.is_volume_muted ? 'mdi:volume-off' : 'mdi:volume-high')}</button>` : ''}
              ${f & F.VOLUME_SET ? `<input type="range" min="0" max="100" value="${Math.round((a.volume_level ?? 0) * 100)}" aria-label="Volumen">` : ''}
              <span class="sp"></span>
              <button class="r" data-cmd="media_stop" aria-label="Detener">${ic('mdi:stop')}</button>
              ${remote ? `<button class="r" data-remote="${remote}" aria-label="Mando">${ic('mdi:remote-tv')}</button>` : ''}
              ${this._config.library !== false ? `<button class="r${this._libOpen ? ' on' : ''}" data-lib aria-label="Biblioteca">${ic('mdi:filmstrip-box-multiple')}</button>` : ''}
            </div>
          </div>
        </div>`;
      this._now.querySelector('.vol input')?.addEventListener('change', e => this.call('volume_set', { volume_level: e.target.value / 100 }));
      this.neighbours(s).then(n => {
        if (this._sel !== s.entity_id) return;
        this._now.querySelectorAll('[data-step]').forEach(b => { b.disabled = !n?.[b.dataset.step === '1' ? 'next' : 'prev']; });
      });
    }
    this.tick();
  }

  position(s) {
    const a = s.attributes;
    if (a.media_position == null) return null;
    let p = a.media_position;
    if (s.state === 'playing' && a.media_position_updated_at) p += (Date.now() - new Date(a.media_position_updated_at)) / 1000;
    return Math.min(p, a.media_duration ?? p);
  }

  tick() {
    const s = this._sel && this._hass?.states[this._sel];
    if (!s || !this._now.querySelector('.bar')) return;
    const p = this.position(s), d = s.attributes.media_duration, dots = this._now.querySelectorAll('.bar i');
    const k = p != null && d ? Math.min(dots.length - 1, Math.floor(p / d * dots.length)) : -1;
    dots.forEach((el, i) => { el.className = i < k ? 'f' : i === k ? 'h' : ''; });
    this._now.querySelector('.pos').textContent = fmt(p);
    this._now.querySelector('.dur').textContent = fmt(d);
  }

  neighbours(s) {
    const a = s.attributes, key = `${s.entity_id}|${a.media_content_id}`;
    this._nb ||= {};
    this._nb[key] ||= this.siblings(s).then(list => {
      const i = list.findIndex(x => x.media_content_id === a.media_content_id);
      return i < 0 ? null : { prev: list[i - 1], next: list[i + 1] };
    }).catch(() => null);
    return this._nb[key];
  }

  async siblings(s) {
    const a = s.attributes, player = s.entity_id, ws = m => this._hass.callWS(m);
    const browse = item => ws({ type: 'media_player/browse_media', entity_id: player, media_content_id: item.media_content_id, media_content_type: item.media_content_type });
    const find = async (q, cls) => {
      const r = (await ws({ type: 'media_player/search_media', entity_id: player, search_query: q, media_filter_classes: [cls] })).result || [];
      return r.find(x => x.title === q) || r[0];
    };
    if (a.media_content_type === 'tvshow' && a.media_series_title) {
      const show = await find(a.media_series_title, 'tv_show');
      if (!show) return [];
      const seasons = (await browse(show)).children || [];
      const lists = await Promise.all(seasons.map(browse));
      return lists.flatMap(n => (n.children || []).filter(x => x.can_play));
    }
    if (a.media_content_type === 'music' && a.media_album_name) {
      const album = await find(a.media_album_name, 'album');
      return album ? ((await browse(album)).children || []).filter(x => x.can_play) : [];
    }
    return [];
  }

  async step(dir) {
    const s = this._hass.states[this._sel], n = await this.neighbours(s), item = n?.[dir > 0 ? 'next' : 'prev'];
    if (item) this.call('play_media', { media_content_id: item.media_content_id, media_content_type: item.media_content_type });
  }

  call(service, data = {}, entity = this._sel) {
    return this._hass.callService('media_player', service, { entity_id: entity, ...data });
  }

  // ── biblioteca ─────────────────────────────────────────
  browser() {
    return this._online.find(s => (s.attributes.supported_features || 0) & 131072)?.entity_id;
  }

  async browse(id, type) {
    const player = this.browser();
    const msg = player
      ? { type: 'media_player/browse_media', entity_id: player, ...(id ? { media_content_id: id, media_content_type: type } : {}) }
      : { type: 'media_source/browse_media', media_content_id: id ? (id.startsWith(ROOT) ? id : `${ROOT}/${id}`) : ROOT };
    return this._hass.callWS(msg);
  }

  async openLibrary() {
    this._libState = { stack: [], tab: 0 };
    this._lib.innerHTML = `<div class="empty mute">Cargando biblioteca…</div>`;
    try {
      const root = await this.browse();
      this._libState.root = root.children || [];
      await this.showTab(0);
    } catch {
      this._lib.innerHTML = `<div class="empty mute">No se pudo abrir la biblioteca de Jellyfin.</div>`;
    }
  }

  async showTab(i) {
    const st = this._libState, lib = st.root[i];
    st.tab = i;
    st.stack = [];
    st.query = '';
    if (!lib) { this.drawLib(null); return; }
    await this.enter(lib, true);
  }

  async enter(item, reset) {
    const st = this._libState;
    const node = await this.browse(item.media_content_id, item.media_content_type);
    if (reset) st.stack = [];
    st.stack.push(node);
    this.drawLib(node);
  }

  drawLib(node) {
    const st = this._libState, deep = st.stack.length > 1;
    const head = st.searching
      ? `<button class="r" data-back-search aria-label="Cerrar búsqueda">${ic('mdi:arrow-left')}</button><input class="search" placeholder="Buscar en Jellyfin" value="${esc(st.query || '')}">`
      : deep
        ? `<button class="r" data-up aria-label="Atrás">${ic('mdi:arrow-left')}</button><div class="crumb"><span>${esc(st.stack.slice(1).map(n => n.title).join(' › '))}</span></div>`
        : `<div class="tabs">${st.root.map((r, i) => `<button class="tab${i === st.tab ? ' on' : ''}" data-tab="${i}">${esc(r.title)}</button>`).join('')}</div>`;
    const canSearch = !!this.browser();
    const kids = st.results || node?.children || [];
    const square = kids.length && kids.every(k => ['album', 'artist', 'music', 'playlist'].includes(k.media_class));
    const asList = kids.length && kids.every(k => !k.thumbnail || ['episode', 'track', 'music'].includes(k.media_class)) && kids.some(k => k.can_play);
    const body = !kids.length
      ? `<div class="empty mute">${st.results ? 'Sin resultados' : 'Aquí no hay nada'}</div>`
      : asList
        ? `<div class="list">${kids.map((k, i) => `<button class="row" data-item="${i}"><span class="n">${i + 1}</span><span>${esc(k.title)}</span>${ic(k.can_play ? 'mdi:play' : 'mdi:chevron-right')}</button>`).join('')}</div>`
        : `<div class="shelf${square ? ' square' : ''}">${kids.map((k, i) => `<button class="tile" data-item="${i}"><div class="img">${k.thumbnail ? `<img loading="lazy" src="${esc(k.thumbnail)}" alt="">` : ic(k.can_expand ? 'mdi:folder-outline' : 'mdi:filmstrip')}${k.can_play ? `<span class="play" data-play="${i}">${ic('mdi:play')}</span>` : ''}</div><b>${esc(k.title)}</b></button>`).join('')}</div>`;
    this._lib.innerHTML = `<div class="libhead">${head}${canSearch && !st.searching ? `<button class="r" data-search aria-label="Buscar">${ic('mdi:magnify')}</button>` : ''}</div>${body}`;
    st.kids = kids;
    const input = this._lib.querySelector('.search');
    if (input) {
      input.focus();
      input.addEventListener('keydown', e => { if (e.key === 'Enter') this.search(input.value); });
    }
  }

  async search(q) {
    const st = this._libState, player = this.browser();
    st.query = q;
    if (!q.trim() || !player) { st.results = null; this.drawLib(st.stack.at(-1)); return; }
    const r = await this._hass.callWS({ type: 'media_player/search_media', entity_id: player, search_query: q });
    st.results = r.result || [];
    this.drawLib(null);
  }

  // ── reproducir en… y mando ─────────────────────────────
  askTarget(item) {
    const targets = this._online;
    if (targets.length === 1) return this.playOn(targets[0].entity_id, item);
    this._pending = item;
    this.openSheet('play');
  }

  playOn(entity, item) {
    const id = item.media_content_id.replace(`${ROOT}/`, '');
    this._hass.callService('media_player', 'play_media', { entity_id: entity, media_content_id: id, media_content_type: item.media_content_type || 'movie' });
    this._sel = entity;
    this._libOpen = false;
    this.closeSheet();
  }

  openSheet(kind, remote) {
    this._sheetKind = kind;
    if (remote) this._remote = remote;
    this.drawSheet();
    this._sheet.classList.add('show');
  }

  closeSheet() {
    this._sheetKind = null;
    this._sheet.classList.remove('show');
  }

  drawSheet() {
    const kind = this._sheetKind;
    if (kind === 'play') {
      const t = this._online;
      this._panel.innerHTML = `<h3>Reproducir en…</h3><p class="mute">${esc(this._pending?.title || '')}</p>
        <div class="targets">${t.length ? t.map(s => `<button class="chip" data-target="${s.entity_id}">${ic(deviceIcon(this.model(s.entity_id)))}${esc(s.attributes.friendly_name)}</button>`).join('') : '<div class="empty mute">No hay ningún dispositivo con Jellyfin abierto</div>'}</div>
        <button class="close" data-close>Cancelar</button>`;
    } else if (kind === 'remote') {
      const remotes = this._online.map(st => [st, this.remoteFor(st.entity_id)]).filter(([, r]) => r);
      if (!remotes.some(([, r]) => r === this._remote)) this._remote = remotes[0]?.[1];
      const key = (k, icon, label, cls = 'key') => `<button class="${cls}" data-key="${k}" aria-label="${label}" title="${label}">${ic(icon)}</button>`;
      this._panel.innerHTML = `
        <div class="rtop"><i class="led"></i><button class="x" data-close aria-label="Cerrar">${ic('mdi:close')}</button></div>
        ${remotes.length > 1 ? `<div class="chips">${remotes.map(([st, r]) => `<button class="chip${r === this._remote ? ' on' : ''}" data-pick-remote="${r}">${ic(deviceIcon(this.model(st.entity_id)))}${esc(st.attributes.friendly_name)}</button>`).join('')}</div>` : ''}
        <div class="wheel">
          ${['up', 'right', 'down', 'left'].map(k => `<button class="arrow" data-key="${k}" aria-label="${{ up: 'Arriba', right: 'Derecha', down: 'Abajo', left: 'Izquierda' }[k]}">${ic(`mdi:chevron-${k}`)}</button>`).join('')}
          <button class="ok" data-key="ok" aria-label="OK">OK</button>
        </div>
        <div class="keys">
          ${key('back', 'mdi:arrow-u-left-top', 'Atrás')}${key('home', 'mdi:home-outline', 'Inicio')}
          ${key('menu', 'mdi:dots-horizontal', 'Menú')}${key('info', 'mdi:information-outline', 'Información')}
        </div>
        <div class="lower">
          <div class="rocker">${key('volup', 'mdi:plus', 'Subir volumen', 'rk')}<span>VOL</span>${key('voldown', 'mdi:minus', 'Bajar volumen', 'rk')}</div>
          ${key('mute', 'mdi:volume-off', 'Silenciar')}
        </div>
        <div class="brand dot">MONODOT</div>`;
    }
    this._panel.classList.toggle('remote-ui', kind === 'remote');
    this._sheet.classList.toggle('bottom', kind === 'remote');
  }

  // ── toques ─────────────────────────────────────────────
  click(e) {
    const t = e.target.closest('[data-sel],[data-info],[data-cmd],[data-step],[data-jump],[data-seek],[data-mute],[data-remote],[data-lib],[data-tab],[data-up],[data-search],[data-back-search],[data-play],[data-item],[data-target],[data-close],[data-key],[data-pick-remote],.top .remote');
    if (!t) return;
    const d = t.dataset, st = this._libState;
    if (d.sel) { this._sel = d.sel; this._nowKey = null; this.drawNow(); }
    else if (d.info) this.moreInfo(d.info);
    else if (d.cmd) this.call(d.cmd);
    else if (d.step) this.step(Number(d.step));
    else if (d.jump) { const s = this._hass.states[this._sel]; this.call('media_seek', { seek_position: Math.max(0, (this.position(s) || 0) + Number(d.jump)) }); }
    else if ('seek' in d) { const r = t.getBoundingClientRect(), s = this._hass.states[this._sel]; this.call('media_seek', { seek_position: (e.clientX - r.left) / r.width * (s.attributes.media_duration || 0) }); }
    else if ('mute' in d) this.call('volume_mute', { is_volume_muted: !this._hass.states[this._sel].attributes.is_volume_muted });
    else if (d.remote) this.openSheet('remote', d.remote);
    else if (t.matches('.top .remote')) this.openSheet('remote');
    else if ('lib' in d) { this._libOpen = !this._libOpen; this._nowKey = null; this.update(); }
    else if (d.tab) { st.results = null; st.searching = false; this.showTab(Number(d.tab)); }
    else if ('up' in d) { st.stack.pop(); this.drawLib(st.stack.at(-1)); }
    else if ('search' in d) { st.searching = true; this.drawLib(st.stack.at(-1)); }
    else if ('backSearch' in d) { st.searching = false; st.results = null; this.drawLib(st.stack.at(-1)); }
    else if (d.play) { e.stopPropagation(); this.askTarget(st.kids[Number(d.play)]); }
    else if (d.item) {
      const k = st.kids[Number(d.item)];
      if (k.can_expand) { st.results = null; st.searching = false; this.enter(k); }
      else if (k.can_play) this.askTarget(k);
    }
    else if (d.target) this.playOn(d.target, this._pending);
    else if ('close' in d) this.closeSheet();
    else if (d.pickRemote) { this._remote = d.pickRemote; this.drawSheet(); }
    else if (d.key && this._remote) this._hass.callService('remote', 'send_command', { entity_id: this._remote, command: REMOTE[d.key] });
  }
}

class MonodotJellyfinCardEditor extends MonodotEditor {
  static schema = [
    { name: 'title', selector: { text: {} } },
    { name: 'idle', selector: { select: { mode: 'dropdown', options: [{ value: 'library', label: 'Mostrar la biblioteca' }, { value: 'hide', label: 'Ocultar la tarjeta' }] } } },
    { name: 'library', selector: { boolean: {} } },
    { name: 'entities', selector: { entity: { multiple: true, filter: { domain: 'media_player', integration: 'jellyfin' } } } },
  ];
  static labels = { title: 'Título', idle: 'Cuando no suena nada', library: 'Biblioteca', entities: 'Solo estos dispositivos' };
  static helpers = { entities: 'Vacío para detectar todos los dispositivos de Jellyfin' };
  toForm(c) { return { idle: 'library', library: true, ...c }; }
}

registerEditor('monodot-jellyfin-card-editor', MonodotJellyfinCardEditor);
register('monodot-jellyfin-card', MonodotJellyfinCard, 'Monodot · Jellyfin', 'Lo que suena en cada dispositivo, biblioteca y mando');
