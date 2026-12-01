export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type ControlPreset = 'thumb2' | 'claw3' | 'claw4';
export type VehicleCamMode = 'chase' | 'orbit' | 'hood';
export type FpsTarget = 30 | 60 | 120;

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  fpsTarget: FpsTarget;
  hdrBloom: boolean;
  bloomStrength: number;
  cinematicGrade: boolean;
  shadowsEnabled: boolean;
  fov: number;
  lookSensitivity: number;
  adsSensitivity: number;
  vehicleCamSensitivity: number;
  defaultVehicleCam: VehicleCamMode;
  controlPreset: ControlPreset;
  buttonScale: number;
  aimAssist: boolean;
  autoPickupLoot: boolean;
  leftFireButton: boolean;
  invertY: boolean;
  autoSprint: boolean;
  masterVolume: number;
  touchHudOpacity: number;
  showTouchControls: boolean;
  hapticsEnabled: boolean;
}

export interface EngineTelemetry {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  fpsTarget: 60,
  hdrBloom: true,
  bloomStrength: 0.22,
  cinematicGrade: true,
  shadowsEnabled: true,
  fov: 58,
  lookSensitivity: 1.0,
  adsSensitivity: 0.6,
  vehicleCamSensitivity: 1.0,
  defaultVehicleCam: 'chase',
  controlPreset: 'thumb2',
  buttonScale: 1.0,
  aimAssist: true,
  autoPickupLoot: true,
  leftFireButton: true,
  invertY: false,
  autoSprint: true,
  masterVolume: 0.85,
  touchHudOpacity: 0.88,
  showTouchControls: true,
  hapticsEnabled: true,
};

const STORAGE_KEY = 'cg_fire_settings_v2';

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validPreset: ControlPreset =
      parsed.controlPreset === 'claw3' || parsed.controlPreset === 'claw4'
        ? parsed.controlPreset
        : 'thumb2';
    const validVehCam: VehicleCamMode =
      parsed.defaultVehicleCam === 'orbit' || parsed.defaultVehicleCam === 'hood'
        ? parsed.defaultVehicleCam
        : 'chase';
    const validFps: FpsTarget =
      parsed.fpsTarget === 30 || parsed.fpsTarget === 120 ? parsed.fpsTarget : 60;
    return {
      ...DEFAULT_GAME_SETTINGS,
      ...parsed,
      fpsTarget: validFps,
      hdrBloom: parsed.hdrBloom !== undefined ? Boolean(parsed.hdrBloom) : DEFAULT_GAME_SETTINGS.hdrBloom,
      bloomStrength: Math.max(
        0.05,
        Math.min(0.55, Number(parsed.bloomStrength) || DEFAULT_GAME_SETTINGS.bloomStrength)
      ),
      cinematicGrade:
        parsed.cinematicGrade !== undefined
          ? Boolean(parsed.cinematicGrade)
          : DEFAULT_GAME_SETTINGS.cinematicGrade,
      controlPreset: validPreset,
      defaultVehicleCam: validVehCam,
      fov: Math.max(46, Math.min(78, Number(parsed.fov) || DEFAULT_GAME_SETTINGS.fov)),
      lookSensitivity: Math.max(
        0.35,
        Math.min(2.2, Number(parsed.lookSensitivity) || DEFAULT_GAME_SETTINGS.lookSensitivity)
      ),
      adsSensitivity: Math.max(
        0.25,
        Math.min(1.5, Number(parsed.adsSensitivity) || DEFAULT_GAME_SETTINGS.adsSensitivity)
      ),
      vehicleCamSensitivity: Math.max(
        0.35,
        Math.min(2.2, Number(parsed.vehicleCamSensitivity) || DEFAULT_GAME_SETTINGS.vehicleCamSensitivity)
      ),
      buttonScale: Math.max(0.75, Math.min(1.35, Number(parsed.buttonScale) || DEFAULT_GAME_SETTINGS.buttonScale)),
      masterVolume: Math.max(0, Math.min(1, parsed.masterVolume ?? DEFAULT_GAME_SETTINGS.masterVolume)),
      touchHudOpacity: Math.max(
        0.35,
        Math.min(1, Number(parsed.touchHudOpacity) || DEFAULT_GAME_SETTINGS.touchHudOpacity)
      ),
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
