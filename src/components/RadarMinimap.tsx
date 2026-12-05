import React from 'react';
import { GameHudState } from '../game/types';
import { RIVERS, ROAD_SEGMENTS } from '../game/worldData';

interface RadarMinimapProps {
  hud: GameHudState;
  onOpenMap: () => void;
}

export const RadarMinimap: React.FC<RadarMinimapProps> = ({ hud, onOpenMap }) => {
  const range = 160; // meters radius shown on radar
  const size = 128;
  const half = size / 2;
  const scale = half / range;
  const yaw = (hud.headingDeg * Math.PI) / 180;

  // Rotate world offset into camera-relative radar space (Up = forward direction)
  const toRadar = (wx: number, wz: number) => {
    const dx = wx - hud.x;
    const dz = wz - hud.z;
    // Camera forward is (sin(yaw), cos(yaw)), right is (-cos(yaw), sin(yaw))
    const fwd = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const right = dx * -Math.cos(yaw) + dz * Math.sin(yaw);
    return {
      rx: half + right * scale,
      ry: half - fwd * scale,
    };
  };

  const target = hud.activeMission
    ? { x: hud.activeMission.targetX, z: hud.activeMission.targetZ }
    : hud.waypoint
      ? { x: hud.waypoint.x, z: hud.waypoint.z }
      : null;

  let targetMarker: { rx: number; ry: number; clamped: boolean } | null = null;
  if (target) {
    const p = toRadar(target.x, target.z);
    const dx = p.rx - half;
    const dy = p.ry - half;
    const dist = Math.hypot(dx, dy);
    if (dist > half - 8) {
      const k = (half - 8) / dist;
      targetMarker = { rx: half + dx * k, ry: half + dy * k, clamped: true };
    } else {
      targetMarker = { rx: p.rx, ry: p.ry, clamped: false };
    }
  }

  return (
    <button
      type="button"
      onClick={onOpenMap}
      title="Open World Map"
      className="group relative flex flex-col items-start text-left focus:outline-none"
    >
      <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-amber-400/35 bg-[#0D131F]/80 shadow-lg sm:h-32 sm:w-32">
        <svg className="h-full w-full" viewBox={`0 0 ${size} ${size}`}>
          <rect width={size} height={size} fill="#111827" />
          {/* Rivers */}
          {RIVERS.map((r) => {
            const p1 = toRadar(hud.x - 400, r.zCenter);
            const p2 = toRadar(hud.x + 400, r.zCenter);
            return (
              <line
                key={r.id}
                x1={p1.rx}
                y1={p1.ry}
                x2={p2.rx}
                y2={p2.ry}
                stroke="#0369A1"
                strokeWidth={Math.max(4, r.halfWidth * 2 * scale)}
                opacity={0.6}
              />
            );
          })}
          {/* Roads */}
          {ROAD_SEGMENTS.map((road) => {
            const p1 = toRadar(road.x1, road.z1);
            const p2 = toRadar(road.x2, road.z2);
            return (
              <line
                key={road.id}
                x1={p1.rx}
                y1={p1.ry}
                x2={p2.rx}
                y2={p2.ry}
                stroke={road.kind === 'highway' ? '#64748B' : '#475569'}
                strokeWidth={Math.max(2, road.width * scale)}
                strokeLinecap="round"
              />
            );
          })}
          {/* Nearby traffic, pedestrians, emergency AI & companions */}
          {hud.nearbyTrafficDots.map((dot, idx) => {
            const p = toRadar(hud.x + dot.dx, hud.z + dot.dz);
            const fill =
              dot.kind === 'police'
                ? '#EF4444'
                : dot.kind === 'ambulance'
                  ? '#10B981'
                  : dot.kind === 'fire'
                    ? '#F97316'
                    : dot.kind === 'companion'
                      ? '#C084FC'
                      : dot.kind === 'car'
                        ? '#38BDF8'
                        : '#CBD5E1';
            const r =
              dot.kind === 'police' || dot.kind === 'fire' || dot.kind === 'companion'
                ? 3.1
                : dot.kind === 'car' || dot.kind === 'ambulance'
                  ? 2.4
                  : 1.5;
            return (
              <circle
                key={idx}
                cx={p.rx}
                cy={p.ry}
                r={r}
                fill={fill}
              />
            );
          })}
          {/* Target Marker */}
          {targetMarker && (
            <circle
              cx={targetMarker.rx}
              cy={targetMarker.ry}
              r={4.5}
              fill="#F59E0B"
              stroke="#FEF3C7"
              strokeWidth={1.5}
            />
          )}
          {/* Player Arrow */}
          <polygon
            points={`${half},${half - 6} ${half - 4.5},${half + 5} ${half},${half + 2.5} ${half + 4.5},${half + 5}`}
            fill="#FBBF24"
          />
        </svg>
        <div className="pointer-events-none absolute bottom-1 right-1.5 text-[10px] font-medium text-amber-300/90">
          {hud.currentInterior ? 'Interior' : 'Map'}
        </div>
      </div>
      <div className="mt-1 rounded-lg border border-white/10 bg-black/50 px-2 py-0.5 sm:mt-1.5 sm:px-2.5 sm:py-1">
        <div className="font-display text-[11px] font-semibold leading-tight text-amber-400 sm:text-xs">
          {hud.currentCityName}
        </div>
        <div className="max-w-[140px] truncate text-[10px] leading-tight text-slate-300 sm:max-w-[165px] sm:text-[11px]">
          {hud.currentDistrict}
        </div>
      </div>
    </button>
  );
};
