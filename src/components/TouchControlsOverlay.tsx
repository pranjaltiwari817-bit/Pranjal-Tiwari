import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Car,
  DoorOpen,
  Eye,
  Flame,
  Footprints,
  Lightbulb,
  ShoppingBag,
  Siren,
  Volume2,
  Wrench,
} from 'lucide-react';
import { GameEngine } from '../game/GameEngine';
import { GameHudState } from '../game/types';

export type WorldShopTriggerType =
  | 'clothing'
  | 'garage'
  | 'restaurant'
  | 'petrol'
  | 'showroom'
  | 'hospital'
  | 'police'
  | 'fire'
  | 'property';

interface TouchControlsOverlayProps {
  engineRef: React.RefObject<GameEngine | null>;
  hud: GameHudState;
  virtualJoystickEnabled: boolean;
  onOpenShop: (type: WorldShopTriggerType, label?: string) => void;
  onToggleCameraView: () => void;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  engineRef,
  hud,
  virtualJoystickEnabled,
  onOpenShop,
  onToggleCameraView,
}) => {
  // Multi-touch camera look state
  const camPointerIdRef = useRef<number | null>(null);
  const lastCamPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Multi-touch virtual joystick state
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const handleCameraPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    engineRef.current?.unlockAudio();
    if (camPointerIdRef.current !== null) return;
    camPointerIdRef.current = e.pointerId;
    lastCamPosRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCameraPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - lastCamPosRef.current.x;
    const dy = e.clientY - lastCamPosRef.current.y;
    lastCamPosRef.current = { x: e.clientX, y: e.clientY };
    engineRef.current?.rotateCamera(dx, dy);
  };

  const handleCameraPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerIdRef.current === e.pointerId) {
      camPointerIdRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const maxJoyRadius = 40;

  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxJoyRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;
    setJoyKnob({ x: kx, y: ky });

    const eng = engineRef.current;
    if (eng) {
      eng.controls.moveX = kx / maxJoyRadius;
      eng.controls.moveY = -ky / maxJoyRadius;
      if (clampedDist > maxJoyRadius * 0.86) {
        eng.controls.sprint = true;
      }
    }
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    engineRef.current?.unlockAudio();
    if (joyPointerIdRef.current !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    joyPointerIdRef.current = e.pointerId;
    setJoyActive(true);
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerIdRef.current !== e.pointerId) return;
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerIdRef.current === e.pointerId) {
      joyPointerIdRef.current = null;
      setJoyActive(false);
      setJoyKnob({ x: 0, y: 0 });
      const eng = engineRef.current;
      if (eng) {
        eng.controls.moveX = 0;
        eng.controls.moveY = 0;
        eng.controls.sprint = false;
      }
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const setSteer = (val: number) => {
    if (engineRef.current) engineRef.current.controls.steer = val;
  };
  const setThrottle = (val: number) => {
    if (engineRef.current) engineRef.current.controls.throttle = val;
  };
  const setBrake = (val: number) => {
    if (engineRef.current) engineRef.current.controls.brakeReverse = val;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none touch-none">
      {/* Full-screen 360° Camera Touch/Mouse Drag Surface */}
      <div
        onPointerDown={handleCameraPointerDown}
        onPointerMove={handleCameraPointerMove}
        onPointerUp={handleCameraPointerUp}
        onPointerCancel={handleCameraPointerUp}
        className="pointer-events-auto absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
        aria-label="360-degree camera rotation area"
      />

      {/* Context Action Prompts (Enter Vehicle / Building Door / Fire Rescue / Service Station) */}
      <div className="pointer-events-none absolute bottom-20 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 sm:bottom-24">
        {!hud.inVehicle && hud.nearbyVehicleName && (
          <button
            type="button"
            onClick={() => engineRef.current?.toggleEnterExitVehicle()}
            className="pointer-events-auto flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-400/60 bg-black/65 px-3.5 py-2 text-xs font-semibold text-amber-300 shadow-lg active:scale-95 sm:text-sm"
          >
            <Car className="h-4 w-4" />
            <span className="whitespace-nowrap">Enter {hud.nearbyVehicleName}</span>
          </button>
        )}

        {hud.currentInterior && (
          <button
            type="button"
            onClick={() => engineRef.current?.exitInteriorIfAny()}
            className="pointer-events-auto flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-400/60 bg-black/70 px-3.5 py-2 text-xs font-semibold text-sky-300 shadow-lg active:scale-95 sm:text-sm"
          >
            <DoorOpen className="h-4 w-4" />
            <span className="whitespace-nowrap">Exit {hud.currentInterior.name}</span>
          </button>
        )}

        {!hud.currentInterior && !hud.inVehicle && hud.nearbyDoor && (
          <button
            type="button"
            onClick={() => engineRef.current?.enterDoor(hud.nearbyDoor!)}
            className="pointer-events-auto flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-400/60 bg-black/70 px-3.5 py-2 text-xs font-semibold text-sky-300 shadow-lg active:scale-95 sm:text-sm"
          >
            <DoorOpen className="h-4 w-4" />
            <span className="whitespace-nowrap">Enter {hud.nearbyDoor.name}</span>
          </button>
        )}

        {hud.nearFireSpot && (
          <button
            type="button"
            onClick={() => engineRef.current?.extinguishNearbyFireAction()}
            className="pointer-events-auto flex min-h-[40px] items-center gap-2 rounded-xl border border-orange-400/70 bg-orange-950/85 px-3.5 py-2 text-xs font-bold text-orange-200 shadow-lg active:scale-95 sm:text-sm"
          >
            <Flame className="h-4 w-4 text-orange-400" />
            <span className="whitespace-nowrap">Extinguish Fire (+₹850)</span>
          </button>
        )}

        {hud.nearbyShopType && hud.nearbyShopName && (
          <button
            type="button"
            onClick={() => onOpenShop(hud.nearbyShopType!, hud.nearbyShopName ?? undefined)}
            className="pointer-events-auto flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-400/60 bg-black/70 px-3.5 py-2 text-xs font-semibold text-emerald-300 shadow-lg active:scale-95 sm:text-sm"
          >
            {hud.nearbyShopType === 'garage' ? (
              <Wrench className="h-4 w-4" />
            ) : (
              <ShoppingBag className="h-4 w-4" />
            )}
            <span className="whitespace-nowrap">{hud.nearbyShopName}</span>
          </button>
        )}
      </div>

      {/* ON-FOOT TRANSPARENT TOUCH CONTROLS */}
      {!hud.inVehicle && (
        <>
          {virtualJoystickEnabled && (
            <div
              onPointerDown={handleJoyPointerDown}
              onPointerMove={handleJoyPointerMove}
              onPointerUp={handleJoyPointerUp}
              onPointerCancel={handleJoyPointerUp}
              className={`pointer-events-auto absolute bottom-4 left-4 flex h-28 w-28 touch-none items-center justify-center rounded-full border transition-colors sm:bottom-6 sm:left-6 sm:h-32 sm:w-32 ${
                joyActive
                  ? 'border-amber-400/60 bg-black/35'
                  : 'border-white/25 bg-black/20'
              }`}
              aria-label="Movement Joystick"
            >
              <div
                className="h-12 w-12 rounded-full border border-white/55 bg-amber-400/75 shadow-md sm:h-13 sm:w-13"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
              />
            </div>
          )}

          {/* Right Thumb Transparent Action Cluster */}
          <div className="pointer-events-auto absolute bottom-4 right-4 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6 sm:gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleCrouch()}
                className={`flex h-11 min-w-[64px] items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-colors active:scale-95 ${
                  hud.isCrouching
                    ? 'border-amber-400 bg-amber-500/85 text-slate-950'
                    : 'border-white/25 bg-black/30 text-white'
                }`}
              >
                Crouch
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (engineRef.current) engineRef.current.controls.sprint = true;
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  if (engineRef.current) engineRef.current.controls.sprint = false;
                }}
                onPointerLeave={() => {
                  if (engineRef.current) engineRef.current.controls.sprint = false;
                }}
                onPointerCancel={() => {
                  if (engineRef.current) engineRef.current.controls.sprint = false;
                }}
                className={`flex h-11 min-w-[64px] items-center justify-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-colors active:scale-95 ${
                  hud.isSprinting
                    ? 'border-amber-400 bg-amber-500/85 text-slate-950'
                    : 'border-white/25 bg-black/30 text-white'
                }`}
              >
                <Footprints className="h-3.5 w-3.5" />
                Sprint
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              {hud.nearbyVehicleName && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleEnterExitVehicle()}
                  className="flex h-13 w-13 items-center justify-center rounded-2xl border border-amber-400/70 bg-amber-500/75 text-slate-950 shadow-lg active:scale-95 sm:h-14 sm:w-14"
                  aria-label="Enter vehicle"
                >
                  <Car className="h-6 w-6" />
                </button>
              )}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  engineRef.current?.triggerJump();
                }}
                className="flex h-15 w-15 items-center justify-center rounded-2xl border border-white/35 bg-black/35 text-sm font-bold text-white shadow-lg active:scale-95 active:bg-amber-500/70 active:text-slate-950 sm:h-16 sm:w-16"
              >
                Jump
              </button>
            </div>
          </div>
        </>
      )}

      {/* IN-VEHICLE TRANSPARENT TOUCH CONTROLS & SPEEDOMETER */}
      {hud.inVehicle && (
        <>
          {/* Left: Steering Pads */}
          <div className="pointer-events-auto absolute bottom-4 left-4 flex items-center gap-2.5 sm:bottom-6 sm:left-6 sm:gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setSteer(-1);
              }}
              onPointerUp={() => setSteer(0)}
              onPointerLeave={() => setSteer(0)}
              onPointerCancel={() => setSteer(0)}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-black/30 text-lg font-bold text-white shadow-lg active:bg-amber-500/85 active:text-slate-950 sm:h-16 sm:w-16 sm:text-xl"
              aria-label="Steer Left"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setSteer(1);
              }}
              onPointerUp={() => setSteer(0)}
              onPointerLeave={() => setSteer(0)}
              onPointerCancel={() => setSteer(0)}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-black/30 text-lg font-bold text-white shadow-lg active:bg-amber-500/85 active:text-slate-950 sm:h-16 sm:w-16 sm:text-xl"
              aria-label="Steer Right"
            >
              ▶
            </button>
          </div>

          {/* Center-Bottom: Compact Transparent Speedometer & Vehicle Actions */}
          <div className="pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-white/20 bg-black/45 px-3 py-1.5 shadow-xl sm:bottom-6 sm:gap-2 sm:px-3.5 sm:py-2">
            <div className="border-r border-white/15 pr-2">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-tabular text-xl font-bold leading-none text-amber-400 sm:text-2xl">
                  {hud.speedKmh}
                </span>
                {hud.vehicleHealth < 98 && (
                  <span className="font-mono-tabular text-[10px] font-bold text-emerald-300">
                    {hud.vehicleHealth}%
                  </span>
                )}
              </div>
              <div className="max-w-[96px] truncate text-[10px] font-medium text-slate-300">
                KM/H · {hud.vehicleName}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleCameraView}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors sm:h-10 sm:w-10 ${
                hud.cameraViewMode === 'first_person'
                  ? 'border-sky-400 bg-sky-500/25 text-sky-300'
                  : 'border-white/20 bg-white/5 text-slate-200'
              }`}
              title="Toggle 1st / 3rd Person View (V)"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleHeadlights()}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors sm:h-10 sm:w-10 ${
                hud.headlightsOn
                  ? 'border-amber-400 bg-amber-500/25 text-amber-300'
                  : 'border-white/20 bg-white/5 text-slate-200'
              }`}
              title="Toggle Headlights (L)"
            >
              <Lightbulb className="h-4 w-4" />
            </button>
            {hud.isEmergencyVehicle && (
              <button
                type="button"
                onClick={() => engineRef.current?.toggleSirens()}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors sm:h-10 sm:w-10 ${
                  hud.sirensOn
                    ? 'border-red-400 bg-red-500/35 text-red-200'
                    : 'border-white/20 bg-white/5 text-slate-200'
                }`}
                title="Toggle Sirens (G)"
              >
                <Siren className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.playHorn()}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-slate-200 active:bg-amber-500 active:text-slate-950 sm:h-10 sm:w-10"
              title="Horn (H)"
            >
              <Volume2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleEnterExitVehicle()}
              className="flex h-9 items-center rounded-xl border border-red-400/45 bg-red-500/25 px-2.5 text-xs font-semibold text-red-100 active:scale-95 sm:h-10 sm:px-3"
              title="Exit Vehicle (F)"
            >
              Exit
            </button>
          </div>

          {/* Right: Transparent Brake/Reverse & Gas Pedals */}
          <div className="pointer-events-auto absolute bottom-4 right-4 flex items-end gap-2.5 sm:bottom-6 sm:right-6 sm:gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setBrake(1);
              }}
              onPointerUp={() => setBrake(0)}
              onPointerLeave={() => setBrake(0)}
              onPointerCancel={() => setBrake(0)}
              className="flex h-14 w-13 flex-col items-center justify-center rounded-2xl border border-red-400/50 bg-black/40 text-[11px] font-semibold text-red-200 shadow-lg active:bg-red-600/80 active:text-white sm:h-16 sm:w-14 sm:text-xs"
            >
              <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5" />
              Brake
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setThrottle(1);
              }}
              onPointerUp={() => setThrottle(0)}
              onPointerLeave={() => setThrottle(0)}
              onPointerCancel={() => setThrottle(0)}
              className="flex h-17 w-14 flex-col items-center justify-center rounded-2xl border border-amber-400/70 bg-amber-500/75 text-[11px] font-bold text-slate-950 shadow-lg active:bg-amber-400 sm:h-20 sm:w-16 sm:text-xs"
            >
              <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6" />
              Drive
            </button>
          </div>
        </>
      )}
    </div>
  );
};
