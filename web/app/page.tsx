"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Search,
  FolderOpen,
  Settings2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Database,
  LoaderCircle,
  Moon,
  Star,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@/components/ui/combobox";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import { api, date, size } from "@/lib/scout-api";
import { watchSnapshotFocus } from "@/lib/focus-refresh";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { RoleRatings } from "@/components/role-ratings";
import { RatingSystemSettings } from "@/components/rating-system-settings";
import { CacheSettings } from "@/components/cache-settings";
import { AppActions } from "@/components/app-actions";
import { UpdateBanner } from "@/components/update-banner";
import { useUpdates } from "@/hooks/use-updates";
import { CacheLifecycle, handleSnapshotError, isCacheAbort, watchCacheRevision, type CacheClearResult } from "@/lib/cache";
import { playerSearchQuery, ratingIdentity, ratingParams, reconcileRatingView, sameRatingSystem } from "@/lib/rating-systems";
import { roleLabel, selectRole } from "@/lib/role-ratings";
import { PlayerColumnChooser } from "@/components/player-column-chooser";
import { PlayerListTable } from "@/components/player-list-table";
import { FilterControl, FilterToolbar } from "@/components/filter-toolbar";
import { RoleFilterDialog } from "@/components/role-filter-dialog";
import { PlayerWindow } from "@/components/player-window";
import { defaultPlayerWindowLayout, type PlayerWindowLayout } from "@/lib/player-window";
import { useDesktopTitleBar, WindowControls } from "@/components/window-controls";
import { clearClubOnSnapshotChange, defaultToolbar, normalizeToolbar, toolbarFields } from "@/lib/filter-toolbar";
import { readAttributeRanges, replaceAttributeRanges } from "@/lib/attribute-filters";
import { readRoleFilter, reconcileRoleFilter, replaceRoleFilter, type RoleRatingFilter } from "@/lib/role-filter";
import { formatPlayerMoney, formatWeeklyWage } from "@/lib/player-values";
import { PositionFilter, PositionMatching } from "@/components/position-filter";
import { PlayerRangeFilter } from "@/components/player-range-filter";
import { playerRanges } from "@/lib/range-filter";
import { activeFilterCount, defaultPositionFilters, positionMatchOf, selectedPositions, selectPositions } from "@/lib/position-filter";
import type { PositionMatch } from "@/lib/position-filter";
import { columnStorageKey, legacyColumnStorageKey, workspaceColumns, normalizeColumns, playerColumns, restoreColumnPreferences, resolveColumnSort, visibleSort } from "@/lib/player-columns";
import { currentValue, requestSnapshot, resourceKey } from "@/lib/snapshot-request";
import { PlayerPageCache } from "@/lib/player-page-cache";
import type { ScopedValue } from "@/lib/snapshot-request";
import type {
  Attribute,
  Option,
  SaveFile,
  Job,
  Snapshot,
  Detail,
  Results,
  RoleCatalog,
} from "@/lib/scout-api";

function Picker({
  label,
  options,
  value,
  onChange,
  placeholder = "Any",
  disabled = false,
  allowClear = true,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
}) {
  const [text, setText] = useState("");
  const selected = options.find((o) => o.value === value) ?? null;
  const filtered = useMemo(
    () =>
      options
        .filter(
          (o) =>
            text === selected?.label ||
            o.label.toLocaleLowerCase().includes(text.toLocaleLowerCase()),
        )
        .slice(0, 100),
    [options, text, selected?.label],
  );
  return (
    <Combobox
      items={filtered}
      value={selected}
      onValueChange={(v) => onChange(v?.value ?? "")}
      onInputValueChange={setText}
      itemToStringLabel={(o) => o.label}
      isItemEqualToValue={(a, b) => a.value === b.value}
      filter={null}
      disabled={disabled}
    >
      <ComboboxInput
        id={label.replace(/\W/g, "-").toLowerCase()}
        aria-label={label}
        placeholder={placeholder}
        showClear={allowClear && !!value}
      />
      <ComboboxContent>
        <ComboboxEmpty>No matches</ComboboxEmpty>
        <ComboboxList>
          {(o: Option) => (
            <ComboboxItem key={o.value} value={o}>
              <span className="picker-option">
                {o.label}
                {o.description && <small>{o.description}</small>}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  return (
    <Select items={options} value={value} onValueChange={(v) => onChange(v ?? "")}>
      <SelectTrigger id={label.replace(/\W/g, "-").toLowerCase()} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
const groups = ["Technical", "Mental", "Physical", "Goalkeeping", "Feet", "Hidden"];
type AppTheme = "light" | "dark";
const defaultFilters: Record<string, string> = {
  q: "",
  club: "",
  nation: "",
  ...defaultPositionFilters,
  role: "",
  roleMin: "",
  ageMin: "",
  ageMax: "",
  caMin: "",
  caMax: "",
  paMin: "",
  paMax: "",
  askingPriceMax: "",
  weeklyWageMax: "",
};
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
function ratingClass(v: number | null | undefined) {
  return v == null
    ? "rating unavailable"
    : v >= 16
      ? "rating excellent"
      : v >= 11
        ? "rating good"
        : "rating";
}

export default function Home() {
  const titleBar = useDesktopTitleBar();
  const updates = useUpdates();
  const [cacheLifecycle] = useState(() => new CacheLifecycle());
  const cacheApi = cacheLifecycle.request;
  const [clearingCache, setClearingCache] = useState(false);
  const [saves, setSaves] = useState<SaveFile[]>([]),
    [selected, setSelected] = useState(""),
    [folder, setFolder] = useState("");
  const [attributes, setAttributes] = useState<Attribute[]>([]),
    [positions, setPositions] = useState<string[]>([]);
  const [roleCatalog, setRoleCatalog] = useState<RoleCatalog | null>(null);
  const applyRoleCatalog = useCallback((next: RoleCatalog) => {
    setRoleCatalog(previous => sameRatingSystem(next, previous) ? previous : next);
  }, []);
  const refreshRoleCatalog = useCallback(async () => {
    applyRoleCatalog(await api<RoleCatalog>('/roles'));
  }, [applyRoleCatalog]);
  const [columnIds, setColumnIds] = useState<string[]>(workspaceColumns);
  const [toolbarIds, setToolbarIds] = useState<string[]>(defaultToolbar);
  const [playerWindowLayout, setPlayerWindowLayout] = useState(defaultPlayerWindowLayout);
  const [theme, setTheme] = useState<AppTheme | null>(null);
  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); }, [theme]);
  const layoutWrite = useRef(Promise.resolve());
  const availableColumns = useMemo(() => playerColumns(roleCatalog?.roles ?? [], attributes), [roleCatalog, attributes]);
  const displayedColumns = useMemo(() => columnIds.flatMap(id => availableColumns.filter(column => column.id === id)), [columnIds, availableColumns]);
  const displayedRoleIds = useMemo(() => displayedColumns.flatMap(column => column.roleId ? [column.roleId] : []).sort(), [displayedColumns]);
  const displayedAttributeKeys = useMemo(() => displayedColumns.flatMap(column => column.attributeKey ? [column.attributeKey] : []), [displayedColumns]);
  const displayBestRole = columnIds.includes('bestRoleRating');
  const displayPhaseFits = columnIds.includes('ipFit') || columnIds.includes('oopFit');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null),
    [job, setJob] = useState<Job | null>(null),
    [starting, setStarting] = useState(false);
  const requestedRead = useRef<string | null>(null);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [initializing, setInitializing] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false),
    [folderDraft, setFolderDraft] = useState(""),
    [folderError, setFolderError] = useState(""),
    [savingFolder, setSavingFolder] = useState(false);
  const [view, setView] = useState<"players" | "shortlist">("players");
  const [playerFilters, setPlayerFilters] = useState(defaultFilters);
  const [savedFilters, setSavedFilters] = useState(defaultFilters);
  const filters = view === "players" ? playerFilters : savedFilters;
  const attributeRanges = useMemo(() => readAttributeRanges(filters, attributes), [filters, attributes]);
  const roleFilter = useMemo(() => readRoleFilter(filters, roleCatalog?.roles ?? []), [filters, roleCatalog]);
  const setFilters = view === "players" ? setPlayerFilters : setSavedFilters;
  const [sort, setSort] = useState("pa"),
    [direction, setDirection] = useState("desc"),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState("50");
  const [searchResponse, setSearchResponse] = useState<ScopedValue<Results> | null>(null),
    [spinnerKey, setSpinnerKey] = useState<string | null>(null),
    [searchError, setSearchError] = useState("");
  const [searchRetry, setSearchRetry] = useState(0);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [shortlist, setShortlist] = useState<ScopedValue<number[]> | null>(null);
  const [shortlistVersion, setShortlistVersion] = useState(0);
  const [shortlistError, setShortlistError] = useState("");
  const [shortlistRetry, setShortlistRetry] = useState(0);
  const [shortlistBusy, setShortlistBusy] = useState(false);
  const shortlistWrite = useRef(false);
  const [detailId, setDetailId] = useState<number | null>(null),
    [detailResponse, setDetailResponse] = useState<ScopedValue<Detail> | null>(null),
    [detailError, setDetailError] = useState("");
  const [detailRole, setDetailRole] = useState("");
  const jobId = job?.id,
    jobStatus = job?.status,
    snapshotId = snapshot?.snapshotId;
  const running = jobStatus === "running";
  const systemKey = ratingIdentity(roleCatalog);
  const systemQuery = ratingParams(roleCatalog);
  const pageCache = useMemo(() => new PlayerPageCache(snapshotId ?? '', roleCatalog), [snapshotId, roleCatalog]);
  useEffect(() => () => pageCache.clear(), [pageCache]);
  const previousFilters = useRef(filters);
  const detailKey = resourceKey(snapshotId, `${detailId}:${systemKey}`);
  const detail = currentValue(detailResponse, detailKey);
  const shortlistKey = resourceKey(snapshotId, "shortlist");
  const shortlistUids = currentValue(shortlist, shortlistKey);
  const shortlisted = useMemo(() => new Set(shortlistUids ?? []), [shortlistUids]);
  const chosen = saves.find((s) => s.id === selected);
  const activeSaveName = snapshot?.sourceName.replace(/\.fm$/i, "");
  const applySaves = useCallback((files: SaveFile[], preferSnapshot?: string) => {
    setSaves(files);
    setSelected((old) =>
      files.some((s) => s.id === old)
        ? old
        : ((
            files.find((s) => s.snapshotId === preferSnapshot) ??
            files[0]
          )?.id ?? ""),
    );
  }, []);
  const refresh = useCallback(async (preferSnapshot?: string) => {
    const list = await cacheApi<{ saves: SaveFile[] }>("/saves");
    applySaves(list.saves, preferSnapshot);
  }, [applySaves, cacheApi]);
  const finishRead = useCallback(async (completed: Job, message: string) => {
    // A job already running at startup can update the save list, but only a
    // Read save click in this window authorizes opening its player data.
    if (requestedRead.current !== completed.id) {
      await refresh();
      return;
    }
    const meta = await cacheApi<Snapshot>("/snapshots/" + completed.snapshotId);
    if (requestedRead.current !== completed.id) return;
    if (meta.snapshotId === snapshotId && completed.playerCount !== undefined) {
      // A repaired index has the same snapshot ID but needs a new search.
      pageCache.clear();
      setSearchResponse(null);
      setSearchRetry(attempt => attempt + 1);
    }
    setPlayerFilters(current => clearClubOnSnapshotChange(current, snapshotId, meta.snapshotId));
    setSavedFilters(current => clearClubOnSnapshotChange(current, snapshotId, meta.snapshotId));
    setSnapshot(meta);
    setDetailId(null);
    setHighlightedId(null);
    setView("players");
    setShortlistError("");
    setPage(1);
    await refresh(completed.snapshotId);
    if (requestedRead.current === completed.id) setNotice(message);
  }, [cacheApi, refresh, snapshotId, pageCache]);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const [settings, catalog, roles, layout] = await Promise.all([
          cacheApi<{ folder: string; lastSnapshot?: string; activeJob: Job | null; cacheRevision: string }>("/settings"),
          api<{ attributes: Attribute[]; positions: string[] }>("/attributes"),
          api<RoleCatalog>("/roles"),
          api<{ filters?: string[]; columns?: string[]; playerWindow?: PlayerWindowLayout; theme?: AppTheme }>("/layout").catch(() => null),
        ]);
        if (!live) return;
        cacheLifecycle.observe(settings.cacheRevision);
        setFolder(settings.folder);
        if (!settings.folder) {
          setFolderDraft("");
          setSettingsOpen(true);
        }
        setAttributes(catalog.attributes);
        setPositions(catalog.positions);
        setRoleCatalog(roles);
        const columns = playerColumns(roles.roles, catalog.attributes);
        let restored = workspaceColumns;
        try {
          const current = window.localStorage.getItem(columnStorageKey);
          const legacy = window.localStorage.getItem(legacyColumnStorageKey);
          if (current || legacy) restored = restoreColumnPreferences(current, legacy, columns);
        }
        catch { /* The default view works when device storage is unavailable. */ }
        if (layout?.columns) restored = normalizeColumns(layout.columns, columns);
        const nextSort = resolveColumnSort(restored, 'pa', 'desc', '');
        setColumnIds(restored);
        setSort(nextSort.sort);
        setDirection(nextSort.direction);
        setToolbarIds(normalizeToolbar(layout?.filters));
        if (layout?.playerWindow) setPlayerWindowLayout(layout.playerWindow);
        setTheme(layout?.theme === "dark" ? "dark" : "light");
        setJob(settings.activeJob);
        await refresh(settings.lastSnapshot);
      } catch (e) {
        if (live && !isCacheAbort(e)) setError(errorText(e));
      } finally {
        if (live) {
          setTheme(current => current ?? "light");
          setInitializing(false);
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [refresh, cacheLifecycle, cacheApi]);
  useEffect(() => {
    if (!jobId || jobStatus !== "running" || clearingCache) return;
    let cancelled = false,
      timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await cacheApi<Job>("/imports/" + jobId);
        if (cancelled) return;
        setJob(next);
        if (next.status === "complete") {
          await finishRead(next, "Save loaded. Player ratings are ready.");
        } else if (next.status === "error") setError(next.message);
        else if (next.status === "running") timer = setTimeout(poll, 450);
      } catch (e) {
        if (!cancelled && !isCacheAbort(e)) {
          setError(errorText(e));
          timer = setTimeout(poll, 2000);
        }
      }
    };
    timer = setTimeout(poll, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId, jobStatus, finishRead, cacheApi, clearingCache]);
  // Recheck the source when returning to the app after playing or saving in FM.
  useEffect(() => {
    if (!snapshotId || clearingCache) return;
    return watchSnapshotFocus({
      target: window,
      snapshotId,
      request: cacheApi,
      setSnapshot,
      setSaves: applySaves,
    });
  }, [snapshotId, applySaves, cacheApi, clearingCache]);
  const [viewSystemKey, setViewSystemKey] = useState('');
  if (roleCatalog && viewSystemKey !== systemKey) {
    setViewSystemKey(systemKey);
    const next = reconcileRatingView(roleCatalog, filters, columnIds, sort, direction, attributes);
    setFilters(next.filters);
    const other = view === "players" ? setSavedFilters : setPlayerFilters;
    other(previous => reconcileRoleFilter(previous, roleCatalog.roles));
    setColumnIds(next.columnIds);
    setSort(next.sort);
    setDirection(next.direction);
    setDetailRole(previous => roleCatalog.roles.some(role => role.id === previous) ? previous : '');
    setPage(1);
  }
  // Another local window may change the workspace's active system.
  useEffect(() => {
    if (settingsOpen) return; // The open editor refreshes the library and publishes its catalog.
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      void api<RoleCatalog>('/roles', { signal }).then(next => {
        if (!signal.aborted) applyRoleCatalog(next);
      }).catch(e => { if (!signal.aborted) setError(errorText(e)); });
    };
    window.addEventListener('focus', refresh);
    return () => { controller?.abort(); window.removeEventListener('focus', refresh); };
  }, [applyRoleCatalog, settingsOpen]);
  const query = useMemo(() => playerSearchQuery(filters, sort, direction, page, limit, displayedRoleIds, displayBestRole, roleCatalog, displayedAttributeKeys, displayPhaseFits)
    + (view === "shortlist" ? `&shortlist=1&shortlistVersion=${shortlistVersion}` : ""),
    [filters, sort, direction, page, limit, displayedRoleIds, displayBestRole, roleCatalog, displayedAttributeKeys, displayPhaseFits, view, shortlistVersion]);
  const searchKey = resourceKey(snapshotId, query);
  const result = pageCache.peek(query) ?? currentValue(searchResponse, searchKey);
  const searching = Boolean(snapshotId && roleCatalog && !result && !searchError);
  const showSearchSpinner = searching && spinnerKey === searchKey;
  const searchMessage = pageCache.prepared ? 'Searching players…' : 'Preparing player ratings…';
  const listLoadingMessage = initializing ? "Opening your workspace…"
    : starting || running ? "Reading save…"
      : showSearchSpinner ? searchMessage : "";
  const unloadCache = useCallback(() => {
    cacheLifecycle.cancel();
    pageCache.clear();
    requestedRead.current = null;
    setSnapshot(null); setDetailId(null); setDetailResponse(null); setDetailRole('');
    setSearchResponse(null); setSpinnerKey(null); setSearchError(''); setDetailError('');
    setJob(null); setStarting(false); setPlayerFilters(defaultFilters); setSavedFilters(defaultFilters); setPage(1);
    setView("players"); setHighlightedId(null);
    const nextSort = resolveColumnSort(columnIds, 'pa', 'desc', '');
    setSort(nextSort.sort); setDirection(nextSort.direction);
    setError(''); setNotice('Cache cleared. Read a save to load it again.');
    setSaves(previous => previous.map(save => ({ ...save, cached: false })));
    void refresh().catch(e => { if (!isCacheAbort(e)) setError(errorText(e)); });
  }, [cacheLifecycle, pageCache, columnIds, refresh]);
  const observeCacheRevision = useCallback((revision: string) => {
    if (cacheLifecycle.observe(revision)) unloadCache();
  }, [cacheLifecycle, unloadCache]);
  useEffect(() => {
    if (!snapshotId || clearingCache) return;
    return requestSnapshot<{ uids: number[] }>({
      path: `/snapshots/${snapshotId}/shortlist`, request: cacheApi,
      onValue: value => { setShortlist({ key: shortlistKey, value: value.uids }); setShortlistError(""); },
      onError: e => { if (!isCacheAbort(e)) setShortlistError(errorText(e)); },
    });
  }, [snapshotId, shortlistKey, cacheApi, clearingCache, shortlistRetry]);
  // Remote request state must reset whenever a new search starts.
  // oxlint-disable-next-line react/react-compiler
  useEffect(() => {
    // oxlint-disable-next-line react/react-compiler -- reset state for this remote request
    setSpinnerKey(null);
    setSearchError("");
    const filtersChanged = previousFilters.current !== filters;
    previousFilters.current = filters;
    if (!snapshotId || !roleCatalog || clearingCache) return;
    const cached = pageCache.peek(query);
    if (cached) {
      void pageCache.load(query, cacheApi<Results>); // Touch the LRU without a request.
      setSearchResponse({ key: searchKey, value: cached });
      return;
    }
    const spinner = setTimeout(() => setSpinnerKey(searchKey), pageCache.prepared ? 150 : 0);
    const stop = requestSnapshot<Results>({
      path: query, request: path => pageCache.load(path, cacheApi<Results>), delay: filtersChanged ? 200 : 0,
      onValue: value => {
        if (sameRatingSystem(value, roleCatalog)) setSearchResponse({ key: searchKey, value });
        else void refreshRoleCatalog().catch(e => setSearchError(errorText(e)));
      },
      onError: e => {
        if (isCacheAbort(e)) return;
        setSearchResponse(null);
        void handleSnapshotError(e, {
          request: cacheApi, onRevision: observeCacheRevision, refreshRoles: refreshRoleCatalog,
          onError: error => setSearchError(errorText(error)),
        });
      },
      onSettled: () => { clearTimeout(spinner); setSpinnerKey(null); },
    });
    return () => { clearTimeout(spinner); stop(); };
  }, [snapshotId, query, searchKey, roleCatalog, refreshRoleCatalog, pageCache, filters, cacheApi, clearingCache, observeCacheRevision, searchRetry]);
  // Clear the previous player's remote data before requesting another identity.
  // oxlint-disable-next-line react/react-compiler
  useEffect(() => {
    // oxlint-disable-next-line react/react-compiler -- prevent displaying the previous identity
    setDetailResponse(null);
    setDetailError("");
    if (detailId === null || !snapshotId || !roleCatalog || clearingCache) return;
    return requestSnapshot<Detail>({
      path: `/snapshots/${snapshotId}/players/${detailId}?${systemQuery}`, request: cacheApi,
      onValue: value => {
        if (sameRatingSystem(value, roleCatalog)) setDetailResponse({ key: detailKey, value });
        else void refreshRoleCatalog().catch(e => setDetailError(errorText(e)));
      },
      onError: e => {
        void handleSnapshotError(e, {
          request: cacheApi, onRevision: observeCacheRevision, refreshRoles: refreshRoleCatalog,
          onError: error => setDetailError(errorText(error)),
        });
      },
    });
  }, [detailId, snapshotId, detailKey, systemQuery, roleCatalog, refreshRoleCatalog, cacheApi, clearingCache, observeCacheRevision]);
  function openPlayer(id: number, roleId?: string) {
    setHighlightedId(id);
    setDetailRole(roleId ?? (sort.startsWith('role:') ? sort.slice(5) : filters.role));
    setDetailId(id);
  }
  function saveColumns(ids: string[]) {
    const next = normalizeColumns(ids, availableColumns);
    setColumnIds(next);
    saveLayout("columns", { ids: next });
    return next;
  }
  function saveLayout(kind: "filters" | "columns" | "player-window" | "theme", value: { ids: string[] } | PlayerWindowLayout | { theme: AppTheme }) {
    layoutWrite.current = layoutWrite.current.then(async () => {
      try { await api(`/layout/${kind}`, { method: "PUT", body: JSON.stringify(value) }); }
      catch (e) {
        const preference = kind === "theme" ? "theme" : `${kind === "player-window" ? "player window" : kind} layout`;
        setError(`Could not save your ${preference}. ${errorText(e)}`);
      }
    });
  }
  function changePlayerWindow(layout: PlayerWindowLayout) {
    setPlayerWindowLayout(layout);
    saveLayout("player-window", layout);
  }
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveLayout("theme", { theme: next });
  }
  function changeToolbar(ids: string[]) {
    const next = normalizeToolbar(ids);
    const removed = toolbarFields.filter(field => toolbarIds.includes(field.id) && !next.includes(field.id));
    function clearHidden(current: Record<string, string>) {
      return removed.reduce((copy, field) => {
        for (const key of field.keys) copy[key] = defaultFilters[key] ?? "";
        return copy;
      }, { ...current });
    }
    if (removed.length) {
      setPlayerFilters(clearHidden);
      setSavedFilters(clearHidden);
      setPage(1);
      if (removed.some(field => field.id === "role") && sort === "roleRating") {
        const nextSort = resolveColumnSort(columnIds, "pa", "desc", "");
        setSort(nextSort.sort); setDirection(nextSort.direction);
      }
    }
    setToolbarIds(next);
    saveLayout("filters", { ids: next });
  }
  async function toggleShortlist(uid: number) {
    if (!snapshotId || !shortlistUids || shortlistWrite.current) return;
    shortlistWrite.current = true;
    setShortlistBusy(true);
    setShortlistError("");
    try {
      const next = await cacheApi<{ uids: number[] }>(`/snapshots/${snapshotId}/shortlist/${uid}`, {
        method: shortlisted.has(uid) ? "DELETE" : "PUT",
      });
      setShortlist(current => current?.key === shortlistKey ? { key: shortlistKey, value: next.uids } : current);
      setShortlistVersion(version => version + 1);
      if (view === "shortlist") setPage(1);
    } catch (e) {
      if (!isCacheAbort(e)) setShortlistError(errorText(e));
    } finally {
      shortlistWrite.current = false;
      setShortlistBusy(false);
    }
  }
  function changeColumns(ids: string[]) {
    const next = saveColumns(ids);
    const nextSort = resolveColumnSort(next, sort, direction, filters.role);
    if (nextSort.sort !== sort) { setSort(nextSort.sort); setDirection(nextSort.direction); setPage(1); }
  }
  function applyRoleFilter(rule: RoleRatingFilter) {
    const nextFilters = replaceRoleFilter(filters, rule);
    const missingColumns = Object.keys(rule.minimums).map(id => `role:${id}`).filter(id => !columnIds.includes(id));
    const nextColumns = missingColumns.length ? saveColumns([...columnIds, ...missingColumns]) : columnIds;
    const next = selectRole(nextFilters, sort, direction, nextFilters.role);
    const nextSort = resolveColumnSort(nextColumns, next.sort, next.direction, nextFilters.role);
    setFilters(next.filters);
    setSort(nextSort.sort);
    setDirection(nextSort.direction);
    setPage(next.page);
  }
  const updateFilter = (key: string, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const changePositions = (positions: string[], match?: PositionMatch) => {
    const next = selectPositions(filters, positions, match);
    setFilters(next.filters);
    setPage(next.page);
  };
  const clearFilters = () => {
    const nextSort = resolveColumnSort(columnIds, sort, direction, '');
    setFilters({ ...defaultFilters });
    setSort(nextSort.sort);
    setDirection(nextSort.direction);
    setPage(1);
  };
  useEffect(() => {
    if (initializing || clearingCache) return;
    return watchCacheRevision({ target: window, visibility: document, request: cacheApi, onRevision: observeCacheRevision });
  }, [initializing, clearingCache, cacheApi, observeCacheRevision]);
  function cacheCleared(result: CacheClearResult) {
    cacheLifecycle.observe(result.usage.cacheRevision);
    unloadCache();
  }
  function changeCacheClearing(value: boolean) {
    if (value) cacheLifecycle.cancel();
    setClearingCache(value);
  }
  async function importSave() {
    if (!selected || initializing || running || starting || clearingCache) return;
    setStarting(true);
    setError("");
    setNotice("");
    try {
      const next = await cacheApi<Job>("/imports", {
        method: "POST",
        body: JSON.stringify({ saveId: selected }),
      });
      requestedRead.current = next.id;
      setJob(next);
      if (next.status === "complete") {
        await finishRead(next, "Loaded from your local cache.");
      }
    } catch (e) {
      if (!isCacheAbort(e)) setError(errorText(e));
    } finally {
      setStarting(false);
    }
  }
  async function cancelImport() {
    if (!job) return;
    try {
      const next = await cacheApi<Job>("/imports/" + job.id, { method: "DELETE" });
      setJob(next);
      if (next.status === "complete") await finishRead(next, "Save loaded. Player ratings are ready.");
      else setNotice("Import cancelled.");
    } catch (e) {
      if (!isCacheAbort(e)) setError(errorText(e));
    }
  }
  async function saveFolder() {
    setSavingFolder(true);
    setFolderError("");
    try {
      const settings = await api<{ folder: string }>("/settings", {
        method: "PUT",
        body: JSON.stringify({ folder: folderDraft }),
      });
      setFolder(settings.folder);
      requestedRead.current = null;
      setSnapshot(null);
      setDetailId(null);
      setSearchResponse(null);
      setJob(null);
      setPlayerFilters(defaultFilters);
      setSavedFilters(defaultFilters);
      setView("players");
      setHighlightedId(null);
      setPage(1);
      const nextSort = resolveColumnSort(columnIds, sort, direction, "");
      setSort(nextSort.sort); setDirection(nextSort.direction);
      await refresh();
      setSettingsOpen(false);
      setError("");
      setNotice("Save folder updated.");
    } catch (e) {
      setFolderError(errorText(e));
    } finally {
      setSavingFolder(false);
    }
  }
  const clubOptions = useMemo(
    () => [
      { value: "-1", label: "Club unavailable" },
      ...(snapshot?.clubs ?? []).map((c) => ({ value: String(c.id), label: c.name })),
    ],
    [snapshot?.clubs],
  );
  const nationOptions = useMemo(
    () => (snapshot?.nations ?? []).map((c) => ({ value: String(c.id), label: c.name })),
    [snapshot?.nations],
  );
  const saveOptions = useMemo(
    () =>
      saves.map((s) => ({
        value: s.id,
        label: s.name.replace(/\.fm$/i, ""),
        description: `${size(s.size)} · ${date(s.modified)} · ${s.cached ? "Cached" : "Not imported"}`,
      })),
    [saves],
  );
  const selectedRole = roleCatalog?.roles.find(role => role.id === filters.role);
  const activeFilters = activeFilterCount(filters);
  const filtersDisabled = !snapshot || initializing || clearingCache;
  function switchView(next: "players" | "shortlist") {
    if (view === next) return;
    const nextFilters = next === "players" ? playerFilters : savedFilters;
    const nextSort = resolveColumnSort(columnIds, sort, direction, nextFilters.role);
    setSort(nextSort.sort); setDirection(nextSort.direction);
    setView(next); setPage(1); setDetailId(null); setHighlightedId(null);
  }
  function roleRatingFilter(dedicated: boolean) {
    return <RoleFilterDialog roles={roleCatalog?.roles ?? []} value={roleFilter} onApply={applyRoleFilter}
      disabled={filtersDisabled || !roleCatalog} label={dedicated ? undefined : "Role rating"} compact={!dedicated} />;
  }
  function filterControl(field: typeof toolbarFields[number]) {
    const { id, label } = field;
    if (id === "role") return roleRatingFilter(false);
    let value = filters[id] || "Any";
    let control;
    const range = playerRanges.find(range => range.key === id);
    if (range) {
      const min = filters[id + "Min"], max = filters[id + "Max"];
      value = min && max ? `${min}–${max}` : min ? `≥ ${min}` : max ? `≤ ${max}` : "Any";
      control = <PlayerRangeFilter label={range.label} max={range.max} disabled={!snapshot} value={[min, max]}
        onChange={([lower, upper]) => {
          setFilters(current => ({ ...current, [id + "Min"]: lower, [id + "Max"]: upper }));
          setPage(1);
        }} />;
    } else if (id === "position") {
      const chosen = selectedPositions(filters.position);
      const match = positionMatchOf(filters.positionMatch);
      value = chosen.map(position => positions[Number(position)]).join(match === "or" ? " / " : ", ") || "Any";
      control = <>
        <PositionFilter positions={positions} value={chosen} match={match} disabled={!snapshot} onChange={changePositions} />
        <PositionMatching value={chosen} match={match} disabled={!snapshot} onChange={changePositions} />
        <p className="muted">Positions require 15+ familiarity.</p>
      </>;
    } else if (id === "club" || id === "nation") {
      const options = id === "club" ? clubOptions : nationOptions;
      value = options.find(option => option.value === filters[id])?.label || "Any";
      control = <Picker label={label} options={options} value={filters[id]} onChange={next => updateFilter(id, next)} />;
    } else if (id === "q") {
      control = <Input aria-label={label} maxLength={200} value={filters.q} onChange={event => updateFilter(id, event.target.value)} placeholder="Find a player…" />;
    } else {
      const raw = filters[id] ?? "";
      value = raw ? `≤ ${formatPlayerMoney(Number(raw)).text}` : "Any";
      const wage = id === "weeklyWageMax";
      control = <>
        <label className="toolbar-field-label">
          {wage ? "Maximum weekly wage in save units" : "Maximum price in save units"}
          <Input id={wage ? "weekly-wage-maximum" : "asking-price-maximum"} type="number" min={0} max={Number.MAX_SAFE_INTEGER} step={1} placeholder="Any"
            value={raw} onChange={event => {
              const text = event.target.value, number = Number(text);
              if (!text || (Number.isSafeInteger(number) && number >= 0)) updateFilter(id, text);
            }} />
        </label>
        {wage && <p className="muted">Players with unknown wages are excluded when a maximum is set.</p>}
      </>;
    }
    return <FilterControl label={label} value={value} disabled={filtersDisabled}>{control}
      {field.keys.some(key => key !== "positionMatch" && filters[key]) && <Button variant="ghost" size="sm"
        onClick={() => {
          setFilters(current => ({ ...current, ...Object.fromEntries(field.keys.map(key => [key, defaultFilters[key] ?? ""])) }));
          setPage(1);
        }}>Clear {label.toLowerCase()}</Button>}
    </FilterControl>;
  }
  function changeSort(key: string) {
    setSort(key);
    setDirection(
      visibleSort(sort, filters.role) === key
        ? direction === "desc"
          ? "asc"
          : "desc"
        : key === "name" || key === "club"
          ? "asc"
          : "desc",
    );
    setPage(1);
  }
  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / Number(limit)));
  // Progressive enhancement: browser agents use the same filters and player panel as people.
  useEffect(() => {
    type Tool = {
      name: string;
      description: string;
      inputSchema: unknown;
      annotations: {readOnlyHint:boolean;untrustedContentHint:boolean};
      execute: (args: Record<string, unknown>) => Promise<unknown>;
    };
    const context = (
      document as Document & {
        modelContext?: { registerTool: (t: Tool, options:{signal:AbortSignal}) => void|Promise<void> };
      }
    ).modelContext;
    if (!context || !snapshotId || !roleCatalog || clearingCache || view !== "players") return;
    const lifecycle=new AbortController();
    const register=(tool:Tool)=>{try{void Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(e=>console.warn('Browser tool registration failed',e));}catch(e){console.warn('Browser tool registration failed',e);}};
    register({
      name: "search_players",
      annotations:{readOnlyHint:false,untrustedContentHint:true},
      description:
        "Search players in the loaded FM27 save and apply the same filters to the visible table.",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string" },
          minimumPotential: { type: "integer", minimum: 1, maximum: 200 },
        },
        additionalProperties: false,
      },
      execute: async (args) => {
        const q = typeof args.name === "string" ? args.name.slice(0, 200) : "";
        const pa = Number(args.minimumPotential ?? 1);
        if (!Number.isInteger(pa) || pa < 1 || pa > 200)
          throw new Error("Potential must be 1–200.");
        const nextFilters = { ...defaultFilters, q, paMin: String(pa) };
        const nextSort = resolveColumnSort(columnIds, 'pa', 'desc', '');
        const nextQuery = playerSearchQuery(nextFilters, nextSort.sort, nextSort.direction, 1, '50', displayedRoleIds, displayBestRole, roleCatalog, displayedAttributeKeys, displayPhaseFits);
        const found = await pageCache.load(nextQuery, cacheApi<Results>);
        if (lifecycle.signal.aborted) throw new Error('The active save or view changed.');
        flushSync(()=>{setPlayerFilters(nextFilters);setToolbarIds(previous => [...new Set([...previous, ...(q ? ["q"] : []), "pa"])]);setSort(nextSort.sort);setDirection(nextSort.direction);setPage(1);setLimit('50');setSearchResponse({key:resourceKey(snapshotId,nextQuery),value:found});});
        return found;
      },
    });
    register({
      name: "open_player",
      annotations:{readOnlyHint:false,untrustedContentHint:true},
      description: "Open a player by entity ID from the currently loaded save.",
      inputSchema: {
        type: "object",
        properties: { playerId: { type: "integer", minimum: 0 } },
        required: ["playerId"],
        additionalProperties: false,
      },
      execute: async (args) => {
        const id = Number(args.playerId);
        if (!Number.isInteger(id) || id < 0) throw new Error("Invalid player ID.");
        const p = await cacheApi<Detail>(`/snapshots/${snapshotId}/players/${id}`);
        if (lifecycle.signal.aborted) throw new Error('The active save changed.');
        flushSync(()=>{setDetailRole('');setDetailId(p.id);setHighlightedId(p.id);});
        return {id:p.id,name:p.name,status:'opened'};
      },
    });
    return () => {
      lifecycle.abort();
    };
  }, [snapshotId, displayedRoleIds, displayedAttributeKeys, columnIds, displayBestRole, displayPhaseFits, roleCatalog, pageCache, cacheApi, clearingCache, view]);

  return (
    <main className="scout-app">
      <header className="workspace-header" data-desktop={titleBar ? "" : undefined} data-tauri-drag-region={titleBar ? "deep" : undefined}>
        <div className="workspace-brand">
          <span className="workspace-mark" aria-hidden="true" />
          <span>SaveLens 27</span>
        </div>
        <div className="workspace-save-controls">
          <div className="workspace-save">
            <FolderOpen size={17} aria-hidden="true" />
            <Picker label="Save game" options={saveOptions} value={selected} onChange={setSelected}
              placeholder={initializing ? "Finding saves…" : "Choose a save"} disabled={running || starting || clearingCache} allowClear={false} />
          </div>
          <Button type="button" size="sm" variant="outline" className="workspace-read-save"
            disabled={!chosen || initializing || running || starting || clearingCache} onClick={() => void importSave()}>
            <Database size={15} aria-hidden="true" /> Read save
          </Button>
        </div>
        <nav className="workspace-tabs" aria-label="Workspace">
          <Button size="sm" type="button" variant={view === "players" ? "default" : "secondary"}
            aria-current={view === "players" ? "page" : undefined} onClick={() => switchView("players")}>Players</Button>
          <Button size="sm" type="button" variant={view === "shortlist" ? "default" : "secondary"} disabled={!snapshot}
            aria-current={view === "shortlist" ? "page" : undefined} onClick={() => switchView("shortlist")}>
            Shortlist {shortlistUids && <span className="shortlist-count">{shortlistUids.length.toLocaleString()}</span>}
          </Button>
        </nav>
        {titleBar && <div className="window-drag-space" aria-hidden="true" />}
        <div className="header-actions">
          <Button variant="ghost" size="icon-sm" aria-label="Refresh saves" disabled={running || starting || clearingCache}
            onClick={() => { setError(""); void refresh().catch(e => setError(errorText(e))); }}>
            <RefreshCw size={16} />
          </Button>
          <AppActions updates={updates} />
          <Button type="button" variant="ghost" size="sm" className="theme-toggle" aria-label="Dark mode"
            aria-pressed={theme === "dark"} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            disabled={theme === null} onClick={toggleTheme}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />} <span>Dark mode</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            setFolderDraft(folder); setFolderError(""); setSettingsOpen(true);
          }} aria-label="Settings" title="Settings"><Settings2 size={16} /> <span>Settings</span></Button>
        </div>
        {titleBar && <WindowControls titleBar={titleBar} onError={setError} />}
      </header>
      <UpdateBanner updates={updates} />
      {running && job && (
        <section className="import-progress">
          <Progress value={job.progress}>
            <ProgressLabel>{job.message}</ProgressLabel>
            <ProgressValue />
          </Progress>
          <Button variant="outline" onClick={() => void cancelImport()}>
            Cancel import
          </Button>
        </section>
      )}
      {error && (
        <div className="message error" role="alert">
          {error}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={16} />
          </Button>
        </div>
      )}
      {notice && !error && <output className="notice">{notice}</output>}
      {snapshot?.stale && (
        <div className="message warning">
          This snapshot is out of date. Read the save again to refresh its players.
        </div>
      )}
      {snapshot?.warnings.map((w) => (
        <div className="message warning" key={w}>
          {w}
        </div>
      ))}
      <FilterToolbar visible={toolbarIds} onChange={changeToolbar} renderField={filterControl}
        roleFilter={roleRatingFilter(true)} active={activeFilters} onReset={clearFilters} disabled={filtersDisabled}
        attributes={attributes} ranges={attributeRanges} onApplyRanges={ranges => {
          setFilters(current => replaceAttributeRanges(current, ranges));
          setPage(1);
        }} />
      {shortlistError && <div className="message error" role="alert">
        {shortlistError}
        <Button size="sm" variant="outline" disabled={shortlistBusy} onClick={() => setShortlistRetry(value => value + 1)}>
          Refresh shortlist
        </Button>
      </div>}
      <section className="workspace-results results">
          <div className="results-heading">
            <div className="table-heading">
              <h1>{view === "shortlist" ? "Shortlist" : "Players"} {result && <span>({result.total.toLocaleString()})</span>}</h1>
              {view === "shortlist" && activeSaveName && <span className="muted">{activeSaveName}</span>}
              {snapshot && <span className="table-hint">Double-click for details</span>}
              {selectedRole && <span className="table-hint">{roleLabel(selectedRole)} / 100</span>}
            </div>
            <div className="results-tools">
              <PlayerColumnChooser columns={availableColumns} selected={columnIds} onChange={changeColumns} disabled={!roleCatalog} />
            </div>
          </div>
          {searchError ? (
            <div className="message error" role="alert">
              {searchError}
            </div>
          ) : (
            <div className="player-list-viewport">
              <div className="player-table" aria-busy={initializing || starting || running || searching}>
                <PlayerListTable players={result?.players ?? []} columns={displayedColumns}
                  roles={roleCatalog?.roles ?? []}
                  sort={visibleSort(sort, filters.role)} direction={direction} onSort={changeSort} onOpen={openPlayer}
                  selected={highlightedId} onSelect={setHighlightedId} shortlisted={shortlisted}
                  onShortlist={uid => void toggleShortlist(uid)} shortlistDisabled={shortlistBusy || !shortlistUids || clearingCache} />
              </div>
              {listLoadingMessage ? (
                <output className="player-list-state">
                  <span className="player-list-loading">
                    <LoaderCircle className="spin" size={30} aria-hidden="true" />
                    {listLoadingMessage}
                  </span>
                </output>
              ) : (!snapshot || (result && !result.players.length)) && (
                <div className="empty-state player-list-state">
                  <Search size={32} aria-hidden="true" />
                  <h3>
                    {!snapshot ? "No save is open"
                      : view === "shortlist" && shortlistUids?.length === 0 ? "Your shortlist is empty" : "No players match these filters"}
                  </h3>
                  <p>
                    {!snapshot
                      ? "Choose a save and click Read save to load its players."
                      : view === "shortlist" && shortlistUids?.length === 0 ? "Star a player or add them from their details to save them to this shortlist." : "Try widening or clearing a filter."}
                  </p>
                  {snapshot && (view === "shortlist" && shortlistUids?.length === 0
                    ? <Button variant="outline" onClick={() => switchView("players")}>Browse players</Button>
                    : <Button variant="outline" onClick={clearFilters}>Reset filters</Button>)}
                </div>
              )}
            </div>
          )}
          {snapshot && result && result.total > 0 && (
            <div className="results-footer">
              <span className="muted">
                {((page - 1) * Number(limit) + 1).toLocaleString()}–
                {Math.min(page * Number(limit), result.total).toLocaleString()} of{" "}
                {result.total.toLocaleString()}
              </span>
              <div className="paging">
                <Choice
                  label="Players per page"
                  value={limit}
                  options={["25", "50", "100", "250"].map((n) => ({
                    value: n,
                    label: n + " / page",
                  }))}
                  onChange={(v) => {
                    setLimit(v);
                    setPage(1);
                  }}
                />
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Previous page"
                        disabled={page <= 1 || searching}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft size={16} />
                      </Button>
                    </PaginationItem>
                    <PaginationItem>
                      <span className="page-number">
                        {page} / {pages}
                      </span>
                    </PaginationItem>
                    <PaginationItem>
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Next page"
                        disabled={page >= pages || searching}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        <ChevronRight size={16} />
                      </Button>
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </div>
          )}
      </section>
      {snapshot && <footer className="workspace-status">
        <span>{activeSaveName} · {snapshot.playerCount.toLocaleString()} indexed</span>
        <span>{date(snapshot.gameDate)} · Read-only save</span>
      </footer>}

      <RatingSystemSettings open={settingsOpen} onOpenChange={setSettingsOpen} attributes={attributes} onCatalog={applyRoleCatalog}>
          <label className="settings-label" htmlFor="save-folder-path">
            Save folder
            <Input
              id="save-folder-path"
              aria-label="Save folder"
              value={folderDraft}
              onChange={(e) => setFolderDraft(e.target.value)}
            />
          </label>
          <p className="muted">
            Extracted data is cached locally in your app data folder. No account or running
            game is needed.
          </p>
          {folderError && (
            <p className="error-text" role="alert">
              {folderError}
            </p>
          )}
          <Button
            disabled={running || savingFolder || clearingCache || !folderDraft.trim()}
            onClick={() => void saveFolder()}
          >
            {savingFolder ? "Saving…" : "Save folder"}
          </Button>
          {running && <p className="muted">Wait for the current import before changing folders.</p>}
          <CacheSettings open={settingsOpen} busy={running || starting || savingFolder} clearing={clearingCache}
            memoryBytes={() => pageCache.estimatedBytes()} onClearing={changeCacheClearing}
            onCleared={cacheCleared} onRevision={observeCacheRevision} request={cacheApi} />
      </RatingSystemSettings>
      {detailId !== null && (
        <PlayerWindow title={detail ? `${detail.name} — Player details` : "Player details"}
          onClose={() => setDetailId(null)}
          layout={playerWindowLayout} onLayoutChange={changePlayerWindow}
          footer={detail && <>
            <Button size="sm" aria-pressed={shortlisted.has(detail.uid)}
              title={shortlisted.has(detail.uid) ? "Remove from shortlist" : "Add to shortlist"}
              disabled={shortlistBusy || !shortlistUids || clearingCache} onClick={() => void toggleShortlist(detail.uid)}>
              <Star size={15} fill={shortlisted.has(detail.uid) ? "currentColor" : "none"} />
              {shortlisted.has(detail.uid) ? "Saved to shortlist" : "Add to shortlist"}
            </Button>
            <span>Shortlist · {activeSaveName}</span>
          </>}>
          {detailError ? (
            <div className="message error" role="alert">
              {detailError}
            </div>
          ) : !detail ? (
            <div className="empty-state">
              <LoaderCircle className="spin" />
            </div>
          ) : (
            <div className="detail-body">
              <div className="player-window-identity">
                <div className="player-monogram" aria-hidden="true">{detail.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("")}</div>
                <div><h3>{detail.name}</h3><p>{detail.positions.join(", ")} · {detail.club ?? "Club unavailable"}</p></div>
                <div className="ability-tile"><span>CA</span><strong>{detail.ca}<small> / 200</small></strong></div>
                <div className="ability-tile"><span>PA</span><strong>{detail.pa}<small> / 200</small></strong></div>
              </div>
              <div className="player-window-meta">
                <span>Age <b>{detail.age}</b></span>
                <span>Nation <b>{detail.nationalities.join(", ") || "—"}</b></span>
                <span>Height <b>{detail.scoutingDetails?.height == null ? "—" : `${detail.scoutingDetails.height} cm`}</b></span>
                <span>Ask <b>{formatPlayerMoney(detail.askingPrice).text}</b></span>
                <span title={formatWeeklyWage(detail.weeklyWage).title}>Wage <b>{formatWeeklyWage(detail.weeklyWage).text}{detail.weeklyWage != null && " / wk"}</b></span>
              </div>
              <div className="detail-position">
                <span>Positions</span>
                {detail.positionRatings.map(
                  (v, i) =>
                    v >= 10 && (
                      <span className="position-chip" key={i}>
                        {positions[i]} <b>{v}</b>
                      </span>
                    ),
                )}
              </div>
              <Tabs key={JSON.stringify([detailKey, detailRole])} defaultValue={detailRole ? "roles" : "attributes"} className="profile-tabs">
                <TabsList aria-label="Player information">
                  <TabsTrigger value="attributes">Attributes</TabsTrigger>
                  <TabsTrigger value="roles">Role ratings</TabsTrigger>
                  <TabsTrigger value="scouting">Scouting details</TabsTrigger>
                </TabsList>
                <TabsContent value="roles">
                  {roleCatalog?.gameVersion === "FM24" && <p className="detail-note">This legacy system uses FM24 roles on the attributes in this FM27 save.</p>}
                  <RoleRatings key={JSON.stringify([detailKey, detailRole, systemKey])} player={detail} roles={roleCatalog?.roles ?? []} initialRoleId={detailRole} systemName={roleCatalog?.systemName ?? ''} attributes={attributes} />
                </TabsContent>
                <TabsContent value="scouting">
                  <div className="attribute-groups">
                    <section className="attribute-group">
                      <h3>Fitness &amp; morale</h3>
                      {[
                        ["Born", date(detail.birthDate)],
                        ["Height", detail.scoutingDetails?.height == null ? null : `${detail.scoutingDetails.height} cm`],
                        ["Condition", detail.scoutingDetails?.condition == null ? null : `${detail.scoutingDetails.condition / 100}%`],
                        ["Match sharpness", detail.scoutingDetails?.matchSharpness == null ? null : `${detail.scoutingDetails.matchSharpness / 100}%`],
                        ["Jadedness", detail.scoutingDetails?.jadedness],
                        ["Morale", detail.scoutingDetails?.morale == null ? null : `${detail.scoutingDetails.morale} / 20`],
                      ].map(([label, value]) => (
                        <div className="attribute-row" key={label}><span>{label}</span><strong>{value ?? "—"}</strong></div>
                      ))}
                    </section>
                    <section className="attribute-group">
                      <h3>International record</h3>
                      {[
                        ["Senior caps", detail.scoutingDetails?.international?.intCaps],
                        ["Senior goals", detail.scoutingDetails?.international?.intGoals],
                        ["U21 caps", detail.scoutingDetails?.international?.u21Caps],
                        ["U21 goals", detail.scoutingDetails?.international?.u21Goals],
                      ].map(([label, value]) => (
                        <div className="attribute-row" key={label}><span>{label}</span><strong>{value ?? "—"}</strong></div>
                      ))}
                    </section>
                  </div>
                  <p className="detail-note">A dash means the field could not be verified for this player.</p>
                </TabsContent>
                <TabsContent value="attributes">
              <div className="attribute-groups">
                {groups.map((group) => (
                  <section className="attribute-group" key={group}>
                    <h3>
                      {group}
                      <small> / 20</small>
                    </h3>
                    {attributes
                      .filter((a) => a.group === group)
                      .sort((a, b) => a.label.localeCompare(b.label))
                      .map((a) => (
                        <div className="attribute-row" key={a.key}>
                          <span>
                            {a.label}
                            {a.inverted && (
                              <small title="A lower value is generally preferable"> ↓</small>
                            )}
                          </span>
                          <strong className={ratingClass(detail.attributes[a.key])}>
                            {detail.attributes[a.key] ?? "—"}
                          </strong>
                        </div>
                      ))}
                  </section>
                ))}
              </div>
              <p className="detail-note">
                ↓ Lower is generally preferable. A dash means unavailable. Position ratings below 10
                are omitted from this summary.
              </p>
                </TabsContent>
              </Tabs>
              <p className="detail-id">
                Player ID {detail.uid} <span>·</span> {snapshot?.sourceName}
              </p>
            </div>
          )}
        </PlayerWindow>
      )}
    </main>
  );
}
