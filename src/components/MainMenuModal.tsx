import React from 'react';
import {
  Building2,
  Compass,
  Maximize2,
  Play,
  RotateCcw,
  Settings,
  Shirt,
  Sliders,
  Smartphone,
  Target,
  Terminal,
  User,
  Wrench,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type MenuScreen =
  | 'none'
  | 'main'
  | 'pause'
  | 'character'
  | 'map'
  | 'missions'
  | 'garage'
  | 'clothing'
  | 'settings'
  | 'sensitivity'
  | 'phone'
  | 'cheats'
  | 'properties';

interface MainMenuModalProps {
  hasStartedOnce: boolean;
  cash: number;
  respect: number;
  activeCity: string;
  onPlay: () => void;
  onNewGame?: () => void;
  onNavigate: (screen: MenuScreen) => void;
  onEnterFullscreen?: () => void;
}

export const MainMenuModal: React.FC<MainMenuModalProps> = ({
  hasStartedOnce,
  cash,
  respect,
  activeCity,
  onPlay,
  onNewGame,
  onNavigate,
  onEnterFullscreen,
}) => {
  const navItems: Array<{
    id: MenuScreen;
    label: string;
    detail: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'character',
      label: 'Character Studio',
      detail: 'Face, hair & style',
      icon: <User className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'garage',
      label: 'Showroom & Garage',
      detail: '156 vehicles & tuning',
      icon: <Wrench className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'clothing',
      label: 'Clothing Shop',
      detail: 'Kurtas, jackets & more',
      icon: <Shirt className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'properties',
      label: 'Homes & Businesses',
      detail: 'Real estate & income',
      icon: <Building2 className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'map',
      label: 'World Map',
      detail: 'All 5 cities unlocked',
      icon: <Compass className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'missions',
      label: 'Missions',
      detail: '12 city contracts',
      icon: <Target className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'phone',
      label: 'Smartphone',
      detail: '54 friends & 12 apps',
      icon: <Smartphone className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'cheats',
      label: 'Cheat Terminal',
      detail: 'Codes 0001–0500',
      icon: <Terminal className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'sensitivity',
      label: 'Sensitivity',
      detail: 'Camera, turn & steering',
      icon: <Sliders className="h-4 w-4 text-amber-400" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      detail: 'Graphics, audio & weather',
      icon: <Settings className="h-4 w-4 text-amber-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-start bg-gradient-to-r from-[#0B0E14]/95 via-[#0B0E14]/82 to-transparent p-3 sm:p-8">
      <div className="flex max-h-[94dvh] w-full max-w-xl flex-col gap-3 overflow-y-auto rounded-2xl border border-white/12 bg-[#0E131D]/95 p-4 shadow-2xl sm:gap-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium tracking-wider text-amber-400 sm:text-xs">
              Ayodhya · Lucknow · Sultanpur · Amethi · Ambedkar Nagar
            </div>
            <h1 className="font-display mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
              AYODHYA GTA EDITION LIFE SIMULATOR
            </h1>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-300 sm:text-sm">
              <span className="font-semibold text-amber-300">OPEN WORLD LIFE SIM</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-emerald-400">₹{cash.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{respect} Rep</span>
            </div>
          </div>
          {onEnterFullscreen && (
            <button
              type="button"
              onClick={onEnterFullscreen}
              title="Full-Screen Landscape"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#151B28] text-slate-200 hover:border-amber-400/50"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPlay}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-5 py-2.5 font-display text-base font-bold text-slate-950 shadow-lg transition-colors hover:bg-amber-400 active:scale-[0.99] sm:min-h-[50px]"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>{hasStartedOnce ? `Continue (${activeCity})` : 'Play Open World'}</span>
          </button>
          {onNewGame && (
            <button
              type="button"
              onClick={onNewGame}
              title="Reset Save & Start Fresh"
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#151B28] px-3.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
            >
              <RotateCcw className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">New Game</span>
            </button>
          )}
        </div>

        <PWAInstallButton />

        <div className="grid grid-cols-2 gap-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#151B28] px-3 py-2 text-left transition-colors hover:border-amber-400/50 hover:bg-[#1B2233] active:scale-[0.98]"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B0E14] sm:h-9 sm:w-9">
                {item.icon}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-100 sm:text-sm">
                  {item.label}
                </div>
                <div className="hidden truncate text-[11px] text-slate-400 sm:block">
                  {item.detail}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="border-t border-white/10 pt-2 text-[11px] leading-relaxed text-slate-400">
          Swipe anywhere to rotate the 360° camera. Enter glowing doorways of Hospitals, Police Stations, Showrooms & Homes. Keys: WASD / Shift / Space / E Door / F Vehicle / V 1P-3P Cam / P Phone.
        </div>
      </div>
    </div>
  );
};
