import React, { useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Copy,
  Eye,
  EyeOff,
  Fingerprint,
  Gem,
  Inbox,
  Loader2,
  LogIn,
  LogOut,
  Search,
  Send,
  Shield,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getHeroConfig, getVehicleConfig, getXpForNextLevel } from '../game/config.ts';
import type {
  DirectorySearchResult,
  FriendRequestDoc,
  FriendWithPresence,
  HeroId,
  MatchRecordDoc,
  VehicleId,
} from '../lib/firestoreStore.ts';
import { ClanBadge } from './ClanBadge.tsx';
import { RankBadge } from './RankBadge.tsx';

type ProfileTab = 'profile' | 'friends';

interface PlayerProfileModalProps {
  open: boolean;
  initialTab?: ProfileTab;
  playerId: string;
  callsign: string;
  clan: string;
  level: number;
  xp: number;
  gold: number;
  diamonds: number;
  selectedHero: HeroId;
  selectedVehicle: VehicleId;
  isSignedIn: boolean;
  userEmail: string | null;
  profileVisible: boolean;
  matchHistory: MatchRecordDoc[];
  friends: FriendWithPresence[];
  incomingRequests: FriendRequestDoc[];
  outgoingRequests: FriendRequestDoc[];
  friendsLoading: boolean;
  onSearchPlayers: (queryText: string) => Promise<DirectorySearchResult[]>;
  onSendFriendRequest: (targetPlayerId: string) => Promise<void>;
  onAcceptFriendRequest: (req: FriendRequestDoc) => Promise<void>;
  onDeclineFriendRequest: (req: FriendRequestDoc) => Promise<void>;
  onCancelFriendRequest: (req: FriendRequestDoc) => Promise<void>;
  onRemoveFriend: (friend: FriendWithPresence) => Promise<void>;
  onUpdateClan: (nextClan: string) => void;
  onToggleProfileVisible: () => void;
  onSignIn: () => void;
  onLogout: () => void;
  onClose: () => void;
}

function formatLastSeen(lastSeenMs: number | null): string {
  if (!lastSeenMs) return 'OFFLINE';
  const diffSec = Math.max(0, Math.floor((Date.now() - lastSeenMs) / 1000));
  if (diffSec < 60) return 'LAST SEEN JUST NOW';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `LAST SEEN ${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `LAST SEEN ${hrs}H AGO`;
  return `LAST SEEN ${Math.floor(hrs / 24)}D AGO`;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  open,
  initialTab = 'profile',
  playerId,
  callsign,
  clan,
  level,
  xp,
  gold,
  diamonds,
  selectedHero,
  selectedVehicle,
  isSignedIn,
  userEmail,
  profileVisible,
  matchHistory,
  friends,
  incomingRequests,
  outgoingRequests,
  friendsLoading,
  onSearchPlayers,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onCancelFriendRequest,
  onRemoveFriend,
  onUpdateClan,
  onToggleProfileVisible,
  onSignIn,
  onLogout,
  onClose,
}) => {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [copied, setCopied] = useState(false);
  const [clanDraft, setClanDraft] = useState(clan);
  const [clanSavedToast, setClanSavedToast] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResults, setSearchResults] = useState<DirectorySearchResult[]>([]);
  const [sendingTargetId, setSendingTargetId] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [friendFeedback, setFriendFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  React.useEffect(() => {
    setClanDraft(clan);
  }, [clan, open]);

  React.useEffect(() => {
    if (!open || tab !== 'friends' || !isSignedIn) return;
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setSearchResults([]);
      setHasSearched(false);
      setSearching(false);
      return;
    }
    if (trimmed.length < 2) return;

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      onSearchPlayers(trimmed)
        .then((res) => {
          if (!cancelled) {
            setSearchResults(res);
            setHasSearched(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSearchResults([]);
            setHasSearched(true);
          }
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, tab, isSignedIn, searchInput, onSearchPlayers]);

  if (!open) return null;

  const xpNeeded = getXpForNextLevel(level);
  const xpPct = Math.min(100, Math.round((xp / xpNeeded) * 100));
  const heroCfg = getHeroConfig(selectedHero);
  const vehCfg = getVehicleConfig(selectedVehicle);

  const totalMatches = matchHistory.length;
  const totalWins = matchHistory.filter((m) => m.victory).length;
  const totalKills = matchHistory.reduce((acc, m) => acc + m.kills, 0);
  const onlineFriendsCount = friends.filter((f) => f.online).length;
  const pendingIncomingCount = incomingRequests.length;

  const handleCopyId = () => {
    try {
      void navigator.clipboard?.writeText(playerId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed || searching) return;
    setSearching(true);
    setFriendFeedback(null);
    try {
      const res = await onSearchPlayers(trimmed);
      setSearchResults(res);
      setHasSearched(true);
    } catch (err) {
      setFriendFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to search players right now.',
      });
    } finally {
      setSearching(false);
    }
  };

  const handleSendToOperator = async (targetPlayerId: string, targetCallsign?: string) => {
    if (sendingTargetId) return;
    setSendingTargetId(targetPlayerId);
    setFriendFeedback(null);
    try {
      await onSendFriendRequest(targetPlayerId);
      setFriendFeedback({
        kind: 'ok',
        text: `Friend request sent to ${targetCallsign || targetPlayerId} (Pending acceptance).`,
      });
    } catch (err) {
      setFriendFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to send friend request right now.',
      });
    } finally {
      setSendingTargetId(null);
    }
  };

  const handleAccept = async (req: FriendRequestDoc) => {
    if (busyReqId) return;
    setBusyReqId(req.id);
    setFriendFeedback(null);
    try {
      await onAcceptFriendRequest(req);
      setFriendFeedback({ kind: 'ok', text: `${req.senderCallsign} added to your Friends list!` });
    } catch (err) {
      setFriendFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to accept request.',
      });
    } finally {
      setBusyReqId(null);
    }
  };

  const handleDecline = async (req: FriendRequestDoc) => {
    if (busyReqId) return;
    setBusyReqId(req.id);
    setFriendFeedback(null);
    try {
      await onDeclineFriendRequest(req);
    } catch (err) {
      setFriendFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to decline request.',
      });
    } finally {
      setBusyReqId(null);
    }
  };

  const handleCancel = async (req: FriendRequestDoc) => {
    if (busyReqId) return;
    setBusyReqId(req.id);
    setFriendFeedback(null);
    try {
      await onCancelFriendRequest(req);
    } catch (err) {
      setFriendFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to cancel request.',
      });
    } finally {
      setBusyReqId(null);
    }
  };

  const handleRemove = async (friend: FriendWithPresence) => {
    if (removingId) return;
    setRemovingId(friend.friendPlayerId);
    setFriendFeedback(null);
    try {
      await onRemoveFriend(friend);
    } catch (err) {
      setFriendFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not remove friend.',
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/85 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Player Profile"
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-cyan-500/40 bg-[#090f1d] shadow-2xl">
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0c1426] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
              {tab === 'friends' ? <Users className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
            </div>
            <div>
              <h2 className="font-['Chakra_Petch'] text-xs font-bold tracking-[0.14em] text-slate-100">
                OPERATOR PROFILE
              </h2>
              <div className="text-[9px] font-semibold tracking-wider text-slate-400">
                {isSignedIn ? userEmail || 'GOOGLE CLOUD SYNC' : 'LOCAL OPERATOR ACCOUNT'}
              </div>
            </div>
          </div>

          {/* Profile / Friends Tab Switcher */}
          <div className="flex items-center gap-1 rounded border border-slate-800 bg-[#070b14] p-0.5">
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`flex items-center gap-1 rounded px-2.5 py-1 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider transition ${
                tab === 'profile'
                  ? 'border border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="h-3 w-3" />
              PROFILE
            </button>
            <button
              type="button"
              onClick={() => setTab('friends')}
              className={`relative flex items-center gap-1 rounded px-2.5 py-1 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider transition ${
                tab === 'friends'
                  ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="h-3 w-3" />
              FRIENDS
              <span className="ml-0.5 rounded bg-slate-800 px-1 font-mono text-[9px] text-emerald-300 tabular-nums">
                {onlineFriendsCount}/{friends.length}
              </span>
              {pendingIncomingCount > 0 && (
                <span className="ml-0.5 rounded bg-amber-400 px-1 font-mono text-[8px] font-extrabold text-slate-950 tabular-nums">
                  +{pendingIncomingCount}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 transition hover:border-cyan-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        {tab === 'profile' ? (
          <div className="flex flex-col gap-2.5 overflow-y-auto p-3.5">
            {/* Identity + Permanent Player ID */}
            <div className="rounded border border-slate-800 bg-[#0d1527] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="truncate font-['Chakra_Petch'] text-sm font-bold text-white">{callsign}</div>
                    <ClanBadge clan={clan} />
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] font-bold text-slate-300">
                    <RankBadge level={level} variant="inline" />
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono text-slate-300 tabular-nums">LV.{level}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
                  <span className="flex items-center gap-1 text-amber-300">
                    <Coins className="h-3 w-3" />
                    {gold}
                  </span>
                  <span className="flex items-center gap-1 text-cyan-300">
                    <Gem className="h-3 w-3" />
                    {diamonds}
                  </span>
                </div>
              </div>

              {/* Visual Rank Tier Badge & Progression Ladder */}
              <div className="mt-2.5">
                <RankBadge level={level} variant="card" />
              </div>

              {/* XP Progress */}
              <div className="mt-2">
                <div className="mb-1 flex justify-between font-mono text-[9px] text-slate-400 tabular-nums">
                  <span>SEASON XP</span>
                  <span>
                    {xp} / {xpNeeded}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                  <div className="h-full bg-cyan-400" style={{ width: `${xpPct}%` }} />
                </div>
              </div>

              {/* Clan Affiliation Field */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateClan(clanDraft);
                  setClanSavedToast(true);
                  window.setTimeout(() => setClanSavedToast(false), 1600);
                }}
                className="mt-2.5 flex items-center gap-1.5 rounded border border-slate-700/80 bg-[#080f1e] px-2.5 py-1.5"
              >
                <div className="flex flex-1 flex-col gap-0.5">
                  <label htmlFor="profile-clan-input" className="text-[8px] font-bold tracking-widest text-slate-400">
                    CLAN AFFILIATION
                  </label>
                  <input
                    id="profile-clan-input"
                    type="text"
                    value={clanDraft}
                    onChange={(e) => setClanDraft(e.target.value.toUpperCase().slice(0, 24))}
                    placeholder="Enter Clan tag (e.g. BASTAR ELITE)"
                    maxLength={24}
                    className="w-full bg-transparent font-['Chakra_Petch'] text-xs font-bold tracking-wider text-amber-200 placeholder:font-sans placeholder:text-[10px] placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <ClanBadge clan={clanDraft} compact showTag={false} />
                <button
                  type="submit"
                  className="rounded border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 font-['Chakra_Petch'] text-[9px] font-bold tracking-wider text-amber-200 hover:bg-amber-500/35"
                >
                  {clanSavedToast ? 'SAVED' : 'SAVE'}
                </button>
              </form>

              {/* Permanent Player ID Card */}
              <div className="mt-2 flex items-center justify-between gap-2 rounded border border-cyan-500/35 bg-[#080f1e] px-2.5 py-1.5">
                <div className="flex items-center gap-1.5">
                  <Fingerprint className="h-3.5 w-3.5 text-cyan-400" />
                  <div>
                    <div className="text-[8px] font-bold tracking-widest text-slate-400">PERMANENT PLAYER ID</div>
                    <div className="font-mono text-xs font-bold tracking-wider text-cyan-200">{playerId}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'COPIED' : 'COPY'}
                </button>
              </div>
            </div>

            {/* Loadout & Career Snapshot */}
            <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
              <div className="rounded border border-slate-800 bg-[#0d1527] p-2">
                <div className="text-[8px] font-bold text-slate-400">MATCHES</div>
                <div className="text-xs font-bold text-white tabular-nums">{totalMatches}</div>
              </div>
              <div className="rounded border border-slate-800 bg-[#0d1527] p-2">
                <div className="flex items-center justify-center gap-0.5 text-[8px] font-bold text-amber-400">
                  <Trophy className="h-2.5 w-2.5" />
                  BOOYAH
                </div>
                <div className="text-xs font-bold text-amber-300 tabular-nums">{totalWins}</div>
              </div>
              <div className="rounded border border-slate-800 bg-[#0d1527] p-2">
                <div className="text-[8px] font-bold text-rose-400">KILLS</div>
                <div className="text-xs font-bold text-rose-300 tabular-nums">{totalKills}</div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded border border-slate-800 bg-[#0d1527] px-2.5 py-2 text-[10px]">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Shield className="h-3 w-3 text-amber-400" />
                ACTIVE RIG
              </span>
              <span className="truncate font-['Chakra_Petch'] font-bold text-slate-100">
                {heroCfg.name} • {vehCfg.name}
              </span>
            </div>

            {/* Separate Profile Visibility Control */}
            <div className="flex items-center justify-between gap-2 rounded border border-slate-700/80 bg-[#0d1527] px-2.5 py-2">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-100">
                  {profileVisible ? (
                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  Show Profile in Lobby
                </div>
                <div className="text-[9px] text-slate-400">
                  Turn off to hide your player profile badge separately from the lobby bar
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleProfileVisible}
                className={`shrink-0 rounded border px-2.5 py-1 text-[10px] font-bold tracking-wider transition ${
                  profileVisible
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300'
                    : 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                }`}
              >
                {profileVisible ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 overflow-y-auto p-3.5">
            {/* Shareable Permanent Player ID Strip */}
            <div className="flex items-center justify-between rounded border border-cyan-500/30 bg-[#080f1e] px-2.5 py-1.5">
              <div className="text-[9px] text-slate-300">
                <span className="font-bold text-slate-400">YOUR ID: </span>
                <span className="font-mono font-bold text-cyan-200">{playerId}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyId}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[9px] font-bold text-slate-200 hover:border-cyan-400"
              >
                {copied ? <Check className="h-2.5 w-2.5 text-emerald-400" /> : <Copy className="h-2.5 w-2.5" />}
                {copied ? 'COPIED' : 'COPY ID'}
              </button>
            </div>

            {!isSignedIn ? (
              <div className="rounded border border-amber-500/40 bg-amber-950/20 p-3 text-center">
                <Users className="mx-auto h-6 w-6 text-amber-300" />
                <div className="mt-1.5 font-['Chakra_Petch'] text-xs font-bold tracking-wider text-amber-200">
                  GOOGLE SIGN-IN REQUIRED FOR FRIENDS
                </div>
                <p className="mt-1 text-[10px] text-slate-300">
                  Link your Google account to send friend requests by Permanent Player ID and see live online status.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded bg-cyan-400 px-3 py-1.5 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-slate-950 hover:bg-cyan-300"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  LINK GOOGLE ACCOUNT
                </button>
              </div>
            ) : (
              <>
                {/* Search Operators by Callsign or Permanent Player ID */}
                <form onSubmit={handleSearchSubmit} className="flex flex-col gap-1.5">
                  <label htmlFor="friend-search-input" className="text-[9px] font-bold tracking-widest text-slate-400">
                    FIND PLAYERS BY CALLSIGN OR PLAYER ID
                  </label>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="friend-search-input"
                        type="text"
                        value={searchInput}
                        onChange={(e) => {
                          setSearchInput(e.target.value);
                          setFriendFeedback(null);
                        }}
                        placeholder="Search callsign or CGF-12345678..."
                        maxLength={32}
                        className="w-full rounded border border-slate-700 bg-[#080d18] py-1.5 pl-8 pr-7 font-mono text-xs font-bold tracking-wide text-white placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      {searchInput && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchInput('');
                            setSearchResults([]);
                            setHasSearched(false);
                            setFriendFeedback(null);
                          }}
                          aria-label="Clear player search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={searching || !searchInput.trim()}
                      className="flex items-center gap-1 rounded bg-cyan-400 px-3 py-1.5 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {searching ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />}
                      SEARCH
                    </button>
                  </div>

                  {friendFeedback && (
                    <div
                      className={`rounded border px-2 py-1 text-[10px] font-semibold ${
                        friendFeedback.kind === 'ok'
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                          : 'border-rose-500/40 bg-rose-950/30 text-rose-300'
                      }`}
                    >
                      {friendFeedback.text}
                    </div>
                  )}

                  {/* Live Search Results */}
                  {searchInput.trim().length > 0 && (searching || hasSearched) && (
                    <div className="flex flex-col gap-1.5 rounded border border-cyan-500/30 bg-[#080f1e] p-2">
                      <div className="flex items-center justify-between text-[9px] font-bold tracking-widest text-cyan-300">
                        <span>DIRECTORY RESULTS</span>
                        {!searching && (
                          <span className="font-mono text-slate-400 tabular-nums">{searchResults.length} FOUND</span>
                        )}
                      </div>

                      {searching ? (
                        <div className="flex items-center justify-center gap-1.5 py-3 text-[10px] text-slate-400">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                          SEARCHING OPERATORS...
                        </div>
                      ) : searchResults.length === 0 ? (
                        <div className="flex flex-col items-center gap-1.5 py-2.5 text-center text-[10px] text-slate-400">
                          <span>
                            No matching operators found for &ldquo;{searchInput.trim()}&rdquo;.
                          </span>
                          {/^CGF-[A-Z0-9]{4,20}$/.test(searchInput.trim().toUpperCase()) && (
                            <button
                              type="button"
                              onClick={() => void handleSendToOperator(searchInput.trim().toUpperCase())}
                              disabled={Boolean(sendingTargetId)}
                              className="inline-flex items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 font-['Chakra_Petch'] text-[9px] font-bold tracking-wider text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                            >
                              <Send className="h-2.5 w-2.5" />
                              TRY DIRECT REQUEST TO {searchInput.trim().toUpperCase()}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto pr-0.5">
                          {searchResults.map((op) => {
                            const isFriend = friends.some((f) => f.friendPlayerId === op.playerId);
                            const incomingReq = incomingRequests.find((r) => r.senderPlayerId === op.playerId);
                            const isPendingOut = outgoingRequests.some((r) => r.receiverPlayerId === op.playerId);
                            const opHero = getHeroConfig(op.selectedHero);

                            return (
                              <div
                                key={op.playerId}
                                className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#0c1426] px-2.5 py-1.5"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    title={op.online ? op.statusText : 'Offline'}
                                    className={`h-2 w-2 shrink-0 rounded-full ${
                                      op.online
                                        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]'
                                        : 'bg-slate-600'
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="truncate font-['Chakra_Petch'] text-xs font-bold text-white">
                                        {op.callsign}
                                      </span>
                                      <ClanBadge clan={op.clan} compact />
                                      <RankBadge level={op.level} variant="inline" />
                                      <span className="font-mono text-[9px] font-semibold text-slate-400 tabular-nums">
                                        LV.{op.level}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[9px] text-slate-400">
                                      <span className="font-mono text-cyan-300/80">{op.playerId}</span>
                                      <span>•</span>
                                      <span className="truncate">{opHero.name}</span>
                                      <span>•</span>
                                      <span className={op.online ? 'text-emerald-300' : 'text-slate-500'}>
                                        {op.online ? op.statusText : 'OFFLINE'}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="shrink-0">
                                  {isFriend ? (
                                    <span className="inline-flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/15 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-bold text-emerald-300">
                                      <Check className="h-3 w-3" />
                                      FRIEND
                                    </span>
                                  ) : incomingReq ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleAccept(incomingReq)}
                                      disabled={busyReqId === incomingReq.id}
                                      className="inline-flex items-center gap-1 rounded bg-emerald-500 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-bold tracking-wider text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                                    >
                                      {busyReqId === incomingReq.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Check className="h-3 w-3" />
                                      )}
                                      ACCEPT
                                    </button>
                                  ) : isPendingOut ? (
                                    <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/10 px-2 py-1 font-mono text-[8px] font-bold text-amber-300">
                                      <Clock className="h-2.5 w-2.5" />
                                      PENDING
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => void handleSendToOperator(op.playerId, op.callsign)}
                                      disabled={sendingTargetId === op.playerId}
                                      className="inline-flex items-center gap-1 rounded bg-cyan-400 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-bold tracking-wider text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
                                    >
                                      {sendingTargetId === op.playerId ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <UserPlus className="h-3 w-3" />
                                      )}
                                      SEND REQUEST
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </form>

                {/* Incoming Pending Friend Requests (Must Accept Before Appearing in Friends List) */}
                {incomingRequests.length > 0 && (
                  <div className="flex flex-col gap-1.5 rounded border border-amber-500/40 bg-amber-950/15 p-2">
                    <div className="flex items-center justify-between text-[9px] font-bold tracking-widest text-amber-300">
                      <span className="flex items-center gap-1">
                        <Inbox className="h-3 w-3" />
                        INCOMING FRIEND REQUESTS ({incomingRequests.length})
                      </span>
                      <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[8px] text-amber-200">
                        PENDING
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#0b1324] px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-['Chakra_Petch'] text-xs font-bold text-white">
                              {req.senderCallsign}
                            </div>
                            <div className="font-mono text-[9px] text-cyan-300/80">{req.senderPlayerId}</div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleAccept(req)}
                              disabled={busyReqId === req.id}
                              className="flex items-center gap-1 rounded bg-emerald-500 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-bold tracking-wider text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                            >
                              {busyReqId === req.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                              ACCEPT
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDecline(req)}
                              disabled={busyReqId === req.id}
                              aria-label={`Decline ${req.senderCallsign}`}
                              className="rounded border border-rose-500/50 bg-rose-950/40 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-bold text-rose-300 hover:bg-rose-900/50 disabled:opacity-50"
                            >
                              DECLINE
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Outgoing Pending Sent Requests */}
                {outgoingRequests.length > 0 && (
                  <div className="flex flex-col gap-1 rounded border border-slate-800 bg-[#0b1222] p-2">
                    <div className="flex items-center justify-between text-[9px] font-bold tracking-widest text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-cyan-400" />
                        SENT REQUESTS ({outgoingRequests.length})
                      </span>
                      <span className="text-[8px] text-cyan-300">AWAITING ACCEPTANCE</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      {outgoingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-[#090f1d] px-2 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-['Chakra_Petch'] text-[11px] font-bold text-slate-200">
                              {req.receiverCallsign}
                            </div>
                            <div className="font-mono text-[8px] text-slate-400">{req.receiverPlayerId}</div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="rounded border border-amber-400/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[8px] font-bold text-amber-300">
                              PENDING
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCancel(req)}
                              disabled={busyReqId === req.id}
                              className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[8px] font-bold text-slate-300 hover:border-rose-500/60 hover:text-rose-300 disabled:opacity-50"
                            >
                              CANCEL
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Accepted Friends List with Live Online Status */}
                <div className="flex items-center justify-between text-[9px] font-bold tracking-widest text-slate-400">
                  <span>SQUAD ROSTER ({friends.length})</span>
                  <span className="text-emerald-400">{onlineFriendsCount} ONLINE</span>
                </div>

                {friendsLoading ? (
                  <div className="flex items-center justify-center gap-2 rounded border border-slate-800 bg-[#0d1527] py-6 text-[10px] text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    SYNCING FRIENDS PRESENCE...
                  </div>
                ) : friends.length === 0 ? (
                  <div className="rounded border border-slate-800 bg-[#0d1527] px-3 py-5 text-center text-[10px] text-slate-400">
                    No accepted friends yet. Send a friend request above or accept an incoming request to add squadmates.
                  </div>
                ) : (
                  <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-0.5">
                    {friends.map((f) => {
                      const fHero = getHeroConfig(f.selectedHero);
                      return (
                        <div
                          key={f.friendPlayerId}
                          className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#0d1527] px-2.5 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              title={f.online ? f.statusText : 'Offline'}
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                f.online
                                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                                  : 'bg-slate-600'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate font-['Chakra_Petch'] text-xs font-bold text-white">
                                  {f.liveCallsign}
                                </span>
                                <ClanBadge clan={f.clan} compact />
                                <RankBadge level={f.level} variant="inline" />
                                <span className="font-mono text-[9px] font-semibold text-slate-400 tabular-nums">
                                  LV.{f.level}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[9px] text-slate-400">
                                <span className="font-mono text-cyan-300/80">{f.friendPlayerId}</span>
                                <span>•</span>
                                <span className="truncate">{fHero.name}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider ${
                                f.online
                                  ? f.statusText === 'IN MATCH'
                                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                                    : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              {f.online ? f.statusText : formatLastSeen(f.lastSeenMs)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleRemove(f)}
                              disabled={removingId === f.friendPlayerId}
                              aria-label={`Remove ${f.liveCallsign}`}
                              className="rounded border border-slate-700/80 bg-slate-900 p-1 text-slate-400 transition hover:border-rose-500/60 hover:text-rose-300 disabled:opacity-50"
                            >
                              {removingId === f.friendPlayerId ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-[#070c17] px-3.5 py-2">
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="flex items-center gap-1 rounded border border-rose-500/50 bg-rose-950/40 px-2.5 py-1.5 text-[10px] font-bold text-rose-300 hover:bg-rose-900/50"
            >
              <LogOut className="h-3 w-3" />
              SIGN OUT
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-950/50 px-2.5 py-1.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-900/50"
            >
              <LogIn className="h-3 w-3" />
              LINK GOOGLE
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded bg-amber-400 px-4 py-1.5 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-slate-950 hover:bg-amber-300"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
