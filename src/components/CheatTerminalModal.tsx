import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Delete, Search, Terminal, X, XCircle } from 'lucide-react';
import { CHEAT_CATEGORIES, CHEAT_CODE_MAP, CHEAT_CODES } from '../game/cheatCodes';
import { CheatCategory, CheatCodeDef } from '../game/types';

interface CheatTerminalModalProps {
  activatedHistory: string[];
  onExecuteCode: (code: string) => { ok: boolean; title: string; message: string };
  onClose: () => void;
}

export const CheatTerminalModal: React.FC<CheatTerminalModalProps> = ({
  activatedHistory,
  onExecuteCode,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [result, setResult] = useState<{
    ok: boolean;
    title: string;
    message: string;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | CheatCategory>('All');

  const submitCode = (raw: string) => {
    const clean = raw.trim().padStart(4, '0');
    const res = onExecuteCode(clean);
    setResult(res);
  };

  // Keyboard number entry support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key >= '0' && e.key <= '9') {
        setDigits((prev) => (prev + e.key).slice(0, 4));
      } else if (e.key === 'Backspace') {
        setDigits((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && digits.length > 0) {
        submitCode(digits);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [digits]);

  const filteredCodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHEAT_CODES.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.code.includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const previewMatch: CheatCodeDef | undefined =
    digits.length === 4 ? CHEAT_CODE_MAP.get(digits) : undefined;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A10]/85 p-3 sm:p-6">
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F141E] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Purvanchal Secret Terminal · 500 Cheat Codes (0001–0500)
              </h2>
              <p className="text-xs text-slate-400">
                Enter any 4-digit code to spawn 156 vehicles, outfits, weather, teleports, companions, or buffs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#182030] text-slate-200 hover:border-amber-400/50"
            aria-label="Close cheat terminal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12 sm:p-5">
          {/* Left: Physical Dial Terminal */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div className="rounded-xl border border-amber-400/35 bg-[#090D14] p-4 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-400">
                4-Digit Command Input
              </div>
              <div className="font-mono-tabular mt-1 text-3xl font-bold tracking-[0.35em] text-white">
                {(digits + '____').slice(0, 4)}
              </div>
              <div className="mt-1.5 min-h-[18px] text-xs text-slate-300">
                {previewMatch
                  ? `${previewMatch.title}`
                  : digits.length === 4
                    ? 'Unknown Code (Valid: 0001 – 0500)'
                    : 'Type digits 0001–0500'}
              </div>
            </div>

            {result && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                  result.ok
                    ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-200'
                    : 'border-red-400/40 bg-red-950/50 text-red-200'
                }`}
              >
                {result.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                )}
                <div>
                  <div className="font-bold">{result.title}</div>
                  <div className="opacity-90">{result.message}</div>
                </div>
              </div>
            )}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDigits((d) => (d + k).slice(0, 4))}
                  className="h-12 rounded-xl border border-white/10 bg-[#161D2B] font-mono-tabular text-lg font-bold text-white hover:border-amber-400/50 active:scale-95"
                >
                  {k}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setDigits('')}
                className="h-12 rounded-xl border border-white/10 bg-[#1A2130] text-xs font-bold text-slate-300 hover:text-white"
              >
                CLR
              </button>
              <button
                type="button"
                onClick={() => setDigits((d) => (d + '0').slice(0, 4))}
                className="h-12 rounded-xl border border-white/10 bg-[#161D2B] font-mono-tabular text-lg font-bold text-white hover:border-amber-400/50 active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setDigits((d) => d.slice(0, -1))}
                className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-[#1A2130] text-slate-300 hover:text-white"
                aria-label="Backspace"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              disabled={digits.length === 0}
              onClick={() => submitCode(digits)}
              className={`min-h-[46px] w-full rounded-xl font-display text-sm font-bold transition-colors ${
                digits.length > 0
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'cursor-not-allowed bg-slate-800 text-slate-500'
              }`}
            >
              EXECUTE CODE
            </button>

            {activatedHistory.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-[#141A26] p-3">
                <div className="mb-1.5 text-[11px] font-semibold text-slate-400">
                  Recent Codes
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activatedHistory.slice(0, 8).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setDigits(c);
                        submitCode(c);
                      }}
                      className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2 py-1 font-mono-tabular text-[11px] font-bold text-amber-300 hover:bg-amber-500/20"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Full 500-Code Directory */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141A26] px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 500 codes (e.g. 0001, Vajra, Sherwani, Rain, Police, ₹50,000)..."
                className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategory('All')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  category === 'All'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-[#151C2A] text-slate-300'
                }`}
              >
                All ({CHEAT_CODES.length})
              </button>
              {CHEAT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    category === cat
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-[#151C2A] text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {filteredCodes.map((item) => (
                <div
                  key={item.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#141A26] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-tabular text-xs font-bold text-amber-400">
                        {item.code}
                      </span>
                      <span className="truncate text-xs font-bold text-white">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDigits(item.code);
                      submitCode(item.code);
                    }}
                    className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Run
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
