const SETTINGS_KEY = 'casino_bero_settings_v1';
const DEFAULT_UI_SCALE = 1.28;

export class SettingsManager {
  constructor() {
    this.settings = this._load();
    this._listeners = new Set();
  }

  _load() {
    const defaults = {
      touchSensitivity: 1.0,
      graphicsQuality: 'high', // 'high' | 'battery'
      uiScale: DEFAULT_UI_SCALE, // 0.90 .. 1.55
      uiScaleCustomized: false,
      showRadar: true,
    };
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const customized = Boolean(parsed?.uiScaleCustomized);
      const parsedScale = Number.isFinite(parsed?.uiScale)
        ? Math.max(0.9, Math.min(1.55, parsed.uiScale))
        : DEFAULT_UI_SCALE;
      return {
        touchSensitivity:
          Number.isFinite(parsed?.touchSensitivity)
            ? Math.max(0.5, Math.min(2.2, parsed.touchSensitivity))
            : defaults.touchSensitivity,
        graphicsQuality: parsed?.graphicsQuality === 'battery' ? 'battery' : 'high',
        uiScale: customized ? parsedScale : Math.max(DEFAULT_UI_SCALE, parsedScale),
        uiScaleCustomized: customized,
        showRadar: typeof parsed?.showRadar === 'boolean' ? parsed.showRadar : true,
      };
    } catch {
      return defaults;
    }
  }

  _save() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignora errori storage
    }
  }

  onChange(handler) {
    this._listeners.add(handler);
    return () => this._listeners.delete(handler);
  }

  _emit() {
    for (const h of this._listeners) {
      h({ ...this.settings });
    }
  }

  setTouchSensitivity(value) {
    this.settings.touchSensitivity = Math.max(0.5, Math.min(2.2, Number(value) || 1.0));
    this._save();
    this._emit();
  }

  setGraphicsQuality(quality) {
    this.settings.graphicsQuality = quality === 'battery' ? 'battery' : 'high';
    this._save();
    this._emit();
  }

  setUiScale(value) {
    const clamped = Math.max(0.9, Math.min(1.55, Number(value) || DEFAULT_UI_SCALE));
    this.settings.uiScale = Math.round(clamped * 100) / 100;
    this.settings.uiScaleCustomized = true;
    this._save();
    this._emit();
  }

  setShowRadar(enabled) {
    this.settings.showRadar = Boolean(enabled);
    this._save();
    this._emit();
  }

  dispose() {
    this._listeners.clear();
  }
}
