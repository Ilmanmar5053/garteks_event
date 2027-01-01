import { supabase, isSupabaseConfigured } from "./supabase";
import {
  DEFAULT_MASTER_DATA,
  DoorprizeWinner,
  INITIAL_DEMO_SURVEYS,
  INITIAL_DEMO_WINNERS,
  MemberSurvey,
  SiteMasterData,
} from "./event-data";

const LS_MASTER_KEY = "garteks20_master_data_v1";
const LS_MASTER_OVERRIDE_KEY = "garteks20_master_local_override_v1";
const LS_SURVEYS_KEY = "garteks20_surveys_v1";
const LS_SURVEYS_OVERRIDE_KEY = "garteks20_surveys_local_override_v1";
const LS_WINNERS_KEY = "garteks20_winners_v1";
const LS_WINNERS_OVERRIDE_KEY = "garteks20_winners_local_override_v1";
const LS_FEEDBACK_KEY = "garteks20_feedback_v1";
const LS_FEEDBACK_OVERRIDE_KEY = "garteks20_feedback_local_override_v1";

function readLocalOverride<T>(key: string, overrideKey: string): T | null {
  if (typeof window === "undefined") return null;
  if (localStorage.getItem(overrideKey) !== "1") return null;
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function setLocalOverride(overrideKey: string, active: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (active) {
      localStorage.setItem(overrideKey, "1");
    } else {
      localStorage.removeItem(overrideKey);
    }
  } catch {
    // ignore storage errors
  }
}

export interface PostEventFeedback {
  id?: string;
  member_name: string;
  rating: number;
  favorite_moment: string;
  suggestion: string;
  created_at?: string;
}

function notifyDataChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("garteks-data-updated"));
  }
}

async function apiGet<T>(key: string): Promise<T | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch(`/api/store?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function apiPost<T>(body: Record<string, unknown>): Promise<T | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchMasterData(): Promise<SiteMasterData> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("site_master_data")
      .select("data")
      .eq("key", "main")
      .maybeSingle();
    if (!error && data?.data) {
      const partial = data.data as Partial<SiteMasterData>;
      return {
        ...DEFAULT_MASTER_DATA,
        ...partial,
        eventMeta: {
          ...DEFAULT_MASTER_DATA.eventMeta,
          ...(partial.eventMeta ?? {}),
        },
      };
    }
  }

  if (
    typeof window !== "undefined" &&
    localStorage.getItem(LS_MASTER_OVERRIDE_KEY) === "1"
  ) {
    const rawOverride = localStorage.getItem(LS_MASTER_KEY);
    if (rawOverride) {
      try {
        const partial = JSON.parse(rawOverride) as Partial<SiteMasterData>;
        return {
          ...DEFAULT_MASTER_DATA,
          ...partial,
          eventMeta: {
            ...DEFAULT_MASTER_DATA.eventMeta,
            ...(partial.eventMeta ?? {}),
          },
        };
      } catch {
        // fallback to server/default
      }
    }
  }

  const shared = await apiGet<SiteMasterData>("masterData");
  if (shared) return shared;

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LS_MASTER_KEY);
    if (raw) {
      try {
        const partial = JSON.parse(raw) as Partial<SiteMasterData>;
        return {
          ...DEFAULT_MASTER_DATA,
          ...partial,
          eventMeta: {
            ...DEFAULT_MASTER_DATA.eventMeta,
            ...(partial.eventMeta ?? {}),
          },
        };
      } catch {
        // fallback
      }
    }
  }
  return DEFAULT_MASTER_DATA;
}

export async function saveMasterData(
  payload: SiteMasterData
): Promise<{ ok: boolean; error: string | null }> {
  let savedToServer = false;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("site_master_data").upsert(
      {
        key: "main",
        data: payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    if (error) return { ok: false, error: error.message };
    savedToServer = true;
  } else {
    const res = await apiPost<{ ok?: boolean; readonly?: boolean }>({
      action: "saveMasterData",
      payload,
    });
    savedToServer = Boolean(res?.ok);
  }

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(LS_MASTER_KEY, JSON.stringify(payload));
      if (savedToServer) {
        localStorage.removeItem(LS_MASTER_OVERRIDE_KEY);
      } else {
        localStorage.setItem(LS_MASTER_OVERRIDE_KEY, "1");
      }
    } catch {
      // shared server file already saved
    }
    window.dispatchEvent(new Event("garteks-master-updated"));
  }
  return { ok: true, error: null };
}

export async function resetMasterData(): Promise<SiteMasterData> {
  await saveMasterData(DEFAULT_MASTER_DATA);
  return DEFAULT_MASTER_DATA;
}

export async function fetchSurveys(): Promise<MemberSurvey[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("members_survey")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) return data as MemberSurvey[];
  }

  const localOverride = readLocalOverride<MemberSurvey[]>(
    LS_SURVEYS_KEY,
    LS_SURVEYS_OVERRIDE_KEY
  );
  if (localOverride !== null) return localOverride;

  const shared = await apiGet<MemberSurvey[]>("surveys");
  if (shared) return shared;

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LS_SURVEYS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as MemberSurvey[];
      } catch {
        // fallback
      }
    }
  }
  return INITIAL_DEMO_SURVEYS;
}

export async function submitSurvey(
  payload: Omit<MemberSurvey, "id" | "created_at">
): Promise<{ data: MemberSurvey | null; error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("members_survey")
      .insert([payload])
      .select()
      .single();
    if (error) return { data: null, error: error.message };
    notifyDataChanged();
    return { data: data as MemberSurvey, error: null };
  }

  const existing = await fetchSurveys();
  const res = await apiPost<{
    data?: MemberSurvey | null;
    error?: string | null;
    readonly?: boolean;
  }>({
    action: "submitSurvey",
    payload,
  });
  if (res?.data) {
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, false);
    notifyDataChanged();
    return { data: res.data, error: res.error ?? null };
  }

  const newItem: MemberSurvey = {
    ...payload,
    id: `local-${Date.now()}`,
    created_at: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(LS_SURVEYS_KEY, JSON.stringify([newItem, ...existing]));
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, true);
    notifyDataChanged();
  }
  return { data: newItem, error: null };
}

export async function toggleCheckIn(
  ticketCode: string,
  nextState: boolean
): Promise<boolean> {
  const checkedInAt = nextState ? new Date().toISOString() : null;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("members_survey")
      .update({ is_checked_in: nextState, checked_in_at: checkedInAt })
      .eq("ticket_code", ticketCode);
    if (!error) notifyDataChanged();
    return !error;
  }

  const existing = await fetchSurveys();
  const res = await apiPost<{ ok?: boolean }>({
    action: "toggleCheckIn",
    ticketCode,
    nextState,
  });
  if (res?.ok) {
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, false);
    notifyDataChanged();
    return true;
  }

  if (typeof window !== "undefined") {
    const updated = existing.map((item) =>
      item.ticket_code === ticketCode
        ? { ...item, is_checked_in: nextState, checked_in_at: checkedInAt }
        : item
    );
    localStorage.setItem(LS_SURVEYS_KEY, JSON.stringify(updated));
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, true);
    notifyDataChanged();
    return true;
  }
  return false;
}

export async function bulkToggleCheckIn(
  ticketCodes: string[],
  nextState: boolean
): Promise<boolean> {
  if (ticketCodes.length === 0) return true;
  const checkedInAt = nextState ? new Date().toISOString() : null;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("members_survey")
      .update({ is_checked_in: nextState, checked_in_at: checkedInAt })
      .in("ticket_code", ticketCodes);
    if (!error) notifyDataChanged();
    return !error;
  }

  const existing = await fetchSurveys();
  const res = await apiPost<{ ok?: boolean }>({
    action: "bulkToggleCheckIn",
    ticketCodes,
    nextState,
  });
  if (res?.ok) {
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, false);
    notifyDataChanged();
    return true;
  }

  if (typeof window !== "undefined") {
    const codeSet = new Set(ticketCodes);
    const updated = existing.map((item) =>
      codeSet.has(item.ticket_code)
        ? { ...item, is_checked_in: nextState, checked_in_at: checkedInAt }
        : item
    );
    localStorage.setItem(LS_SURVEYS_KEY, JSON.stringify(updated));
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, true);
    notifyDataChanged();
    return true;
  }
  return false;
}

export async function fetchWinners(): Promise<DoorprizeWinner[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("doorprize_winners")
      .select("*")
      .order("drawn_at", { ascending: false });
    if (!error && data) return data as DoorprizeWinner[];
  }

  const localOverride = readLocalOverride<DoorprizeWinner[]>(
    LS_WINNERS_KEY,
    LS_WINNERS_OVERRIDE_KEY
  );
  if (localOverride !== null) return localOverride;

  const shared = await apiGet<DoorprizeWinner[]>("winners");
  if (shared) return shared;

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LS_WINNERS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as DoorprizeWinner[];
      } catch {
        // fallback
      }
    }
  }
  return INITIAL_DEMO_WINNERS;
}

export async function addWinner(
  winner: Omit<DoorprizeWinner, "id" | "drawn_at">
): Promise<DoorprizeWinner | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("doorprize_winners")
      .insert([winner])
      .select()
      .single();
    if (!error && data) {
      notifyDataChanged();
      return data as DoorprizeWinner;
    }
    return null;
  }

  const existing = await fetchWinners();
  const res = await apiPost<{ data?: DoorprizeWinner }>({
    action: "addWinner",
    payload: winner,
  });
  if (res?.data) {
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, false);
    notifyDataChanged();
    return res.data;
  }

  const newWinner: DoorprizeWinner = {
    ...winner,
    id: `win-${Date.now()}`,
    drawn_at: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(LS_WINNERS_KEY, JSON.stringify([newWinner, ...existing]));
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, true);
    notifyDataChanged();
  }
  return newWinner;
}

export async function updateWinnerClaimStatus(
  id: string,
  status: "Sudah Diambil" | "Menunggu Pengambilan"
): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("doorprize_winners")
      .update({ claim_status: status })
      .eq("id", id);
    if (!error) notifyDataChanged();
    return !error;
  }

  const existing = await fetchWinners();
  const res = await apiPost<{ ok?: boolean }>({
    action: "updateWinnerClaimStatus",
    id,
    status,
  });
  if (res?.ok) {
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, false);
    notifyDataChanged();
    return true;
  }

  if (typeof window !== "undefined") {
    const updated = existing.map((w) =>
      w.id === id ? { ...w, claim_status: status } : w
    );
    localStorage.setItem(LS_WINNERS_KEY, JSON.stringify(updated));
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, true);
    notifyDataChanged();
    return true;
  }
  return false;
}

export async function deleteWinner(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("doorprize_winners")
      .delete()
      .eq("id", id);
    if (!error) notifyDataChanged();
    return !error;
  }

  const existing = await fetchWinners();
  const res = await apiPost<{ ok?: boolean }>({ action: "deleteWinner", id });
  if (res?.ok) {
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, false);
    notifyDataChanged();
    return true;
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(
      LS_WINNERS_KEY,
      JSON.stringify(existing.filter((w) => w.id !== id))
    );
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, true);
    notifyDataChanged();
    return true;
  }
  return false;
}

export async function clearAllSurveys(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("members_survey")
      .delete()
      .neq("ticket_code", "");
    if (!error) notifyDataChanged();
    return !error;
  }

  const res = await apiPost<{ ok?: boolean }>({ action: "clearAllSurveys" });
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_SURVEYS_KEY, JSON.stringify([]));
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, !res?.ok);
    notifyDataChanged();
  }
  return true;
}

export async function clearAllWinners(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("doorprize_winners")
      .delete()
      .neq("ticket_code", "");
    if (!error) notifyDataChanged();
    return !error;
  }

  const res = await apiPost<{ ok?: boolean }>({ action: "clearAllWinners" });
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_WINNERS_KEY, JSON.stringify([]));
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, !res?.ok);
    notifyDataChanged();
  }
  return true;
}

export async function clearAllOperationalData(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const [a, b] = await Promise.all([clearAllSurveys(), clearAllWinners()]);
    return a && b;
  }

  const res = await apiPost<{ ok?: boolean }>({
    action: "clearAllOperationalData",
  });
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_SURVEYS_KEY, JSON.stringify([]));
    localStorage.setItem(LS_WINNERS_KEY, JSON.stringify([]));
    localStorage.setItem(LS_FEEDBACK_KEY, JSON.stringify([]));
    const needOverride = !res?.ok;
    setLocalOverride(LS_SURVEYS_OVERRIDE_KEY, needOverride);
    setLocalOverride(LS_WINNERS_OVERRIDE_KEY, needOverride);
    setLocalOverride(LS_FEEDBACK_OVERRIDE_KEY, needOverride);
    notifyDataChanged();
  }
  return true;
}

export async function fetchFeedback(): Promise<PostEventFeedback[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("post_event_feedback")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) return data as PostEventFeedback[];
  }

  const localOverride = readLocalOverride<PostEventFeedback[]>(
    LS_FEEDBACK_KEY,
    LS_FEEDBACK_OVERRIDE_KEY
  );
  if (localOverride !== null) return localOverride;

  const shared = await apiGet<PostEventFeedback[]>("feedback");
  if (shared) return shared;

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LS_FEEDBACK_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as PostEventFeedback[];
      } catch {
        // fallback
      }
    }
  }
  return [];
}

export async function clearAllFeedback(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("post_event_feedback")
      .delete()
      .gte("rating", 0);
    if (!error) notifyDataChanged();
    return !error;
  }

  const res = await apiPost<{ ok?: boolean }>({ action: "clearAllFeedback" });
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_FEEDBACK_KEY, JSON.stringify([]));
    setLocalOverride(LS_FEEDBACK_OVERRIDE_KEY, !res?.ok);
    notifyDataChanged();
  }
  return true;
}

export async function submitFeedback(
  payload: Omit<PostEventFeedback, "id" | "created_at">
): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("post_event_feedback")
      .insert([payload]);
    if (!error) notifyDataChanged();
    return !error;
  }

  const existing = await fetchFeedback();
  const res = await apiPost<{ ok?: boolean }>({
    action: "submitFeedback",
    payload,
  });
  if (res?.ok) {
    setLocalOverride(LS_FEEDBACK_OVERRIDE_KEY, false);
    notifyDataChanged();
    return true;
  }

  if (typeof window !== "undefined") {
    const updated = [
      {
        ...payload,
        id: `fb-${Date.now()}`,
        created_at: new Date().toISOString(),
      },
      ...existing,
    ];
    localStorage.setItem(LS_FEEDBACK_KEY, JSON.stringify(updated));
    setLocalOverride(LS_FEEDBACK_OVERRIDE_KEY, true);
    notifyDataChanged();
    return true;
  }
  return false;
}
