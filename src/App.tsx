import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Building2,
  Cloud,
  CloudFog,
  CloudRain,
  Compass,
  Eye,
  Flame,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  RotateCw,
  Shirt,
  Sliders,
  Smartphone,
  Star,
  Sun,
  Target,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { recordGameSessionIfNeeded } from './analytics/tracker';
import { AdminDashboard } from './components/AdminDashboard';
import { CheatTerminalModal } from './components/CheatTerminalModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MainMenuModal, MenuScreen } from './components/MainMenuModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PropertyBusinessModal } from './components/PropertyBusinessModal';
import { RadarMinimap } from './components/RadarMinimap';
import {
  CharacterSelectModal,
  ClothingShopModal,
  DEFAULT_SENSITIVITY,
  GarageModal,
  MissionsModal,
  PauseMenuModal,
  SensitivityModal,
  SettingsModal,
} from './components/ShopModals';
import { SmartphoneModal } from './components/SmartphoneModal';
import {
  TouchControlsOverlay,
  WorldShopTriggerType,
} from './components/TouchControlsOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import { CHEAT_CODE_MAP } from './game/cheatCodes';
import { EngineSaveSnapshot, GameEngine } from './game/GameEngine';
import {
  INITIAL_CONTACTS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SOCIAL_POSTS,
} from './game/socialData';
import {
  AudioMixSettings,
  BankTransaction,
  ClothingCategory,
  ContactProfile,
  GameHudState,
  GameSettings,
  PhoneMessage,
  PhoneNotification,
  PhonePhoto,
  PlayerAppearance,
  PropertyDecoration,
  SensitivitySettings,
  SocialPost,
  VehicleCustomization,
  WeatherType,
} from './game/types';
import { VEHICLE_CATALOG, getVehicleModelById } from './game/vehicleCatalog';
import {
  BUSINESSES,
  CHARACTER_PRESETS,
  CLOTHING_CATALOG,
  INTERIOR_DOORS,
  PROPERTIES,
} from './game/worldData';

const STORAGE_KEY = 'ayodhya_gta_save_v3';

const INITIAL_APPEARANCE: PlayerAppearance = {
  characterId: 'raghav',
  hairstyle: 'pompadour',
  hairColor: '#1B1817',
  beardStyle: 'stubble',
  skinTone: '#C88D67',
  topId: 'top_white_shirt',
  bottomId: 'bot_indigo_jeans',
  shoesId: 'shoe_white_sneakers',
  sunglassesId: 'sunglass_aviator',
  watchId: 'watch_steel',
  hatId: 'hat_none',
};

const INITIAL_VEHICLES: VehicleCustomization = {
  selectedModelId: 'vajra_gt',
  ownedModelIds: ['vajra_gt', 'tejas_350r'],
  paintColors: {
    vajra_gt: '#DC2626',
    tejas_350r: '#D97706',
  },
  rimStyle: {
    vajra_gt: 'chrome',
    tejas_350r: 'matte_black',
  },
  engineLevel: {
    vajra_gt: 1,
    tejas_350r: 1,
  },
  headlightTint: {
    vajra_gt: 'xenon',
    tejas_350r: 'warm',
  },
};

const DEFAULT_AUDIO_MIX: AudioMixSettings = {
  master: 85,
  music: 45,
  effects: 85,
  environment: 65,
};

const INITIAL_SETTINGS: GameSettings = {
  graphics: 'medium',
  virtualJoystick: true,
  sensitivity: { ...DEFAULT_SENSITIVITY },
  audioMix: { ...DEFAULT_AUDIO_MIX },
  timeOfDay: 10.5,
  autoCycleTime: true,
  weather: 'clear',
  soundEnabled: true,
  cameraViewMode: 'third_person',
};

const INITIAL_HUD: GameHudState = {
  ready: false,
  x: 0,
  y: 0,
  z: -215,
  headingDeg: 180,
  currentCityName: 'Ayodhya',
  currentDistrict: 'Ayodhya Central',
  health: 100,
  wantedLevel: 0,
  activeFireDistanceM: null,
  nearFireSpot: false,
  activeCompanionName: null,
  currentInterior: null,
  nearbyDoor: null,
  inVehicle: false,
  vehicleModelId: null,
  vehicleType: null,
  vehicleName: '',
  vehicleHealth: 100,
  sirensOn: false,
  isEmergencyVehicle: false,
  speedKmh: 0,
  headlightsOn: false,
  nearbyVehicleName: null,
  nearbyShopType: null,
  nearbyShopName: null,
  isCrouching: false,
  isSprinting: false,
  stamina: 100,
  fps: 60,
  timeOfDay: 10.5,
  weather: 'clear',
  cameraViewMode: 'third_person',
  activeMission: null,
  missionBanner: null,
  waypoint: null,
  nearbyTrafficDots: [],
  ultraSupported: false,
};

const INITIAL_OWNED_CLOTHING = [
  'top_white_shirt',
  'bot_indigo_jeans',
  'shoe_white_sneakers',
  'sunglass_aviator',
  'watch_steel',
  'hat_none',
];

const INITIAL_TRANSACTIONS: BankTransaction[] = [
  {
    id: 'tx_welcome',
    label: 'Avadh Bank · New Citizen Grant',
    amount: 15000,
    timestamp: 'Day 1',
  },
];

interface SavedState {
  hasStartedOnce?: boolean;
  cash?: number;
  respect?: number;
  ownedClothing?: string[];
  completedMissions?: string[];
  appearance?: Partial<PlayerAppearance>;
  vehicleCust?: Partial<VehicleCustomization>;
  ownedProperties?: string[];
  propertyDecor?: Record<string, PropertyDecoration>;
  ownedBusinesses?: string[];
  transactions?: BankTransaction[];
  contacts?: ContactProfile[];
  messages?: PhoneMessage[];
  photos?: PhonePhoto[];
  socialPosts?: SocialPost[];
  notifications?: PhoneNotification[];
  activatedCheats?: string[];
  engineSnapshot?: Partial<EngineSaveSnapshot>;
  settings?: Partial<GameSettings> & {
    sensitivity?: Partial<SensitivitySettings>;
    audioMix?: Partial<AudioMixSettings>;
  };
}

function loadSavedState(): SavedState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('ayodhya_open_world_save_v2');
    if (!raw) return {};
    return JSON.parse(raw) as SavedState;
  } catch {
    return {};
  }
}

function GameApp() {
  useEffect(() => {
    void recordGameSessionIfNeeded();
  }, []);

  const initialSave = useRef<SavedState | null>(null);
  if (initialSave.current === null) {
    initialSave.current = loadSavedState();
  }
  const saved = initialSave.current;

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [activeMenu, setActiveMenu] = useState<MenuScreen>('main');
  const [returnMenu, setReturnMenu] = useState<MenuScreen>('main');
  const [sensitivityFromSettings, setSensitivityFromSettings] = useState(false);
  const [propertyInitialTab, setPropertyInitialTab] = useState<
    'properties' | 'businesses' | 'bank'
  >('properties');
  const [hasStartedOnce, setHasStartedOnce] = useState<boolean>(
    saved.hasStartedOnce ?? false
  );
  const [contextLost, setContextLost] = useState(false);

  const [cash, setCash] = useState<number>(saved.cash ?? 15000);
  const [respect, setRespect] = useState<number>(saved.respect ?? 150);
  const [ownedClothing, setOwnedClothing] = useState<string[]>(
    saved.ownedClothing ?? INITIAL_OWNED_CLOTHING
  );
  const [completedMissions, setCompletedMissions] = useState<string[]>(
    saved.completedMissions ?? []
  );

  const [appearance, setAppearance] = useState<PlayerAppearance>({
    ...INITIAL_APPEARANCE,
    ...(saved.appearance ?? {}),
  });
  const [vehicleCust, setVehicleCust] = useState<VehicleCustomization>({
    selectedModelId: saved.vehicleCust?.selectedModelId ?? INITIAL_VEHICLES.selectedModelId,
    ownedModelIds: saved.vehicleCust?.ownedModelIds ?? INITIAL_VEHICLES.ownedModelIds,
    paintColors: {
      ...INITIAL_VEHICLES.paintColors,
      ...(saved.vehicleCust?.paintColors ?? {}),
    },
    rimStyle: {
      ...INITIAL_VEHICLES.rimStyle,
      ...(saved.vehicleCust?.rimStyle ?? {}),
    },
    engineLevel: {
      ...INITIAL_VEHICLES.engineLevel,
      ...(saved.vehicleCust?.engineLevel ?? {}),
    },
    headlightTint: {
      ...INITIAL_VEHICLES.headlightTint,
      ...(saved.vehicleCust?.headlightTint ?? {}),
    },
  });

  const [ownedProperties, setOwnedProperties] = useState<string[]>(
    saved.ownedProperties ?? []
  );
  const [propertyDecor, setPropertyDecor] = useState<
    Record<string, PropertyDecoration>
  >(saved.propertyDecor ?? {});
  const propertyDecorRef = useRef(propertyDecor);
  propertyDecorRef.current = propertyDecor;

  const [ownedBusinesses, setOwnedBusinesses] = useState<string[]>(
    saved.ownedBusinesses ?? []
  );
  const [transactions, setTransactions] = useState<BankTransaction[]>(
    saved.transactions ?? INITIAL_TRANSACTIONS
  );

  const [contacts, setContacts] = useState<ContactProfile[]>(
    saved.contacts && saved.contacts.length >= 50
      ? saved.contacts
      : INITIAL_CONTACTS
  );
  const [messages, setMessages] = useState<PhoneMessage[]>(
    saved.messages ?? INITIAL_MESSAGES
  );
  const [photos, setPhotos] = useState<PhonePhoto[]>(saved.photos ?? []);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>(
    saved.socialPosts ?? INITIAL_SOCIAL_POSTS
  );
  const [notifications, setNotifications] = useState<PhoneNotification[]>(
    saved.notifications ?? INITIAL_NOTIFICATIONS
  );
  const [activatedCheats, setActivatedCheats] = useState<string[]>(
    saved.activatedCheats ?? []
  );
  const [activeMusicTrack, setActiveMusicTrack] = useState<number>(0);

  const [settings, setSettings] = useState<GameSettings>({
    ...INITIAL_SETTINGS,
    ...(saved.settings ?? {}),
    sensitivity: {
      ...DEFAULT_SENSITIVITY,
      ...(saved.settings?.sensitivity ?? {}),
    },
    audioMix: {
      ...DEFAULT_AUDIO_MIX,
      ...(saved.settings?.audioMix ?? {}),
    },
  });

  const [hud, setHud] = useState<GameHudState>(INITIAL_HUD);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitHintDismissed, setPortraitHintDismissed] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const recordTransaction = useCallback((label: string, amount: number) => {
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label,
        amount,
        timestamp: timeStr,
      },
      ...prev.slice(0, 39),
    ]);
  }, []);

  const pushNotification = useCallback((title: string, body: string) => {
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        title,
        body,
        time: timeStr,
      },
      ...prev.slice(0, 24),
    ]);
  }, []);

  // Persist complete player & world state locally
  useEffect(() => {
    try {
      const snap = engineRef.current?.getSaveSnapshot();
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          hasStartedOnce,
          cash,
          respect,
          ownedClothing,
          completedMissions,
          appearance,
          vehicleCust,
          ownedProperties,
          propertyDecor,
          ownedBusinesses,
          transactions,
          contacts,
          messages,
          photos: photos.slice(0, 8), // stay comfortably within localStorage quota
          socialPosts: socialPosts.slice(0, 18),
          notifications,
          activatedCheats,
          engineSnapshot: snap ?? saved.engineSnapshot,
          settings,
        })
      );
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, [
    hasStartedOnce,
    cash,
    respect,
    ownedClothing,
    completedMissions,
    appearance,
    vehicleCust,
    ownedProperties,
    propertyDecor,
    ownedBusinesses,
    transactions,
    contacts,
    messages,
    photos,
    socialPosts,
    notifications,
    activatedCheats,
    settings,
  ]);

  // Periodic Passive Business Dividend Payouts (every 45s of active play)
  useEffect(() => {
    if (activeMenu !== 'none' || ownedBusinesses.length === 0) return;
    const totalIncome = BUSINESSES.filter((b) =>
      ownedBusinesses.includes(b.id)
    ).reduce((acc, b) => acc + b.incomePerCycle, 0);
    if (totalIncome <= 0) return;

    const timer = window.setInterval(() => {
      setCash((c) => c + totalIncome);
      recordTransaction('Business Portfolio Dividend', totalIncome);
      showToast(`Business Income Received: +₹${totalIncome.toLocaleString()}`);
    }, 45000);
    return () => window.clearInterval(timer);
  }, [activeMenu, ownedBusinesses, recordTransaction, showToast]);

  // Fullscreen & mobile landscape tracking
  useEffect(() => {
    const checkViewport = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      const portrait =
        window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    document.addEventListener('fullscreenchange', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      document.removeEventListener('fullscreenchange', checkViewport);
    };
  }, []);

  const requestFullscreenLandscape = useCallback(async () => {
    try {
      if (
        !document.fullscreenElement &&
        document.documentElement.requestFullscreen
      ) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
      }
    } catch {
      // Browser or iframe policy may deny orientation lock or fullscreen; stay graceful
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await requestFullscreenLandscape();
      }
    } catch {
      // Ignore fullscreen toggle errors inside restricted frames
    }
  }, [requestFullscreenLandscape]);

  // Initialize WebGL Three.js GameEngine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine({
      container: mount,
      appearance,
      vehicleCustomization: vehicleCust,
      settings,
      initialSave: saved.engineSnapshot,
      getPropertyDecor: (propId) => propertyDecorRef.current[propId],
      onHudUpdate: (nextHud) => setHud(nextHud),
      onMissionReward: (rewardCash, rewardRep, missionId) => {
        setCash((c) => c + rewardCash);
        setRespect((r) => r + rewardRep);
        recordTransaction(`Mission Payout`, rewardCash);
        setCompletedMissions((prev) =>
          prev.includes(missionId) ? prev : [...prev, missionId]
        );
      },
      onEventReward: (deltaCash, deltaRep, reason) => {
        if (deltaCash !== 0) {
          setCash((c) => Math.max(0, c + deltaCash));
          recordTransaction(reason, deltaCash);
        }
        if (deltaRep !== 0) {
          setRespect((r) => r + deltaRep);
        }
      },
      onContextLost: () => setContextLost(true),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync menu preview mode with engine
  useEffect(() => {
    engineRef.current?.setMenuMode(activeMenu !== 'none');
  }, [activeMenu]);

  const handleToggleCameraView = useCallback(() => {
    const next = engineRef.current?.toggleCameraView();
    if (next) {
      setSettings((prev) => ({ ...prev, cameraViewMode: next }));
      showToast(
        next === 'first_person'
          ? '1st-Person Cockpit / Eye Camera'
          : '3rd-Person Follow Camera'
      );
    }
  }, [showToast]);

  // Keyboard Controls for Desktop / Hardware Keyboards
  useEffect(() => {
    const keysDown = new Set<string>();

    const syncMoveFromKeys = () => {
      const eng = engineRef.current;
      if (!eng) return;
      const fwd =
        (keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0) -
        (keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0);
      const strafe =
        (keysDown.has('KeyD') || keysDown.has('ArrowRight') ? 1 : 0) -
        (keysDown.has('KeyA') || keysDown.has('ArrowLeft') ? 1 : 0);

      eng.controls.moveY = fwd;
      eng.controls.moveX = strafe;
      eng.controls.sprint =
        keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');

      eng.controls.throttle =
        keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0;
      eng.controls.brakeReverse =
        keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0;
      eng.controls.steer = strafe;
      eng.controls.handbrake = keysDown.has('Space');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setActiveMenu((prev) => {
          if (prev === 'none') return 'pause';
          if (prev === 'pause') return 'none';
          return hasStartedOnce ? 'pause' : 'main';
        });
        return;
      }
      if (activeMenu !== 'none') return;

      engineRef.current?.unlockAudio();
      keysDown.add(e.code);
      syncMoveFromKeys();

      if (!e.repeat) {
        if (e.code === 'Space') {
          engineRef.current?.triggerJump();
        } else if (e.code === 'KeyC') {
          engineRef.current?.toggleCrouch();
        } else if (e.code === 'KeyF') {
          engineRef.current?.toggleEnterExitVehicle();
        } else if (e.code === 'KeyE') {
          engineRef.current?.toggleDoor();
        } else if (e.code === 'KeyV') {
          handleToggleCameraView();
        } else if (e.code === 'KeyG') {
          engineRef.current?.toggleSirens();
        } else if (e.code === 'KeyL') {
          engineRef.current?.toggleHeadlights();
        } else if (e.code === 'KeyH') {
          engineRef.current?.playHorn();
        } else if (e.code === 'KeyP') {
          setReturnMenu('none');
          setActiveMenu('phone');
        } else if (e.code === 'KeyM') {
          setReturnMenu('none');
          setActiveMenu('map');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
      syncMoveFromKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeMenu, hasStartedOnce, handleToggleCameraView]);

  const handleAppearanceChange = (next: PlayerAppearance) => {
    setAppearance(next);
    engineRef.current?.updateAppearance(next);
  };

  const handleBuyAndEquipClothing = (
    itemId: string,
    category: ClothingCategory,
    price: number
  ) => {
    if (price > 0) {
      if (cash < price) return;
      setCash((c) => c - price);
      recordTransaction(`Clothing · ${itemId}`, -price);
      setOwnedClothing((prev) =>
        prev.includes(itemId) ? prev : [...prev, itemId]
      );
    }

    const fieldMap: Record<ClothingCategory, keyof PlayerAppearance> = {
      top: 'topId',
      bottom: 'bottomId',
      shoes: 'shoesId',
      sunglasses: 'sunglassesId',
      watch: 'watchId',
      hat: 'hatId',
    };

    const next = { ...appearance, [fieldMap[category]]: itemId };
    handleAppearanceChange(next);
  };

  const handleVehicleCustomization = (
    next: VehicleCustomization,
    cost = 0,
    label?: string
  ) => {
    if (cost > 0) {
      if (cash < cost) return;
      setCash((c) => c - cost);
      recordTransaction(label || 'Avadh Motors Purchase', -cost);
    }
    setVehicleCust(next);
    engineRef.current?.updateVehicleCustomization(next);
  };

  const handleSummonAndDrive = (modelId: string) => {
    setHasStartedOnce(true);
    setActiveMenu('none');
    engineRef.current?.unlockAudio();
    engineRef.current?.summonAndEnterGarageVehicle(modelId);
  };

  const handleSettingsChange = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
  };

  const handleSensitivityChange = (nextSens: SensitivitySettings) => {
    handleSettingsChange({
      ...settings,
      sensitivity: nextSens,
    });
  };

  const handlePlay = () => {
    engineRef.current?.unlockAudio();
    setHasStartedOnce(true);
    setActiveMenu('none');
    if (window.matchMedia('(pointer: coarse)').matches) {
      void requestFullscreenLandscape();
    }
  };

  const handleNewGame = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setCash(15000);
    setRespect(150);
    setOwnedClothing(INITIAL_OWNED_CLOTHING);
    setCompletedMissions([]);
    handleAppearanceChange(INITIAL_APPEARANCE);
    setVehicleCust(INITIAL_VEHICLES);
    engineRef.current?.updateVehicleCustomization(INITIAL_VEHICLES);
    setOwnedProperties([]);
    setPropertyDecor({});
    setOwnedBusinesses([]);
    setTransactions(INITIAL_TRANSACTIONS);
    setContacts(INITIAL_CONTACTS);
    setMessages(INITIAL_MESSAGES);
    setPhotos([]);
    setSocialPosts(INITIAL_SOCIAL_POSTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setActivatedCheats([]);
    setHasStartedOnce(true);
    engineRef.current?.resetWorldForNewGame();
    engineRef.current?.unlockAudio();
    setActiveMenu('none');
    showToast('New Game Started in Ayodhya!');
  };

  const openModalFrom = (screen: MenuScreen, backTo: MenuScreen) => {
    setSensitivityFromSettings(false);
    setReturnMenu(backTo);
    setActiveMenu(screen);
  };

  const handleOpenShopFromWorld = (
    type: WorldShopTriggerType,
    label?: string
  ) => {
    if (type === 'clothing') openModalFrom('clothing', 'none');
    else if (type === 'garage' || type === 'showroom') openModalFrom('garage', 'none');
    else if (type === 'property') {
      setPropertyInitialTab('properties');
      openModalFrom('properties', 'none');
    } else if (type === 'hospital') {
      engineRef.current?.healPlayer(100);
      showToast('Treated at Hospital · Health 100%!');
    } else if (type === 'police') {
      if (hud.wantedLevel > 0) {
        const bail = Math.min(cash, hud.wantedLevel * 250);
        if (bail > 0) {
          setCash((c) => c - bail);
          recordTransaction('Kotwali Bail Settlement', -bail);
        }
        engineRef.current?.setWantedLevel(0);
        showToast(`Bail Settled (₹${bail}) · Wanted Cleared`);
      } else {
        showToast(`${label || 'Kotwali HQ'} · Record Clean!`);
      }
    } else if (type === 'fire') {
      engineRef.current?.dispatchFireEngine();
      showToast('Agni Fire Brigade Tender Ready!');
    } else if (type === 'restaurant') {
      if (cash >= 80) {
        setCash((c) => c - 80);
        recordTransaction('Awadh Dhaba Meal', -80);
        engineRef.current?.healPlayer(35);
        showToast('Refreshed at Awadh Dhaba · +35 HP & Full Stamina!');
      }
    } else if (type === 'petrol') {
      if (cash >= 120) {
        setCash((c) => c - 120);
        recordTransaction('Fuel & Vehicle Checkup', -120);
        engineRef.current?.repairActiveVehicle();
        showToast('Fuel Topped Up & Chassis Tuned · ₹120');
      }
    }
  };

  // Smartphone Callbacks
  const handleCapturePhoto = (): PhonePhoto | null => {
    const dataUrl = engineRef.current?.captureScreenshot();
    if (!dataUrl) return null;
    const snap: PhonePhoto = {
      id: `photo_${Date.now()}`,
      dataUrl,
      caption: `Snapshot in ${hud.currentCityName}`,
      city: hud.currentCityName,
      takenAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setPhotos((prev) => [snap, ...prev]);
    return snap;
  };

  const handleSendMessage = (contactId: string, text: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const playerMsg: PhoneMessage = {
      id: `msg_${Date.now()}_p`,
      contactId,
      sender: 'player',
      text,
      time: now,
    };

    const replyPool = [
      `Heard you loud and clear! Meet me near ${contact?.city.toUpperCase() || 'Ayodhya'} anytime — tap Summon if you want me to roll with you.`,
      `Great driving out there! ${contact?.personality || 'Let us link up soon.'}`,
      `Appreciate the check-in! My friendship meter is rising — always got your back in Purvanchal.`,
    ];
    const replyText = replyPool[text.length % replyPool.length];
    const npcMsg: PhoneMessage = {
      id: `msg_${Date.now()}_n`,
      contactId,
      sender: 'npc',
      text: replyText,
      time: now,
    };

    setMessages((prev) => [...prev, playerMsg, npcMsg]);
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId
          ? { ...c, friendship: Math.min(100, c.friendship + 4) }
          : c
      )
    );
  };

  const handleCallEmergency = (service: 'police' | 'ambulance' | 'fire') => {
    engineRef.current?.unlockAudio();
    if (service === 'police') {
      engineRef.current?.setWantedLevel(Math.max(1, hud.wantedLevel));
      pushNotification('UP-112 Dispatch', 'Police patrol interceptor responding to your coordinates.');
    } else if (service === 'ambulance') {
      engineRef.current?.dispatchAmbulance();
      pushNotification('108 Medical', 'Emergency ambulance crew dispatched.');
    } else {
      engineRef.current?.dispatchFireEngine();
      pushNotification('101 Agni Fire', 'Fire tender en route.');
    }
  };

  // Property & Business Callbacks
  const handleBuyProperty = (propertyId: string, price: number, label: string) => {
    if (cash < price || ownedProperties.includes(propertyId)) return;
    setCash((c) => c - price);
    setOwnedProperties((prev) => [...prev, propertyId]);
    recordTransaction(`Purchased Property: ${label}`, -price);
    pushNotification('Property Deed Signed', `You now own ${label}!`);
    showToast(`Purchased ${label}!`);
  };

  const handleEnterProperty = (propertyId: string) => {
    const door = INTERIOR_DOORS.find((d) => d.propertyId === propertyId);
    if (!door) return;
    setHasStartedOnce(true);
    setActiveMenu('none');
    engineRef.current?.unlockAudio();
    engineRef.current?.enterDoor(door);
  };

  const handleUpdatePropertyDecor = (
    propertyId: string,
    decor: PropertyDecoration
  ) => {
    setPropertyDecor((prev) => ({ ...prev, [propertyId]: decor }));
    if (hud.currentInterior?.propertyId === propertyId) {
      engineRef.current?.refreshCurrentInteriorDecor(decor);
    }
    showToast('Interior Style Updated!');
  };

  const handleBuyBusiness = (businessId: string, price: number, label: string) => {
    if (cash < price || ownedBusinesses.includes(businessId)) return;
    setCash((c) => c - price);
    setOwnedBusinesses((prev) => [...prev, businessId]);
    recordTransaction(`Acquired Business: ${label}`, -price);
    pushNotification('Business Acquired', `${label} now generates periodic dividends.`);
    showToast(`Acquired ${label}!`);
  };

  // Full 500-Cheat-Code Executor (0001 - 0500)
  const executeCheatCode = (
    rawCode: string
  ): { ok: boolean; title: string; message: string } => {
    const code = rawCode.trim().padStart(4, '0');
    const def = CHEAT_CODE_MAP.get(code);
    if (!def) {
      return {
        ok: false,
        title: `Invalid Code (${code})`,
        message: 'Enter a valid 4-digit code between 0001 and 0500.',
      };
    }

    const eng = engineRef.current;
    eng?.unlockAudio();
    setHasStartedOnce(true);
    setActivatedCheats((prev) => [code, ...prev.filter((c) => c !== code)].slice(0, 16));

    const payloadStr = String(def.payload ?? '');
    const payloadNum = Number(def.payload ?? 0);

    switch (def.actionType) {
      case 'spawn_vehicle': {
        const model = getVehicleModelById(payloadStr);
        setVehicleCust((prev) => ({
          ...prev,
          selectedModelId: model.id,
          ownedModelIds: prev.ownedModelIds.includes(model.id)
            ? prev.ownedModelIds
            : [...prev.ownedModelIds, model.id],
        }));
        eng?.summonAndEnterGarageVehicle(model.id);
        break;
      }
      case 'equip_clothing': {
        const item = CLOTHING_CATALOG.find((i) => i.id === payloadStr);
        if (item) {
          setOwnedClothing((prev) =>
            prev.includes(item.id) ? prev : [...prev, item.id]
          );
          handleBuyAndEquipClothing(item.id, item.category, 0);
        }
        break;
      }
      case 'set_hair':
        handleAppearanceChange({
          ...appearance,
          hairstyle: payloadStr as PlayerAppearance['hairstyle'],
        });
        break;
      case 'set_beard':
        handleAppearanceChange({
          ...appearance,
          beardStyle: payloadStr as PlayerAppearance['beardStyle'],
        });
        break;
      case 'set_skin':
        handleAppearanceChange({ ...appearance, skinTone: payloadStr });
        break;
      case 'set_hair_color':
        handleAppearanceChange({ ...appearance, hairColor: payloadStr });
        break;
      case 'set_preset': {
        const preset = CHARACTER_PRESETS.find((p) => p.id === payloadStr);
        if (preset) {
          handleAppearanceChange({
            ...appearance,
            characterId: preset.id,
            skinTone: preset.skinTone,
            hairstyle: preset.defaultHair,
            hairColor: preset.hairColor,
            beardStyle: preset.beardStyle,
          });
        }
        break;
      }
      case 'outfit_bundle': {
        let next = { ...appearance };
        if (payloadStr === 'royal_festive') {
          next = {
            ...next,
            topId: 'top_sherwani_gold',
            bottomId: 'bot_dhoti_silk',
            shoesId: 'shoe_royal_mojari',
            hatId: 'hat_saffron_pagdi',
            watchId: 'watch_gold',
          };
        } else if (payloadStr === 'street_gangster') {
          next = {
            ...next,
            topId: 'top_leather_jacket',
            bottomId: 'bot_black_jeans',
            shoesId: 'shoe_stealth_trainers',
            sunglassesId: 'sunglass_aviator',
            watchId: 'watch_gold',
          };
        } else if (payloadStr === 'saffron_kurta_look') {
          next = {
            ...next,
            topId: 'top_saffron_kurta',
            bottomId: 'bot_dhoti_silk',
            shoesId: 'shoe_royal_mojari',
          };
        } else if (payloadStr === 'track_athlete') {
          next = {
            ...next,
            topId: 'top_track_jacket',
            bottomId: 'bot_cargo',
            shoesId: 'shoe_stealth_trainers',
            sunglassesId: 'sunglass_sport',
          };
        } else if (payloadStr === 'nawab_exec') {
          next = {
            ...next,
            topId: 'top_bandhgala',
            bottomId: 'bot_charcoal_trousers',
            shoesId: 'shoe_brown_loafers',
            watchId: 'watch_gold',
          };
        } else if (payloadStr === 'ivory_chikankari') {
          next = {
            ...next,
            topId: 'top_ivory_kurta',
            bottomId: 'bot_dhoti_silk',
            sunglassesId: 'sunglass_wayfarer',
          };
        } else if (payloadStr === 'casual_commuter') {
          next = {
            ...next,
            topId: 'top_white_shirt',
            bottomId: 'bot_indigo_jeans',
            shoesId: 'shoe_white_sneakers',
          };
        } else if (payloadStr === 'emergency_crew') {
          next = {
            ...next,
            topId: 'top_emerald_shirt',
            bottomId: 'bot_cargo',
            shoesId: 'shoe_chelsea_boots',
            watchId: 'watch_digital',
          };
        } else if (payloadStr === 'desert_offroad') {
          next = {
            ...next,
            topId: 'top_saffron_polo',
            bottomId: 'bot_cargo',
            shoesId: 'shoe_chelsea_boots',
            hatId: 'hat_fedora',
          };
        } else if (payloadStr === 'night_vip') {
          next = {
            ...next,
            topId: 'top_leather_jacket',
            bottomId: 'bot_charcoal_trousers',
            shoesId: 'shoe_brown_loafers',
            watchId: 'watch_gold',
          };
        } else if (payloadStr === 'clear_accessories') {
          next = {
            ...next,
            sunglassesId: 'sunglass_none',
            watchId: 'watch_none',
            hatId: 'hat_none',
          };
        } else if (payloadStr === 'hair_jet_black') {
          next = { ...next, hairColor: '#111827' };
        } else if (payloadStr === 'hair_silver_fox') {
          next = { ...next, hairColor: '#CBD5E1' };
        } else if (payloadStr === 'hair_chestnut') {
          next = { ...next, hairColor: '#7C2D12' };
        } else {
          const tops = CLOTHING_CATALOG.filter((i) => i.category === 'top');
          const bots = CLOTHING_CATALOG.filter((i) => i.category === 'bottom');
          next = {
            ...next,
            topId: tops[Math.floor(Math.random() * tops.length)].id,
            bottomId: bots[Math.floor(Math.random() * bots.length)].id,
          };
        }
        handleAppearanceChange(next);
        break;
      }
      case 'set_weather':
        handleSettingsChange({ ...settings, weather: payloadStr as WeatherType });
        break;
      case 'set_time':
        handleSettingsChange({
          ...settings,
          timeOfDay: payloadNum,
          autoCycleTime: false,
        });
        break;
      case 'toggle_autocycle':
        handleSettingsChange({
          ...settings,
          autoCycleTime: !settings.autoCycleTime,
        });
        break;
      case 'add_cash':
        setCash((c) => c + payloadNum);
        recordTransaction(`Cheat Credit (${code})`, payloadNum);
        break;
      case 'add_respect':
        setRespect((r) => r + payloadNum);
        break;
      case 'heal_full':
        eng?.healPlayer(100);
        break;
      case 'refill_stamina':
        eng?.refillStamina();
        break;
      case 'set_wanted':
        eng?.setWantedLevel(payloadNum);
        break;
      case 'unlock_all_clothing':
        setOwnedClothing(CLOTHING_CATALOG.map((c) => c.id));
        break;
      case 'unlock_all_vehicles':
        setVehicleCust((prev) => ({
          ...prev,
          ownedModelIds: VEHICLE_CATALOG.map((v) => v.id),
        }));
        break;
      case 'boost_friendship':
        setContacts((prev) =>
          prev.map((c) => ({
            ...c,
            friendship: Math.min(100, c.friendship + payloadNum),
          }))
        );
        break;
      case 'god_recovery':
        eng?.healPlayer(100);
        eng?.refillStamina();
        eng?.setWantedLevel(0);
        break;
      case 'teleport': {
        const [xs, zs, label] = payloadStr.split(',');
        eng?.fastTravel(parseFloat(xs), parseFloat(zs));
        showToast(`Teleported to ${label}`);
        break;
      }
      case 'vehicle_util': {
        if (payloadStr === 'repair') eng?.repairActiveVehicle();
        else if (payloadStr === 'flip') eng?.flipActiveVehicle();
        else if (payloadStr === 'boost') eng?.boostActiveVehicle();
        else if (payloadStr === 'siren') eng?.toggleSirens();
        else if (payloadStr === 'headlights') eng?.toggleHeadlights();
        else if (payloadStr === 'toggle_cam') handleToggleCameraView();
        else if (payloadStr === 'stage3') {
          const mid = vehicleCust.selectedModelId;
          handleVehicleCustomization({
            ...vehicleCust,
            engineLevel: { ...vehicleCust.engineLevel, [mid]: 3 },
          });
        }
        break;
      }
      case 'vehicle_rims': {
        const mid = hud.vehicleModelId || vehicleCust.selectedModelId;
        handleVehicleCustomization({
          ...vehicleCust,
          rimStyle: {
            ...vehicleCust.rimStyle,
            [mid]: payloadStr as 'chrome' | 'matte_black' | 'gold',
          },
        });
        break;
      }
      case 'vehicle_lights': {
        const mid = hud.vehicleModelId || vehicleCust.selectedModelId;
        handleVehicleCustomization({
          ...vehicleCust,
          headlightTint: {
            ...vehicleCust.headlightTint,
            [mid]: payloadStr as 'warm' | 'xenon' | 'amber',
          },
        });
        break;
      }
      case 'vehicle_paint': {
        const mid = hud.vehicleModelId || vehicleCust.selectedModelId;
        handleVehicleCustomization({
          ...vehicleCust,
          paintColors: { ...vehicleCust.paintColors, [mid]: payloadStr },
        });
        break;
      }
      case 'trigger_fire':
        eng?.triggerFire();
        break;
      case 'dispatch_ambulance':
        eng?.dispatchAmbulance();
        break;
      case 'dispatch_fire':
        eng?.dispatchFireEngine();
        break;
      case 'extinguish_fires':
        eng?.extinguishAllFires();
        break;
      case 'dismiss_companion':
        eng?.dismissCompanion();
        break;
      case 'summon_companion': {
        const contact = contacts.find((c) => c.id === payloadStr);
        if (contact) eng?.summonCompanion(contact);
        break;
      }
      case 'start_mission':
        eng?.startMission(payloadStr);
        setActiveMenu('none');
        break;
      case 'toggle_buff': {
        const msg = eng?.toggleBuff(
          payloadStr as 'super_jump' | 'super_sprint' | 'infinite_stamina' | 'traffic'
        );
        if (msg) showToast(msg);
        break;
      }
      case 'set_music':
        setActiveMusicTrack(payloadNum);
        eng?.setMusicTrack(payloadNum);
        break;
      case 'reset_player':
        eng?.fastTravel(0, -215);
        break;
      case 'exit_interior':
        eng?.exitInteriorIfAny();
        break;
    }

    return {
      ok: true,
      title: `Code ${code} Activated · ${def.title}`,
      message: def.description,
    };
  };

  const formatTime = (h: number) => {
    const hrs = Math.floor(h) % 24;
    const mins = Math.floor((h % 1) * 60);
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}`;
  };

  const cycleWeather = () => {
    const order: WeatherType[] = ['clear', 'cloudy', 'fog', 'rain'];
    const idx = order.indexOf(settings.weather);
    const nextW = order[(idx + 1) % order.length];
    handleSettingsChange({ ...settings, weather: nextW });
    showToast(`Weather: ${nextW.toUpperCase()}`);
  };

  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#0B0E14] select-none">
      {/* Dedicated Full-Screen WebGL Mount Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Offline PWA Status Indicator */}
      <OfflineIndicator />

      {/* Non-blocking Portrait Orientation Hint on Mobile */}
      {isPortraitMobile && !portraitHintDismissed && (
        <div className="fixed bottom-3 left-1/2 z-50 flex w-[92vw] max-w-sm -translate-x-1/2 items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-[#0B0E14]/95 px-3 py-2 text-xs text-slate-100 shadow-xl">
          <div className="flex items-center gap-2">
            <RotateCw className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Rotate to landscape for best full-screen view</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void requestFullscreenLandscape()}
              className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
            >
              Landscape
            </button>
            <button
              type="button"
              onClick={() => setPortraitHintDismissed(true)}
              className="rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Dismiss orientation hint"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Fallback Banner if WebGL Context Lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0E14] p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-amber-400">
            Graphics Context Interrupted
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            Your device paused the 3D renderer. Reload to restore Ayodhya GTA Edition.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            Reload Game
          </button>
        </div>
      )}

      {/* IN-GAME HUD & TRANSPARENT TOUCH CONTROLS */}
      {activeMenu === 'none' && (
        <>
          <TouchControlsOverlay
            engineRef={engineRef}
            hud={hud}
            virtualJoystickEnabled={settings.virtualJoystick}
            onOpenShop={handleOpenShopFromWorld}
            onToggleCameraView={handleToggleCameraView}
          />

          {/* Top-Left: Radar Minimap & Health / Wanted Status */}
          <div className="pointer-events-auto fixed left-3 top-3 z-20 flex flex-col gap-1.5 sm:left-4 sm:top-4">
            <RadarMinimap
              hud={hud}
              onOpenMap={() => openModalFrom('map', 'none')}
            />
            {/* Compact Health & Wanted Stars Strip */}
            <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-black/55 px-2.5 py-1">
              <Heart className="h-3.5 w-3.5 shrink-0 text-emerald-400 fill-current" />
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/15 sm:w-20">
                <div
                  className={`h-full transition-all ${
                    hud.health > 35 ? 'bg-emerald-400' : 'bg-red-500'
                  }`}
                  style={{ width: `${hud.health}%` }}
                />
              </div>
              <span className="font-mono-tabular text-[10px] font-bold text-white">
                {hud.health}
              </span>
              {hud.wantedLevel > 0 && (
                <div className="flex items-center gap-0.5 border-l border-white/15 pl-1.5">
                  {Array.from({ length: hud.wantedLevel }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-3 w-3 text-red-400 fill-current"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Top-Center: Active Mission, Fire Alert & Toast Banner */}
          <div className="pointer-events-none fixed left-1/2 top-3 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5 sm:top-4 sm:gap-2">
            {hud.activeMission && (
              <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-amber-400/45 bg-black/60 px-3 py-1.5 shadow-lg sm:gap-3 sm:px-4 sm:py-2">
                <div>
                  <div className="text-[10px] font-semibold text-amber-400 sm:text-[11px]">
                    {hud.activeMission.title} · Step{' '}
                    {hud.activeMission.stepIndex + 1}/
                    {hud.activeMission.totalSteps}
                  </div>
                  <div className="text-[11px] font-semibold text-white sm:text-xs">
                    {hud.activeMission.stepLabel}
                  </div>
                </div>
                <div className="border-l border-white/15 pl-2.5 text-right font-mono-tabular sm:pl-3">
                  <div className="text-xs font-bold text-amber-300">
                    {hud.activeMission.distanceM}m
                  </div>
                  {hud.activeMission.timeRemainingSec !== null && (
                    <div className="text-[11px] text-red-300">
                      {hud.activeMission.timeRemainingSec}s
                    </div>
                  )}
                </div>
              </div>
            )}

            {hud.activeFireDistanceM !== null && (
              <div className="flex items-center gap-1.5 rounded-xl border border-orange-400/50 bg-orange-950/80 px-3 py-1 text-[11px] font-semibold text-orange-200 shadow">
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                <span>
                  Fire Alert · {hud.activeFireDistanceM}m away
                </span>
              </div>
            )}

            {hud.missionBanner && (
              <div
                className={`rounded-xl border px-4 py-2 text-center shadow-lg ${
                  hud.missionBanner.type === 'success'
                    ? 'border-emerald-400/50 bg-[#0A1A14]/90 text-emerald-200'
                    : hud.missionBanner.type === 'fail'
                      ? 'border-red-400/50 bg-[#1A0D10]/90 text-red-200'
                      : 'border-amber-400/50 bg-[#0B0E14]/90 text-amber-200'
                }`}
              >
                <div className="font-display text-sm font-bold">
                  {hud.missionBanner.title}
                </div>
                <div className="text-xs opacity-90">
                  {hud.missionBanner.subtitle}
                </div>
              </div>
            )}

            {toastMsg && (
              <div className="rounded-xl border border-white/20 bg-black/70 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg">
                {toastMsg}
              </div>
            )}
          </div>

          {/* Top-Right: Cash, Time & Quick HUD Action Bar */}
          <div className="pointer-events-auto fixed right-3 top-3 z-20 flex flex-col items-end gap-1.5 sm:right-4 sm:top-4 sm:gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/55 px-3 py-1.5 shadow-lg sm:px-3.5 sm:py-2">
              <span className="font-mono-tabular text-xs font-bold text-emerald-400 sm:text-sm">
                ₹{cash.toLocaleString()}
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold text-amber-300 sm:text-xs">
                {formatTime(hud.timeOfDay)}
              </span>
              <span className="hidden text-slate-500 sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular hidden text-xs text-slate-300 sm:inline">
                {hud.fps} FPS
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => openModalFrom('phone', 'none')}
                title="Smartphone (P)"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/45 bg-black/55 text-amber-300 hover:bg-black/75 sm:h-10 sm:w-10"
              >
                <Smartphone className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('cheats', 'none')}
                title="Cheat Terminal (0001-0500)"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:h-10 sm:w-10"
              >
                <Terminal className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('properties', 'none')}
                title="Homes & Businesses"
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:flex sm:h-10 sm:w-10"
              >
                <Building2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleCameraView}
                title="Switch 1st / 3rd Person View (V)"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border bg-black/50 sm:h-10 sm:w-10 ${
                  hud.cameraViewMode === 'first_person'
                    ? 'border-sky-400 text-sky-300'
                    : 'border-white/20 text-slate-200 hover:border-amber-400/60'
                }`}
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cycleWeather}
                title="Cycle Weather (Clear / Cloudy / Fog / Rain)"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:h-10 sm:w-10"
              >
                {settings.weather === 'rain' ? (
                  <CloudRain className="h-4 w-4 text-sky-400" />
                ) : settings.weather === 'cloudy' ? (
                  <Cloud className="h-4 w-4 text-slate-300" />
                ) : settings.weather === 'fog' ? (
                  <CloudFog className="h-4 w-4 text-slate-300" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                title={isFullscreen ? 'Exit Fullscreen' : 'Full-Screen Landscape'}
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:flex sm:h-10 sm:w-10"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4 text-amber-300" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('sensitivity', 'none')}
                title="Sensitivity Settings"
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:flex sm:h-10 sm:w-10"
              >
                <Sliders className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('map', 'none')}
                title="World Map (M)"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:h-10 sm:w-10"
              >
                <Compass className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('missions', 'none')}
                title="Missions"
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:flex sm:h-10 sm:w-10"
              >
                <Target className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('garage', 'none')}
                title="Showroom & Garage"
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:flex sm:h-10 sm:w-10"
              >
                <Wrench className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openModalFrom('clothing', 'none')}
                title="Clothing Shop"
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-slate-200 hover:border-amber-400/60 sm:flex sm:h-10 sm:w-10"
              >
                <Shirt className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveMenu('pause')}
                title="Pause Menu (Esc)"
                className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/50 bg-black/60 px-2.5 text-xs font-semibold text-amber-300 hover:bg-black/80 sm:h-10 sm:px-3"
              >
                <Pause className="h-4 w-4" />
                <span className="hidden sm:inline">Pause</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* MAIN MENU, PAUSE & ALL MODALS */}
      {activeMenu === 'main' && (
        <MainMenuModal
          hasStartedOnce={hasStartedOnce}
          cash={cash}
          respect={respect}
          activeCity={hud.currentCityName}
          onPlay={handlePlay}
          onNewGame={handleNewGame}
          onNavigate={(screen) => {
            if (screen === 'properties') setPropertyInitialTab('properties');
            openModalFrom(screen, 'main');
          }}
          onEnterFullscreen={() => void toggleFullscreen()}
        />
      )}

      {activeMenu === 'pause' && (
        <PauseMenuModal
          cityName={hud.currentCityName}
          cash={cash}
          respect={respect}
          isFullscreen={isFullscreen}
          onResume={() => setActiveMenu('none')}
          onToggleFullscreen={() => void toggleFullscreen()}
          onNavigate={(screen) => {
            if (screen === 'main') {
              setActiveMenu('main');
            } else {
              if (screen === 'properties') setPropertyInitialTab('properties');
              openModalFrom(screen, 'pause');
            }
          }}
        />
      )}

      {activeMenu === 'character' && (
        <CharacterSelectModal
          appearance={appearance}
          onChange={handleAppearanceChange}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'clothing' && (
        <ClothingShopModal
          appearance={appearance}
          ownedIds={ownedClothing}
          cash={cash}
          onBuyAndEquip={handleBuyAndEquipClothing}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'garage' && (
        <GarageModal
          customization={vehicleCust}
          cash={cash}
          activeVehicleHealth={hud.vehicleHealth}
          onUpdate={handleVehicleCustomization}
          onSummonAndDrive={handleSummonAndDrive}
          onRepairVehicle={() => {
            engineRef.current?.repairActiveVehicle();
            showToast('Vehicle Repaired to 100%!');
          }}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'map' && (
        <WorldMapModal
          playerX={hud.x}
          playerZ={hud.z}
          activeWaypoint={hud.waypoint}
          onFastTravel={(x, z, label) => {
            setHasStartedOnce(true);
            engineRef.current?.unlockAudio();
            engineRef.current?.fastTravel(x, z);
            setActiveMenu('none');
            showToast(`Arrived at ${label}`);
          }}
          onSetWaypoint={(x, z, label) => {
            engineRef.current?.setWaypoint(x, z, label);
            setActiveMenu('none');
            showToast(`GPS Waypoint set: ${label}`);
          }}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'missions' && (
        <MissionsModal
          activeMissionId={hud.activeMission?.id ?? null}
          completedIds={completedMissions}
          onStartMission={(id) => {
            setHasStartedOnce(true);
            engineRef.current?.unlockAudio();
            engineRef.current?.startMission(id);
            setActiveMenu('none');
          }}
          onCancelMission={() => {
            engineRef.current?.cancelMission();
            showToast('Mission abandoned');
          }}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'phone' && (
        <SmartphoneModal
          cash={cash}
          currentCityName={hud.currentCityName}
          playerX={hud.x}
          playerZ={hud.z}
          contacts={contacts}
          messages={messages}
          photos={photos}
          socialPosts={socialPosts}
          notifications={notifications}
          activeCompanionName={hud.activeCompanionName}
          settings={settings}
          activeMusicTrack={activeMusicTrack}
          onUpdateSettings={handleSettingsChange}
          onCapturePhoto={handleCapturePhoto}
          onSendMessage={handleSendMessage}
          onCallEmergency={handleCallEmergency}
          onSummonCompanion={(contact) => {
            setHasStartedOnce(true);
            engineRef.current?.unlockAudio();
            engineRef.current?.summonCompanion(contact);
          }}
          onDismissCompanion={() => engineRef.current?.dismissCompanion()}
          onSetWaypoint={(x, z, label) => {
            setHasStartedOnce(true);
            engineRef.current?.setWaypoint(x, z, label);
            showToast(`GPS pinned: ${label}`);
          }}
          onSelectMusicTrack={(t) => {
            setActiveMusicTrack(t);
            engineRef.current?.setMusicTrack(t);
          }}
          onToggleLikePost={(postId) => {
            setSocialPosts((prev) =>
              prev.map((p) =>
                p.id === postId
                  ? {
                      ...p,
                      likedByPlayer: !p.likedByPlayer,
                      likes: p.likedByPlayer ? p.likes - 1 : p.likes + 1,
                    }
                  : p
              )
            );
          }}
          onCreateSocialPost={(caption, photoUrl) => {
            const newPost: SocialPost = {
              id: `post_${Date.now()}`,
              authorName:
                CHARACTER_PRESETS.find((c) => c.id === appearance.characterId)
                  ?.name ?? 'Raghav Singh',
              authorRole: `Explorer · ${hud.currentCityName}`,
              city: hud.currentCityName,
              caption,
              likes: 1,
              likedByPlayer: true,
              photoUrl,
            };
            setSocialPosts((prev) => [newPost, ...prev]);
          }}
          onClearNotifications={() => setNotifications([])}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'cheats' && (
        <CheatTerminalModal
          activatedHistory={activatedCheats}
          onExecuteCode={executeCheatCode}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'properties' && (
        <PropertyBusinessModal
          cash={cash}
          ownedProperties={ownedProperties}
          propertyDecor={propertyDecor}
          ownedBusinesses={ownedBusinesses}
          transactions={transactions}
          initialTab={propertyInitialTab}
          onBuyProperty={handleBuyProperty}
          onEnterProperty={handleEnterProperty}
          onUpdatePropertyDecor={handleUpdatePropertyDecor}
          onBuyBusiness={handleBuyBusiness}
          onCollectBusinessIncome={() => {
            const totalIncome = BUSINESSES.filter((b) =>
              ownedBusinesses.includes(b.id)
            ).reduce((acc, b) => acc + b.incomePerCycle, 0);
            if (totalIncome > 0) {
              setCash((c) => c + totalIncome);
              recordTransaction('Manual Business Dividend Collection', totalIncome);
              showToast(`Collected +₹${totalIncome.toLocaleString()}`);
            }
          }}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}

      {activeMenu === 'sensitivity' && (
        <SensitivityModal
          sensitivity={settings.sensitivity}
          onChange={handleSensitivityChange}
          onClose={() => {
            if (sensitivityFromSettings) {
              setSensitivityFromSettings(false);
              setActiveMenu('settings');
            } else {
              setActiveMenu(returnMenu);
            }
          }}
        />
      )}

      {activeMenu === 'settings' && (
        <SettingsModal
          settings={settings}
          ultraSupported={hud.ultraSupported}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onOpenSensitivity={() => {
            setSensitivityFromSettings(true);
            setActiveMenu('sensitivity');
          }}
          onChange={handleSettingsChange}
          onClose={() => setActiveMenu(returnMenu)}
        />
      )}
    </div>
  );
}

export default function App() {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/admin');

  return (
    <ErrorBoundary>
      {isAdminRoute ? <AdminDashboard /> : <GameApp />}
    </ErrorBoundary>
  );
}
