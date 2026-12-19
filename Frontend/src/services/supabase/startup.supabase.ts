import { supabase, getActiveUserId } from "@/config/supabase";
import type {
  CreateStartupEntryPayload,
  EndStartupCyclePayload,
  StartupCycle,
  StartupData,
  StartupEntry,
  UpdateStartupEntryPayload,
} from "@/types";

const getStartupData = async (): Promise<StartupData> => {
  const userId = await getActiveUserId();

  const [cyclesResult, entriesResult] = await Promise.all([
    supabase
      .from("startup_cycles")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("startup_entries")
      .select("*")
      .eq("user_id", userId)
      .in("type", ["INCOME", "EXPENSE"])
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (cyclesResult.error) {
    throw new Error(
      cyclesResult.error.message || "Failed to fetch startup cycles"
    );
  }
  if (entriesResult.error) {
    throw new Error(
      entriesResult.error.message || "Failed to fetch startup entries"
    );
  }

  const cycles = (cyclesResult.data as StartupCycle[]) ?? [];
  const allEntries = (entriesResult.data as StartupEntry[]) ?? [];

  const activeCycle = cycles.find((c) => !c.ended_at) ?? null;
  const endedCycles = cycles.filter((c) => Boolean(c.ended_at));
  const latestEndedAt = endedCycles[0]?.ended_at ?? null;

  const activeEntries = activeCycle
    ? allEntries.filter(
        (e) =>
          e.cycle_id === activeCycle.id ||
          (!e.cycle_id && (!latestEndedAt || e.created_at > latestEndedAt))
      )
    : allEntries.filter(
        (e) => !e.cycle_id && (!latestEndedAt || e.created_at > latestEndedAt)
      );

  return {
    activeCycleId: activeCycle?.id ?? null,
    entries: activeEntries,
    endedCycles,
  };
};

const ensureActiveCycleId = async (userId: string): Promise<string> => {
  const { data: existing, error: fetchError } = await supabase
    .from("startup_cycles")
    .select("id")
    .eq("user_id", userId)
    .is("ended_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message || "Failed to check active cycle");
  }

  if (existing?.id) return existing.id;

  const { data: created, error: createError } = await supabase
    .from("startup_cycles")
    .insert({ user_id: userId })
    .select("id")
    .single();

  if (createError) {
    throw new Error(createError.message || "Failed to start new cycle");
  }

  return created.id;
};

const createStartupEntry = async (
  payload: CreateStartupEntryPayload
): Promise<StartupEntry> => {
  const userId = await getActiveUserId();
  const activeCycleId = await ensureActiveCycleId(userId);

  const { data, error } = await supabase
    .from("startup_entries")
    .insert({
      user_id: userId,
      cycle_id: activeCycleId,
      type: payload.type,
      purpose: "STARTUP",
      source: "BANK",
      charge_type: "GENERAL",
      title: payload.title.trim(),
      amount: payload.amount,
      date: payload.date,
      note: payload.note?.trim() || null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || "Failed to create startup entry");
  }

  return data as StartupEntry;
};

const updateStartupEntry = async (
  payload: UpdateStartupEntryPayload
): Promise<StartupEntry> => {
  const userId = await getActiveUserId();
  const { data, error } = await supabase
    .from("startup_entries")
    .update({
      type: payload.type,
      title: payload.title.trim(),
      amount: payload.amount,
      date: payload.date,
    })
    .eq("id", payload.id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || "Failed to update startup entry");
  }

  return data as StartupEntry;
};

const deleteStartupEntry = async (id: string): Promise<void> => {
  const userId = await getActiveUserId();
  const { error } = await supabase
    .from("startup_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message || "Failed to delete startup entry");
  }
};

const endStartupCycle = async (
  payload: EndStartupCyclePayload & {
    activeCycleId: string | null;
    entryIds: string[];
    startedAt?: string;
  }
): Promise<void> => {
  const userId = await getActiveUserId();
  const nowIso = new Date().toISOString();

  if (payload.activeCycleId) {
    const { error: updateError } = await supabase
      .from("startup_cycles")
      .update({
        ended_at: nowIso,
        total_income: payload.total_income,
        total_expense: payload.total_expense,
        profit: payload.profit,
        ten_percent: payload.ten_percent,
        entry_count: payload.entry_count,
      })
      .eq("id", payload.activeCycleId)
      .eq("user_id", userId);

    if (updateError) {
      throw new Error(updateError.message || "Failed to end startup cycle");
    }

    if (payload.entryIds.length > 0) {
      const { error: linkError } = await supabase
        .from("startup_entries")
        .update({ cycle_id: payload.activeCycleId })
        .in("id", payload.entryIds)
        .eq("user_id", userId)
        .is("cycle_id", null);

      if (linkError) {
        throw new Error(linkError.message || "Failed to link cycle entries");
      }
    }
    return;
  }

  const { data: insertedCycle, error: insertError } = await supabase
    .from("startup_cycles")
    .insert({
      user_id: userId,
      started_at: payload.startedAt || nowIso,
      ended_at: nowIso,
      total_income: payload.total_income,
      total_expense: payload.total_expense,
      profit: payload.profit,
      ten_percent: payload.ten_percent,
      entry_count: payload.entry_count,
    })
    .select("id")
    .single();

  if (insertError) {
    throw new Error(insertError.message || "Failed to end startup cycle");
  }

  if (payload.entryIds.length > 0) {
    const { error: linkError } = await supabase
      .from("startup_entries")
      .update({ cycle_id: insertedCycle.id })
      .in("id", payload.entryIds)
      .eq("user_id", userId);

    if (linkError) {
      throw new Error(linkError.message || "Failed to link cycle entries");
    }
  }
};

const deleteEndedCycle = async (cycleId: string): Promise<void> => {
  const userId = await getActiveUserId();
  const { error } = await supabase
    .from("startup_cycles")
    .delete()
    .eq("id", cycleId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message || "Failed to delete cycle");
  }
};

const startupServices = {
  getStartupData,
  createStartupEntry,
  updateStartupEntry,
  deleteStartupEntry,
  endStartupCycle,
  deleteEndedCycle,
};

export default startupServices;
