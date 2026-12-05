import React, { useState } from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import { LandmarkPOI } from '../game/types';
import {
  CITIES,
  FLYOVERS_AND_BRIDGES,
  LANDMARKS,
  RIVERS,
  ROAD_SEGMENTS,
} from '../game/worldData';

interface WorldMapModalProps {
  playerX: number;
  playerZ: number;
  activeWaypoint: { x: number; z: number; label: string } | null;
  onFastTravel: (x: number, z: number, label: string) => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  playerX,
  playerZ,
  activeWaypoint,
  onFastTravel,
  onSetWaypoint,
  onClose,
}) => {
  const [selectedPoi, setSelectedPoi] = useState<LandmarkPOI | null>(
    LANDMARKS[0]
  );

  // Map world bounds [-2200, 2200] -> SVG [0, 800]
  const mapSpan = 4200;
  const svgSize = 760;
  const toSvg = (wx: number, wz: number) => ({
    sx: ((wx + mapSpan / 2) / mapSpan) * svgSize,
    sy: ((wz + mapSpan / 2) / mapSpan) * svgSize,
  });

  const playerPt = toSvg(playerX, playerZ);
  const waypointPt = activeWaypoint
    ? toSvg(activeWaypoint.x, activeWaypoint.z)
    : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A10]/90 p-3 sm:p-6">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0F141E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Five-City Open World Map
            </h2>
            <p className="text-xs text-slate-400">
              All 5 cities unlocked · Tap any city or landmark to set GPS or fast travel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#182030] text-slate-200 hover:bg-[#222D42]"
            aria-label="Close Map"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 lg:flex-row">
          {/* Interactive SVG Map */}
          <div className="relative flex-1 overflow-hidden rounded-xl border border-white/10 bg-[#0A1019]">
            <svg
              viewBox={`0 0 ${svgSize} ${svgSize}`}
              className="h-full max-h-[64vh] w-full object-contain"
            >
              <rect width={svgSize} height={svgSize} fill="#121B28" />

              {/* Rivers */}
              {RIVERS.map((r) => {
                const p1 = toSvg(-2200, r.zCenter);
                const p2 = toSvg(2200, r.zCenter);
                return (
                  <g key={r.id}>
                    <line
                      x1={p1.sx}
                      y1={p1.sy}
                      x2={p2.sx}
                      y2={p2.sy}
                      stroke="#0369A1"
                      strokeWidth={22}
                      opacity={0.7}
                    />
                    <text
                      x={p1.sx + 40}
                      y={p1.sy + 4}
                      fill="#7DD3FC"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {r.name}
                    </text>
                  </g>
                );
              })}

              {/* City Regions */}
              {CITIES.map((city) => {
                const c = toSvg(city.centerX, city.centerZ);
                const rPx = (city.radius / mapSpan) * svgSize;
                return (
                  <g
                    key={city.id}
                    className="cursor-pointer"
                    onClick={() =>
                      onFastTravel(city.centerX, city.centerZ + 35, city.name)
                    }
                  >
                    <circle
                      cx={c.sx}
                      cy={c.sy}
                      r={rPx}
                      fill={city.accentColor}
                      fillOpacity={0.12}
                      stroke={city.accentColor}
                      strokeOpacity={0.55}
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                    />
                    <text
                      x={c.sx}
                      y={c.sy - rPx - 6}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="14"
                      fontWeight="700"
                    >
                      {city.name}
                    </text>
                  </g>
                );
              })}

              {/* Roads */}
              {ROAD_SEGMENTS.map((road) => {
                const p1 = toSvg(road.x1, road.z1);
                const p2 = toSvg(road.x2, road.z2);
                return (
                  <line
                    key={road.id}
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke={
                      road.kind === 'highway'
                        ? '#94A3B8'
                        : road.kind === 'city'
                          ? '#64748B'
                          : '#927557'
                    }
                    strokeWidth={
                      road.kind === 'highway' ? 4.5 : road.kind === 'city' ? 2.5 : 1.8
                    }
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Bridges & Flyovers */}
              {FLYOVERS_AND_BRIDGES.map((b) => {
                const p1 = toSvg(b.x1, b.z1);
                const p2 = toSvg(b.x2, b.z2);
                return (
                  <line
                    key={b.id}
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke="#F59E0B"
                    strokeWidth={5.5}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Landmarks */}
              {LANDMARKS.map((poi) => {
                const p = toSvg(poi.x, poi.z);
                const isSel = selectedPoi?.id === poi.id;
                const dotFill =
                  poi.category === 'temple'
                    ? '#F59E0B'
                    : poi.category === 'hospital'
                      ? '#10B981'
                      : poi.category === 'police'
                        ? '#3B82F6'
                        : poi.category === 'fire'
                          ? '#EF4444'
                          : poi.category === 'showroom' || poi.category === 'garage'
                            ? '#34D399'
                            : poi.category === 'clothing'
                              ? '#EC4899'
                              : poi.category === 'property'
                                ? '#A855F7'
                                : '#E2E8F0';
                return (
                  <g
                    key={poi.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedPoi(poi)}
                  >
                    <circle
                      cx={p.sx}
                      cy={p.sy}
                      r={isSel ? 8.5 : 5.5}
                      fill={dotFill}
                      stroke="#0B0E14"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}

              {/* Waypoint Marker */}
              {waypointPt && (
                <circle
                  cx={waypointPt.sx}
                  cy={waypointPt.sy}
                  r={8}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                />
              )}

              {/* Player Marker */}
              <g>
                <circle
                  cx={playerPt.sx}
                  cy={playerPt.sy}
                  r={7}
                  fill="#FBBF24"
                  stroke="#0B0E14"
                  strokeWidth={2}
                />
                <text
                  x={playerPt.sx}
                  y={playerPt.sy + 17}
                  textAnchor="middle"
                  fill="#FBBF24"
                  fontSize="11"
                  fontWeight="700"
                >
                  YOU
                </text>
              </g>
            </svg>
          </div>

          {/* Right Sidebar: Cities Quick Travel & Selected Landmark */}
          <div className="flex w-full flex-col justify-between gap-4 lg:w-80">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-400">
                Fast Travel to Any City
              </div>
              <div className="grid grid-cols-1 gap-2">
                {CITIES.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() =>
                      onFastTravel(city.centerX, city.centerZ + 35, city.name)
                    }
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#161D2B] px-3.5 py-2.5 text-left transition-colors hover:border-amber-400/60"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {city.name}
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {city.tagline}
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 text-xs font-semibold text-amber-400">
                      Travel
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {selectedPoi && (
              <div className="rounded-xl border border-amber-400/25 bg-[#151C29] p-4">
                <div className="text-xs font-medium text-amber-400">
                  {selectedPoi.category.toUpperCase()} ·{' '}
                  {CITIES.find((c) => c.id === selectedPoi.city)?.name}
                </div>
                <div className="font-display mt-1 text-base font-bold text-white">
                  {selectedPoi.name}
                </div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {selectedPoi.description}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSetWaypoint(selectedPoi.x, selectedPoi.z, selectedPoi.name)
                    }
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1F293D] py-2 text-xs font-semibold text-white hover:bg-[#27344E]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-amber-400" />
                    GPS Waypoint
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onFastTravel(
                        selectedPoi.x,
                        selectedPoi.z + 18,
                        selectedPoi.name
                      )
                    }
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Fast Travel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
