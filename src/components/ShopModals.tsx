import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Cloud,
  CloudFog,
  CloudRain,
  Compass,
  Eye,
  Home,
  Maximize2,
  Play,
  RotateCcw,
  Search,
  Settings,
  Shirt,
  Sliders,
  Smartphone,
  Sun,
  Target,
  Terminal,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  BeardStyle,
  CameraViewMode,
  ClothingCategory,
  GameSettings,
  GraphicsQuality,
  HairstyleId,
  PlayerAppearance,
  SensitivityPreset,
  SensitivitySettings,
  VehicleCategory,
  VehicleCustomization,
  WeatherType,
} from '../game/types';
import {
  VEHICLE_CATALOG,
  VEHICLE_CATEGORIES,
  getVehicleModelById,
} from '../game/vehicleCatalog';
import {
  CHARACTER_PRESETS,
  CITIES,
  CLOTHING_CATALOG,
  MISSIONS,
  VEHICLE_PAINTS,
} from '../game/worldData';
import { CharacterPreview3D } from './CharacterPreview3D';
import { MenuScreen } from './MainMenuModal';
import { PWAInstallButton } from './PWAInstallButton';

export const DEFAULT_SENSITIVITY: SensitivitySettings = {
  preset: 'medium',
  overall: 50,
  horizontal: 55,
  vertical: 45,
  characterTurn: 65,
  vehicleSteer: 55,
  cameraFollowSmoothness: 60,
};

export const SENSITIVITY_PRESETS: Record<
  Exclude<SensitivityPreset, 'custom'>,
  SensitivitySettings
> = {
  low: {
    preset: 'low',
    overall: 28,
    horizontal: 32,
    vertical: 26,
    characterTurn: 40,
    vehicleSteer: 35,
    cameraFollowSmoothness: 75,
  },
  medium: { ...DEFAULT_SENSITIVITY },
  high: {
    preset: 'high',
    overall: 82,
    horizontal: 86,
    vertical: 72,
    characterTurn: 90,
    vehicleSteer: 82,
    cameraFollowSmoothness: 38,
  },
};

function ModalFrame({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A10]/90 p-2 sm:p-5">
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0F141E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 sm:px-5 sm:py-3.5">
          <div className="min-w-0 pr-3">
            <h2 className="font-display truncate text-lg font-bold text-white sm:text-xl">
              {title}
            </h2>
            <p className="truncate text-[11px] text-slate-400 sm:text-xs">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#182030] text-slate-200 hover:bg-[#222D42] sm:h-10 sm:w-10"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- 1. CHARACTER SELECTION & CUSTOMIZATION ---------------- */
export const CharacterSelectModal: React.FC<{
  appearance: PlayerAppearance;
  onChange: (next: PlayerAppearance) => void;
  onClose: () => void;
}> = ({ appearance, onChange, onClose }) => {
  const hairstyles: Array<{ id: HairstyleId; label: string }> = [
    { id: 'pompadour', label: 'Pompadour Sweep' },
    { id: 'fade', label: 'Sharp Taper Fade' },
    { id: 'sidepart', label: 'Classic Side Part' },
    { id: 'buzz', label: 'Textured Buzz' },
  ];

  const beards: Array<{ id: BeardStyle; label: string }> = [
    { id: 'clean', label: 'Clean Shaven' },
    { id: 'stubble', label: 'Sharp Stubble' },
    { id: 'beard', label: 'Full Beard' },
  ];

  const skinTones = ['#D8A27C', '#C88D67', '#B57B56', '#9A6340'];
  const hairColors = ['#1B1817', '#2B1E16', '#3B2C22', '#4B5563'];

  return (
    <ModalFrame
      title="Character Studio"
      subtitle="Select an original protagonist and customize facial hair, hairstyle, and skin tone"
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className="md:col-span-5">
          <CharacterPreview3D appearance={appearance} />
        </div>
        <div className="space-y-4 md:col-span-7">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">
              Protagonist Identity
            </div>
            <div className="grid grid-cols-1 gap-2">
              {CHARACTER_PRESETS.map((preset) => {
                const selected = appearance.characterId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...appearance,
                        characterId: preset.id,
                        skinTone: preset.skinTone,
                        hairstyle: preset.defaultHair,
                        hairColor: preset.hairColor,
                        beardStyle: preset.beardStyle,
                      })
                    }
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-amber-400 bg-amber-500/12'
                        : 'border-white/10 bg-[#161D2B] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-white">
                        {preset.name}
                      </span>
                      <span className="text-xs text-amber-400">
                        {preset.originCity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{preset.bio}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">
              Hairstyle
            </div>
            <div className="grid grid-cols-2 gap-2">
              {hairstyles.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onChange({ ...appearance, hairstyle: h.id })}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    appearance.hairstyle === h.id
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-white/10 bg-[#161D2B] text-slate-200'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">
              Facial Hair
            </div>
            <div className="grid grid-cols-3 gap-2">
              {beards.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChange({ ...appearance, beardStyle: b.id })}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    appearance.beardStyle === b.id
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-white/10 bg-[#161D2B] text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">
                Skin Tone
              </div>
              <div className="flex gap-2">
                {skinTones.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => onChange({ ...appearance, skinTone: tone })}
                    className={`h-8 w-8 rounded-full border-2 ${
                      appearance.skinTone === tone
                        ? 'border-amber-400 scale-110'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: tone }}
                  />
                ))}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">
                Hair Color
              </div>
              <div className="flex gap-2">
                {hairColors.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onChange({ ...appearance, hairColor: col })}
                    className={`h-8 w-8 rounded-full border-2 ${
                      appearance.hairColor === col
                        ? 'border-amber-400 scale-110'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
};

/* ---------------- 2. CLOTHING SHOP ---------------- */
export const ClothingShopModal: React.FC<{
  appearance: PlayerAppearance;
  ownedIds: string[];
  cash: number;
  onBuyAndEquip: (itemId: string, category: ClothingCategory, price: number) => void;
  onClose: () => void;
}> = ({ appearance, ownedIds, cash, onBuyAndEquip, onClose }) => {
  const [tab, setTab] = useState<ClothingCategory>('top');

  const tabs: Array<{ id: ClothingCategory; label: string }> = [
    { id: 'top', label: 'Shirts & Jackets' },
    { id: 'bottom', label: 'Jeans & Trousers' },
    { id: 'shoes', label: 'Shoes' },
    { id: 'sunglasses', label: 'Sunglasses' },
    { id: 'watch', label: 'Watches' },
    { id: 'hat', label: 'Hats' },
  ];

  const equippedMap: Record<ClothingCategory, string> = {
    top: appearance.topId,
    bottom: appearance.bottomId,
    shoes: appearance.shoesId,
    sunglasses: appearance.sunglassesId,
    watch: appearance.watchId,
    hat: appearance.hatId,
  };

  const items = CLOTHING_CATALOG.filter((i) => i.category === tab);

  return (
    <ModalFrame
      title="Avadh Threads · Clothing Shop"
      subtitle={`Available Balance: ₹${cash.toLocaleString()} · Purchase and equip outfits live`}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className="md:col-span-5">
          <CharacterPreview3D appearance={appearance} />
        </div>
        <div className="flex flex-col gap-3 md:col-span-7">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#0A0E16] p-1.5 border border-white/10">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {items.map((item) => {
              const owned = ownedIds.includes(item.id) || item.price === 0;
              const equipped = equippedMap[item.category] === item.id;
              const canAfford = cash >= item.price;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                    equipped
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-white/10 bg-[#151C2A]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                        style={{ backgroundColor: item.primaryColor }}
                      />
                      <span className="text-xs text-slate-400">
                        {item.styleTag}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-white">
                      {item.name}
                    </div>
                  </div>
                  <div className="mt-3">
                    {equipped ? (
                      <div className="flex items-center justify-center gap-1 rounded-lg bg-amber-500/20 py-1.5 text-xs font-semibold text-amber-300">
                        <Check className="h-3.5 w-3.5" />
                        Equipped
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!owned && !canAfford}
                        onClick={() =>
                          onBuyAndEquip(
                            item.id,
                            item.category,
                            owned ? 0 : item.price
                          )
                        }
                        className={`w-full rounded-lg py-1.5 text-xs font-bold transition-colors ${
                          owned
                            ? 'bg-white/10 text-white hover:bg-white/20'
                            : canAfford
                              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {owned ? 'Equip' : `Buy · ₹${item.price.toLocaleString()}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
};

/* ---------------- 3. SHOWROOM & GARAGE (156 VEHICLES · 23 CATEGORIES) ---------------- */
export const GarageModal: React.FC<{
  customization: VehicleCustomization;
  cash: number;
  activeVehicleHealth?: number;
  onUpdate: (next: VehicleCustomization, cost?: number, label?: string) => void;
  onSummonAndDrive: (modelId: string) => void;
  onRepairVehicle?: () => void;
  onClose: () => void;
}> = ({
  customization,
  cash,
  activeVehicleHealth = 100,
  onUpdate,
  onSummonAndDrive,
  onRepairVehicle,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'all' | 'owned'>('all');
  const [selectedCat, setSelectedCat] = useState<'All' | VehicleCategory>('All');
  const [search, setSearch] = useState('');

  const activeModel = useMemo(
    () => getVehicleModelById(customization.selectedModelId),
    [customization.selectedModelId]
  );
  const owned =
    customization.ownedModelIds.includes(activeModel.id) || activeModel.price === 0;
  const engineLvl = customization.engineLevel[activeModel.id] || 1;
  const upgradeCost = engineLvl === 1 ? 1500 : engineLvl === 2 ? 2800 : 0;

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VEHICLE_CATALOG.filter((m) => {
      if (viewMode === 'owned' && !customization.ownedModelIds.includes(m.id)) {
        return false;
      }
      if (selectedCat !== 'All' && m.category !== selectedCat) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [customization.ownedModelIds, search, selectedCat, viewMode]);

  return (
    <ModalFrame
      title="Avadh Motors Mega Showroom & Garage"
      subtitle={`156 Vehicles across 23 categories · Owned: ${customization.ownedModelIds.length}/156 · Balance: ₹${cash.toLocaleString()}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-[#0A0E16] p-1">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                viewMode === 'all'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300'
              }`}
            >
              Showroom (156)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('owned')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                viewMode === 'owned'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300'
              }`}
            >
              My Garage ({customization.ownedModelIds.length})
            </button>
          </div>

          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#151C2A] px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search model or category (e.g. Garuda, Police, Superbike)..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
            />
          </div>

          {onRepairVehicle && (
            <button
              type="button"
              onClick={onRepairVehicle}
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              Repair Ride ({activeVehicleHealth}%)
            </button>
          )}
        </div>

        {/* 23 Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('All')}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              selectedCat === 'All'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#151C2A] text-slate-300'
            }`}
          >
            All Categories
          </button>
          {VEHICLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                selectedCat === cat
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#151C2A] text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left: Scrollable Vehicle List */}
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1 md:col-span-5">
            {filteredModels.map((m) => {
              const selected = activeModel.id === m.id;
              const isOwned = customization.ownedModelIds.includes(m.id) || m.price === 0;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onUpdate({ ...customization, selectedModelId: m.id })
                  }
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-[#151C2A] hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-display text-sm font-bold text-white">
                      {m.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">
                      {m.category} · {Math.round(m.maxSpeed * 3.6)} km/h
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono-tabular text-[11px] font-bold text-emerald-400">
                      {isOwned ? 'OWNED' : `₹${m.price.toLocaleString()}`}
                    </span>
                    <span
                      className="h-4 w-4 rounded-full border border-white/30"
                      style={{
                        backgroundColor:
                          customization.paintColors[m.id] || m.defaultColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Specs + Customization + Buy/Drive */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#141A26] p-4 md:col-span-7">
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-400">
                    {activeModel.category}
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                    {owned ? 'IN GARAGE' : `₹${activeModel.price.toLocaleString()}`}
                  </span>
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {activeModel.name}
                </div>
                <p className="mt-0.5 text-xs text-slate-300">
                  {activeModel.description}
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2 rounded-xl border border-white/10 bg-[#0D121B] p-2.5 text-center font-mono-tabular text-[11px]">
                  <div>
                    <div className="text-slate-400">TOP</div>
                    <div className="font-bold text-amber-400">
                      {Math.round(activeModel.maxSpeed * 3.6)} km/h
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">ACCEL</div>
                    <div className="font-bold text-white">{activeModel.acceleration}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">GRIP</div>
                    <div className="font-bold text-white">
                      {Math.round(activeModel.tireGrip * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">STAGE</div>
                    <div className="font-bold text-emerald-400">{engineLvl}/3</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-400">
                  Metallic Paint Finish
                </div>
                <div className="flex flex-wrap gap-2">
                  {VEHICLE_PAINTS.map((p) => {
                    const active =
                      (customization.paintColors[activeModel.id] ||
                        activeModel.defaultColor) === p.hex;
                    return (
                      <button
                        key={p.hex}
                        type="button"
                        title={p.name}
                        onClick={() =>
                          onUpdate({
                            ...customization,
                            paintColors: {
                              ...customization.paintColors,
                              [activeModel.id]: p.hex,
                            },
                          })
                        }
                        className={`h-8 w-8 rounded-full border-2 transition-transform ${
                          active ? 'border-amber-400 scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: p.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-400">
                    Wheel Rims
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'chrome', label: 'Chrome' },
                        { id: 'matte_black', label: 'Matte' },
                        { id: 'gold', label: 'Gold' },
                      ] as const
                    ).map((rim) => (
                      <button
                        key={rim.id}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...customization,
                            rimStyle: {
                              ...customization.rimStyle,
                              [activeModel.id]: rim.id,
                            },
                          })
                        }
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                          (customization.rimStyle[activeModel.id] ||
                            activeModel.rimStyle) === rim.id
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-white/10 bg-[#1B2333] text-slate-200'
                        }`}
                      >
                        {rim.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-400">
                    Headlight Beam
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'warm', label: 'Warm' },
                        { id: 'xenon', label: 'Xenon' },
                        { id: 'amber', label: 'Amber' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...customization,
                            headlightTint: {
                              ...customization.headlightTint,
                              [activeModel.id]: t.id,
                            },
                          })
                        }
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                          (customization.headlightTint[activeModel.id] || 'warm') ===
                          t.id
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-white/10 bg-[#1B2333] text-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {owned && (
                <div>
                  {engineLvl < 3 ? (
                    <button
                      type="button"
                      disabled={cash < upgradeCost}
                      onClick={() =>
                        onUpdate(
                          {
                            ...customization,
                            engineLevel: {
                              ...customization.engineLevel,
                              [activeModel.id]: engineLvl + 1,
                            },
                          },
                          upgradeCost,
                          `Stage ${engineLvl + 1} Tune (${activeModel.name})`
                        )
                      }
                      className={`w-full rounded-xl border py-2 text-xs font-bold ${
                        cash >= upgradeCost
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                          : 'cursor-not-allowed border-white/10 bg-slate-800 text-slate-500'
                      }`}
                    >
                      Upgrade Engine to Stage {engineLvl + 1} (+14% Power) · ₹
                      {upgradeCost.toLocaleString()}
                    </button>
                  ) : (
                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 py-2 text-center text-xs font-semibold text-amber-300">
                      Max Stage 3 Twin-Turbo Tuned
                    </div>
                  )}
                </div>
              )}
            </div>

            {owned ? (
              <button
                type="button"
                onClick={() => onSummonAndDrive(activeModel.id)}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" />
                Deliver & Drive {activeModel.name}
              </button>
            ) : (
              <button
                type="button"
                disabled={cash < activeModel.price}
                onClick={() =>
                  onUpdate(
                    {
                      ...customization,
                      ownedModelIds: [...customization.ownedModelIds, activeModel.id],
                    },
                    activeModel.price,
                    `Purchased ${activeModel.name}`
                  )
                }
                className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-bold ${
                  cash >= activeModel.price
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'cursor-not-allowed bg-slate-800 text-slate-500'
                }`}
              >
                Buy {activeModel.name} · ₹{activeModel.price.toLocaleString()}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
};

/* ---------------- 4. MISSIONS BOARD ---------------- */
export const MissionsModal: React.FC<{
  activeMissionId: string | null;
  completedIds: string[];
  onStartMission: (id: string) => void;
  onCancelMission: () => void;
  onClose: () => void;
}> = ({
  activeMissionId,
  completedIds,
  onStartMission,
  onCancelMission,
  onClose,
}) => {
  return (
    <ModalFrame
      title="Open-World Missions"
      subtitle="Original story, racing, delivery, treasure hunting, and exploration contracts across all 5 cities"
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {MISSIONS.map((m) => {
          const isRunning = activeMissionId === m.id;
          const isDone = completedIds.includes(m.id);
          const cityName = CITIES.find((c) => c.id === m.city)?.name ?? m.city;

          return (
            <div
              key={m.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                isRunning
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-white/10 bg-[#151C2A]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-amber-400">
                  <span>
                    {cityName} · {m.category.replace('_', ' ')}
                  </span>
                  <span className="font-mono-tabular text-emerald-400">
                    +₹{m.rewardCash.toLocaleString()}
                  </span>
                </div>
                <div className="font-display mt-1 text-base font-bold text-white">
                  {m.title}
                </div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {m.description}
                </p>
                <div className="mt-2 text-[11px] text-slate-400">
                  {m.steps.length} Objectives
                  {m.timeLimitSec ? ` · ${m.timeLimitSec}s Time Limit` : ''}
                  {isDone ? ' · Completed' : ''}
                </div>
              </div>

              <div className="mt-3">
                {isRunning ? (
                  <button
                    type="button"
                    onClick={onCancelMission}
                    className="w-full rounded-lg border border-red-400/40 bg-red-500/20 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/30"
                  >
                    Abandon Mission
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartMission(m.id)}
                    className="w-full rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    {isDone ? 'Replay Mission' : 'Start Mission'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
};

/* ---------------- 5. SENSITIVITY SETTINGS (1-100) ---------------- */
export const SensitivityModal: React.FC<{
  sensitivity: SensitivitySettings;
  onChange: (next: SensitivitySettings) => void;
  onClose: () => void;
}> = ({ sensitivity, onChange, onClose }) => {
  const presets: Array<{
    id: Exclude<SensitivityPreset, 'custom'>;
    label: string;
    desc: string;
  }> = [
    { id: 'low', label: 'Low', desc: 'Steady & precise aiming/driving' },
    { id: 'medium', label: 'Medium', desc: 'Balanced 360° touch response' },
    { id: 'high', label: 'High', desc: 'Fast flick turns & agility' },
  ];

  const sliders: Array<{
    key: Exclude<keyof SensitivitySettings, 'preset'>;
    label: string;
    hint: string;
  }> = [
    {
      key: 'overall',
      label: 'Camera Sensitivity',
      hint: 'Master multiplier for all 360° camera swipes',
    },
    {
      key: 'horizontal',
      label: 'Horizontal Camera Sensitivity',
      hint: 'Left / right 360° swipe speed',
    },
    {
      key: 'vertical',
      label: 'Vertical Camera Sensitivity',
      hint: 'Up / down camera pitch speed',
    },
    {
      key: 'characterTurn',
      label: 'Character Turning Sensitivity',
      hint: 'How fast your character rotates toward the camera',
    },
    {
      key: 'vehicleSteer',
      label: 'Vehicle Steering Sensitivity',
      hint: 'Steering responsiveness for cars, bikes & trucks',
    },
    {
      key: 'cameraFollowSmoothness',
      label: 'Camera Follow Smoothness',
      hint: 'Lower = tight lock, Higher = cinematic glide',
    },
  ];

  const handleSliderChange = (
    key: Exclude<keyof SensitivitySettings, 'preset'>,
    value: number
  ) => {
    onChange({
      ...sensitivity,
      preset: 'custom',
      [key]: value,
    });
  };

  return (
    <ModalFrame
      title="Sensitivity Settings"
      subtitle="Fine-tune 360° camera rotation, character turning, steering & follow smoothness (1–100)"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-4 gap-2">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onChange({ ...SENSITIVITY_PRESETS[p.id] })}
                className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                  sensitivity.preset === p.id
                    ? 'border-amber-400 bg-amber-500/18 text-white'
                    : 'border-white/10 bg-[#151C2A] text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold sm:text-sm">{p.label}</div>
                <div className="hidden text-[11px] text-slate-400 sm:block">
                  {p.desc}
                </div>
              </button>
            ))}
            <div
              className={`rounded-xl border px-3 py-2 text-left ${
                sensitivity.preset === 'custom'
                  ? 'border-amber-400 bg-amber-500/18 text-white'
                  : 'border-white/10 bg-[#151C2A]/60 text-slate-400'
              }`}
            >
              <div className="text-xs font-bold sm:text-sm">Custom</div>
              <div className="hidden text-[11px] text-slate-400 sm:block">
                Manual slider profile
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SENSITIVITY })}
            className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#182030] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
            Reset to Default
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sliders.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-white/10 bg-[#151C2A] p-3.5"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white sm:text-sm">
                  {item.label}
                </span>
                <span className="font-mono-tabular rounded-md bg-[#0B0E14] px-2 py-0.5 text-xs font-bold text-amber-400">
                  {sensitivity[item.key]}
                </span>
              </div>
              <p className="mb-2 text-[11px] text-slate-400">{item.hint}</p>
              <input
                type="range"
                min={1}
                max={100}
                step={1}
                value={sensitivity[item.key]}
                onChange={(e) =>
                  handleSliderChange(item.key, parseInt(e.target.value, 10))
                }
                className="w-full accent-amber-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500 font-mono-tabular">
                <span>1</span>
                <span>50</span>
                <span>100</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalFrame>
  );
};

/* ---------------- 6. SETTINGS & 4GB RAM OPTIMIZATION ---------------- */
export const SettingsModal: React.FC<{
  settings: GameSettings;
  ultraSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenSensitivity: () => void;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}> = ({
  settings,
  ultraSupported,
  isFullscreen,
  onToggleFullscreen,
  onOpenSensitivity,
  onChange,
  onClose,
}) => {
  const qualities: Array<{
    id: GraphicsQuality;
    label: string;
    desc: string;
    disabled?: boolean;
  }> = [
    {
      id: 'low',
      label: 'Low (4GB RAM)',
      desc: 'Fastest FPS · 1x render scale, shadows off',
    },
    {
      id: 'medium',
      label: 'Medium',
      desc: 'Balanced textures, clouds & soft shadows',
    },
    {
      id: 'high',
      label: 'High',
      desc: 'Full resolution, 2048px shadows & long draw',
    },
    {
      id: 'ultra',
      label: 'Ultra',
      desc: ultraSupported
        ? 'Max fidelity, 2x DPR & extended horizon'
        : 'Requires >4GB RAM & high-end GPU',
      disabled: !ultraSupported,
    },
  ];

  return (
    <ModalFrame
      title="Game Settings"
      subtitle="Optimize graphics for Android 4GB RAM, sensitivity, display, time & weather"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 text-xs font-semibold text-slate-400">
            Graphics Quality Preset
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {qualities.map((q) => (
              <button
                key={q.id}
                type="button"
                disabled={q.disabled}
                onClick={() => onChange({ ...settings, graphics: q.id })}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  q.disabled
                    ? 'cursor-not-allowed border-white/5 bg-[#101520] opacity-55'
                    : settings.graphics === q.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-[#151C2A] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-white">{q.label}</span>
                  {q.disabled && (
                    <span className="text-[10px] font-semibold text-amber-300">
                      N/A
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">{q.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenSensitivity}
            className="flex items-center justify-between rounded-xl border border-amber-400/35 bg-[#151C2A] p-3.5 text-left hover:border-amber-400"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sliders className="h-4 w-4 text-amber-400" />
                Sensitivity Controls
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Preset: {settings.sensitivity.preset.toUpperCase()} · Overall{' '}
                {settings.sensitivity.overall}/100
              </div>
            </div>
            <span className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950">
              Adjust
            </span>
          </button>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#151C2A] p-3.5">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Maximize2 className="h-4 w-4 text-amber-400" />
                Full-Screen Landscape
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Expand 3D world to 100% of screen
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                isFullscreen
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {isFullscreen ? 'Active' : 'Enable'}
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#151C2A] p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">
                  Virtual Joystick
                </div>
                <div className="text-xs text-slate-400">
                  On-screen thumbstick for mobile movement
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...settings,
                    virtualJoystick: !settings.virtualJoystick,
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  settings.virtualJoystick
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.virtualJoystick ? 'Enabled' : 'Hidden'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#151C2A] p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">
                  Game Audio & Engine Synth
                </div>
                <div className="text-xs text-slate-400">
                  Procedural engine, horn, footsteps & rain
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  settings.soundEnabled
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                {settings.soundEnabled ? 'On' : 'Muted'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#151C2A] p-3.5 space-y-4">
          {/* Audio Mixer */}
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">
              Audio Volume Mixer
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  { key: 'master', label: 'Master' },
                  { key: 'music', label: 'Music' },
                  { key: 'effects', label: 'SFX & Cars' },
                  { key: 'environment', label: 'City & Rain' },
                ] as const
              ).map((ch) => (
                <div key={ch.key}>
                  <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                    <span>{ch.label}</span>
                    <span className="font-mono-tabular text-amber-400">
                      {settings.audioMix[ch.key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.audioMix[ch.key]}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        audioMix: {
                          ...settings.audioMix,
                          [ch.key]: parseInt(e.target.value, 10),
                        },
                      })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Camera Perspective */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Eye className="h-4 w-4 text-amber-400" />
              Camera View Mode
            </div>
            <div className="flex gap-2">
              {(
                [
                  { id: 'third_person', label: '3rd Person Follow' },
                  { id: 'first_person', label: '1st Person Cockpit / Eye' },
                ] as Array<{ id: CameraViewMode; label: string }>
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChange({ ...settings, cameraViewMode: v.id })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    settings.cameraViewMode === v.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time & 4-State Weather */}
          <div className="border-t border-white/10 pt-3">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Time of Day</span>
              <span className="font-mono-tabular text-amber-400">
                {Math.floor(settings.timeOfDay)
                  .toString()
                  .padStart(2, '0')}
                :
                {Math.floor((settings.timeOfDay % 1) * 60)
                  .toString()
                  .padStart(2, '0')}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23.9}
              step={0.2}
              value={settings.timeOfDay}
              onChange={(e) =>
                onChange({
                  ...settings,
                  timeOfDay: parseFloat(e.target.value),
                })
              }
              className="w-full accent-amber-500"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={settings.autoCycleTime}
                  onChange={(e) =>
                    onChange({ ...settings, autoCycleTime: e.target.checked })
                  }
                  className="accent-amber-500"
                />
                Automatic 24h Day & Night Cycle
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'clear', label: 'Clear', icon: <Sun className="h-3.5 w-3.5" /> },
                    { id: 'cloudy', label: 'Cloudy', icon: <Cloud className="h-3.5 w-3.5" /> },
                    { id: 'fog', label: 'Fog', icon: <CloudFog className="h-3.5 w-3.5" /> },
                    { id: 'rain', label: 'Rain', icon: <CloudRain className="h-3.5 w-3.5" /> },
                  ] as Array<{ id: WeatherType; label: string; icon: React.ReactNode }>
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onChange({ ...settings, weather: w.id })}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      settings.weather === w.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {w.icon}
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
};

/* ---------------- 7. PAUSE MENU ---------------- */
export const PauseMenuModal: React.FC<{
  cityName: string;
  cash: number;
  respect: number;
  isFullscreen: boolean;
  onResume: () => void;
  onToggleFullscreen: () => void;
  onNavigate: (screen: MenuScreen) => void;
}> = ({
  cityName,
  cash,
  respect,
  isFullscreen,
  onResume,
  onToggleFullscreen,
  onNavigate,
}) => {
  const actions: Array<{
    screen: MenuScreen;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      screen: 'phone',
      label: 'Smartphone (54 Friends)',
      icon: <Smartphone className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'cheats',
      label: 'Cheat Terminal (500)',
      icon: <Terminal className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'properties',
      label: 'Homes & Businesses',
      icon: <Building2 className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'garage',
      label: 'Showroom & Garage',
      icon: <Wrench className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'clothing',
      label: 'Clothing Shop',
      icon: <Shirt className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'map',
      label: 'World Map',
      icon: <Compass className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'missions',
      label: 'Missions',
      icon: <Target className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'sensitivity',
      label: 'Sensitivity Settings',
      icon: <Sliders className="h-4 w-4 text-amber-400" />,
    },
    {
      screen: 'settings',
      label: 'Graphics & Audio',
      icon: <Settings className="h-4 w-4 text-amber-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A10]/85 p-3">
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-2xl border border-white/15 bg-[#0F141E] p-4 shadow-2xl sm:p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Game Paused
            </h2>
            <div className="text-xs text-slate-400">
              {cityName} · ₹{cash.toLocaleString()} · {respect} Rep
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#182030] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
          >
            <Maximize2 className="h-3.5 w-3.5 text-amber-400" />
            {isFullscreen ? 'Exit Full' : 'Fullscreen'}
          </button>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <Play className="h-4 w-4 fill-current" />
          Resume Game
        </button>

        <div className="grid grid-cols-2 gap-2">
          {actions.map((item) => (
            <button
              key={item.screen}
              type="button"
              onClick={() => onNavigate(item.screen)}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#151C2A] px-3 py-2.5 text-left text-xs font-semibold text-slate-100 hover:border-amber-400/50"
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>

        <PWAInstallButton />

        <button
          type="button"
          onClick={() => onNavigate('main')}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#182030] text-xs font-semibold text-slate-300 hover:border-white/25 hover:text-white"
        >
          <Home className="h-4 w-4" />
          Return to Main Menu
        </button>
      </div>
    </div>
  );
};
