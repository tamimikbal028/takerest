import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import startupServices from "@/services/supabase/startup.supabase";
import { STARTUP_KEYS } from "@/constants/queryKeys";
import type {
  CreateStartupEntryPayload,
  EndStartupCyclePayload,
  StartupData,
  StartupEntry,
  UpdateStartupEntryPayload,
} from "@/types";

const useStartupData = () => {
  const { data, isLoading, isError, error, refetch } = useQuery<StartupData>({
    queryKey: [STARTUP_KEYS.DATA],
    queryFn: () => startupServices.getStartupData(),
  });

  return {
    startupData: data ?? { activeCycleId: null, entries: [], endedCycles: [] },
    isLoading,
    isError,
    error,
    refetch,
  };
};

const useCreateStartupEntry = () => {
  const queryClient = useQueryClient();

  return useMutation<StartupEntry, Error, CreateStartupEntryPayload>({
    mutationFn: (payload) => startupServices.createStartupEntry(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [STARTUP_KEYS.DATA] });
    },
    onError: (err) => {
      toast.error(err.message || "Failed to add startup entry");
    },
  });
};

const useUpdateStartupEntry = () => {
  const queryClient = useQueryClient();

  return useMutation<StartupEntry, Error, UpdateStartupEntryPayload>({
    mutationFn: (payload) => startupServices.updateStartupEntry(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [STARTUP_KEYS.DATA] });
      toast.success("হিসাব আপডেট করা হয়েছে।");
    },
    onError: (err) => {
      toast.error(err.message || "Failed to update startup entry");
    },
  });
};

const useDeleteStartupEntry = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) => startupServices.deleteStartupEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [STARTUP_KEYS.DATA] });
    },
    onError: (err) => {
      toast.error(err.message || "Failed to delete startup entry");
    },
  });
};

const useEndStartupCycle = () => {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    EndStartupCyclePayload & {
      activeCycleId: string | null;
      entryIds: string[];
      startedAt?: string;
    }
  >({
    mutationFn: (payload) => startupServices.endStartupCycle(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [STARTUP_KEYS.DATA] });
      toast.success("হিসাব End করা হয়েছে। নতুন করে আবার শুরু করতে পারেন।");
    },
    onError: (err) => {
      toast.error(err.message || "Failed to end startup cycle");
    },
  });
};

const useDeleteEndedCycle = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (cycleId) => startupServices.deleteEndedCycle(cycleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [STARTUP_KEYS.DATA] });
    },
    onError: (err) => {
      toast.error(err.message || "Failed to delete history");
    },
  });
};

const startupHooks = {
  useStartupData,
  useCreateStartupEntry,
  useUpdateStartupEntry,
  useDeleteStartupEntry,
  useEndStartupCycle,
  useDeleteEndedCycle,
};

export default startupHooks;
