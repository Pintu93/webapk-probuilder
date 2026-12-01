import React, { useState } from 'react';
import { Car, Crosshair, Gamepad2, Lock, Monitor, RotateCcw, Sliders, Sparkles, Volume2, Wrench, X, Zap } from 'lucide-react';
import {
  DEFAULT_GAME_SETTINGS,
  type ControlPreset,
  type FpsTarget,
  type GameSettings,
  type GraphicsQuality,
  type VehicleCamMode,
} from '../game/settings.ts';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenHudEditor?: () => void;
  onOpenAdmin?: () => void;
  onClose: () => void;
}

const QUALITY_LEVELS: { id: GraphicsQuality; label: string }[] = [
  { id: 'low', label: 'LOW' },
  { id: 'medium', label: 'MED' },
  { id: 'high', label: 'HIGH' },
  { id: 'ultra', label: 'ULTRA' },
];

const FPS_TARGETS: { value: FpsTarget; label: string; desc: string }[] = [
  { value: 30, label: '30 FPS', desc: 'Battery Saver' },
  { value: 60, label: '60 FPS', desc: 'Smooth Standard' },
  { value: 120, label: '120 FPS', desc: 'Ultra Pro' },
];

const CONTROL_PRESETS: { id: ControlPreset; label: string; desc: string }[] = [
  { id: 'thumb2', label: '2-FINGER', desc: 'Classic thumbs' },
  { id: 'claw3', label: '3-FINGER', desc: 'Top-left fire' },
  { id: 'claw4', label: '4-FINGER', desc: 'Pro claw layout' },
];

const VEHICLE_CAM_MODES: { id: VehicleCamMode; label: string }[] = [
  { id: 'chase', label: 'CHASE' },
  { id: 'orbit', label: 'FREE 360°' },
  { id: 'hood', label: 'CAB / HOOD' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onChange,
  onOpenHudEditor,
  onOpenAdmin,
  onClose,
}) => {
  const [tab, setTab] = useState<'controls' | 'graphics'>('controls');

  if (!open) return null;

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const ToggleRow: React.FC<{
    title: string;
    subtitle: string;
    checked: boolean;
    accent?: 'emerald' | 'amber';
    onToggle: () => void;
  }> = ({ title, subtitle, checked, accent = 'emerald', onToggle }) => (
    <div className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-[#0d1526] px-3 py-2">
      <div className="min-w-0">
        <div className="text-xs font-bold text-slate-100">{title}</div>
        <div className="text-[10px] text-slate-400">{subtitle}</div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`shrink-0 rounded-md border px-3 py-1 text-[10px] font-bold tracking-wider transition ${
          checked
            ? accent === 'amber'
              ? 'border-amber-400/70 bg-amber-500/20 text-amber-300'
              : 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300'
            : 'border-slate-700 bg-slate-800 text-slate-400'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </button>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050912]/88 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings and Control Tools"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-amber-500/40 bg-[#090f1d] shadow-2xl">
        {/* Header + Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0c1426] px-3.5 py-2">
          <div className="flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-amber-400" />
            <h2 className="font-['Chakra_Petch'] text-xs font-bold tracking-[0.14em] text-amber-400 sm:text-sm">
              SETTINGS & GAME TOOLS
            </h2>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070c17] p-1">
            <button
              type="button"
              onClick={() => setTab('controls')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider transition sm:text-[11px] ${
                tab === 'controls'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Wrench className="h-3 w-3" />
              CONTROLS & TOOLS
            </button>
            <button
              type="button"
              onClick={() => setTab('graphics')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider transition sm:text-[11px] ${
                tab === 'graphics'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Monitor className="h-3 w-3" />
              GRAPHICS & AUDIO
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_GAME_SETTINGS })}
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-[#0f172a] px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-slate-300 transition hover:border-amber-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3 w-3" />
              RESET
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="rounded-md border border-slate-700 bg-[#0f172a] p-1.5 text-slate-300 transition hover:border-amber-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {tab === 'controls' ? (
          <div className="grid gap-3.5 overflow-y-auto p-3.5 sm:grid-cols-2 sm:p-4">
            {/* Left: Control Layout & Touch Tools */}
            <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#080e1b] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-amber-300">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  GAME TOOLS & TOUCH LAYOUT
                </div>
                {onOpenHudEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHudEditor();
                    }}
                    className="rounded border border-amber-400 bg-amber-400 px-2.5 py-1 font-['Chakra_Petch'] text-[10px] font-extrabold tracking-wider text-slate-950 transition hover:bg-amber-300"
                  >
                    CUSTOM HUD
                  </button>
                )}
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-bold tracking-wider text-slate-300">
                  CONTROL FINGER PRESET
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {CONTROL_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => update('controlPreset', p.id)}
                      className={`rounded-md border px-2 py-1.5 text-center transition ${
                        settings.controlPreset === p.id
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 bg-[#0f172a] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-['Chakra_Petch'] text-[11px] font-bold">{p.label}</div>
                      <div className="text-[9px] opacity-80">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <span>HUD Button Size Scale</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(settings.buttonScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.35}
                  step={0.05}
                  value={settings.buttonScale}
                  onChange={(e) => update('buttonScale', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <span>Touch Controls Opacity</span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {Math.round(settings.touchHudOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={1}
                  step={0.05}
                  value={settings.touchHudOpacity}
                  onChange={(e) => update('touchHudOpacity', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <ToggleRow
                title="Left-Side Fire Button"
                subtitle="Show secondary trigger button above movement stick"
                checked={settings.leftFireButton}
                onToggle={() => update('leftFireButton', !settings.leftFireButton)}
              />

              <ToggleRow
                title="On-Screen Touch Controls"
                subtitle="Virtual analog stick & landscape combat buttons"
                checked={settings.showTouchControls}
                onToggle={() => update('showTouchControls', !settings.showTouchControls)}
              />

              <ToggleRow
                title="Auto-Loot (Basic Items)"
                subtitle="Automatically pick up ammo, health packs, armor & gloo walls when walking over them"
                checked={settings.autoPickupLoot}
                onToggle={() => update('autoPickupLoot', !settings.autoPickupLoot)}
              />
            </div>

            {/* Right: Aiming, Scopes & Vehicle Camera Controls */}
            <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#080e1b] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-cyan-300">
                <Crosshair className="h-3.5 w-3.5" />
                AIMING, SCOPES & VEHICLE CAMERA
              </div>

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <span>Camera Look Sensitivity</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {settings.lookSensitivity.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={2.2}
                  step={0.05}
                  value={settings.lookSensitivity}
                  onChange={(e) => update('lookSensitivity', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <span>2x / 4x / 8x Scope Sensitivity</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {settings.adsSensitivity.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1.5}
                  step={0.05}
                  value={settings.adsSensitivity}
                  onChange={(e) => update('adsSensitivity', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <div className="rounded-md border border-slate-800 bg-[#0d1526] p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-cyan-300">
                  <Car className="h-3.5 w-3.5" />
                  DEFAULT VEHICLE CAMERA VIEW (KEY V)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {VEHICLE_CAM_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => update('defaultVehicleCam', m.id)}
                      className={`rounded-md border py-1.5 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider transition ${
                        settings.defaultVehicleCam === m.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-[#0f172a] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <label className="mt-2 block">
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
                    <span>Vehicle Camera Look Sensitivity</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {settings.vehicleCamSensitivity.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={2.2}
                    step={0.05}
                    value={settings.vehicleCamSensitivity}
                    onChange={(e) => update('vehicleCamSensitivity', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>
              </div>

              <ToggleRow
                title="Tactical Aim Assist"
                subtitle="Subtle target lock-on assistance during ranged fire"
                checked={settings.aimAssist}
                onToggle={() => update('aimAssist', !settings.aimAssist)}
              />

              <ToggleRow
                title="Auto-Sprint on Joystick"
                subtitle="Sprint automatically when pushing stick forward"
                checked={settings.autoSprint}
                onToggle={() => update('autoSprint', !settings.autoSprint)}
              />

              <ToggleRow
                title="Invert Vertical Look (Y-Axis)"
                subtitle="Flip up/down camera pitch control"
                checked={settings.invertY}
                accent="amber"
                onToggle={() => update('invertY', !settings.invertY)}
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-3.5 overflow-y-auto p-3.5 sm:grid-cols-2 sm:p-4">
            {/* Left: Graphics & Display */}
            <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#080e1b] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-amber-300">
                <Monitor className="h-3.5 w-3.5" />
                GRAPHICS & REALISM
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-bold tracking-wider text-slate-300">
                  VISUAL REALISM PRESET
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {QUALITY_LEVELS.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => update('graphicsQuality', q.id)}
                      className={`rounded-md border py-1.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider transition ${
                        settings.graphicsQuality === q.id
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 bg-[#0f172a] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-cyan-300">
                  <Zap className="h-3 w-3" />
                  FRAME RATE TARGET (FPS)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FPS_TARGETS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => update('fpsTarget', f.value)}
                      className={`rounded-md border px-2 py-1.5 text-center transition ${
                        settings.fpsTarget === f.value
                          ? f.value === 120
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 bg-[#0f172a] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-['Chakra_Petch'] text-[11px] font-bold">{f.label}</div>
                      <div className="text-[9px] opacity-80">{f.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-md border border-amber-500/25 bg-[#0b1222] p-2.5">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  HDR TONE MAPPING &amp; BLOOM POST-FX
                </div>
                <div className="flex flex-col gap-2">
                  <ToggleRow
                    title="HDR Bloom Post-Processing"
                    subtitle="ACES Filmic HDR + UnrealBloom highlights on fire, scopes & neon"
                    checked={settings.hdrBloom}
                    accent="amber"
                    onToggle={() => update('hdrBloom', !settings.hdrBloom)}
                  />
                  {settings.hdrBloom && (
                    <label className="block px-1">
                      <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
                        <span>Bloom Glow Intensity</span>
                        <span className="font-mono text-amber-300 tabular-nums">
                          {Math.round(settings.bloomStrength * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={0.55}
                        step={0.05}
                        value={Math.min(0.55, settings.bloomStrength)}
                        onChange={(e) => update('bloomStrength', parseFloat(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  )}
                  <ToggleRow
                    title="Cinematic Filmic Color Grade"
                    subtitle="Realistic contrast, shadow depth & lens vignette"
                    checked={settings.cinematicGrade}
                    onToggle={() => update('cinematicGrade', !settings.cinematicGrade)}
                  />
                </div>
              </div>

              <ToggleRow
                title="Dynamic Sun Shadows"
                subtitle="Real-time building, vehicle, train & hero shadows"
                checked={settings.shadowsEnabled}
                onToggle={() => update('shadowsEnabled', !settings.shadowsEnabled)}
              />

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <span>Camera Field of View (FOV)</span>
                  <span className="font-mono text-amber-300 tabular-nums">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={46}
                  max={78}
                  step={1}
                  value={settings.fov}
                  onChange={(e) => update('fov', parseInt(e.target.value, 10))}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>

            {/* Right: Audio, Vehicle Sound & Haptics */}
            <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#080e1b] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-cyan-300">
                <Volume2 className="h-3.5 w-3.5" />
                AUDIO, ENGINE SFX & HAPTICS
              </div>

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <span>Master Volume (Guns, Vehicles, Train & Streaks)</span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => update('masterVolume', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <ToggleRow
                title="Haptic Vibration Feedback"
                subtitle="Mobile vibration on gunfire, hits & vehicle impacts"
                checked={settings.hapticsEnabled}
                onToggle={() => update('hapticsEnabled', !settings.hapticsEnabled)}
              />

              <div className="rounded-md border border-slate-800 bg-[#0d1526] p-2.5 text-[10px] leading-relaxed text-slate-300">
                <div className="mb-1 font-['Chakra_Petch'] font-bold tracking-wider text-amber-300">
                  QUICK KEYBOARD & VEHICLE CONTROLS
                </div>
                <div>• <strong className="text-white">E</strong>: Open Loot Chest / Pick Up Ground Gun</div>
                <div>• <strong className="text-white">L</strong>: Tactical Lift / Jet-Ascend (Super-Launch on Lift Pads)</div>
                <div>• <strong className="text-white">TAB / I</strong>: Open Working Tactical Backpack</div>
                <div>• <strong className="text-white">SPACE</strong>: Jump / Open Parachute During Skydive</div>
                <div>• <strong className="text-white">Q</strong>: Cycle 1x / 2x / 4x / 8x Gun Scope</div>
                <div>• <strong className="text-white">F</strong>: Enter / Exit Vehicle or Train</div>
                <div>• <strong className="text-white">C</strong>: Switch Seat (Seat 1 = Driver, Seats 2–4 = Passenger Shoot)</div>
                <div>• <strong className="text-white">V / X</strong>: Switch Vehicle Camera / Horn &amp; Siren</div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#080d18] px-4 py-2.5">
          <div className="text-[10px] text-slate-400">
            All control &amp; graphics settings save automatically on this device.
          </div>
          <div className="flex items-center gap-2">
            {onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="flex items-center gap-1 rounded border border-emerald-400/60 bg-emerald-500/20 px-2.5 py-1.5 font-['Chakra_Petch'] text-[10px] font-extrabold tracking-wider text-emerald-200 transition hover:bg-emerald-500/30"
              >
                <Lock className="h-3 w-3" />
                ADMIN &amp; APK
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-amber-500 px-5 py-1.5 font-['Chakra_Petch'] text-xs font-bold tracking-[0.14em] text-slate-950 transition hover:bg-amber-400"
            >
              DONE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
