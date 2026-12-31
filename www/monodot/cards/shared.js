// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

export const BASE_CSS = `
:host{display:block}
.card{background:var(--ha-card-background,#111);border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,#262626);border-radius:var(--ha-card-border-radius,20px);color:var(--primary-text-color,#f2f2f2);font-family:var(--primary-font-family,system-ui,sans-serif);padding:16px;height:100%;box-sizing:border-box}
.dot{font-family:Doto,'Space Mono',monospace;font-weight:900;letter-spacing:.02em}
.mute{color:var(--secondary-text-color,#8c8c8c)}
button:focus-visible{outline:2px solid var(--accent-color,#d71921);outline-offset:2px}
*{box-sizing:border-box;min-width:0}
`;

const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  partly: '<path d="M8 3v1.5M3.5 8H2M4.6 4.6l1 1M13 6a4 4 0 0 0-7.3 3"/><path d="M9 20h8a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8 13a3.5 3.5 0 0 0 1 7z"/>',
  rain: '<path d="M7 15h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  storm: '<path d="M7 15h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z"/><path d="M12 15l-2 4h3l-2 4"/>',
  snow: '<path d="M7 15h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z"/><path d="M8 19h.01M12 21h.01M16 19h.01"/>',
  fog: '<path d="M4 9h16M2 13h20M5 17h14"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  up: '<path d="M5 15l7-7 7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
};
export const icon = (name, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.cloud}</svg>`;

export class MonodotCard extends HTMLElement {
  setConfig(config) { this._config = this.normalize(config || {}); if (this.isConnected) this.render(); }
  normalize(c) { return c; }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this.onFirstHass?.(); this.update(); }
  connectedCallback() { if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); if (this._config) this.render(); this.onConnect?.(); }
  disconnectedCallback() { this.onDisconnect?.(); }
  render() {}
  update() {}
  moreInfo(entityId) { this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } })); }
}

export function register(tag, cls, name, description) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
  window.customCards = window.customCards || [];
  if (!window.customCards.some(c => c.type === tag)) window.customCards.push({ type: tag, name, description });
}

export const TIME_ZONES = (Intl.supportedValuesOf?.('timeZone') || []).map(z => ({ value: z, label: z.replace(/_/g, ' ') }));

export class MonodotEditor extends HTMLElement {
  static schema = [];
  static labels = {};
  static helpers = {};

  setConfig(config) { this._config = config; this.draw(); }
  set hass(h) { this._hass = h; this.draw(); }

  toForm(config) { return config; }
  fromForm(value) { return value; }

  draw() {
    if (!this._config || !this._hass) return;
    const cls = this.constructor;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = s => cls.labels[s.name] ?? s.name;
      this._form.computeHelper = s => cls.helpers[s.name];
      this._form.addEventListener('value-changed', e => {
        e.stopPropagation();
        const config = Object.fromEntries(Object.entries(this.fromForm(e.detail.value, this._config))
          .filter(([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && !v.length)));
        this._config = config;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = cls.schema;
    this._form.data = this.toForm(this._config);
  }
}

export function registerEditor(tag, cls) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
}
