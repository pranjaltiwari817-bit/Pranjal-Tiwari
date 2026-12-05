import React, { useState } from 'react';
import { Building2, Check, Home, Landmark, Palette, TrendingUp, X } from 'lucide-react';
import { BankTransaction, PropertyDecoration } from '../game/types';
import { BUSINESSES, CITIES, PROPERTIES } from '../game/worldData';

interface PropertyBusinessModalProps {
  cash: number;
  ownedProperties: string[];
  propertyDecor: Record<string, PropertyDecoration>;
  ownedBusinesses: string[];
  transactions: BankTransaction[];
  initialTab?: 'properties' | 'businesses' | 'bank';
  onBuyProperty: (propertyId: string, price: number, label: string) => void;
  onEnterProperty: (propertyId: string) => void;
  onUpdatePropertyDecor: (propertyId: string, decor: PropertyDecoration) => void;
  onBuyBusiness: (businessId: string, price: number, label: string) => void;
  onCollectBusinessIncome: () => void;
  onClose: () => void;
}

const DEFAULT_DECOR: PropertyDecoration = {
  wallColor: '#EADBC8',
  furnitureStyle: 'royal_awadhi',
  lightPreset: 'warm',
};

const WALL_SWATCHES = [
  { name: 'Royal Ivory', hex: '#EADBC8' },
  { name: 'Warm Terracotta', hex: '#D9A07E' },
  { name: 'Sage Slate', hex: '#94A89A' },
  { name: 'Hazratganj Blue', hex: '#8EA8C3' },
  { name: 'Charcoal Penthouse', hex: '#334155' },
];

export const PropertyBusinessModal: React.FC<PropertyBusinessModalProps> = ({
  cash,
  ownedProperties,
  propertyDecor,
  ownedBusinesses,
  transactions,
  initialTab = 'properties',
  onBuyProperty,
  onEnterProperty,
  onUpdatePropertyDecor,
  onBuyBusiness,
  onCollectBusinessIncome,
  onClose,
}) => {
  const [tab, setTab] = useState<'properties' | 'businesses' | 'bank'>(initialTab);
  const [editingPropId, setEditingPropId] = useState<string | null>(
    ownedProperties[0] ?? PROPERTIES[0]?.id ?? null
  );

  const totalBusinessIncome = BUSINESSES.filter((b) =>
    ownedBusinesses.includes(b.id)
  ).reduce((acc, b) => acc + b.incomePerCycle, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A10]/85 p-3 sm:p-6">
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F141E] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white sm:text-2xl">
              Purvanchal Estates & Empire
            </h2>
            <p className="text-xs text-slate-400">
              Buy & customize houses across 5 cities, own income businesses & track Avadh Bank ledger · Balance:{' '}
              <span className="font-mono-tabular font-bold text-emerald-400">
                ₹{cash.toLocaleString()}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#182030] text-slate-200 hover:border-amber-400/50"
            aria-label="Close estates menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 bg-[#0B0F17] px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => setTab('properties')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === 'properties'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#151C2A] text-slate-300'
            }`}
          >
            <Home className="h-4 w-4" />
            Homes & Estates ({ownedProperties.length}/{PROPERTIES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('businesses')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === 'businesses'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#151C2A] text-slate-300'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Businesses ({ownedBusinesses.length}/{BUSINESSES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('bank')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === 'bank'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#151C2A] text-slate-300'
            }`}
          >
            <Landmark className="h-4 w-4" />
            Bank Ledger
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'properties' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                {PROPERTIES.map((prop) => {
                  const owned = ownedProperties.includes(prop.id);
                  const cityName = CITIES.find((c) => c.id === prop.city)?.name ?? prop.city;
                  const canAfford = cash >= prop.price;
                  const isEditing = editingPropId === prop.id;

                  return (
                    <div
                      key={prop.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        isEditing
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-white/10 bg-[#151C2A]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-amber-400">
                          <span>
                            {cityName} · {prop.kind.toUpperCase()}
                          </span>
                          <span className="text-slate-400">{prop.garageSlots} Garage Slots</span>
                        </div>
                        <div className="font-display mt-1 text-base font-bold text-white">
                          {prop.name}
                        </div>
                        <p className="mt-1 text-xs text-slate-300">{prop.description}</p>
                      </div>

                      <div className="mt-3 flex gap-2">
                        {owned ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onEnterProperty(prop.id)}
                              className="flex-1 rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                            >
                              Enter Home
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPropId(prop.id)}
                              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#1B2333] px-3 py-2 text-xs font-semibold text-white"
                            >
                              <Palette className="h-3.5 w-3.5 text-amber-400" />
                              Decor
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              onBuyProperty(prop.id, prop.price, prop.name);
                              setEditingPropId(prop.id);
                            }}
                            className={`w-full rounded-lg py-2 text-xs font-bold ${
                              canAfford
                                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                                : 'cursor-not-allowed bg-slate-800 text-slate-500'
                            }`}
                          >
                            Buy Property · ₹{prop.price.toLocaleString()}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interior Decoration Panel */}
              <div className="rounded-xl border border-white/10 bg-[#141A26] p-4 lg:col-span-5">
                {editingPropId ? (
                  (() => {
                    const prop = PROPERTIES.find((p) => p.id === editingPropId);
                    const owned = ownedProperties.includes(editingPropId);
                    const curDecor = propertyDecor[editingPropId] ?? DEFAULT_DECOR;
                    if (!prop) return null;

                    return (
                      <div className="space-y-4">
                        <div>
                          <div className="text-xs font-semibold text-amber-400">
                            Interior Customization
                          </div>
                          <div className="font-display text-lg font-bold text-white">
                            {prop.name}
                          </div>
                          {!owned && (
                            <div className="mt-1 text-xs text-slate-400">
                              Purchase this property to customize its living room, bedroom, kitchen & lighting.
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="mb-2 text-xs font-semibold text-slate-400">
                            Interior Wall Paint
                          </div>
                          <div className="flex flex-wrap gap-2.5">
                            {WALL_SWATCHES.map((w) => (
                              <button
                                key={w.hex}
                                type="button"
                                disabled={!owned}
                                title={w.name}
                                onClick={() =>
                                  onUpdatePropertyDecor(prop.id, {
                                    ...curDecor,
                                    wallColor: w.hex,
                                  })
                                }
                                className={`h-9 w-9 rounded-full border-2 ${
                                  curDecor.wallColor === w.hex
                                    ? 'border-amber-400 scale-110'
                                    : 'border-white/20'
                                }`}
                                style={{ backgroundColor: w.hex }}
                              />
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="mb-2 text-xs font-semibold text-slate-400">
                            Furniture Style
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {(
                              [
                                { id: 'modern', label: 'Modern' },
                                { id: 'royal_awadhi', label: 'Royal Awadhi' },
                                { id: 'minimal', label: 'Minimalist' },
                              ] as const
                            ).map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                disabled={!owned}
                                onClick={() =>
                                  onUpdatePropertyDecor(prop.id, {
                                    ...curDecor,
                                    furnitureStyle: f.id,
                                  })
                                }
                                className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                                  curDecor.furnitureStyle === f.id
                                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                                    : 'border-white/10 bg-[#1B2333] text-slate-200'
                                }`}
                              >
                                {f.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="mb-2 text-xs font-semibold text-slate-400">
                            Ambient Lighting
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {(
                              [
                                { id: 'warm', label: 'Warm Amber' },
                                { id: 'bright', label: 'Daylight' },
                                { id: 'chill', label: 'Chill Blue' },
                              ] as const
                            ).map((l) => (
                              <button
                                key={l.id}
                                type="button"
                                disabled={!owned}
                                onClick={() =>
                                  onUpdatePropertyDecor(prop.id, {
                                    ...curDecor,
                                    lightPreset: l.id,
                                  })
                                }
                                className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                                  curDecor.lightPreset === l.id
                                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                                    : 'border-white/10 bg-[#1B2333] text-slate-200'
                                }`}
                              >
                                {l.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : null}
              </div>
            </div>
          )}

          {tab === 'businesses' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-950/35 p-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <TrendingUp className="h-4 w-4" />
                    Active Business Revenue Rate
                  </div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-white">
                    ₹{totalBusinessIncome.toLocaleString()} / payout cycle
                  </div>
                </div>
                {totalBusinessIncome > 0 && (
                  <button
                    type="button"
                    onClick={onCollectBusinessIncome}
                    className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    Collect Dividend Now (+₹{totalBusinessIncome.toLocaleString()})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {BUSINESSES.map((b) => {
                  const owned = ownedBusinesses.includes(b.id);
                  const canAfford = cash >= b.price;
                  const cityName = CITIES.find((c) => c.id === b.city)?.name ?? b.city;
                  return (
                    <div
                      key={b.id}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#151C2A] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-amber-400">
                          <span>{cityName}</span>
                          <span className="font-mono-tabular text-emerald-400">
                            +₹{b.incomePerCycle.toLocaleString()}/cycle
                          </span>
                        </div>
                        <div className="font-display mt-1 text-base font-bold text-white">
                          {b.name}
                        </div>
                        <p className="mt-1 text-xs text-slate-300">{b.description}</p>
                      </div>
                      <div className="mt-3">
                        {owned ? (
                          <div className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 py-2 text-xs font-bold text-emerald-300">
                            <Check className="h-4 w-4" />
                            Owned & Generating
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyBusiness(b.id, b.price, b.name)}
                            className={`w-full rounded-lg py-2 text-xs font-bold ${
                              canAfford
                                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                : 'cursor-not-allowed bg-slate-800 text-slate-500'
                            }`}
                          >
                            Acquire · ₹{b.price.toLocaleString()}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'bank' && (
            <div className="space-y-2">
              {transactions.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#151C2A] p-6 text-center text-xs text-slate-400">
                  No recent transactions recorded.
                </div>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#151C2A] px-4 py-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{tx.label}</div>
                      <div className="text-[11px] text-slate-400">{tx.timestamp}</div>
                    </div>
                    <div
                      className={`font-mono-tabular text-sm font-bold ${
                        tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : '-'}₹{Math.abs(tx.amount).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
