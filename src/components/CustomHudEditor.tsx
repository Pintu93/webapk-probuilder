import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LogOut,
  Minimize2,
  Maximize2,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  HUD_CONTROL_LABELS,
  HUD_SLOT_LABELS,
  type HudControlId,
  type HudLayoutState,
  type HudSlotId,
} from '../game/hudLayout.ts';

interface CustomHudEditorProps {
  open: boolean;
  layoutState: HudLayoutState;
  selectedControl: HudControlId;
  onChangeLayout: (next: HudLayoutState) => void;
  onResetSlot: (slotId: HudSlotId) => void;
  onSaveAndClose: () => void;
  onExitWithoutSave: () => void;
}

const SLOT_ORDER: HudSlotId[] = ['hud1', 'hud2', 'hud3'];

export const CustomHudEditor: React.FC<CustomHudEditorProps> = ({
  open,
  layoutState,
  selectedControl,
  onChangeLayout,
  onResetSlot,
  onSaveAndClose,
  onExitWithoutSave,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (!open) return null;

  const activeSlot = layoutState.activeSlot;
  const currentTransform = layoutState.slots[activeSlot][selectedControl];
  const slotIdx = SLOT_ORDER.indexOf(activeSlot);

  const cycleSlot = (dir: -1 | 1) => {
    const nextIdx = (slotIdx + dir + SLOT_ORDER.length) % SLOT_ORDER.length;
    onChangeLayout({
      ...layoutState,
      activeSlot: SLOT_ORDER[nextIdx],
    });
  };

  const patchSelected = (patch: Partial<typeof currentTransform>) => {
    const slot = layoutState.slots[activeSlot];
    const updated = {
      ...currentTransform,
      ...patch,
    };
    updated.xPct = Math.max(4, Math.min(96, updated.xPct));
    updated.yPct = Math.max(6, Math.min(94, updated.yPct));
    updated.size = Math.max(0.45, Math.min(1.5, updated.size));
    updated.opacity = Math.max(0.15, Math.min(1.0, updated.opacity));

    onChangeLayout({
      ...layoutState,
      slots: {
        ...layoutState.slots,
        [activeSlot]: {
          ...slot,
          [selectedControl]: updated,
        },
      },
    });
  };

  const nudge = (dx: number, dy: number) => {
    const step = layoutState.smartAdjust ? 1.0 : 0.5;
    patchSelected({
      xPct: Number((currentTransform.xPct + dx * step).toFixed(1)),
      yPct: Number((currentTransform.yPct + dy * step).toFixed(1)),
    });
  };

  return (
    <div
      className="pointer-events-auto fixed left-1/2 top-1/2 z-40 w-[310px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded border border-slate-600/80 bg-[#0b101b]/95 shadow-2xl sm:w-[340px]"
      role="dialog"
      aria-label="Custom HUD Layout Editor"
    >
      {/* Top Toolbar: Exit | < HUD 1 > | Reset | Save */}
      <div className="grid grid-cols-12 gap-1 border-b border-slate-700/80 bg-[#121927]/95 p-1.5">
        <button
          type="button"
          onClick={onExitWithoutSave}
          title="Exit HUD Editor"
          aria-label="Exit HUD Editor"
          className="col-span-2 flex items-center justify-center rounded border border-slate-600 bg-slate-200 py-1.5 text-slate-900 transition hover:bg-white active:scale-95"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => cycleSlot(-1)}
          aria-label="Previous HUD slot"
          className="col-span-1 flex items-center justify-center rounded border border-slate-600 bg-slate-200 py-1.5 text-slate-900 hover:bg-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="col-span-4 flex items-center justify-center rounded bg-[#080d16] px-1 font-['Chakra_Petch'] text-[10px] font-extrabold tracking-wider text-white sm:text-[11px]">
          {HUD_SLOT_LABELS[activeSlot]}
        </div>

        <button
          type="button"
          onClick={() => cycleSlot(1)}
          aria-label="Next HUD slot"
          className="col-span-1 flex items-center justify-center rounded border border-slate-600 bg-slate-200 py-1.5 text-slate-900 hover:bg-white"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onResetSlot(activeSlot)}
          title="Reset current HUD slot"
          aria-label="Reset current HUD slot"
          className="col-span-2 flex items-center justify-center rounded border border-slate-600 bg-slate-200 py-1.5 text-slate-900 transition hover:bg-white active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onSaveAndClose}
          title="Save HUD layout"
          aria-label="Save HUD layout"
          className="col-span-2 flex items-center justify-center rounded border border-amber-300 bg-amber-400 py-1.5 text-slate-950 transition hover:bg-amber-300 active:scale-95"
        >
          <Save className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Collapsible Inspector Body */}
      {!collapsed && (
        <div className="p-2.5 text-xs">
          {/* Smart Adjust + Tap-Drag Hint */}
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
            <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={layoutState.smartAdjust}
                onChange={(e) =>
                  onChangeLayout({
                    ...layoutState,
                    smartAdjust: e.target.checked,
                  })
                }
                className="h-3.5 w-3.5 accent-amber-400"
              />
              Smart Adjust
            </label>
            <span className="text-[9px] text-slate-400">Drag any button on screen</span>
          </div>

          {/* Active Element Name */}
          <div className="mb-2 text-[10px] font-bold tracking-wide text-amber-300">
            Adjust: <span className="text-white">{HUD_CONTROL_LABELS[selectedControl]}</span>
          </div>

          {/* Sliders + Fine Position D-Pad */}
          <div className="grid grid-cols-12 items-center gap-2">
            <div className="col-span-8 flex flex-col gap-2">
              <label className="block">
                <div className="mb-0.5 flex items-center justify-between text-[10px] font-semibold text-slate-200">
                  <span>Opacity</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(currentTransform.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={currentTransform.opacity}
                  onChange={(e) => patchSelected({ opacity: parseFloat(e.target.value) })}
                  className="h-1.5 w-full accent-amber-400"
                />
              </label>

              <label className="block">
                <div className="mb-0.5 flex items-center justify-between text-[10px] font-semibold text-slate-200">
                  <span>Size</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(currentTransform.size * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={1.5}
                  step={0.02}
                  value={currentTransform.size}
                  onChange={(e) => patchSelected({ size: parseFloat(e.target.value) })}
                  className="h-1.5 w-full accent-amber-400"
                />
              </label>
            </div>

            {/* 4-Way Micro-Position D-Pad */}
            <div className="col-span-4 grid grid-cols-3 grid-rows-2 gap-0.5">
              <button
                type="button"
                onClick={() => nudge(-1, 0)}
                aria-label="Move control left"
                className="row-span-2 flex items-center justify-center rounded-l border border-slate-700 bg-[#070b14] text-slate-200 hover:border-amber-400 hover:text-amber-300 active:scale-95"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => nudge(0, -1)}
                aria-label="Move control up"
                className="flex h-6 items-center justify-center border border-slate-700 bg-[#070b14] text-slate-200 hover:border-amber-400 hover:text-amber-300 active:scale-95"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => nudge(1, 0)}
                aria-label="Move control right"
                className="row-span-2 flex items-center justify-center rounded-r border border-slate-700 bg-[#070b14] text-slate-200 hover:border-amber-400 hover:text-amber-300 active:scale-95"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => nudge(0, 1)}
                aria-label="Move control down"
                className="flex h-6 items-center justify-center border border-slate-700 bg-[#070b14] text-slate-200 hover:border-amber-400 hover:text-amber-300 active:scale-95"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collapse Toggle Tab */}
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="flex w-full items-center justify-center gap-1 border-t border-slate-800 bg-[#080d16] py-0.5 text-[9px] font-bold text-slate-400 hover:text-amber-300"
      >
        {collapsed ? (
          <>
            <Maximize2 className="h-2.5 w-2.5" />
            EXPAND EDITOR
          </>
        ) : (
          <>
            <Minimize2 className="h-2.5 w-2.5" />
            MINIMIZE PANEL
          </>
        )}
      </button>
    </div>
  );
};
