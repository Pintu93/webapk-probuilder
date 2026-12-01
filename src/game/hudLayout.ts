export type HudSlotId = 'hud1' | 'hud2' | 'hud3';

export type HudControlId =
  | 'weaponBox'
  | 'hpBar'
  | 'joystick'
  | 'sprint'
  | 'leftFire'
  | 'backpack'
  | 'gloo'
  | 'medkit'
  | 'fire'
  | 'scope'
  | 'reload'
  | 'jump'
  | 'lift'
  | 'crouch'
  | 'prone';

export interface HudControlTransform {
  xPct: number;
  yPct: number;
  size: number;
  opacity: number;
}

export type HudSlotLayout = Record<HudControlId, HudControlTransform>;

export interface HudLayoutState {
  activeSlot: HudSlotId;
  smartAdjust: boolean;
  slots: Record<HudSlotId, HudSlotLayout>;
}

export const HUD_SLOT_LABELS: Record<HudSlotId, string> = {
  hud1: 'HUD 1',
  hud2: 'HUD 2 (3F CLAW)',
  hud3: 'HUD 3 (4F PRO)',
};

export const HUD_CONTROL_LABELS: Record<HudControlId, string> = {
  weaponBox: 'Main Weapon Area',
  hpBar: 'EP / HP & Armor Bar',
  joystick: 'Movement Joystick',
  sprint: 'Sprint / Quick Run',
  leftFire: 'Left Fire Trigger',
  backpack: 'Backpack / Loot',
  gloo: 'Gloo Wall / Utility',
  medkit: 'Medkit Quick Heal',
  fire: 'Main Fire Trigger',
  scope: 'Scope / ADS Aim',
  reload: 'Reload Weapon',
  jump: 'Jump / Vehicle Boost',
  lift: 'Tactical Lift / Jet-Ascend',
  crouch: 'Crouch Stance',
  prone: 'Prone Stance',
};

// Free Fire inspired default ergonomic layout (matches reference screenshot)
export const DEFAULT_HUD1_LAYOUT: HudSlotLayout = {
  weaponBox: { xPct: 87.5, yPct: 19, size: 0.92, opacity: 0.95 },
  hpBar: { xPct: 45, yPct: 91, size: 0.95, opacity: 0.95 },
  joystick: { xPct: 17, yPct: 73, size: 1.0, opacity: 0.85 },
  backpack: { xPct: 5.5, yPct: 53, size: 0.9, opacity: 0.85 },
  sprint: { xPct: 19.5, yPct: 50, size: 0.92, opacity: 0.88 },
  leftFire: { xPct: 33, yPct: 70, size: 0.92, opacity: 0.88 },
  gloo: { xPct: 7.5, yPct: 86, size: 0.95, opacity: 0.9 },
  medkit: { xPct: 26, yPct: 89, size: 0.9, opacity: 0.9 },
  fire: { xPct: 83.5, yPct: 75, size: 1.08, opacity: 0.92 },
  scope: { xPct: 73, yPct: 58, size: 0.95, opacity: 0.9 },
  reload: { xPct: 75, yPct: 37, size: 0.85, opacity: 0.88 },
  jump: { xPct: 94.5, yPct: 59, size: 0.95, opacity: 0.9 },
  lift: { xPct: 94.5, yPct: 43, size: 0.92, opacity: 0.92 },
  crouch: { xPct: 94.5, yPct: 77, size: 0.95, opacity: 0.9 },
  prone: { xPct: 74, yPct: 89, size: 0.9, opacity: 0.88 },
};

// 3-Finger Claw preset (Left-index top-left fire trigger)
export const DEFAULT_HUD2_LAYOUT: HudSlotLayout = {
  ...DEFAULT_HUD1_LAYOUT,
  leftFire: { xPct: 24, yPct: 16, size: 1.0, opacity: 0.92 },
  gloo: { xPct: 10, yPct: 86, size: 0.98, opacity: 0.92 },
  scope: { xPct: 72, yPct: 56, size: 0.98, opacity: 0.92 },
};

// 4-Finger Pro Claw preset (Top-left fire + Top-right Scope/Jump/Crouch claw arc)
export const DEFAULT_HUD3_LAYOUT: HudSlotLayout = {
  ...DEFAULT_HUD1_LAYOUT,
  leftFire: { xPct: 23, yPct: 15, size: 1.02, opacity: 0.94 },
  scope: { xPct: 68, yPct: 16, size: 0.98, opacity: 0.94 },
  jump: { xPct: 94, yPct: 53, size: 0.98, opacity: 0.92 },
  crouch: { xPct: 94, yPct: 71, size: 0.98, opacity: 0.92 },
  gloo: { xPct: 70, yPct: 86, size: 1.0, opacity: 0.94 },
  prone: { xPct: 83, yPct: 91, size: 0.88, opacity: 0.88 },
};

export function getDefaultSlotLayout(slotId: HudSlotId): HudSlotLayout {
  const src =
    slotId === 'hud2' ? DEFAULT_HUD2_LAYOUT : slotId === 'hud3' ? DEFAULT_HUD3_LAYOUT : DEFAULT_HUD1_LAYOUT;
  return Object.fromEntries(
    Object.entries(src).map(([k, v]) => [k, { ...v }])
  ) as HudSlotLayout;
}

const HUD_STORAGE_KEY = 'cg_fire_custom_hud_v1';

export function loadHudLayoutState(): HudLayoutState {
  const defaults: HudLayoutState = {
    activeSlot: 'hud1',
    smartAdjust: true,
    slots: {
      hud1: getDefaultSlotLayout('hud1'),
      hud2: getDefaultSlotLayout('hud2'),
      hud3: getDefaultSlotLayout('hud3'),
    },
  };

  try {
    const raw = localStorage.getItem(HUD_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<HudLayoutState>;
    const validSlot: HudSlotId =
      parsed.activeSlot === 'hud2' || parsed.activeSlot === 'hud3' ? parsed.activeSlot : 'hud1';

    const mergeSlot = (slotId: HudSlotId): HudSlotLayout => {
      const base = getDefaultSlotLayout(slotId);
      const savedSlot = parsed.slots?.[slotId];
      if (!savedSlot) return base;
      for (const key of Object.keys(base) as HudControlId[]) {
        const entry = savedSlot[key];
        if (entry && typeof entry.xPct === 'number' && typeof entry.yPct === 'number') {
          base[key] = {
            xPct: Math.max(4, Math.min(96, entry.xPct)),
            yPct: Math.max(6, Math.min(94, entry.yPct)),
            size: Math.max(0.45, Math.min(1.5, Number(entry.size) || base[key].size)),
            opacity: Math.max(0.15, Math.min(1.0, Number(entry.opacity) || base[key].opacity)),
          };
        }
      }
      return base;
    };

    return {
      activeSlot: validSlot,
      smartAdjust: parsed.smartAdjust !== undefined ? Boolean(parsed.smartAdjust) : true,
      slots: {
        hud1: mergeSlot('hud1'),
        hud2: mergeSlot('hud2'),
        hud3: mergeSlot('hud3'),
      },
    };
  } catch {
    return defaults;
  }
}

export function saveHudLayoutState(state: HudLayoutState): void {
  try {
    localStorage.setItem(HUD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
