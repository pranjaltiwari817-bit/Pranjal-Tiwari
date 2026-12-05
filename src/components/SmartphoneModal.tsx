import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  Check,
  Compass,
  Delete,
  Globe,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Music,
  Navigation,
  Phone,
  PhoneCall,
  Play,
  Plus,
  Search,
  Send,
  Settings as SettingsIcon,
  Share2,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { BROWSER_ARTICLES, VIDEO_REELS } from '../game/socialData';
import {
  CityId,
  ContactProfile,
  GameSettings,
  PhoneMessage,
  PhoneNotification,
  PhonePhoto,
  SocialPost,
} from '../game/types';
import { CITIES, LANDMARKS, PROPERTIES } from '../game/worldData';

type PhoneAppId =
  | 'home'
  | 'contacts'
  | 'dial'
  | 'messages'
  | 'browser'
  | 'camera'
  | 'gallery'
  | 'music'
  | 'map'
  | 'notifications'
  | 'settings'
  | 'social'
  | 'video';

interface SmartphoneModalProps {
  cash: number;
  currentCityName: string;
  playerX: number;
  playerZ: number;
  contacts: ContactProfile[];
  messages: PhoneMessage[];
  photos: PhonePhoto[];
  socialPosts: SocialPost[];
  notifications: PhoneNotification[];
  activeCompanionName: string | null;
  settings: GameSettings;
  activeMusicTrack: number;
  onUpdateSettings: (next: GameSettings) => void;
  onCapturePhoto: () => PhonePhoto | null;
  onSendMessage: (contactId: string, text: string) => void;
  onCallEmergency: (service: 'police' | 'ambulance' | 'fire') => void;
  onSummonCompanion: (contact: ContactProfile) => void;
  onDismissCompanion: () => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onSelectMusicTrack: (track: number) => void;
  onToggleLikePost: (postId: string) => void;
  onCreateSocialPost: (caption: string, photoUrl?: string) => void;
  onClearNotifications: () => void;
  onClose: () => void;
}

const MUSIC_TRACKS = [
  { id: 0, title: 'Radio Off / Ambient World', artist: 'Purvanchal Breeze', bpm: 'Natural' },
  { id: 1, title: 'Ayodhya Dawn Synth', artist: 'Gaurav Dixit', bpm: '96 BPM' },
  { id: 2, title: 'Lucknow Lo-Fi Drive', artist: 'Nawab Beats', bpm: '84 BPM' },
  { id: 3, title: 'Saryu Evening Vibe', artist: 'Alka Tomar', bpm: '104 BPM' },
  { id: 4, title: 'Purvanchal Highway Pulse', artist: 'Avadh FM', bpm: '122 BPM' },
];

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  cash,
  currentCityName,
  playerX,
  playerZ,
  contacts,
  messages,
  photos,
  socialPosts,
  notifications,
  activeCompanionName,
  settings,
  activeMusicTrack,
  onUpdateSettings,
  onCapturePhoto,
  onSendMessage,
  onCallEmergency,
  onSummonCompanion,
  onDismissCompanion,
  onSetWaypoint,
  onSelectMusicTrack,
  onToggleLikePost,
  onCreateSocialPost,
  onClearNotifications,
  onClose,
}) => {
  const [app, setApp] = useState<PhoneAppId>('home');
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState<'all' | CityId>('all');
  const [selectedContactId, setSelectedContactId] = useState<string>(
    contacts[0]?.id ?? 'contact_01'
  );
  const [dialDigits, setDialDigits] = useState('');
  const [callBanner, setCallBanner] = useState<string | null>(null);
  const [msgDraft, setMsgDraft] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    BROWSER_ARTICLES[0]?.id ?? 'art_1'
  );
  const [lastPhoto, setLastPhoto] = useState<PhonePhoto | null>(photos[0] ?? null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [newPostText, setNewPostText] = useState('');
  const [playingReelId, setPlayingReelId] = useState<string | null>(
    VIDEO_REELS[0]?.id ?? null
  );

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedContactId) ?? contacts[0],
    [contacts, selectedContactId]
  );

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (cityFilter !== 'all' && c.city !== cityFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    });
  }, [contacts, cityFilter, search]);

  const activeThread = useMemo(
    () => messages.filter((m) => m.contactId === selectedContactId),
    [messages, selectedContactId]
  );

  const triggerCall = (digits: string) => {
    const clean = digits.replace(/\D/g, '');
    if (clean === '100' || clean === '112') {
      onCallEmergency('police');
      setCallBanner('Dialing 100 · UP-112 Police Dispatch...');
    } else if (clean === '108') {
      onCallEmergency('ambulance');
      setCallBanner('Dialing 108 · Emergency Ambulance En Route!');
    } else if (clean === '101') {
      onCallEmergency('fire');
      setCallBanner('Dialing 101 · Agni Fire Brigade Dispatched!');
    } else {
      const matched = contacts.find(
        (c) => c.phone.replace(/\D/g, '').includes(clean) && clean.length >= 4
      );
      if (matched) {
        setCallBanner(`Calling ${matched.name} (${matched.role})...`);
      } else if (clean.length > 0) {
        setCallBanner(`Dialing ${digits}... Connected to Local Tower`);
      }
    }
  };

  const findNearestCategoryLandmark = (
    cat: 'hospital' | 'police' | 'fire' | 'showroom' | 'garage'
  ) => {
    const list = LANDMARKS.filter((l) => l.category === cat);
    if (list.length === 0) return null;
    let best = list[0];
    let bestD = Infinity;
    for (const l of list) {
      const d = Math.hypot(l.x - playerX, l.z - playerZ);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    return best;
  };

  const appsGrid: Array<{
    id: PhoneAppId;
    label: string;
    bg: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'contacts', label: 'Contacts', bg: 'bg-amber-500', icon: <Users className="h-5 w-5 text-slate-950" /> },
    { id: 'dial', label: 'Phone Dial', bg: 'bg-emerald-500', icon: <Phone className="h-5 w-5 text-slate-950" /> },
    { id: 'messages', label: 'Messages', bg: 'bg-sky-500', icon: <MessageSquare className="h-5 w-5 text-slate-950" /> },
    { id: 'browser', label: 'AvadhNet', bg: 'bg-indigo-500', icon: <Globe className="h-5 w-5 text-white" /> },
    { id: 'camera', label: 'Camera', bg: 'bg-slate-200', icon: <Camera className="h-5 w-5 text-slate-950" /> },
    { id: 'gallery', label: 'Gallery', bg: 'bg-rose-500', icon: <ImageIcon className="h-5 w-5 text-white" /> },
    { id: 'music', label: 'Music FM', bg: 'bg-purple-500', icon: <Music className="h-5 w-5 text-white" /> },
    { id: 'map', label: 'Quick GPS', bg: 'bg-teal-500', icon: <Compass className="h-5 w-5 text-slate-950" /> },
    { id: 'notifications', label: 'Alerts', bg: 'bg-orange-500', icon: <Bell className="h-5 w-5 text-white" />, badge: notifications.length },
    { id: 'settings', label: 'Phone Ops', bg: 'bg-slate-600', icon: <SettingsIcon className="h-5 w-5 text-white" /> },
    { id: 'social', label: 'GramAvadh', bg: 'bg-pink-500', icon: <Sparkles className="h-5 w-5 text-white" /> },
    { id: 'video', label: 'ReelBazaar', bg: 'bg-red-600', icon: <Video className="h-5 w-5 text-white" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A10]/85 p-2 sm:p-4">
      {/* Realistic Handheld Phone Chassis */}
      <div className="flex h-[92dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-[28px] border-4 border-slate-700 bg-[#0B0F17] shadow-2xl">
        {/* Status Bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#080B11] px-4 py-2 text-[11px] text-slate-300">
          <div className="flex items-center gap-2 font-semibold">
            <span className="text-amber-400">Avadh 5G</span>
            <span>· {currentCityName}</span>
          </div>
          <div className="flex items-center gap-2.5 font-mono-tabular">
            <span className="text-emerald-400">₹{cash.toLocaleString()}</span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 bg-[#151C2A] p-1 text-slate-200 hover:border-amber-400"
              aria-label="Put away phone"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* App Sub-Header */}
        {app !== 'home' && (
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#101624] px-3 py-2">
            <button
              type="button"
              onClick={() => {
                setCallBanner(null);
                setApp('home');
              }}
              className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Apps
            </button>
            <div className="font-display text-xs font-bold uppercase tracking-wider text-amber-400">
              {appsGrid.find((a) => a.id === app)?.label}
            </div>
            <div className="w-12 text-right text-[10px] text-slate-400">
              {app === 'contacts' ? `${filteredContacts.length}/54` : ''}
            </div>
          </div>
        )}

        {/* Active Companion Bar */}
        {activeCompanionName && (
          <div className="flex shrink-0 items-center justify-between border-b border-emerald-400/25 bg-emerald-950/50 px-3 py-1.5 text-[11px] text-emerald-200">
            <span>Companion Active: <strong>{activeCompanionName}</strong></span>
            <button
              type="button"
              onClick={onDismissCompanion}
              className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold hover:bg-white/20"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* MAIN PHONE SCREEN CONTENT */}
        <div className="flex-1 overflow-y-auto p-3.5">
          {/* 0. HOME SCREEN */}
          {app === 'home' && (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-[#1A2336] to-[#101521] p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  Avadh SmartOS
                </div>
                <div className="mt-1 font-display text-lg font-bold text-white">
                  {currentCityName} Network
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-300">
                  <span className="rounded-md bg-black/40 px-2 py-1">54 Contacts</span>
                  <span className="rounded-md bg-black/40 px-2 py-1">{photos.length} Photos</span>
                  <span className="rounded-md bg-black/40 px-2 py-1">
                    Track: {MUSIC_TRACKS[activeMusicTrack]?.title.split(' ')[0]}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {appsGrid.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setApp(item.id)}
                    className="relative flex flex-col items-center gap-1.5 rounded-2xl border border-white/8 bg-[#141A26] p-3 transition-colors hover:border-amber-400/50 active:scale-95"
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl shadow ${item.bg}`}
                    >
                      {item.icon}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-200">
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute right-2 top-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onCallEmergency('police');
                    setCallBanner('UP-112 Police Dispatched!');
                    setApp('dial');
                  }}
                  className="rounded-xl border border-blue-400/35 bg-blue-950/40 py-2 text-[11px] font-bold text-blue-200"
                >
                  Dial 100 Police
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCallEmergency('ambulance');
                    setCallBanner('108 Ambulance Dispatched!');
                    setApp('dial');
                  }}
                  className="rounded-xl border border-emerald-400/35 bg-emerald-950/40 py-2 text-[11px] font-bold text-emerald-200"
                >
                  Dial 108 Medic
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCallEmergency('fire');
                    setCallBanner('101 Fire Brigade Dispatched!');
                    setApp('dial');
                  }}
                  className="rounded-xl border border-red-400/35 bg-red-950/40 py-2 text-[11px] font-bold text-red-200"
                >
                  Dial 101 Fire
                </button>
              </div>
            </div>
          )}

          {/* 1. CONTACTS (54 NPCs across 5 cities) */}
          {app === 'contacts' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141A26] px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 54 contacts by name or role..."
                  className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
                />
              </div>

              <div className="flex gap-1 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCityFilter('all')}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    cityFilter === 'all'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-[#151C2A] text-slate-300'
                  }`}
                >
                  All 5 Cities
                </button>
                {CITIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCityFilter(c.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      cityFilter === c.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-[#151C2A] text-slate-300'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredContacts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-white/10 bg-[#141A26] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: c.avatarColor }}
                        >
                          {c.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-white">
                            {c.name}
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {c.role} · {c.city.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-[11px] font-semibold text-amber-400">
                        ♥ {c.friendship}%
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-300">{c.personality}</p>
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedContactId(c.id);
                          setCallBanner(`Calling ${c.name} (${c.phone})...`);
                          setApp('dial');
                        }}
                        className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 py-1.5 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        <PhoneCall className="h-3 w-3" />
                        Call
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedContactId(c.id);
                          setApp('messages');
                        }}
                        className="flex items-center justify-center gap-1 rounded-lg bg-sky-500/20 py-1.5 text-[10px] font-bold text-sky-300 hover:bg-sky-500/30"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSummonCompanion(c);
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 rounded-lg bg-amber-500 py-1.5 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
                      >
                        <UserPlus className="h-3 w-3" />
                        Summon
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSetWaypoint(c.meetupX, c.meetupZ, `Meet ${c.name}`);
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 rounded-lg bg-white/10 py-1.5 text-[10px] font-bold text-slate-200 hover:bg-white/20"
                      >
                        <Navigation className="h-3 w-3" />
                        GPS
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. DIAL PAD */}
          {app === 'dial' && (
            <div className="flex flex-col gap-3">
              {callBanner && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/50 p-3 text-center text-xs font-semibold text-emerald-200">
                  {callBanner}
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-[#141A26] p-3 text-center">
                <div className="font-mono-tabular min-h-[30px] text-2xl font-bold tracking-widest text-white">
                  {dialDigits || 'Enter Number'}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Emergency: 100 Police · 108 Ambulance · 101 Fire
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDialDigits((d) => (d + k).slice(0, 12))}
                    className="h-12 rounded-xl border border-white/10 bg-[#161D2B] font-mono-tabular text-lg font-bold text-white hover:border-amber-400/50 active:scale-95"
                  >
                    {k}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDialDigits((d) => d.slice(0, -1))}
                  className="flex items-center justify-center rounded-xl border border-white/10 bg-[#161D2B] py-3 text-slate-300"
                >
                  <Delete className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCall(dialDigits)}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-display text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <PhoneCall className="h-4 w-4" />
                  Call Now
                </button>
              </div>
            </div>
          )}

          {/* 3. MESSAGES */}
          {app === 'messages' && selectedContact && (
            <div className="flex h-full flex-col gap-2.5">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {contacts.slice(0, 15).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedContactId(c.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      c.id === selectedContact.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-[#151C2A] text-slate-300'
                    }`}
                  >
                    {c.name.split(' ')[0]}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#141A26] px-3 py-2">
                <div>
                  <div className="text-xs font-bold text-white">{selectedContact.name}</div>
                  <div className="text-[10px] text-slate-400">{selectedContact.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSummonCompanion(selectedContact);
                    onClose();
                  }}
                  className="rounded-lg bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950"
                >
                  Meet Up
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-[#0D121C] p-3">
                {activeThread.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Say hello to {selectedContact.name}! Replying builds friendship (+4%) and unlocks tips.
                  </div>
                ) : (
                  activeThread.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                        m.sender === 'player'
                          ? 'ml-auto bg-amber-500 text-slate-950 font-medium'
                          : 'bg-[#1A2233] text-slate-100'
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="mt-1 text-[9px] opacity-70">{m.time}</div>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const txt = msgDraft.trim();
                  if (!txt) return;
                  onSendMessage(selectedContact.id, txt);
                  setMsgDraft('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={msgDraft}
                  onChange={(e) => setMsgDraft(e.target.value)}
                  placeholder={`Message ${selectedContact.name.split(' ')[0]}...`}
                  className="flex-1 rounded-xl border border-white/10 bg-[#141A26] px-3 py-2 text-xs text-white outline-none placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center rounded-xl bg-amber-500 px-3 text-slate-950 hover:bg-amber-400"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          {/* 4. BROWSER (AvadhNet) */}
          {app === 'browser' && (
            <div className="space-y-3">
              {BROWSER_ARTICLES.map((art) => {
                const open = selectedArticleId === art.id;
                return (
                  <div
                    key={art.id}
                    className="rounded-xl border border-white/10 bg-[#141A26] p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(art.id)}
                      className="w-full text-left"
                    >
                      <div className="text-[10px] font-semibold text-amber-400">
                        https://{art.domain} · {art.category}
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-white">{art.title}</div>
                      <p className="mt-1 text-[11px] text-slate-300">{art.summary}</p>
                    </button>
                    {open && (
                      <div className="mt-2 border-t border-white/10 pt-2 text-[11px] leading-relaxed text-slate-200">
                        {art.details}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 5. CAMERA */}
          {app === 'camera' && (
            <div className="space-y-3 text-center">
              <div className="overflow-hidden rounded-2xl border border-amber-400/35 bg-[#141A26] p-2">
                {lastPhoto ? (
                  <img
                    src={lastPhoto.dataUrl}
                    alt={lastPhoto.caption}
                    className="h-48 w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs text-slate-400">
                    Press Shutter to capture live 3D frame from {currentCityName}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const snap = onCapturePhoto();
                  if (snap) setLastPhoto(snap);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <Camera className="h-4 w-4" />
                Snap Live 3D Photo
              </button>
              {lastPhoto && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateSocialPost(
                      `Live from ${lastPhoto.city}! #AyodhyaOpenWorld`,
                      lastPhoto.dataUrl
                    );
                    setApp('social');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-pink-400/40 bg-pink-500/20 py-2.5 text-xs font-bold text-pink-200"
                >
                  <Share2 className="h-4 w-4" />
                  Share Photo to GramAvadh
                </button>
              )}
            </div>
          )}

          {/* 6. GALLERY */}
          {app === 'gallery' && (
            <div className="space-y-3">
              {photos.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#141A26] p-6 text-center text-xs text-slate-400">
                  No photos saved yet. Open Camera app to snap screenshots of Ayodhya, Lucknow & your vehicles!
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {photos.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPhotoId(p.id)}
                      className={`cursor-pointer overflow-hidden rounded-xl border p-1.5 ${
                        selectedPhotoId === p.id
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-white/10 bg-[#141A26]'
                      }`}
                    >
                      <img
                        src={p.dataUrl}
                        alt={p.caption}
                        className="h-24 w-full rounded-lg object-cover"
                      />
                      <div className="mt-1 truncate text-[10px] font-semibold text-white">
                        {p.city} · {p.takenAt}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCreateSocialPost(`Captured in ${p.city}!`, p.dataUrl);
                          setApp('social');
                        }}
                        className="mt-1 w-full rounded bg-white/10 py-1 text-[10px] font-bold text-amber-300"
                      >
                        Post to Social
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 7. MUSIC PLAYER */}
          {app === 'music' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-purple-400/35 bg-[#18142B] p-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-white">
                    {MUSIC_TRACKS[activeMusicTrack]?.title}
                  </div>
                  <Volume2 className="h-4 w-4 text-purple-300" />
                </div>
                <div className="mt-1 text-[11px] text-purple-200/80">
                  {MUSIC_TRACKS[activeMusicTrack]?.artist}
                </div>
              </div>
              {MUSIC_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectMusicTrack(t.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${
                    activeMusicTrack === t.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-[#141A26]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-white">{t.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {t.artist} · {t.bpm}
                    </div>
                  </div>
                  {activeMusicTrack === t.id ? (
                    <Check className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Play className="h-4 w-4 text-slate-400" />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* 8. QUICK GPS MAP */}
          {app === 'map' && (
            <div className="space-y-2">
              {(
                [
                  { cat: 'hospital', label: 'Nearest Hospital (Heal 100%)' },
                  { cat: 'police', label: 'Nearest Police Station (Bail / Clear)' },
                  { cat: 'fire', label: 'Nearest Fire Station' },
                  { cat: 'showroom', label: 'Nearest Vehicle Showroom' },
                  { cat: 'garage', label: 'Nearest Custom Garage' },
                ] as const
              ).map((entry) => {
                const target = findNearestCategoryLandmark(entry.cat);
                if (!target) return null;
                const dist = Math.round(Math.hypot(target.x - playerX, target.z - playerZ));
                return (
                  <button
                    key={entry.cat}
                    type="button"
                    onClick={() => {
                      onSetWaypoint(target.x, target.z, target.name);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#141A26] p-3 text-left hover:border-amber-400/50"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{entry.label}</div>
                      <div className="text-[11px] text-slate-400">
                        {target.name} · {dist}m away
                      </div>
                    </div>
                    <Navigation className="h-4 w-4 text-amber-400" />
                  </button>
                );
              })}

              <div className="pt-1 text-[11px] font-semibold text-slate-400">
                Properties & Estates
              </div>
              {PROPERTIES.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSetWaypoint(p.x, p.z, p.name);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#141A26] px-3 py-2 text-left"
                >
                  <span className="text-xs font-semibold text-white">{p.name}</span>
                  <span className="text-[11px] text-amber-400">{p.city.toUpperCase()}</span>
                </button>
              ))}
            </div>
          )}

          {/* 9. NOTIFICATIONS */}
          {app === 'notifications' && (
            <div className="space-y-2.5">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClearNotifications}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-300"
                >
                  Clear All
                </button>
              </div>
              {notifications.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#141A26] p-6 text-center text-xs text-slate-400">
                  No unread notifications.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/10 bg-[#141A26] p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 10. PHONE SETTINGS */}
          {app === 'settings' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#141A26] p-3">
                <div>
                  <div className="text-xs font-bold text-white">Game Audio</div>
                  <div className="text-[11px] text-slate-400">Master sound & sirens</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    settings.soundEnabled
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {settings.soundEnabled ? 'Enabled' : 'Muted'}
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#141A26] p-3 space-y-2">
                <div className="flex justify-between text-xs font-bold text-white">
                  <span>Music Volume</span>
                  <span className="text-amber-400">{settings.audioMix.music}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.audioMix.music}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      audioMix: {
                        ...settings.audioMix,
                        music: parseInt(e.target.value, 10),
                      },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-[#141A26] p-3">
                <div className="text-xs font-bold text-white">Camera Perspective</div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'third_person', label: '3rd Person Chase' },
                      { id: 'first_person', label: '1st Person Cockpit' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, cameraViewMode: m.id })
                      }
                      className={`rounded-lg py-2 text-[11px] font-bold ${
                        settings.cameraViewMode === m.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 11. SOCIAL FEED (GramAvadh) */}
          {app === 'social' && (
            <div className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const t = newPostText.trim();
                  if (!t) return;
                  onCreateSocialPost(t);
                  setNewPostText('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                  placeholder="Share an update to GramAvadh..."
                  className="flex-1 rounded-xl border border-white/10 bg-[#141A26] px-3 py-2 text-xs text-white outline-none placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-xl bg-pink-500 px-3 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Post
                </button>
              </form>

              {socialPosts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-xl border border-white/10 bg-[#141A26] p-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">{post.authorName}</div>
                      <div className="text-[10px] text-slate-400">{post.authorRole}</div>
                    </div>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-amber-300">
                      {post.city}
                    </span>
                  </div>
                  {post.photoUrl && (
                    <img
                      src={post.photoUrl}
                      alt={post.caption}
                      className="mt-2 h-36 w-full rounded-lg object-cover"
                    />
                  )}
                  <p className="mt-2 text-xs text-slate-200">{post.caption}</p>
                  <button
                    type="button"
                    onClick={() => onToggleLikePost(post.id)}
                    className={`mt-2 flex items-center gap-1 text-xs font-semibold ${
                      post.likedByPlayer ? 'text-pink-400' : 'text-slate-400'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${post.likedByPlayer ? 'fill-current' : ''}`}
                    />
                    {post.likes}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 12. VIDEO REELS (ReelBazaar) */}
          {app === 'video' && (
            <div className="space-y-3">
              {VIDEO_REELS.map((reel) => {
                const active = playingReelId === reel.id;
                return (
                  <div
                    key={reel.id}
                    className="overflow-hidden rounded-xl border border-white/10 bg-[#141A26]"
                  >
                    <div
                      onClick={() => setPlayingReelId(active ? null : reel.id)}
                      className="relative flex h-36 cursor-pointer flex-col justify-between p-3"
                      style={{
                        background: `linear-gradient(135deg, ${reel.themeColor}, #0B0E14)`,
                      }}
                    >
                      <div className="flex items-center justify-between text-[10px] font-semibold text-white/85">
                        <span>{reel.creator}</span>
                        <span>{reel.views}</span>
                      </div>
                      <div className="flex items-center justify-center">
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white"
                          style={{ borderColor: reel.accentColor }}
                        >
                          {active ? <ShieldAlert className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{reel.title}</span>
                        <span className="font-mono-tabular text-[10px]">0:{reel.durationSec}</span>
                      </div>
                    </div>
                    <div className="p-2.5 text-[11px] text-slate-300">
                      {active ? `Playing Reel · ${reel.caption}` : reel.caption}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Home Bar */}
        <div className="flex shrink-0 items-center justify-around border-t border-white/10 bg-[#080B11] py-2">
          <button
            type="button"
            onClick={() => setApp('home')}
            className="h-1.5 w-24 rounded-full bg-slate-500 hover:bg-amber-400"
            aria-label="Phone Home"
          />
        </div>
      </div>
    </div>
  );
};
