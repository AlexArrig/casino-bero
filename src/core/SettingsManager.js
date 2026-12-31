const SETTINGS_KEY = 'casino_bero_settings_v1';
const DEFAULT_DESKTOP_UI_SCALE = 1.28;
const DEFAULT_MOBILE_UI_SCALE = 0.85;

export const UI_SCALE_BOUNDS = {
  desktop: { min: 0.85, max: 1.55, defaultVal: DEFAULT_DESKTOP_UI_SCALE, presets: [0.95, 1.1, 1.28, 1.4, 1.55] },
  mobile: { min: 0.65, max: 1.2, defaultVal: DEFAULT_MOBILE_UI_SCALE, presets: [0.65, 0.75, 0.85, 1.0, 1.15] },
};

export class SettingsManager {
  constructor() {
    this.settings = this._load();
    this._listeners = new Set();
  }

  _clampScale(val, isMobile) {
    const b = isMobile ? UI_SCALE_BOUNDS.mobile : UI_SCALE_BOUNDS.desktop;
    const n = Number(val);
    if (!Number.isFinite(n)) return b.defaultVal;
    return Math.round(Math.max(b.min, Math.min(b.max, n)) * 100) / 100;
  }

  _load() {
    const defaults = {
      touchSensitivity: 1.0,
      graphicsQuality: 'high', // 'high' | 'battery'
      uiScale: DEFAULT_DESKTOP_UI_SCALE, // legacy desktop mirror
      uiScaleDesktop: DEFAULT_DESKTOP_UI_SCALE,
      uiScaleMobile: DEFAULT_MOBILE_UI_SCALE,
      uiScaleCustomized: false,
      mobileCompactHud: true,
      showRadar: true,
      multiplayerMode: 'all', // 'all' | 'common' | 'off'
      winFx: 'full', // v5.63.0, animazioni delle vincite: 'full' | 'light' | 'off'
      orientationMode: 'auto', // v5.82.0: 'auto' | 'portrait' | 'landscape'
      doubleJump: true, // v5.110.0: doppio salto (si usa dall'Ascensione I)
    };
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const customized = Boolean(parsed?.uiScaleCustomized);
      const desktopRaw = Number.isFinite(parsed?.uiScaleDesktop)
        ? parsed.uiScaleDesktop
        : Number.isFinite(parsed?.uiScale)
          ? parsed.uiScale
          : DEFAULT_DESKTOP_UI_SCALE;
      const desktopScale = customized
        ? this._clampScale(desktopRaw, false)
        : Math.max(DEFAULT_DESKTOP_UI_SCALE, this._clampScale(desktopRaw, false));
      const mobileScale = Number.isFinite(parsed?.uiScaleMobile)
        ? this._clampScale(parsed.uiScaleMobile, true)
        : DEFAULT_MOBILE_UI_SCALE;
      return {
        touchSensitivity:
          Number.isFinite(parsed?.touchSensitivity)
            ? Math.max(0.5, Math.min(2.2, parsed.touchSensitivity))
            : defaults.touchSensitivity,
        graphicsQuality: parsed?.graphicsQuality === 'battery' ? 'battery' : 'high',
        uiScale: desktopScale,
        uiScaleDesktop: desktopScale,
        uiScaleMobile: mobileScale,
        uiScaleCustomized: customized,
        mobileCompactHud:
          typeof parsed?.mobileCompactHud === 'boolean' ? parsed.mobileCompactHud : true,
        showRadar: typeof parsed?.showRadar === 'boolean' ? parsed.showRadar : true,
        multiplayerMode: ['all', 'common', 'off'].includes(parsed?.multiplayerMode)
          ? parsed.multiplayerMode
          : 'all',
        winFx: ['full', 'light', 'off'].includes(parsed?.winFx) ? parsed.winFx : 'full',
        orientationMode: ['auto', 'portrait', 'landscape'].includes(parsed?.orientationMode)
          ? parsed.orientationMode
          : 'auto',
        doubleJump: typeof parsed?.doubleJump === 'boolean' ? parsed.doubleJump : true,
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

  getActiveUiScale(isMobile = false) {
    return isMobile
      ? this._clampScale(this.settings.uiScaleMobile, true)
      : this._clampScale(this.settings.uiScaleDesktop ?? this.settings.uiScale, false);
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

  setUiScale(value, isMobile = false) {
    const clamped = this._clampScale(value, isMobile);
    if (isMobile) {
      this.settings.uiScaleMobile = clamped;
    } else {
      this.settings.uiScaleDesktop = clamped;
      this.settings.uiScale = clamped;
      this.settings.uiScaleCustomized = true;
    }
    this._save();
    this._emit();
  }

  setMobileCompactHud(enabled) {
    this.settings.mobileCompactHud = Boolean(enabled);
    this._save();
    this._emit();
  }

  setShowRadar(enabled) {
    this.settings.showRadar = Boolean(enabled);
    this._save();
    this._emit();
  }

  setDoubleJump(on) {
    this.settings.doubleJump = Boolean(on);
    this._save();
    this._emit();
  }

  setWinFx(mode) {
    this.settings.winFx = ['full', 'light', 'off'].includes(mode) ? mode : 'full';
    this._save();
    this._emit();
  }

  setMultiplayerMode(mode) {
    this.settings.multiplayerMode = ['all', 'common', 'off'].includes(mode) ? mode : 'all';
    this._save();
    this._emit();
  }

  setOrientationMode(mode) {
    this.settings.orientationMode = ['auto', 'portrait', 'landscape'].includes(mode) ? mode : 'auto';
    this._save();
    this._emit();
  }

  dispose() {
    this._listeners.clear();
  }
}
