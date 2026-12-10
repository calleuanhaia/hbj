import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Bot,
  Building2,
  Check,
  Clock,
  Cpu,
  Edit3,
  Factory,
  GripVertical,
  Lock,
  PackageOpen,
  Sliders,
  Sparkles,
  Store,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  playTycoonClickSfx,
  playTycoonFranchiseSfx,
  playTycoonSaleSfx,
  playTycoonUpgradeSfx,
  playUiTick,
} from '../game/audio';
import {
  activateVipRushOrder,
  buyBenchAutoBot,
  buyBenchUpgrade,
  buyFacilityUpgrade,
  buyRobotUnits,
  buyTechMultiplier,
  canExpandFranchise,
  computeOfflineEarnings,
  DEFAULT_SHOP_NAME,
  ELECTRONIC_DEVICES,
  ElectronicsTycoonState,
  equipRobotModToSlot,
  expandFranchise,
  FACILITY_UPGRADES,
  formatBigCash,
  formatCraftDuration,
  formatOfflineDuration,
  getActiveAutoBenchCount,
  getBenchClickCashValue,
  getBenchMilestoneMultiplier,
  getBenchRepairPower,
  getBenchSaleValue,
  getBenchState,
  getBenchUpgradeCost,
  getChipCrateRewardAmount,
  getDeviceDefById,
  getEquippedModCount,
  getEquippedModLevel,
  getFranchiseUnlockThreshold,
  getGlobalMultiplier,
  getMaxAffordableRobotCount,
  getNextBenchMilestone,
  getNextLockedDevice,
  getRobotCapPerUnit,
  getRobotLoadoutSlotCount,
  getRobotModDef,
  getRobotModPrimaryValue,
  getRobotModSecondaryValue,
  getRobotModUpgradeCost,
  getRobotUnitCost,
  getRobotUnitIncomePerSec,
  getShopTierLabel,
  getTotalIncomePerSec,
  getTotalRobotCap,
  getTotalRobotCount,
  getUnlockedBenchCount,
  getVipRushMultiplier,
  getWorkbenchToolName,
  hasFacility,
  loadTycoonState,
  MAX_CRAFTING_BAYS,
  MAX_MOD_LEVEL,
  MAX_ROBOT_LOADOUT_SLOTS,
  openChipCrate,
  performBenchRepairClick,
  ROBOT_MOD_DEFS,
  ROBOT_UNITS,
  RobotModDef,
  RobotModId,
  RobotUnitId,
  sanitizeShopName,
  saveTycoonState,
  startCraftRobotMod,
  stepTycoonTickDetailed,
  swapRobotModSlots,
  TECH_MULTIPLIERS,
  unequipRobotModSlot,
  unlockElectronicBench,
  upgradeOwnedRobotMod,
} from '../game/electronicsTycoonEngine';

interface ElectronicsTycoonModalProps {
  onClose: () => void;
}

type WorkshopArea = 'shop' | 'robotics_lab';
type UpgradeTab = 'benches' | 'robots' | 'tech' | 'franchise';
type ModCatalogFilter = 'all' | 'specific' | 'synergy' | 'owned';
type RobotBulkQty = 1 | 10 | 'max';

interface FloatingGainPopup {
  id: number;
  label: string;
  isSale: boolean;
  slotIndex: number;
}

const POPUP_SLOT_CLASSES = [
  'left-[22%] top-[24%]',
  'left-[50%] top-[18%]',
  'left-[76%] top-[26%]',
  'left-[34%] top-[34%]',
  'left-[66%] top-[22%]',
] as const;

const SHOP_NAME_SUGGESTIONS = [
  "Julia's Electronics",
  'Circuit Spark Repairs',
  'Neon Volt Tech Shop',
  'Pixel & Solder Factory',
] as const;

function DeviceSvg({
  deviceId,
  accentColor,
  sizeClass = 'w-24 h-16',
}: {
  deviceId: string;
  accentColor: string;
  sizeClass?: string;
}) {
  switch (deviceId) {
    case 'drifted_controller':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <path
            d="M24 24 C34 16, 86 16, 96 24 L108 58 C111 69, 97 76, 88 67 L76 54 L44 54 L32 67 C23 76, 9 69, 12 58 Z"
            fill="#1e293b"
            stroke={accentColor}
            strokeWidth="3"
          />
          <rect x="28" y="33" width="14" height="5" fill="#94a3b8" />
          <rect x="32.5" y="28.5" width="5" height="14" fill="#94a3b8" />
          <circle cx="48" cy="46" r="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
          <circle cx="72" cy="46" r="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="84" cy="31" r="3" fill="#4ade80" />
          <circle cx="91" cy="37" r="3" fill="#e11d48" />
        </svg>
      );
    case 'wireless_earbuds':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="28" y="16" width="64" height="52" rx="14" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <line x1="28" y1="34" x2="92" y2="34" stroke={accentColor} strokeWidth="2" />
          <circle cx="46" cy="27" r="6" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="74" cy="27" r="6" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
          <rect x="44" y="34" width="4" height="18" fill="#cbd5e1" />
          <rect x="72" y="34" width="4" height="18" fill="#cbd5e1" />
          <circle cx="60" cy="52" r="3" fill="#4ade80" />
        </svg>
      );
    case 'mech_keyboard':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="10" y="24" width="100" height="40" rx="3" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <rect x="18" y="31" width="12" height="7" fill="#475569" />
          <rect x="33" y="31" width="12" height="7" fill="#475569" />
          <rect x="48" y="31" width="12" height="7" fill="#818cf8" />
          <rect x="63" y="31" width="12" height="7" fill="#475569" />
          <rect x="78" y="31" width="24" height="7" fill="#e11d48" />
          <rect x="18" y="42" width="18" height="7" fill="#475569" />
          <rect x="39" y="42" width="40" height="7" fill="#38bdf8" />
          <rect x="82" y="42" width="20" height="7" fill="#475569" />
          <rect x="18" y="53" width="84" height="4" fill="#4ade80" />
        </svg>
      );
    case 'cracked_phone':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="38" y="8" width="44" height="68" rx="4" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <rect x="43" y="15" width="34" height="52" fill="#1e293b" />
          <path d="M46 20 L65 39 L53 47 L72 64" fill="none" stroke="#fda4af" strokeWidth="2.2" />
          <path d="M65 39 L75 31" fill="none" stroke="#fda4af" strokeWidth="1.6" />
          <rect x="54" y="10.5" width="12" height="2" fill="#64748b" />
        </svg>
      );
    case 'smartwatch_ultra':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="46" y="6" width="28" height="16" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <rect x="46" y="62" width="28" height="16" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <rect x="36" y="19" width="48" height="46" rx="8" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <circle cx="60" cy="42" r="13" fill="none" stroke="#facc15" strokeWidth="3" />
          <path d="M60 33 L60 42 L67 46" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'eink_reader':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="30" y="10" width="60" height="64" rx="4" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <rect x="37" y="16" width="46" height="48" fill="#cbd5e1" />
          <rect x="43" y="23" width="34" height="4" fill="#334155" />
          <rect x="43" y="31" width="28" height="3" fill="#475569" />
          <rect x="43" y="38" width="32" height="3" fill="#475569" />
          <rect x="43" y="45" width="22" height="3" fill="#475569" />
        </svg>
      );
    case 'retro_console':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="16" y="22" width="88" height="44" fill="#334155" stroke={accentColor} strokeWidth="3" />
          <rect x="24" y="28" width="72" height="14" fill="#0f172a" />
          <rect x="44" y="14" width="32" height="12" fill="#475569" stroke="#f59e0b" strokeWidth="2" />
          <rect x="26" y="50" width="16" height="8" fill="#e11d48" />
          <rect x="46" y="50" width="16" height="8" fill="#facc15" />
          <circle cx="84" cy="54" r="5" fill="#4ade80" />
        </svg>
      );
    case 'studio_dj_mixer':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="14" y="18" width="92" height="50" fill="#18181b" stroke={accentColor} strokeWidth="3" />
          <circle cx="34" cy="40" r="13" fill="#09090b" stroke="#fbbf24" strokeWidth="2.5" />
          <circle cx="86" cy="40" r="13" fill="#09090b" stroke="#38bdf8" strokeWidth="2.5" />
          <rect x="53" y="26" width="4" height="22" fill="#334155" />
          <rect x="63" y="26" width="4" height="22" fill="#334155" />
          <rect x="51" y="34" width="8" height="4" fill="#4ade80" />
          <rect x="46" y="56" width="28" height="5" fill="#e11d48" />
        </svg>
      );
    case 'vr_headset':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <path d="M16 32 L30 24 L90 24 L104 32 L104 52 L88 60 L66 56 L60 50 L54 56 L32 60 L16 52 Z" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <rect x="24" y="30" width="72" height="18" rx="4" fill="#0f172a" stroke="#c084fc" strokeWidth="2" />
          <circle cx="44" cy="39" r="5" fill="#38bdf8" />
          <circle cx="76" cy="39" r="5" fill="#38bdf8" />
        </svg>
      );
    case 'handheld_deck':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="10" y="22" width="100" height="42" rx="10" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <rect x="34" y="28" width="52" height="30" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <rect x="18" y="34" width="10" height="4" fill="#cbd5e1" />
          <rect x="21" y="31" width="4" height="10" fill="#cbd5e1" />
          <circle cx="96" cy="36" r="3" fill="#4ade80" />
          <circle cx="102" cy="42" r="3" fill="#facc15" />
          <rect x="40" y="36" width="24" height="4" fill="#4ade80" />
          <rect x="40" y="44" width="38" height="3" fill="#f59e0b" />
        </svg>
      );
    case 'gaming_laptop':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <polygon points="24,14 96,14 92,50 28,50" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <rect x="33" y="20" width="54" height="24" fill="#132a24" />
          <path d="M40 36 L52 26 L62 33 L76 23" fill="none" stroke="#4ade80" strokeWidth="2.5" />
          <polygon points="26,50 94,50 108,70 12,70" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
          <rect x="28" y="55" width="64" height="6" fill="#e11d48" opacity="0.85" />
        </svg>
      );
    case 'oled_monitor':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <path d="M14 18 Q60 24 106 18 L106 54 Q60 60 14 54 Z" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <path d="M22 26 Q60 32 98 26" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
          <rect x="54" y="56" width="12" height="12" fill="#334155" />
          <rect x="38" y="68" width="44" height="6" fill="#475569" />
        </svg>
      );
    case 'mirrorless_cam':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="18" y="22" width="84" height="46" rx="4" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <polygon points="44,22 50,12 70,12 76,22" fill="#334155" stroke={accentColor} strokeWidth="2" />
          <circle cx="60" cy="45" r="17" fill="#0f172a" stroke="#facc15" strokeWidth="3" />
          <circle cx="60" cy="45" r="9" fill="#1d4ed8" />
          <circle cx="63" cy="42" r="3" fill="#bae6fd" />
          <rect x="26" y="16" width="12" height="6" fill="#fb923c" />
        </svg>
      );
    case 'arcade_cabinet':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <polygon points="38,8 82,8 86,20 78,24 84,42 84,76 36,76 36,42 42,24 34,20" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <rect x="42" y="11" width="36" height="8" fill="#facc15" />
          <rect x="44" y="24" width="32" height="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <rect x="40" y="45" width="40" height="6" fill="#e11d48" />
          <circle cx="50" cy="46" r="2.5" fill="#facc15" />
          <circle cx="68" cy="48" r="2.5" fill="#4ade80" />
        </svg>
      );
    case 'rtx_gpu':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="10" y="22" width="100" height="40" fill="#1e1b2e" stroke={accentColor} strokeWidth="3" />
          <circle cx="32" cy="42" r="12" fill="#0f172a" stroke="#a78bfa" strokeWidth="2.5" />
          <circle cx="60" cy="42" r="12" fill="#0f172a" stroke="#a78bfa" strokeWidth="2.5" />
          <circle cx="88" cy="42" r="12" fill="#0f172a" stroke="#a78bfa" strokeWidth="2.5" />
          <circle cx="32" cy="42" r="3" fill="#facc15" />
          <circle cx="60" cy="42" r="3" fill="#facc15" />
          <circle cx="88" cy="42" r="3" fill="#facc15" />
          <rect x="22" y="62" width="44" height="6" fill="#f59e0b" />
        </svg>
      );
    case 'smart_home_hub':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <polygon points="60,12 96,34 86,34 86,68 34,68 34,34 24,34" fill="#13232c" stroke={accentColor} strokeWidth="3" />
          <circle cx="60" cy="48" r="10" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
          <circle cx="60" cy="48" r="4" fill="#4ade80" />
          <path d="M46 28 Q60 18 74 28" fill="none" stroke="#facc15" strokeWidth="2.5" />
        </svg>
      );
    case 'auto_drone':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <line x1="22" y1="22" x2="98" y2="58" stroke="#64748b" strokeWidth="4" />
          <line x1="98" y1="22" x2="22" y2="58" stroke="#64748b" strokeWidth="4" />
          <rect x="44" y="28" width="32" height="24" rx="5" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <circle cx="60" cy="40" r="6" fill="#34d399" />
          <ellipse cx="22" cy="22" rx="14" ry="4" fill="#38bdf8" opacity="0.85" />
          <ellipse cx="98" cy="22" rx="14" ry="4" fill="#38bdf8" opacity="0.85" />
          <ellipse cx="22" cy="58" rx="14" ry="4" fill="#38bdf8" opacity="0.85" />
          <ellipse cx="98" cy="58" rx="14" ry="4" fill="#38bdf8" opacity="0.85" />
        </svg>
      );
    case 'ebike_controller':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="20" y="22" width="80" height="42" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <path d="M58 28 L48 44 L60 44 L54 58 L72 40 L60 40 Z" fill="#facc15" />
          <line x1="28" y1="22" x2="28" y2="12" stroke="#ef4444" strokeWidth="4" />
          <line x1="38" y1="22" x2="38" y2="12" stroke="#38bdf8" strokeWidth="4" />
          <line x1="88" y1="22" x2="88" y2="12" stroke="#4ade80" strokeWidth="4" />
        </svg>
      );
    case 'holo_projector':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <polygon points="32,68 88,68 78,50 42,50" fill="#1e293b" stroke={accentColor} strokeWidth="3" />
          <polygon points="46,50 74,50 90,14 30,14" fill="#22d3ee" opacity="0.24" />
          <polygon points="60,18 74,30 60,42 46,30" fill="none" stroke="#fde047" strokeWidth="2.5" />
          <circle cx="60" cy="30" r="4" fill="#22d3ee" />
        </svg>
      );
    case 'neural_synth':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="16" y="18" width="88" height="48" fill="#1f122b" stroke={accentColor} strokeWidth="3" />
          <path d="M24 38 Q36 22 48 38 T72 38 T96 38" fill="none" stroke="#e879f9" strokeWidth="3" />
          <rect x="24" y="50" width="8" height="12" fill="#f8fafc" />
          <rect x="35" y="50" width="8" height="12" fill="#f8fafc" />
          <rect x="46" y="50" width="8" height="12" fill="#f8fafc" />
          <rect x="57" y="50" width="8" height="12" fill="#f8fafc" />
          <rect x="68" y="50" width="8" height="12" fill="#f8fafc" />
          <rect x="79" y="50" width="8" height="12" fill="#f8fafc" />
        </svg>
      );
    case 'ai_server':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="18" y="12" width="84" height="60" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <rect x="24" y="18" width="72" height="12" fill="#1e293b" />
          <rect x="24" y="36" width="72" height="12" fill="#1e293b" />
          <rect x="24" y="54" width="72" height="12" fill="#1e293b" />
          <circle cx="32" cy="24" r="3" fill="#2dd4bf" />
          <circle cx="32" cy="42" r="3" fill="#4ade80" />
          <circle cx="32" cy="60" r="3" fill="#facc15" />
          <rect x="44" y="22" width="44" height="4" fill="#334155" />
          <rect x="44" y="40" width="44" height="4" fill="#334155" />
          <rect x="44" y="58" width="44" height="4" fill="#334155" />
        </svg>
      );
    case 'fusion_reactor':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <circle cx="60" cy="42" r="26" fill="#1f1022" stroke={accentColor} strokeWidth="3.5" />
          <ellipse cx="60" cy="42" rx="22" ry="9" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <ellipse cx="60" cy="42" rx="9" ry="22" fill="none" stroke="#facc15" strokeWidth="2.5" />
          <circle cx="60" cy="42" r="7" fill="#fb7185" />
        </svg>
      );
    case 'orbital_array':
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <rect x="10" y="26" width="32" height="28" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="2" />
          <rect x="78" y="26" width="32" height="28" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="2" />
          <line x1="26" y1="26" x2="26" y2="54" stroke="#60a5fa" strokeWidth="1.5" />
          <line x1="94" y1="26" x2="94" y2="54" stroke="#60a5fa" strokeWidth="1.5" />
          <circle cx="60" cy="40" r="14" fill="#0f172a" stroke={accentColor} strokeWidth="3" />
          <path d="M50 20 Q60 10 70 20" fill="none" stroke="#fde047" strokeWidth="2.5" />
          <circle cx="60" cy="40" r="5" fill="#fde047" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 84" className={`${sizeClass} drop-shadow-[0_4px_0_rgba(0,0,0,0.45)]`} aria-hidden="true">
          <polygon points="60,8 96,26 96,58 60,76 24,58 24,26" fill="#17152b" stroke={accentColor} strokeWidth="3" />
          <polygon points="60,18 84,30 84,54 60,66 36,54 36,30" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <circle cx="60" cy="42" r="10" fill="#facc15" />
          <circle cx="60" cy="42" r="4" fill="#0e1016" />
        </svg>
      );
  }
}

function RobotSpriteSvg({
  unitId,
  accentColor,
  sizeClass = 'w-11 h-11',
}: {
  unitId: RobotUnitId;
  accentColor: string;
  sizeClass?: string;
}) {
  switch (unitId) {
    case 'scanner_drone':
    case 'laser_calibrator':
    case 'orbital_fabricator':
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} aria-hidden="true">
          <rect x="8" y="8" width="12" height="3" fill="#94a3b8" />
          <rect x="28" y="8" width="12" height="3" fill="#94a3b8" />
          <circle cx="24" cy="24" r="11" fill="#1e293b" stroke={accentColor} strokeWidth="2.5" />
          <circle cx="24" cy="24" r="4.5" fill={accentColor} />
          <path d="M18 35 L14 43 M30 35 L34 43" stroke="#64748b" strokeWidth="2.5" />
        </svg>
      );
    case 'conveyor_arm':
    case 'micro_tweezers_bot':
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} aria-hidden="true">
          <rect x="10" y="36" width="28" height="8" fill="#334155" stroke={accentColor} strokeWidth="2" />
          <path d="M22 36 L14 22 L28 12 L37 18" fill="none" stroke={accentColor} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14" cy="22" r="3.5" fill="#facc15" />
          <circle cx="28" cy="12" r="3.5" fill="#facc15" />
          <path d="M37 14 L43 18 L37 22" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
        </svg>
      );
    case 'pcb_printer':
    case 'diag_server':
    case 'cleanroom_droid':
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} aria-hidden="true">
          <rect x="11" y="10" width="26" height="30" fill="#0f172a" stroke={accentColor} strokeWidth="2.5" />
          <rect x="15" y="15" width="18" height="8" fill="#1e293b" />
          <rect x="17" y="17" width="6" height="4" fill={accentColor} />
          <rect x="25" y="17" width="6" height="4" fill="#facc15" />
          <rect x="16" y="28" width="16" height="3" fill="#475569" />
          <rect x="16" y="33" width="10" height="3" fill={accentColor} />
        </svg>
      );
    case 'nano_swarm':
    case 'cryo_assembler':
    case 'quantum_forge':
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} aria-hidden="true">
          <polygon points="24,6 40,16 40,32 24,42 8,32 8,16" fill="#18122b" stroke={accentColor} strokeWidth="2.5" />
          <circle cx="24" cy="24" r="7" fill={accentColor} />
          <rect x="19" y="22" width="4" height="4" fill="#0e1016" />
          <rect x="25" y="22" width="4" height="4" fill="#0e1016" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} aria-hidden="true">
          <line x1="24" y1="6" x2="24" y2="12" stroke="#facc15" strokeWidth="2.5" />
          <circle cx="24" cy="5" r="2.5" fill="#facc15" />
          <rect x="13" y="12" width="22" height="17" fill="#1e293b" stroke={accentColor} strokeWidth="2.5" />
          <rect x="18" y="18" width="4" height="4" fill={accentColor} />
          <rect x="26" y="18" width="4" height="4" fill={accentColor} />
          <rect x="15" y="31" width="18" height="11" fill="#334155" stroke={accentColor} strokeWidth="2" />
          <rect x="8" y="32" width="6" height="4" fill="#94a3b8" />
          <rect x="34" y="32" width="6" height="4" fill="#94a3b8" />
        </svg>
      );
  }
}

function getRobotMotionClass(unitId: RobotUnitId): string {
  if (
    unitId === 'scanner_drone' ||
    unitId === 'laser_calibrator' ||
    unitId === 'orbital_fabricator'
  ) {
    return 'tycoon-drone-hover';
  }
  if (unitId === 'conveyor_arm' || unitId === 'micro_tweezers_bot') {
    return 'tycoon-arm-swing';
  }
  return 'tycoon-bot-bob';
}

function formatModEffectLine(def: RobotModDef, level: number): string {
  const primary = getRobotModPrimaryValue(def.id, level);
  const secondary = getRobotModSecondaryValue(def.id, level);
  switch (def.id) {
    case 'cap_breaker_firmware':
      return `+${primary} Robot Cap per Type`;
    case 'rush_capacitor':
      return `${primary}x VIP Rush Multiplier`;
    case 'overclock_bus':
      return `+${Math.round(primary * 100)}% All Robots per Equipped Mod`;
    case 'bench_autobot_ai':
      return `${primary}x Bench Auto-Bot Speed · ${secondary}x Sale Bonus`;
    case 'singularity_neural_core':
      return `${primary}x All Factory Cash · ${secondary}x Auto-Bot Speed`;
    default:
      return `${primary}x Output (${def.targetLabel})`;
  }
}

export function ElectronicsTycoonModal({
  onClose,
}: ElectronicsTycoonModalProps) {
  const [state, setState] = useState<ElectronicsTycoonState>(() => loadTycoonState());
  const [offlineBonus, setOfflineBonus] = useState<{
    elapsedSec: number;
    earnedCash: number;
  } | null>(() => {
    const loaded = loadTycoonState();
    const res = computeOfflineEarnings(loaded, Date.now());
    return res.elapsedSec >= 5 && res.earnedCash > 0 ? res : null;
  });
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(() => loadTycoonState().shopName);
  const [activeArea, setActiveArea] = useState<WorkshopArea>('shop');
  const [activeTab, setActiveTab] = useState<UpgradeTab>('benches');
  const [modFilter, setModFilter] = useState<ModCatalogFilter>('all');
  const [robotBulkQty, setRobotBulkQty] = useState<RobotBulkQty>(1);
  const [popups, setPopups] = useState<FloatingGainPopup[]>([]);
  const [vipOfferSec, setVipOfferSec] = useState(0);
  const [sparkKey, setSparkKey] = useState(0);
  const [saleFlashKey, setSaleFlashKey] = useState(0);
  const [clickedBenchId, setClickedBenchId] = useState<string | null>(null);
  const [autoFlashBenchIds, setAutoFlashBenchIds] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [labNotice, setLabNotice] = useState<string | null>(null);
  const [dragPayload, setDragPayload] = useState<{
    modId: RobotModId;
    fromSlot: number | null;
  } | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [selectedModToSocket, setSelectedModToSocket] =
    useState<RobotModId | null>(null);

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const popupIdRef = useRef(1);
  const vipCooldownRef = useRef(18);
  const benchFlashTimerRef = useRef<number | null>(null);
  const autoFlashTimerRef = useRef<number | null>(null);

  // 100ms factory income, crafting timers, bench Micro-Bots & VIP Rush scheduler
  useEffect(() => {
    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      setState((prev) => {
        if (!prev.hasNamedShop) return prev;
        const tick = stepTycoonTickDetailed(prev, 0.1, currentNow);
        if (tick.autoSoldBenchIds.length > 0) {
          setAutoFlashBenchIds(tick.autoSoldBenchIds);
          if (autoFlashTimerRef.current !== null) {
            window.clearTimeout(autoFlashTimerRef.current);
          }
          autoFlashTimerRef.current = window.setTimeout(() => {
            setAutoFlashBenchIds([]);
          }, 420);
        }
        if (tick.completedModIds.length > 0) {
          playTycoonUpgradeSfx();
          const completedNames = tick.completedModIds
            .map((id) => getRobotModDef(id).name)
            .join(', ');
          setLabNotice(`Module crafted and ready to slot: ${completedNames}!`);
        }
        return tick.state;
      });

      setVipOfferSec((prevOffer) => {
        if (latestStateRef.current.rushRemainingSec > 0) {
          return 0;
        }
        if (prevOffer > 0) {
          const next = Math.max(0, prevOffer - 0.1);
          if (next === 0) {
            vipCooldownRef.current = hasFacility(latestStateRef.current, 'vip_antenna')
              ? 18
              : 28;
          }
          return next;
        }
        if (latestStateRef.current.hasNamedShop) {
          vipCooldownRef.current = Math.max(0, vipCooldownRef.current - 0.1);
          if (vipCooldownRef.current <= 0) {
            return 10;
          }
        }
        return 0;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, []);

  // Periodic + unmount save to localStorage
  useEffect(() => {
    const saveTimer = window.setInterval(() => {
      saveTycoonState(latestStateRef.current, Date.now());
    }, 2000);
    return () => {
      window.clearInterval(saveTimer);
      saveTycoonState(latestStateRef.current, Date.now());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (benchFlashTimerRef.current !== null) {
        window.clearTimeout(benchFlashTimerRef.current);
      }
      if (autoFlashTimerRef.current !== null) {
        window.clearTimeout(autoFlashTimerRef.current);
      }
    };
  }, []);

  // Escape closes modal (or cancels inline rename first)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isEditingName) {
          setIsEditingName(false);
          setNameDraft(latestStateRef.current.shopName);
          return;
        }
        playUiTick();
        saveTycoonState(latestStateRef.current, Date.now());
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isEditingName, onClose]);

  const selectedDevice = useMemo(
    () => getDeviceDefById(state.selectedDeviceId),
    [state.selectedDeviceId]
  );
  const selectedBench = useMemo(
    () => getBenchState(state, selectedDevice.id),
    [state, selectedDevice.id]
  );
  const unlockedDevices = useMemo(
    () => ELECTRONIC_DEVICES.filter((d) => state.benches[d.id]?.unlocked),
    [state.benches]
  );
  const nextLockedDevice = useMemo(() => getNextLockedDevice(state), [state]);
  const unlockedBenchCount = useMemo(() => getUnlockedBenchCount(state), [state]);
  const activeAutoBenchCount = useMemo(
    () => getActiveAutoBenchCount(state),
    [state]
  );

  const incomePerSec = useMemo(() => getTotalIncomePerSec(state), [state]);
  const clickValue = useMemo(
    () => getBenchClickCashValue(state, selectedDevice.id),
    [state, selectedDevice.id]
  );
  const saleBonus = useMemo(
    () => getBenchSaleValue(state, selectedDevice.id),
    [state, selectedDevice.id]
  );
  const globalMultiplier = useMemo(() => getGlobalMultiplier(state), [state]);
  const repairPower = getBenchRepairPower(selectedBench.level);
  const selectedUpgradeCost = getBenchUpgradeCost(
    selectedDevice.id,
    selectedBench.level
  );
  const workbenchToolName = getWorkbenchToolName(selectedBench.level);
  const selectedMilestone = getBenchMilestoneMultiplier(selectedBench.level);
  const nextSelectedMilestone = getNextBenchMilestone(selectedBench.level);

  const unitCap = getRobotCapPerUnit(state.franchiseLevel, state);
  const totalRobots = useMemo(() => getTotalRobotCount(state), [state]);
  const totalRobotCap = getTotalRobotCap(state.franchiseLevel, state);
  const vipRushMultiplier = useMemo(() => getVipRushMultiplier(state), [state]);
  const loadoutSlotCount = getRobotLoadoutSlotCount(state.franchiseLevel);
  const equippedModCount = useMemo(() => getEquippedModCount(state), [state]);
  const ownedModCount = useMemo(
    () => Object.keys(state.ownedMods).length,
    [state.ownedMods]
  );
  const crateRewardAmount = getChipCrateRewardAmount(
    Math.max(1, state.franchiseLevel)
  );
  const benchAutoBotLevel = getEquippedModLevel(state, 'bench_autobot_ai');
  const overclockBusLevel = getEquippedModLevel(state, 'overclock_bus');

  const franchiseTarget = getFranchiseUnlockThreshold(state.franchiseLevel);
  const franchiseReady = canExpandFranchise(state);
  const franchiseProgressPct = Math.min(
    100,
    Math.floor((state.runCashEarned / Math.max(1, franchiseTarget)) * 100)
  );
  const repairProgressPct = Math.min(
    100,
    Math.round(
      (selectedBench.repairProgress /
        Math.max(1, selectedDevice.repairPointsRequired)) *
        100
    )
  );

  const activeRobotTiers = useMemo(
    () => ROBOT_UNITS.filter((unit) => (state.robots[unit.id] ?? 0) > 0),
    [state.robots]
  );

  const spawnPopup = (label: string, isSale: boolean) => {
    const id = popupIdRef.current++;
    const slotIndex = id % POPUP_SLOT_CLASSES.length;
    setPopups((prev) => [...prev.slice(-7), { id, label, isSale, slotIndex }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id));
    }, 800);
  };

  const handleSaveShopName = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeShopName(nameDraft);
    playTycoonUpgradeSfx();
    setState((prev) => {
      const next = {
        ...prev,
        shopName: cleaned,
        hasNamedShop: true,
      };
      saveTycoonState(next, Date.now());
      return next;
    });
    setNameDraft(cleaned);
    setIsEditingName(false);
  };

  const handleCollectOffline = () => {
    if (!offlineBonus) return;
    playTycoonSaleSfx();
    const earned = offlineBonus.earnedCash;
    setState((prev) => {
      const next = {
        ...prev,
        cash: prev.cash + earned,
        runCashEarned: prev.runCashEarned + earned,
        lifetimeCash: prev.lifetimeCash + earned,
      };
      saveTycoonState(next, Date.now());
      return next;
    });
    setOfflineBonus(null);
  };

  const handleBenchRepairClick = (deviceId: string) => {
    const outcome = performBenchRepairClick(state, deviceId);
    setState(outcome.state);
    setSparkKey((prev) => prev + 1);
    setClickedBenchId(deviceId);
    if (outcome.soldDevice) {
      playTycoonSaleSfx();
      setSaleFlashKey((prev) => prev + 1);
      spawnPopup(
        `SOLD! +${formatBigCash(outcome.clickCash + outcome.saleBonus)}`,
        true
      );
    } else {
      playTycoonClickSfx();
      spawnPopup(`+${formatBigCash(outcome.clickCash)}`, false);
    }
    if (benchFlashTimerRef.current !== null) {
      window.clearTimeout(benchFlashTimerRef.current);
    }
    benchFlashTimerRef.current = window.setTimeout(() => {
      setClickedBenchId(null);
    }, 140);
  };

  const handleSelectBench = (deviceId: string) => {
    playUiTick();
    setState((prev) => ({ ...prev, selectedDeviceId: deviceId }));
  };

  const handleUpgradeBench = (deviceId: string) => {
    const bench = getBenchState(state, deviceId);
    const cost = getBenchUpgradeCost(deviceId, bench.level);
    if (!bench.unlocked || state.cash < cost) return;
    playTycoonUpgradeSfx();
    setState((prev) => buyBenchUpgrade(prev, deviceId));
  };

  const handleBuyBenchAutoBot = (deviceId: string) => {
    const def = getDeviceDefById(deviceId);
    const bench = getBenchState(state, deviceId);
    if (!bench.unlocked || bench.hasAutoBot || state.cash < def.autoBotCost) {
      return;
    }
    playTycoonUpgradeSfx();
    setState((prev) => buyBenchAutoBot(prev, deviceId));
  };

  const handleUnlockBench = (deviceId: string) => {
    const def = getDeviceDefById(deviceId);
    if (state.cash < def.unlockCost) return;
    playTycoonFranchiseSfx();
    setState((prev) => unlockElectronicBench(prev, deviceId));
  };

  const handleBuyRobot = (unitId: RobotUnitId, qty: number) => {
    if (qty <= 0) return;
    const owned = state.robots[unitId] ?? 0;
    if (owned + qty > unitCap) return;
    const cost = getRobotUnitCost(unitId, owned, qty);
    if (state.cash < cost) return;
    playTycoonUpgradeSfx();
    setState((prev) => buyRobotUnits(prev, unitId, qty));
  };

  const handleBuyTech = (techId: string) => {
    const def = TECH_MULTIPLIERS.find((t) => t.id === techId);
    if (!def || state.purchasedTechIds.includes(techId) || state.cash < def.cost) {
      return;
    }
    playTycoonUpgradeSfx();
    setState((prev) => buyTechMultiplier(prev, techId));
  };

  const handleBuyFacility = (facilityId: string) => {
    const def = FACILITY_UPGRADES.find((f) => f.id === facilityId);
    if (
      !def ||
      state.purchasedFacilityIds.includes(facilityId) ||
      state.cash < def.cost
    ) {
      return;
    }
    playTycoonFranchiseSfx();
    setState((prev) => buyFacilityUpgrade(prev, facilityId));
  };

  const handleClaimVipRush = () => {
    const res = activateVipRushOrder(state);
    playTycoonFranchiseSfx();
    setState(res.state);
    setVipOfferSec(0);
    vipCooldownRef.current = hasFacility(state, 'vip_antenna') ? 20 : 32;
    spawnPopup(`VIP RUSH +${formatBigCash(res.instantBonus)}`, true);
  };

  const handleExpandFranchise = () => {
    if (!canExpandFranchise(state)) return;
    playTycoonFranchiseSfx();
    const rewardNext = getChipCrateRewardAmount(state.franchiseLevel + 1);
    setState((prev) => {
      const next = expandFranchise(prev);
      saveTycoonState(next, Date.now());
      return next;
    });
    setActiveTab('benches');
    setLabNotice(
      `Franchise Expanded! Received +1 Chip Crate (worth +${rewardNext} Chips) in the Robot Upgrade Lab.`
    );
  };

  const handleOpenChipCrate = () => {
    if (state.unopenedChipCrates <= 0) return;
    const res = openChipCrate(state);
    playTycoonFranchiseSfx();
    setState(res.state);
    saveTycoonState(res.state, Date.now());
    setLabNotice(
      `Opened Chip Crate! Extracted +${res.chipsAwarded} Robotics Chips.`
    );
  };

  const handleStartCraftMod = (modId: RobotModId) => {
    const def = getRobotModDef(modId);
    if (
      state.ownedMods[modId] ||
      state.craftingJobs.length >= MAX_CRAFTING_BAYS ||
      state.chips < def.craftChipCost
    ) {
      return;
    }
    playTycoonUpgradeSfx();
    const now = Date.now();
    setNowMs(now);
    setState((prev) => {
      const next = startCraftRobotMod(prev, modId, now);
      saveTycoonState(next, now);
      return next;
    });
    setLabNotice(
      `Started crafting ${def.name} (${formatCraftDuration(def.craftDurationSec)}).`
    );
  };

  const handleUpgradeOwnedMod = (modId: RobotModId) => {
    const owned = state.ownedMods[modId];
    if (!owned || owned.level >= MAX_MOD_LEVEL) return;
    const cost = getRobotModUpgradeCost(modId, owned.level);
    if (state.chips < cost) return;
    playTycoonUpgradeSfx();
    setState((prev) => {
      const next = upgradeOwnedRobotMod(prev, modId);
      saveTycoonState(next, Date.now());
      return next;
    });
  };

  const handleEquipModToSlot = (modId: RobotModId, slotIdx: number) => {
    if (!state.ownedMods[modId]) return;
    playTycoonClickSfx();
    setState((prev) => {
      const next = equipRobotModToSlot(prev, modId, slotIdx);
      saveTycoonState(next, Date.now());
      return next;
    });
    setSelectedModToSocket(null);
  };

  const handleQuickEquipMod = (modId: RobotModId) => {
    if (!state.ownedMods[modId]) return;
    const slots = state.equippedModSlots.slice(0, loadoutSlotCount);
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      handleEquipModToSlot(modId, emptyIdx);
    } else {
      playUiTick();
      setSelectedModToSocket((prev) => (prev === modId ? null : modId));
      setLabNotice(
        'All slots are occupied — drag or click any occupied slot to swap in this module.'
      );
    }
  };

  const handleUnequipSlot = (slotIdx: number) => {
    playUiTick();
    setState((prev) => {
      const next = unequipRobotModSlot(prev, slotIdx);
      saveTycoonState(next, Date.now());
      return next;
    });
  };

  const handleDropOnSlot = (targetSlot: number) => {
    setDragOverSlot(null);
    if (!dragPayload) return;
    if (dragPayload.fromSlot !== null) {
      if (dragPayload.fromSlot !== targetSlot) {
        playTycoonClickSfx();
        setState((prev) => {
          const next = swapRobotModSlots(prev, dragPayload.fromSlot!, targetSlot);
          saveTycoonState(next, Date.now());
          return next;
        });
      }
    } else {
      handleEquipModToSlot(dragPayload.modId, targetSlot);
    }
    setDragPayload(null);
  };

  const filteredLabMods = useMemo(() => {
    if (modFilter === 'owned') {
      return ROBOT_MOD_DEFS.filter((def) => Boolean(state.ownedMods[def.id]));
    }
    if (modFilter === 'specific') {
      return ROBOT_MOD_DEFS.filter((def) => def.category === 'specific');
    }
    if (modFilter === 'synergy') {
      return ROBOT_MOD_DEFS.filter(
        (def) => def.category === 'synergy' || def.category === 'chassis'
      );
    }
    return ROBOT_MOD_DEFS;
  }, [modFilter, state.ownedMods]);

  const tierColors =
    state.franchiseLevel >= 3
      ? {
          signBg: 'bg-[#1f1635]',
          signBorder: 'border-[#facc15]',
          signText: 'text-[#fde047]',
        }
      : state.franchiseLevel === 2
        ? {
            signBg: 'bg-[#0f2429]',
            signBorder: 'border-[#2dd4bf]',
            signText: 'text-[#5eead4]',
          }
        : state.franchiseLevel === 1
          ? {
              signBg: 'bg-[#251320]',
              signBorder: 'border-[#fb7185]',
              signText: 'text-[#fda4af]',
            }
          : {
              signBg: 'bg-[#121a28]',
              signBorder: 'border-[#38bdf8]',
              signText: 'text-[#7dd3fc]',
            };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tycoon-modal-title"
    >
      <div className="relative w-full max-w-7xl max-h-[95vh] flex flex-col bg-[#0e1016] text-[#f8f6f0] border-2 border-[#f59e0b] shadow-[8px_8px_0px_#e11d48] overflow-hidden">
        {/* 3-Zone Editorial Top Telemetry Header */}
        <header className="px-4 sm:px-6 py-3 bg-[#131722] border-b border-[#334155] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#1a2234] border border-[#f59e0b] flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5 text-[#facc15]" />
            </div>
            <div className="min-w-0">
              {isEditingName ? (
                <form onSubmit={handleSaveShopName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    maxLength={32}
                    autoFocus
                    aria-label="Shop name"
                    className="px-2.5 py-1 bg-[#0b0d13] border border-[#facc15] text-sm sm:text-base font-display font-bold uppercase tracking-wider text-[#f8f6f0] focus:outline-none w-52 sm:w-64"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 bg-[#10b981] hover:bg-[#059669] text-[#052e16] font-mono text-xs font-bold uppercase cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    id="tycoon-modal-title"
                    data-testid="tycoon-shop-name"
                    className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0] truncate"
                  >
                    {state.shopName}
                  </h2>
                  <button
                    type="button"
                    data-testid="tycoon-rename-btn"
                    onClick={() => {
                      playUiTick();
                      setNameDraft(state.shopName);
                      setIsEditingName(true);
                    }}
                    className="px-2 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] text-[#cbd5e1] font-mono text-xs uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Rename</span>
                  </button>
                </div>
              )}
              <p className="font-mono text-xs uppercase tracking-wider text-[#f59e0b] tabular-nums">
                {getShopTierLabel(state.franchiseLevel)} · {unlockedBenchCount}/
                {ELECTRONIC_DEVICES.length} Benches · {activeAutoBenchCount} Auto-Bots · Robot Cap{' '}
                {totalRobots}/{totalRobotCap}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Shop Cash
              </p>
              <p
                data-testid="tycoon-cash-display"
                className="font-display text-2xl sm:text-3xl font-extrabold text-[#4ade80] tabular-nums leading-none"
              >
                {formatBigCash(state.cash)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Robots / Sec
              </p>
              <p
                data-testid="tycoon-income-sec"
                className="font-mono text-base sm:text-lg font-bold text-[#38bdf8] tabular-nums leading-tight"
              >
                +{formatBigCash(incomePerSec)}/s
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Profit Mult
              </p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#facc15] tabular-nums leading-tight">
                {globalMultiplier.toLocaleString('en-US')}x
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Lab Chips
              </p>
              <p
                data-testid="tycoon-chips-display"
                className="font-mono text-base sm:text-lg font-bold text-[#c084fc] tabular-nums leading-tight"
              >
                {state.chips.toLocaleString('en-US')}
              </p>
            </div>
            <button
              type="button"
              data-testid="tycoon-close-btn"
              onClick={() => {
                playUiTick();
                saveTycoonState(latestStateRef.current, Date.now());
                onClose();
              }}
              className="px-3.5 py-2 bg-[#1e2433] hover:bg-[#2d364d] border border-[#475569] text-[#f8f6f0] font-display text-base font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </header>

        {/* Workshop Area Switcher: Main Storefront vs Robotics Upgrade Lab */}
        <div className="px-4 sm:px-6 py-2 bg-[#0b0e15] border-b border-[#334155] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="tycoon-area-shop-btn"
              onClick={() => {
                playUiTick();
                setActiveArea('shop');
              }}
              className={`px-3.5 py-1.5 font-display text-base font-bold uppercase tracking-wider border inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                activeArea === 'shop'
                  ? 'bg-[#e11d48] border-[#f8f6f0] text-[#f8f6f0]'
                  : 'bg-[#151a26] border-[#334155] text-[#cbd5e1] hover:bg-[#1e2638]'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Main Shop &amp; Benches</span>
            </button>

            <button
              type="button"
              data-testid="tycoon-area-lab-btn"
              onClick={() => {
                playUiTick();
                setActiveArea('robotics_lab');
              }}
              className={`px-3.5 py-1.5 font-display text-base font-bold uppercase tracking-wider border inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                activeArea === 'robotics_lab'
                  ? 'bg-[#7c3aed] border-[#f8f6f0] text-[#f8f6f0]'
                  : state.unopenedChipCrates > 0
                    ? 'bg-[#2a1746] border-[#c084fc] text-[#e9d5ff] hover:bg-[#3b2063]'
                    : 'bg-[#151a26] border-[#334155] text-[#cbd5e1] hover:bg-[#1e2638]'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>
                Robot Upgrade Lab ({equippedModCount}/{loadoutSlotCount} Slots)
              </span>
              {state.unopenedChipCrates > 0 && (
                <span className="px-1.5 py-0.5 bg-[#facc15] text-[#0e1016] font-mono text-[10px] font-bold uppercase tabular-nums">
                  +{state.unopenedChipCrates} Crate
                </span>
              )}
              {state.craftingJobs.length > 0 && (
                <span className="px-1.5 py-0.5 bg-[#0284c7] text-[#f8f6f0] font-mono text-[10px] font-bold uppercase tabular-nums">
                  {state.craftingJobs.length} Crafting
                </span>
              )}
            </button>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-wider text-[#94a3b8] tabular-nums">
            {activeArea === 'shop'
              ? `Active Loadout: ${equippedModCount}/${loadoutSlotCount} Robot Modules Slotted`
              : `Drag crafted modules into slots · Craft times up to 10:00 · Modules stay forever`}
          </p>
        </div>

        {/* Offline Earnings Banner */}
        {offlineBonus && state.hasNamedShop && (
          <div className="px-4 sm:px-6 py-2 bg-[#0f241d] border-b border-[#10b981] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#d1fae5]">
              <strong className="text-[#4ade80] uppercase font-mono">
                Offline Factory Report ({formatOfflineDuration(offlineBonus.elapsedSec)}):
              </strong>{' '}
              Your robots repaired and sold electronics worth{' '}
              <span className="font-mono font-bold text-[#fde047] tabular-nums">
                +{formatBigCash(offlineBonus.earnedCash)}
              </span>
              !
            </p>
            <button
              type="button"
              data-testid="tycoon-collect-offline-btn"
              onClick={handleCollectOffline}
              className="px-3.5 py-1.5 bg-[#10b981] hover:bg-[#059669] text-[#052e16] font-display text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
            >
              Collect +{formatBigCash(offlineBonus.earnedCash)}
            </button>
          </div>
        )}

        {/* AREA 1: MAIN SHOP & WORKBENCHES */}
        {activeArea === 'shop' ? (
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* LEFT COLUMN: Storefront + Active Bench + Multi-Bench Floor + Robot Assembly Line */}
          <section className="lg:col-span-6 p-4 bg-[#0b0e14] border-b lg:border-b-0 lg:border-r border-[#334155] flex flex-col gap-3.5">
            {/* 2D Storefront Marquee + VIP Rush */}
            <div
              className={`p-3 border-2 ${
                state.rushRemainingSec > 0
                  ? 'border-[#facc15] bg-[#291318]'
                  : `${tierColors.signBorder} ${tierColors.signBg}`
              } relative overflow-hidden`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#cbd5e1]">
                    Storefront Marquee · Reset Tier {state.franchiseLevel + 1}
                  </p>
                  <p className={`font-display text-2xl font-extrabold uppercase tracking-wider ${tierColors.signText}`}>
                    {state.shopName}
                  </p>
                </div>
                <div className="text-right font-mono text-xs tabular-nums">
                  <p className="text-[#94a3b8]">Sold Devices</p>
                  <p className="text-[#f8f6f0] font-bold text-base">
                    {state.totalDevicesSold.toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              {state.rushRemainingSec > 0 ? (
                <div className="mt-2.5 px-3 py-1.5 bg-[#451a03] border border-[#facc15] flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#fde047] inline-flex items-center gap-1.5 tabular-nums">
                    <Zap className="w-4 h-4 text-[#facc15]" />
                    VIP RUSH OVERDRIVE · {vipRushMultiplier}X ALL PROFITS
                  </span>
                  <span className="font-mono text-xs font-bold text-[#f8f6f0] tabular-nums">
                    {state.rushRemainingSec.toFixed(1)}s
                  </span>
                </div>
              ) : vipOfferSec > 0 ? (
                <div className="mt-2.5 px-3 py-1.5 bg-[#2a121b] border border-[#f59e0b] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#fde047] tabular-nums">
                    VIP Rush Order Incoming ({Math.ceil(vipOfferSec)}s)!
                  </span>
                  <button
                    type="button"
                    data-testid="tycoon-vip-rush-btn"
                    onClick={handleClaimVipRush}
                    className="px-3 py-1 bg-[#f59e0b] hover:bg-[#d97706] text-[#0e1016] font-display text-sm font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Claim {vipRushMultiplier}x Rush</span>
                  </button>
                </div>
              ) : null}
            </div>

            {/* Featured Active Workbench Station */}
            <div
              key={saleFlashKey}
              className={`relative bg-[#131926] border-2 border-[#334155] p-3.5 sm:p-4 flex flex-col items-center overflow-hidden ${
                saleFlashKey > 0 ? 'tycoon-sold-flash' : ''
              }`}
            >
              {/* Floating Click Cash Popups */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden z-20" aria-hidden="true">
                {popups.map((popup) => (
                  <span
                    key={popup.id}
                    className={`absolute tycoon-float-cash font-display font-extrabold tracking-wider uppercase tabular-nums ${
                      POPUP_SLOT_CLASSES[popup.slotIndex]
                    } ${
                      popup.isSale
                        ? 'text-2xl text-[#fde047] drop-shadow-[0_2px_0_#991b1b]'
                        : 'text-xl text-[#4ade80] drop-shadow-[0_2px_0_#064e3b]'
                    }`}
                  >
                    {popup.label}
                  </span>
                ))}
              </div>

              <div className="w-full flex items-center justify-between gap-2 mb-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#94a3b8]">
                    Bench #{selectedDevice.tier + 1} · Lv.{selectedBench.level} ({workbenchToolName})
                    {selectedMilestone > 1 ? ` · ${selectedMilestone}x Milestone` : ''}
                  </p>
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wider text-[#f8f6f0]">
                    {selectedDevice.name}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[11px] uppercase text-[#fda4af]">
                    Fault: {selectedDevice.issueLabel}
                  </p>
                  <p className="font-mono text-xs text-[#facc15] tabular-nums">
                    Sale Bonus: +{formatBigCash(saleBonus)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="tycoon-repair-btn"
                onClick={() => handleBenchRepairClick(selectedDevice.id)}
                className={`relative w-full py-4 px-4 bg-[#0d121d] hover:bg-[#11192a] active:translate-y-0.5 border-2 border-[#4ade80] shadow-[5px_5px_0px_#10b981] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-transform overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] ${
                  clickedBenchId === selectedDevice.id ? 'scale-[0.985]' : 'scale-100'
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#38bdf8]/40 tycoon-laser-scan"
                  aria-hidden="true"
                />

                {sparkKey > 0 && (
                  <svg
                    key={sparkKey}
                    viewBox="0 0 120 120"
                    className="pointer-events-none absolute w-28 h-28 tycoon-spark-burst z-10"
                    aria-hidden="true"
                  >
                    <path
                      d="M60 6 L66 34 L94 20 L74 48 L112 58 L76 68 L96 98 L66 78 L60 114 L54 78 L24 98 L44 68 L8 58 L46 48 L26 20 L54 34 Z"
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="3"
                    />
                    <circle cx="60" cy="58" r="14" fill="#38bdf8" opacity="0.35" />
                  </svg>
                )}

                <DeviceSvg
                  deviceId={selectedDevice.id}
                  accentColor={selectedDevice.accentColor}
                  sizeClass="w-24 h-16"
                />
                <div className="text-center relative z-10">
                  <p className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#4ade80]">
                    Repair &amp; Sell!
                  </p>
                  <p className="font-mono text-xs text-[#cbd5e1] tabular-nums">
                    +{formatBigCash(clickValue)} / click · +{repairPower} fix / click
                  </p>
                </div>
              </button>

              {/* Progress + Quick Upgrade & Bench Micro-Bot */}
              <div className="w-full mt-3 space-y-2">
                <div>
                  <div className="flex items-center justify-between font-mono text-xs mb-1 tabular-nums">
                    <span className="text-[#94a3b8] uppercase">
                      Bench Repair Progress
                      {nextSelectedMilestone
                        ? ` (Next ${nextSelectedMilestone.bonusLabel} at Lv.${nextSelectedMilestone.targetLevel})`
                        : ' (Max Milestone 5x)'}
                    </span>
                    <span className="text-[#f8f6f0] font-bold">
                      {Math.floor(selectedBench.repairProgress)} / {selectedDevice.repairPointsRequired} ({repairProgressPct}%)
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 100 6"
                    preserveAspectRatio="none"
                    className="w-full h-3 bg-[#090c12] border border-[#334155]"
                    role="progressbar"
                    aria-valuenow={repairProgressPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <rect
                      x="0"
                      y="0"
                      height="6"
                      width={repairProgressPct}
                      fill={selectedDevice.accentColor}
                    />
                  </svg>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid="tycoon-upgrade-selected-bench-btn"
                    disabled={state.cash < selectedUpgradeCost}
                    onClick={() => handleUpgradeBench(selectedDevice.id)}
                    className={`flex-1 py-2 px-3 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                      state.cash >= selectedUpgradeCost
                        ? 'bg-[#10b981] hover:bg-[#059669] border-[#a7f3d0] text-[#052e16] cursor-pointer'
                        : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    Upgrade Bench · {formatBigCash(selectedUpgradeCost)}
                  </button>

                  {selectedBench.hasAutoBot ? (
                    <span className="px-3 py-2 bg-[#0b252b] border border-[#38bdf8] text-[#7dd3fc] font-mono text-xs font-bold uppercase inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                      <Bot className="w-3.5 h-3.5" />
                      <span>Bench Micro-Bot Active</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid="tycoon-deploy-selected-autobot-btn"
                      disabled={state.cash < selectedDevice.autoBotCost}
                      onClick={() => handleBuyBenchAutoBot(selectedDevice.id)}
                      className={`py-2 px-3 font-display text-sm font-bold uppercase tracking-wider border tabular-nums inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        state.cash >= selectedDevice.autoBotCost
                          ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                          : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Auto-Bot · {formatBigCash(selectedDevice.autoBotCost)}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Multi-Bench Shop Floor (1 Workbench per Electronic, unlocks over time) */}
            <div className="bg-[#111622] border border-[#334155] p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="font-mono text-xs uppercase tracking-wider text-[#facc15] inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>
                    Electronic Workbenches ({unlockedDevices.length} / {ELECTRONIC_DEVICES.length})
                  </span>
                </p>
                <span className="font-mono text-[11px] text-[#94a3b8]">
                  Tap any bench to repair
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                {unlockedDevices.map((dev) => {
                  const bench = getBenchState(state, dev.id);
                  const isSelected = state.selectedDeviceId === dev.id;
                  const isAutoFlashing = autoFlashBenchIds.includes(dev.id);
                  const pct = Math.min(
                    100,
                    Math.round((bench.repairProgress / dev.repairPointsRequired) * 100)
                  );
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      data-testid={`tycoon-floor-bench-${dev.id}`}
                      onClick={() => handleBenchRepairClick(dev.id)}
                      className={`p-2 text-left border transition-transform cursor-pointer flex flex-col gap-1 ${
                        clickedBenchId === dev.id ? 'scale-[0.97]' : 'scale-100'
                      } ${isAutoFlashing ? 'tycoon-sold-flash' : ''} ${
                        isSelected
                          ? 'bg-[#172133] border-[#4ade80]'
                          : 'bg-[#0b0f18] border-[#293246] hover:border-[#38bdf8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <DeviceSvg
                          deviceId={dev.id}
                          accentColor={dev.accentColor}
                          sizeClass="w-10 h-7"
                        />
                        <div className="text-right leading-none">
                          <span className="font-mono text-[10px] font-bold text-[#facc15] tabular-nums block">
                            Lv.{bench.level}
                          </span>
                          {bench.hasAutoBot && (
                            <span className="font-mono text-[9px] font-bold text-[#38bdf8] uppercase">
                              BOT
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="font-display text-sm font-bold uppercase text-[#f8f6f0] truncate w-full">
                        #{dev.tier + 1} {dev.name}
                      </p>
                      <svg
                        viewBox="0 0 100 4"
                        preserveAspectRatio="none"
                        className="w-full h-1.5 bg-[#090c12]"
                      >
                        <rect x="0" y="0" height="4" width={pct} fill={dev.accentColor} />
                      </svg>
                    </button>
                  );
                })}

                {nextLockedDevice && (
                  <button
                    type="button"
                    data-testid="tycoon-floor-unlock-next-btn"
                    disabled={state.cash < nextLockedDevice.unlockCost}
                    onClick={() => handleUnlockBench(nextLockedDevice.id)}
                    className={`p-2 text-left border flex flex-col justify-between gap-1 ${
                      state.cash >= nextLockedDevice.unlockCost
                        ? 'bg-[#122434] hover:bg-[#193249] border-[#38bdf8] cursor-pointer'
                        : 'bg-[#0a0d14] border-dashed border-[#334155] opacity-80 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Lock className="w-4 h-4 text-[#38bdf8]" />
                      <span className="font-mono text-[10px] font-bold text-[#38bdf8] tabular-nums">
                        Bench #{nextLockedDevice.tier + 1}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold uppercase text-[#f8f6f0] truncate w-full">
                      {nextLockedDevice.name}
                    </p>
                    <span className="font-mono text-[10px] font-bold text-[#facc15] tabular-nums">
                      Unlock · {formatBigCash(nextLockedDevice.unlockCost)}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* 2D Automated Robot Assembly Floor + Overhead Gantry Arm + QC Gate */}
            <div className="bg-[#111622] border border-[#334155] p-3 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="font-mono text-xs uppercase tracking-wider text-[#38bdf8] inline-flex items-center gap-1.5">
                  <Bot className="w-4 h-4" />
                  <span>Robot Assembly Line (Robots Only)</span>
                </p>
                <span className="font-mono text-xs text-[#94a3b8] tabular-nums">
                  {totalRobots} / {totalRobotCap} Cap ({unitCap}/type)
                </span>
              </div>

              <div className="relative h-7 mb-2 bg-[#0a0e16] border border-[#1e293b] overflow-hidden">
                <div className="absolute inset-x-0 top-1.5 h-0.5 bg-[#475569]" />
                <div className="tycoon-gantry-sweep inline-flex flex-col items-center">
                  <div className="w-6 h-2 bg-[#f59e0b] border border-[#fef08a]" />
                  <div className="w-1 h-2.5 bg-[#94a3b8]" />
                  <div className="w-3 h-1.5 bg-[#38bdf8]" />
                </div>
              </div>

              {activeRobotTiers.length > 0 ? (
                <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 mb-2.5">
                  {activeRobotTiers.map((unit) => (
                    <div
                      key={unit.id}
                      className="p-1.5 bg-[#0b0f18] border border-[#273248] flex flex-col items-center text-center"
                    >
                      <div className={getRobotMotionClass(unit.id)}>
                        <RobotSpriteSvg
                          unitId={unit.id}
                          accentColor={unit.accentColor}
                          sizeClass="w-8 h-8"
                        />
                      </div>
                      <p className="font-mono text-[9px] text-[#e2e8f0] truncate w-full mt-0.5">
                        {unit.name}
                      </p>
                      <span className="font-mono text-[10px] font-bold text-[#4ade80] tabular-nums">
                        {state.robots[unit.id]}/{unitCap}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-3 px-3 mb-2.5 bg-[#0b0f18] border border-dashed border-[#334155] text-center">
                  <p className="font-mono text-xs text-[#94a3b8]">
                    Deploy Mini Solder Bots in Robots tab to automate the assembly floor!
                  </p>
                </div>
              )}

              <div className="relative h-9 border border-[#334155] overflow-hidden bg-[#0f172a]">
                <div className="absolute inset-0 tycoon-belt-track opacity-90" />
                <div className="relative z-10 h-full flex items-center">
                  <div className="tycoon-package-glide px-2 py-0.5 bg-[#f59e0b] border border-[#fef08a] text-[#0e1016] font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                    {selectedDevice.name} · PASS
                  </div>
                  <div className="tycoon-package-glide-delayed px-2 py-0.5 bg-[#38bdf8] border border-[#bae6fd] text-[#082f49] font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                    QC TESTED · $$$
                  </div>
                </div>
                <div className="absolute right-2 inset-y-0 w-8 bg-[#090d16]/90 border-x border-[#10b981] flex items-center justify-center z-20 overflow-hidden">
                  <div className="w-full h-1 bg-[#4ade80] tycoon-laser-scan" />
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: 24 Benches, 14 Robots (with Reset Cap), Facility & Tech, Franchises */}
          <section className="lg:col-span-6 p-4 bg-[#0e1016] flex flex-col gap-3.5">
            <div className="flex flex-wrap gap-2 border-b border-[#334155] pb-3">
              <button
                type="button"
                data-testid="tycoon-tab-benches"
                onClick={() => {
                  playUiTick();
                  setActiveTab('benches');
                }}
                className={`px-3 py-2 font-display text-base font-bold uppercase tracking-wider border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'benches'
                    ? 'bg-[#e11d48] border-[#f8f6f0] text-[#f8f6f0]'
                    : 'bg-[#151a26] border-[#334155] text-[#cbd5e1] hover:bg-[#1e2638]'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Benches ({unlockedBenchCount}/{ELECTRONIC_DEVICES.length})</span>
              </button>

              <button
                type="button"
                data-testid="tycoon-tab-robots"
                onClick={() => {
                  playUiTick();
                  setActiveTab('robots');
                }}
                className={`px-3 py-2 font-display text-base font-bold uppercase tracking-wider border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'robots'
                    ? 'bg-[#0284c7] border-[#f8f6f0] text-[#f8f6f0]'
                    : 'bg-[#151a26] border-[#334155] text-[#cbd5e1] hover:bg-[#1e2638]'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>Robots ({totalRobots}/{totalRobotCap})</span>
              </button>

              <button
                type="button"
                data-testid="tycoon-tab-tech"
                onClick={() => {
                  playUiTick();
                  setActiveTab('tech');
                }}
                className={`px-3 py-2 font-display text-base font-bold uppercase tracking-wider border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'tech'
                    ? 'bg-[#059669] border-[#f8f6f0] text-[#f8f6f0]'
                    : 'bg-[#151a26] border-[#334155] text-[#cbd5e1] hover:bg-[#1e2638]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Shop &amp; Tech</span>
              </button>

              <button
                type="button"
                data-testid="tycoon-tab-franchise"
                onClick={() => {
                  playUiTick();
                  setActiveTab('franchise');
                }}
                className={`px-3 py-2 font-display text-base font-bold uppercase tracking-wider border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'franchise'
                    ? 'bg-[#d97706] border-[#f8f6f0] text-[#0e1016]'
                    : 'bg-[#151a26] border-[#334155] text-[#cbd5e1] hover:bg-[#1e2638]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Franchises</span>
              </button>
            </div>

            {/* TAB 1: 24 DEDICATED ELECTRONIC WORKBENCHES */}
            {activeTab === 'benches' && (
              <div className="space-y-2.5">
                {nextLockedDevice && (
                  <div className="p-3.5 bg-[#111c2d] border-2 border-[#38bdf8] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#38bdf8]">
                        Next Electronic Bench · #{nextLockedDevice.tier + 1} of{' '}
                        {ELECTRONIC_DEVICES.length}
                      </p>
                      <h4 className="font-display text-xl font-bold uppercase text-[#f8f6f0]">
                        {nextLockedDevice.name}
                      </h4>
                      <p className="text-xs text-[#cbd5e1]">
                        Base Sale: {formatBigCash(nextLockedDevice.baseSaleValue)} · Fault:{' '}
                        {nextLockedDevice.issueLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="tycoon-unlock-next-bench-btn"
                      disabled={state.cash < nextLockedDevice.unlockCost}
                      onClick={() => handleUnlockBench(nextLockedDevice.id)}
                      className={`px-4 py-2.5 font-display text-base font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                        state.cash >= nextLockedDevice.unlockCost
                          ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                          : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      Build Bench · {formatBigCash(nextLockedDevice.unlockCost)}
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  {ELECTRONIC_DEVICES.map((dev) => {
                    const bench = getBenchState(state, dev.id);
                    const upgCost = getBenchUpgradeCost(dev.id, bench.level);
                    const benchClick = getBenchClickCashValue(state, dev.id);
                    const benchSale = getBenchSaleValue(state, dev.id);
                    const isNext = nextLockedDevice?.id === dev.id;

                    return (
                      <div
                        key={dev.id}
                        className={`p-3 border flex flex-wrap items-center justify-between gap-2.5 ${
                          bench.unlocked
                            ? state.selectedDeviceId === dev.id
                              ? 'bg-[#141d2e] border-[#4ade80]'
                              : 'bg-[#131824] border-[#2d374c]'
                            : 'bg-[#0c1018] border-[#1e2636] opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-10 bg-[#0a0e16] border border-[#2b354b] flex items-center justify-center shrink-0">
                            <DeviceSvg
                              deviceId={dev.id}
                              accentColor={dev.accentColor}
                              sizeClass="w-10 h-8"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-display text-lg font-bold uppercase text-[#f8f6f0] truncate">
                                #{dev.tier + 1} {dev.name}
                              </h4>
                              {bench.unlocked && (
                                <span className="font-mono text-xs font-bold text-[#facc15] tabular-nums">
                                  Lv.{bench.level} · Sold {bench.soldCount}
                                </span>
                              )}
                            </div>
                            {bench.unlocked ? (
                              <p className="font-mono text-[11px] text-[#4ade80] tabular-nums">
                                +{formatBigCash(benchClick)}/click · Sale +{formatBigCash(benchSale)}
                              </p>
                            ) : (
                              <p className="font-mono text-[11px] text-[#94a3b8] tabular-nums">
                                Unlock: {formatBigCash(dev.unlockCost)} · Base Sale{' '}
                                {formatBigCash(dev.baseSaleValue)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {bench.unlocked ? (
                            <>
                              {state.selectedDeviceId !== dev.id && (
                                <button
                                  type="button"
                                  onClick={() => handleSelectBench(dev.id)}
                                  className="px-2.5 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] text-[#e2e8f0] font-mono text-xs font-bold uppercase cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  Focus
                                </button>
                              )}
                              {!bench.hasAutoBot ? (
                                <button
                                  type="button"
                                  data-testid={`tycoon-autobot-bench-${dev.id}`}
                                  disabled={state.cash < dev.autoBotCost}
                                  onClick={() => handleBuyBenchAutoBot(dev.id)}
                                  className={`px-2.5 py-1.5 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                                    state.cash >= dev.autoBotCost
                                      ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                                      : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                                  }`}
                                >
                                  Auto-Bot · {formatBigCash(dev.autoBotCost)}
                                </button>
                              ) : (
                                <span className="px-2 py-1 bg-[#0b252b] border border-[#38bdf8] text-[#7dd3fc] font-mono text-[11px] font-bold uppercase whitespace-nowrap shrink-0">
                                  Auto On
                                </span>
                              )}
                              <button
                                type="button"
                                data-testid={`tycoon-upgrade-bench-${dev.id}`}
                                disabled={state.cash < upgCost}
                                onClick={() => handleUpgradeBench(dev.id)}
                                className={`px-3 py-1.5 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                                  state.cash >= upgCost
                                    ? 'bg-[#10b981] hover:bg-[#059669] border-[#a7f3d0] text-[#052e16] cursor-pointer'
                                    : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                                }`}
                              >
                                Upg · {formatBigCash(upgCost)}
                              </button>
                            </>
                          ) : isNext ? (
                            <button
                              type="button"
                              disabled={state.cash < dev.unlockCost}
                              onClick={() => handleUnlockBench(dev.id)}
                              className={`px-3 py-1.5 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                                state.cash >= dev.unlockCost
                                  ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                                  : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                              }`}
                            >
                              Build · {formatBigCash(dev.unlockCost)}
                            </button>
                          ) : (
                            <span className="px-2.5 py-1 bg-[#141926] border border-[#293246] font-mono text-[11px] text-[#64748b] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                              <Lock className="w-3 h-3" />
                              <span>Locked</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: 14 ROBOT FACTORY UNITS (WITH PER-RESET CAP) */}
            {activeTab === 'robots' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#131824] border border-[#334155] p-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#38bdf8] uppercase">
                      Per-Reset Limit: Max {unitCap} of Each Robot Type
                    </p>
                    <p className="text-xs text-[#94a3b8]">
                      Expand Franchises (+8/type) or slot Cap Breaker Firmware in the Robot Upgrade Lab.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {([1, 10, 'max'] as const).map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => {
                          playUiTick();
                          setRobotBulkQty(qty);
                        }}
                        className={`px-2.5 py-1 font-mono text-xs font-bold uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                          robotBulkQty === qty
                            ? 'bg-[#38bdf8] border-[#bae6fd] text-[#082f49]'
                            : 'bg-[#0e121b] border-[#334155] text-[#94a3b8] hover:text-[#f8f6f0]'
                        }`}
                      >
                        {qty === 'max' ? 'Max' : `x${qty}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {ROBOT_UNITS.map((unit) => {
                    const owned = state.robots[unit.id] ?? 0;
                    const remainingCap = Math.max(0, unitCap - owned);
                    const atCap = remainingCap <= 0;
                    const buyQty = atCap
                      ? 0
                      : robotBulkQty === 'max'
                        ? Math.max(
                            1,
                            getMaxAffordableRobotCount(
                              unit.id,
                              owned,
                              state.cash,
                              state.franchiseLevel,
                              state
                            )
                          )
                        : Math.min(robotBulkQty, remainingCap);
                    const cost =
                      buyQty > 0 ? getRobotUnitCost(unit.id, owned, buyQty) : 0;
                    const canAfford =
                      !atCap &&
                      (robotBulkQty === 'max'
                        ? getMaxAffordableRobotCount(
                            unit.id,
                            owned,
                            state.cash,
                            state.franchiseLevel,
                            state
                          ) > 0
                        : state.cash >= cost);
                    const eachPerSec = getRobotUnitIncomePerSec(unit.id, 1, state);
                    const unitTotalSec = getRobotUnitIncomePerSec(
                      unit.id,
                      owned,
                      state
                    );

                    return (
                      <div
                        key={unit.id}
                        className="p-3 bg-[#131824] border border-[#2d374c] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 bg-[#0b0f18] border border-[#334155] flex items-center justify-center shrink-0">
                            <RobotSpriteSvg
                              unitId={unit.id}
                              accentColor={unit.accentColor}
                              sizeClass="w-9 h-9"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-display text-lg font-bold uppercase text-[#f8f6f0] truncate">
                                {unit.name}
                              </h4>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums ${
                                  atCap ? 'text-[#facc15]' : 'text-[#38bdf8]'
                                }`}
                              >
                                {owned} / {unitCap}
                              </span>
                            </div>
                            <p className="text-xs text-[#94a3b8] truncate">
                              {unit.role}
                            </p>
                            <p className="font-mono text-[11px] text-[#4ade80] tabular-nums mt-0.5">
                              +{formatBigCash(eachPerSec)}/s each
                              {owned > 0
                                ? ` · Total: +${formatBigCash(unitTotalSec)}/s`
                                : ''}
                            </p>
                          </div>
                        </div>

                        {atCap ? (
                          <span className="px-3 py-2 bg-[#2b1f08] border border-[#f59e0b] text-[#fde047] font-mono text-xs font-bold uppercase whitespace-nowrap shrink-0">
                            Cap Reached
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`tycoon-buy-robot-${unit.id}`}
                            disabled={!canAfford}
                            onClick={() => handleBuyRobot(unit.id, buyQty)}
                            className={`px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                              canAfford
                                ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                                : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                            }`}
                          >
                            Buy {buyQty > 1 ? `x${buyQty} ` : ''}· {formatBigCash(cost)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: SHOP FACILITY UPGRADES & TECH LAB MULTIPLIERS */}
            {activeTab === 'tech' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Factory className="w-4 h-4 text-[#38bdf8]" />
                    <h4 className="font-mono text-xs uppercase tracking-widest text-[#38bdf8]">
                      Shop Facility Upgrades
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {FACILITY_UPGRADES.map((fac) => {
                      const bought = state.purchasedFacilityIds.includes(fac.id);
                      const canAfford = !bought && state.cash >= fac.cost;
                      return (
                        <div
                          key={fac.id}
                          className={`p-3 border flex flex-wrap items-center justify-between gap-3 ${
                            bought
                              ? 'bg-[#0e1f2c] border-[#38bdf8]'
                              : 'bg-[#131824] border-[#293246]'
                          }`}
                        >
                          <div>
                            <p className="font-display text-lg font-bold uppercase text-[#f8f6f0]">
                              {fac.name}{' '}
                              <span className="font-mono text-xs text-[#38bdf8]">
                                ({fac.effectLabel})
                              </span>
                            </p>
                            <p className="text-xs text-[#94a3b8]">{fac.description}</p>
                          </div>
                          {bought ? (
                            <span className="px-3 py-1.5 bg-[#082f49] border border-[#38bdf8] text-[#7dd3fc] font-mono text-xs font-bold uppercase whitespace-nowrap shrink-0">
                              Built
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`tycoon-buy-facility-${fac.id}`}
                              disabled={!canAfford}
                              onClick={() => handleBuyFacility(fac.id)}
                              className={`px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                                canAfford
                                  ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                                  : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                              }`}
                            >
                              Build · {formatBigCash(fac.cost)}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-[#facc15]" />
                    <h4 className="font-mono text-xs uppercase tracking-widest text-[#facc15]">
                      Global Tech Lab Multipliers
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {TECH_MULTIPLIERS.map((tech) => {
                      const bought = state.purchasedTechIds.includes(tech.id);
                      const canAfford = !bought && state.cash >= tech.cost;
                      return (
                        <div
                          key={tech.id}
                          className={`p-3 border flex flex-wrap items-center justify-between gap-3 ${
                            bought
                              ? 'bg-[#0e201b] border-[#10b981]'
                              : 'bg-[#131824] border-[#293246]'
                          }`}
                        >
                          <div>
                            <p className="font-display text-lg font-bold uppercase text-[#f8f6f0]">
                              {tech.name}{' '}
                              <span className="font-mono text-xs text-[#facc15]">
                                ({tech.multiplier}x)
                              </span>
                            </p>
                            <p className="text-xs text-[#94a3b8]">{tech.description}</p>
                          </div>
                          {bought ? (
                            <span className="px-3 py-1.5 bg-[#064e3b] border border-[#10b981] text-[#6ee7b7] font-mono text-xs font-bold uppercase whitespace-nowrap shrink-0">
                              Installed
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => handleBuyTech(tech.id)}
                              className={`px-3.5 py-2 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                                canAfford
                                  ? 'bg-[#f59e0b] hover:bg-[#d97706] border-[#fef08a] text-[#0e1016] cursor-pointer'
                                  : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                              }`}
                            >
                              Buy · {formatBigCash(tech.cost)}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: FRANCHISE EXPANSION (REBIRTH) */}
            {activeTab === 'franchise' && (
              <div className="space-y-4">
                <div className="p-4 bg-[#141724] border-2 border-[#f59e0b]">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-wider text-[#f59e0b]">
                        Current Empire Tier
                      </p>
                      <h4 className="font-display text-2xl font-extrabold uppercase text-[#f8f6f0]">
                        {getShopTierLabel(state.franchiseLevel)}
                      </h4>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs uppercase text-[#94a3b8]">
                        Permanent Boost
                      </p>
                      <p className="font-display text-3xl font-extrabold text-[#fde047] tabular-nums">
                        {state.franchiseMultiplier}x
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#cbd5e1] mb-4">
                    Open a bigger electronics mega-factory! Resets current cash, benches, robots,
                    facilities, and tech lab, while keeping your shop name, Robot Upgrade Lab
                    modules, increasing your{' '}
                    <strong className="text-[#38bdf8]">robot cap (+8/type)</strong>, granting a
                    permanent <strong className="text-[#fde047]">2.5x profit multiplier</strong>, and
                    awarding <strong className="text-[#c084fc]">+1 Chip Crate</strong>!
                  </p>

                  <div className="mb-3">
                    <div className="flex items-center justify-between font-mono text-xs mb-1.5 tabular-nums">
                      <span className="text-[#94a3b8] uppercase">
                        Run Cash Milestone
                      </span>
                      <span className="text-[#f8f6f0] font-bold">
                        {formatBigCash(state.runCashEarned)} / {formatBigCash(franchiseTarget)} ({franchiseProgressPct}%)
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      className="w-full h-3 bg-[#090c12] border border-[#334155]"
                    >
                      <rect
                        x="0"
                        y="0"
                        height="6"
                        width={franchiseProgressPct}
                        fill="#f59e0b"
                      />
                    </svg>
                  </div>

                  <button
                    type="button"
                    data-testid="tycoon-expand-franchise-btn"
                    disabled={!franchiseReady}
                    onClick={handleExpandFranchise}
                    className={`w-full py-3 font-display text-lg sm:text-xl font-bold uppercase tracking-wider border-2 transition-colors whitespace-nowrap shrink-0 ${
                      franchiseReady
                        ? 'bg-[#f59e0b] hover:bg-[#d97706] border-[#fef08a] text-[#0e1016] cursor-pointer'
                        : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    {franchiseReady
                      ? `Expand Franchise · ${Number((state.franchiseMultiplier * 2.5).toFixed(2))}x Mult & +1 Chip Crate!`
                      : `Earn ${formatBigCash(Math.max(0, franchiseTarget - state.runCashEarned))} more this run to expand`}
                  </button>
                </div>

                {/* Lifetime Factory Ledger */}
                <div className="p-4 bg-[#131824] border border-[#334155] grid grid-cols-2 gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase text-[#94a3b8]">
                      Lifetime Revenue
                    </p>
                    <p className="font-display text-2xl font-bold text-[#4ade80] tabular-nums">
                      {formatBigCash(state.lifetimeCash)}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase text-[#94a3b8]">
                      Franchises Built
                    </p>
                    <p className="font-display text-2xl font-bold text-[#facc15] tabular-nums">
                      {state.franchiseLevel}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase text-[#94a3b8]">
                      Devices Repaired &amp; Sold
                    </p>
                    <p className="font-display text-2xl font-bold text-[#38bdf8] tabular-nums">
                      {state.totalDevicesSold.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase text-[#94a3b8]">
                      Chip Crates &amp; Modules
                    </p>
                    <p className="font-display text-2xl font-bold text-[#c084fc] tabular-nums">
                      {state.totalCratesOpened} Opened · {ownedModCount}/{ROBOT_MOD_DEFS.length} Mods
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
        ) : (
        /* AREA 2: ROBOTICS UPGRADE LAB (CHIP CRATES, 10m CRAFTING QUEUE & DRAG-AND-DROP LOADOUT) */
        <div className="flex-1 overflow-y-auto p-4 bg-[#0b0e14] space-y-4 min-h-0">
          {/* Chip Crate Bay & Lab Status Header */}
          <div className="p-3.5 bg-[#151328] border-2 border-[#7c3aed] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-[#221a42] border border-[#c084fc] flex items-center justify-center shrink-0">
                <PackageOpen className="w-6 h-6 text-[#fde047]" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#c084fc]">
                  Robotics Upgrade Lab · Chip Crate Depot
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[#f8f6f0] tabular-nums">
                  {state.chips.toLocaleString('en-US')} Chips · {state.unopenedChipCrates} Unopened{' '}
                  {state.unopenedChipCrates === 1 ? 'Crate' : 'Crates'}
                </h3>
                <p className="text-xs text-[#cbd5e1]">
                  Every Franchise Reset drops +1 Chip Crate (next crate yields +{crateRewardAmount} Chips).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {state.unopenedChipCrates > 0 ? (
                <button
                  type="button"
                  data-testid="tycoon-open-crate-btn"
                  onClick={handleOpenChipCrate}
                  className="px-4 py-2.5 bg-[#facc15] hover:bg-[#eab308] border-2 border-[#fef08a] text-[#0e1016] font-display text-base font-extrabold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PackageOpen className="w-4 h-4" />
                  <span>Open Chip Crate (+{crateRewardAmount} Chips)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setActiveArea('shop');
                    setActiveTab('franchise');
                  }}
                  className="px-3.5 py-2 bg-[#1e1a36] hover:bg-[#2b244e] border border-[#7c3aed] text-[#e9d5ff] font-mono text-xs font-bold uppercase cursor-pointer whitespace-nowrap shrink-0"
                >
                  Expand Franchise for Next Crate →
                </button>
              )}
            </div>
          </div>

          {labNotice && (
            <div className="px-3.5 py-2 bg-[#112420] border border-[#10b981] flex items-center justify-between gap-3">
              <p className="font-mono text-xs font-bold text-[#6ee7b7]">{labNotice}</p>
              <button
                type="button"
                onClick={() => setLabNotice(null)}
                className="text-[#94a3b8] hover:text-[#f8f6f0] cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT LAB COLUMN: Drag-and-Drop Loadout Slots + Synergy Telemetry + Crafting Bays */}
            <section className="lg:col-span-5 space-y-4">
              {/* Drag-and-Drop Active Loadout Slots */}
              <div className="p-3.5 bg-[#121622] border border-[#334155]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="font-display text-xl font-bold uppercase text-[#f8f6f0] inline-flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#c084fc]" />
                    <span>
                      Active Robot Loadout ({equippedModCount}/{loadoutSlotCount})
                    </span>
                  </h4>
                  <span className="font-mono text-[10px] uppercase text-[#94a3b8]">
                    Max {MAX_ROBOT_LOADOUT_SLOTS} at Franchise 4
                  </span>
                </div>
                <p className="text-xs text-[#94a3b8] mb-3">
                  Drag crafted modules from the Arsenal into slots (or drag between slots to swap). You can only run {loadoutSlotCount} modules at once — experiment with combinations!
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Array.from({ length: loadoutSlotCount }, (_, slotIdx) => {
                    const modId = state.equippedModSlots[slotIdx] ?? null;
                    const def = modId ? getRobotModDef(modId) : null;
                    const owned = modId ? state.ownedMods[modId] : null;
                    const isDropTarget = dragOverSlot === slotIdx;
                    const upgradeCost =
                      def && owned && owned.level < MAX_MOD_LEVEL
                        ? getRobotModUpgradeCost(def.id, owned.level)
                        : null;

                    return (
                      <div
                        key={slotIdx}
                        data-testid={`tycoon-loadout-slot-${slotIdx}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverSlot(slotIdx);
                        }}
                        onDragLeave={() => {
                          setDragOverSlot((prev) => (prev === slotIdx ? null : prev));
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropOnSlot(slotIdx);
                        }}
                        onClick={() => {
                          if (selectedModToSocket) {
                            handleEquipModToSlot(selectedModToSocket, slotIdx);
                          }
                        }}
                        className={`p-2.5 border-2 min-h-[116px] flex flex-col justify-between transition-colors ${
                          isDropTarget
                            ? 'bg-[#261a45] border-[#fde047]'
                            : selectedModToSocket
                              ? 'bg-[#1a1930] border-[#c084fc] cursor-pointer'
                              : def
                                ? 'bg-[#171d2e] border-[#7c3aed]'
                                : 'bg-[#0b0e16] border-dashed border-[#334155]'
                        }`}
                      >
                        {def && owned ? (
                          <>
                            <div
                              draggable
                              onDragStart={() =>
                                setDragPayload({ modId: def.id, fromSlot: slotIdx })
                              }
                              onDragEnd={() => {
                                setDragPayload(null);
                                setDragOverSlot(null);
                              }}
                              className="cursor-grab active:cursor-grabbing"
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span className="font-mono text-[10px] font-bold uppercase text-[#c084fc] inline-flex items-center gap-1">
                                  <GripVertical className="w-3 h-3" />
                                  Slot #{slotIdx + 1}
                                </span>
                                <span className="font-mono text-[10px] font-bold text-[#fde047] tabular-nums">
                                  Lv.{owned.level}/{MAX_MOD_LEVEL}
                                </span>
                              </div>
                              <p className="font-display text-base font-bold uppercase text-[#f8f6f0] leading-tight">
                                {def.name}
                              </p>
                              <p className="font-mono text-[10px] text-[#38bdf8] mt-0.5 truncate">
                                {def.targetLabel}
                              </p>
                              <p className="font-mono text-[11px] font-bold text-[#4ade80] mt-1 leading-snug">
                                {formatModEffectLine(def, owned.level)}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-1.5 mt-2 pt-1.5 border-t border-[#293246]">
                              {upgradeCost !== null ? (
                                <button
                                  type="button"
                                  disabled={state.chips < upgradeCost}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUpgradeOwnedMod(def.id);
                                  }}
                                  className={`px-2 py-1 font-mono text-[10px] font-bold uppercase border whitespace-nowrap shrink-0 ${
                                    state.chips >= upgradeCost
                                      ? 'bg-[#7c3aed] hover:bg-[#6d28d9] border-[#c084fc] text-[#f8f6f0] cursor-pointer'
                                      : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                                  }`}
                                >
                                  Upg ({upgradeCost}c)
                                </button>
                              ) : (
                                <span className="font-mono text-[10px] font-bold text-[#facc15] uppercase">
                                  Max Lv.{MAX_MOD_LEVEL}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUnequipSlot(slotIdx);
                                }}
                                className="px-2 py-1 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] text-[#cbd5e1] font-mono text-[10px] uppercase cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Remove
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-center py-2">
                            <span className="font-mono text-[10px] uppercase text-[#64748b]">
                              Slot #{slotIdx + 1} · Empty
                            </span>
                            <p className="text-xs text-[#94a3b8] mt-1">
                              {selectedModToSocket
                                ? 'Click slot to insert selected module'
                                : 'Drag a crafted module here'}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {loadoutSlotCount < MAX_ROBOT_LOADOUT_SLOTS && (
                  <p className="mt-2.5 font-mono text-[11px] text-[#94a3b8]">
                    Next Loadout Slot (#{loadoutSlotCount + 1}) unlocks at Franchise Tier{' '}
                    {loadoutSlotCount === 4 ? 3 : 5} (Franchise Level{' '}
                    {loadoutSlotCount === 4 ? 2 : 4}).
                  </p>
                )}
              </div>

              {/* Live Loadout Synergy Summary */}
              <div className="p-3 bg-[#121622] border border-[#334155] grid grid-cols-2 gap-2.5">
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#94a3b8]">
                    Robot Cap / Type
                  </p>
                  <p className="font-mono text-sm font-bold text-[#38bdf8] tabular-nums">
                    {unitCap} max / robot
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#94a3b8]">
                    VIP Rush Boost
                  </p>
                  <p className="font-mono text-sm font-bold text-[#fde047] tabular-nums">
                    {vipRushMultiplier}x Profits
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#94a3b8]">
                    Bench Auto-Bots
                  </p>
                  <p className="font-mono text-sm font-bold text-[#4ade80] tabular-nums">
                    {benchAutoBotLevel > 0
                      ? `${getRobotModPrimaryValue('bench_autobot_ai', benchAutoBotLevel)}x Spd / ${getRobotModSecondaryValue('bench_autobot_ai', benchAutoBotLevel)}x Sale`
                      : 'Base (1x)'}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#94a3b8]">
                    Hive-Mind Synergy
                  </p>
                  <p className="font-mono text-sm font-bold text-[#22d3ee] tabular-nums">
                    {overclockBusLevel > 0
                      ? `+${Math.round(
                          getRobotModPrimaryValue('overclock_bus', overclockBusLevel) *
                            equippedModCount *
                            100
                        )}% All Bots`
                      : 'Inactive'}
                  </p>
                </div>
              </div>

              {/* Real-Time Crafting Bays (Up to 10 Minutes) */}
              <div className="p-3.5 bg-[#121622] border border-[#334155]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h4 className="font-display text-xl font-bold uppercase text-[#f8f6f0] inline-flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#38bdf8]" />
                    <span>
                      Fabrication Bays ({state.craftingJobs.length}/{MAX_CRAFTING_BAYS})
                    </span>
                  </h4>
                  <span className="font-mono text-[10px] uppercase text-[#94a3b8]">
                    Real-Time Timers (20s – 10:00)
                  </span>
                </div>

                <div className="space-y-2.5">
                  {Array.from({ length: MAX_CRAFTING_BAYS }, (_, bayIdx) => {
                    const job = state.craftingJobs[bayIdx];
                    if (!job) {
                      return (
                        <div
                          key={bayIdx}
                          className="p-3 bg-[#0b0e16] border border-dashed border-[#334155] flex items-center justify-between gap-2"
                        >
                          <span className="font-mono text-xs text-[#64748b] uppercase">
                            Bay #{bayIdx + 1} · Idle
                          </span>
                          <span className="font-mono text-[11px] text-[#94a3b8]">
                            Select a blueprint to start crafting
                          </span>
                        </div>
                      );
                    }

                    const def = getRobotModDef(job.modId);
                    const remainingSec = Math.max(0, (job.completesAtMs - nowMs) / 1000);
                    const totalMs = Math.max(1, job.completesAtMs - job.startedAtMs);
                    const pct = Math.min(
                      100,
                      Math.max(0, Math.round(((nowMs - job.startedAtMs) / totalMs) * 100))
                    );

                    return (
                      <div
                        key={job.id}
                        data-testid={`tycoon-crafting-bay-${bayIdx}`}
                        className="p-3 bg-[#101c2d] border border-[#38bdf8] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-display text-base font-bold uppercase text-[#f8f6f0]">
                              Bay #{bayIdx + 1}: {def.name}
                            </p>
                            <p className="font-mono text-[10px] text-[#7dd3fc]">
                              {def.targetLabel}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#fde047] tabular-nums whitespace-nowrap shrink-0">
                            {formatCraftDuration(remainingSec)} left
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 100 5"
                          preserveAspectRatio="none"
                          className="w-full h-2.5 bg-[#090c12] border border-[#1e293b]"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <rect x="0" y="0" height="5" width={pct} fill={def.accentColor} />
                        </svg>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* RIGHT LAB COLUMN: 12 Complex Robot Modules (Craft, Upgrade with Chips, Drag to Slot) */}
            <section className="lg:col-span-7 p-3.5 bg-[#121622] border border-[#334155] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] pb-2.5">
                <div>
                  <h4 className="font-display text-xl font-bold uppercase text-[#f8f6f0]">
                    Module Blueprints &amp; Arsenal ({ownedModCount}/{ROBOT_MOD_DEFS.length})
                  </h4>
                  <p className="text-xs text-[#94a3b8]">
                    Craft complex modules with Chips (longest craft: 10:00), upgrade them to Lv.5, and drag into loadout slots.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All (12)' },
                      { id: 'specific', label: 'Specific Bots' },
                      { id: 'synergy', label: 'Synergy & Cap' },
                      { id: 'owned', label: `Crafted (${ownedModCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playUiTick();
                        setModFilter(f.id);
                      }}
                      className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                        modFilter === f.id
                          ? 'bg-[#7c3aed] border-[#c084fc] text-[#f8f6f0]'
                          : 'bg-[#0b0e16] border-[#334155] text-[#94a3b8] hover:text-[#f8f6f0]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredLabMods.map((def) => {
                  const owned = state.ownedMods[def.id];
                  const activeJob = state.craftingJobs.find((j) => j.modId === def.id);
                  const equippedSlotIdx = state.equippedModSlots.indexOf(def.id);
                  const isEquipped = equippedSlotIdx !== -1;
                  const canStartCraft =
                    !owned &&
                    !activeJob &&
                    state.craftingJobs.length < MAX_CRAFTING_BAYS &&
                    state.chips >= def.craftChipCost;
                  const upgradeCost =
                    owned && owned.level < MAX_MOD_LEVEL
                      ? getRobotModUpgradeCost(def.id, owned.level)
                      : null;

                  return (
                    <div
                      key={def.id}
                      data-testid={`tycoon-mod-card-${def.id}`}
                      draggable={Boolean(owned)}
                      onDragStart={() => {
                        if (!owned) return;
                        setDragPayload({ modId: def.id, fromSlot: null });
                      }}
                      onDragEnd={() => {
                        setDragPayload(null);
                        setDragOverSlot(null);
                      }}
                      className={`p-3 border flex flex-col justify-between gap-2 ${
                        isEquipped
                          ? 'bg-[#191633] border-[#c084fc]'
                          : owned
                            ? 'bg-[#111c26] border-[#38bdf8] cursor-grab active:cursor-grabbing'
                            : activeJob
                              ? 'bg-[#101c2d] border-[#facc15]'
                              : 'bg-[#0d111a] border-[#293246]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                            {def.category === 'specific'
                              ? 'Robot-Specific'
                              : def.category === 'chassis'
                                ? 'Chassis Firmware'
                                : 'Factory Synergy'}
                          </span>
                          {owned ? (
                            <span className="font-mono text-[11px] font-bold text-[#fde047] tabular-nums">
                              Lv.{owned.level}/{MAX_MOD_LEVEL}
                              {isEquipped ? ` · Slot #${equippedSlotIdx + 1}` : ''}
                            </span>
                          ) : activeJob ? (
                            <span className="font-mono text-[11px] font-bold text-[#38bdf8] tabular-nums">
                              Crafting ·{' '}
                              {formatCraftDuration(
                                Math.max(0, (activeJob.completesAtMs - nowMs) / 1000)
                              )}
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] font-bold text-[#94a3b8] inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {formatCraftDuration(def.craftDurationSec)}
                            </span>
                          )}
                        </div>

                        <h5 className="font-display text-lg font-bold uppercase text-[#f8f6f0] leading-tight">
                          {def.name}
                        </h5>
                        <p className="font-mono text-[11px] font-bold text-[#38bdf8] mt-0.5">
                          Target: {def.targetLabel}
                        </p>
                        <p className="text-xs text-[#94a3b8] mt-1 leading-snug">
                          {def.description}
                        </p>

                        <p className="font-mono text-[11px] font-bold text-[#4ade80] mt-2">
                          {owned
                            ? `Active Bonus: ${formatModEffectLine(def, owned.level)}`
                            : `Lv.1 Bonus: ${formatModEffectLine(def, 1)}`}
                        </p>
                        {owned && owned.level < MAX_MOD_LEVEL && (
                          <p className="font-mono text-[10px] text-[#cbd5e1] mt-0.5">
                            Next Lv.{owned.level + 1}:{' '}
                            {formatModEffectLine(def, owned.level + 1)}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#222b3e] flex flex-wrap items-center justify-between gap-1.5">
                        {owned ? (
                          <>
                            {upgradeCost !== null ? (
                              <button
                                type="button"
                                data-testid={`tycoon-upgrade-mod-${def.id}`}
                                disabled={state.chips < upgradeCost}
                                onClick={() => handleUpgradeOwnedMod(def.id)}
                                className={`px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider border inline-flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0 ${
                                  state.chips >= upgradeCost
                                    ? 'bg-[#7c3aed] hover:bg-[#6d28d9] border-[#c084fc] text-[#f8f6f0] cursor-pointer'
                                    : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                                }`}
                              >
                                <ArrowUpCircle className="w-3.5 h-3.5" />
                                <span>Upgrade · {upgradeCost} Chips</span>
                              </button>
                            ) : (
                              <span className="px-2 py-1 bg-[#2b1f08] border border-[#f59e0b] font-mono text-[10px] font-bold text-[#fde047] uppercase whitespace-nowrap shrink-0">
                                Max Level
                              </span>
                            )}

                            {isEquipped ? (
                              <button
                                type="button"
                                onClick={() => handleUnequipSlot(equippedSlotIdx)}
                                className="px-2.5 py-1.5 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] text-[#cbd5e1] font-mono text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Unequip
                              </button>
                            ) : (
                              <button
                                type="button"
                                data-testid={`tycoon-equip-mod-${def.id}`}
                                onClick={() => handleQuickEquipMod(def.id)}
                                className="px-2.5 py-1.5 bg-[#10b981] hover:bg-[#059669] border border-[#a7f3d0] text-[#052e16] font-mono text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {selectedModToSocket === def.id
                                  ? 'Pick Slot →'
                                  : 'Equip / Drag'}
                              </button>
                            )}
                          </>
                        ) : activeJob ? (
                          <span className="font-mono text-[11px] font-bold text-[#fde047] uppercase">
                            Fabrication in Progress...
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`tycoon-craft-mod-${def.id}`}
                            disabled={!canStartCraft}
                            onClick={() => handleStartCraftMod(def.id)}
                            className={`w-full py-1.5 px-3 font-display text-sm font-bold uppercase tracking-wider border tabular-nums whitespace-nowrap shrink-0 ${
                              canStartCraft
                                ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] border-[#bae6fd] text-[#082f49] cursor-pointer'
                                : 'bg-[#1e2433] border-[#334155] text-[#64748b] cursor-not-allowed'
                            }`}
                          >
                            {state.craftingJobs.length >= MAX_CRAFTING_BAYS
                              ? 'Crafting Bays Full (2/2)'
                              : `Craft (${formatCraftDuration(def.craftDurationSec)}) · ${def.craftChipCost} Chips`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
        )}

        {/* First-Visit Shop Naming Overlay */}
        {!state.hasNamedShop && (
          <div className="absolute inset-0 z-30 bg-[#090b10]/95 flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveShopName}
              className="w-full max-w-md bg-[#141925] border-2 border-[#f59e0b] shadow-[6px_6px_0px_#e11d48] p-6 space-y-4"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#f59e0b]">
                  Grand Opening
                </p>
                <h3 className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                  Name Your Electronics Shop
                </h3>
                <p className="text-sm text-[#cbd5e1] mt-1">
                  Pick the sign for your repair &amp; sales factory. You can rename it anytime.
                </p>
              </div>

              <div>
                <label
                  htmlFor="tycoon-first-name-input"
                  className="block font-mono text-xs uppercase tracking-wider text-[#94a3b8] mb-1.5"
                >
                  Shop Name
                </label>
                <input
                  id="tycoon-first-name-input"
                  data-testid="tycoon-name-input"
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={32}
                  placeholder={DEFAULT_SHOP_NAME}
                  autoFocus
                  className="w-full px-3.5 py-2.5 bg-[#0b0e14] border-2 border-[#38bdf8] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider focus:outline-none focus:border-[#facc15]"
                />
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Quick Ideas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SHOP_NAME_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        playUiTick();
                        setNameDraft(suggestion);
                      }}
                      className="px-2.5 py-1 bg-[#1e2536] hover:bg-[#2a344c] border border-[#475569] font-mono text-xs text-[#e2e8f0] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                data-testid="tycoon-open-shop-btn"
                className="w-full py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] text-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Shop &amp; Start Earning!
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
