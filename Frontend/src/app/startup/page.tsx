import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  History,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import startupHooks from "@/hooks/useStartup";
import { confirm } from "@/utils/sweetAlert";
import type { StartupEntry, StartupEntryType } from "@/types";

const getToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000)
    .toISOString()
    .slice(0, 10);
};

const formatMoney = (amount: number) => {
  const sign = amount < 0 ? "-" : "";
  return `${sign}৳ ${Math.abs(amount).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  if (!year || !month || !day) return dateStr;
  return `${day}/${month}/${year}`;
};

const formatDateTime = (iso: string | null) => {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
};

const StartupPage = () => {
  const { startupData, isLoading, isError, error } =
    startupHooks.useStartupData();
  const { mutate: createEntry, isPending: isCreating } =
    startupHooks.useCreateStartupEntry();
  const { mutate: updateEntry, isPending: isUpdating } =
    startupHooks.useUpdateStartupEntry();
  const { mutate: deleteEntry, isPending: isDeleting } =
    startupHooks.useDeleteStartupEntry();
  const { mutate: endCycle, isPending: isEnding } =
    startupHooks.useEndStartupCycle();
  const { mutate: deleteEndedCycle, isPending: isDeletingCycle } =
    startupHooks.useDeleteEndedCycle();

  const [entryType, setEntryType] = useState<StartupEntryType>("EXPENSE");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getToday);
  const [formError, setFormError] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editType, setEditType] = useState<StartupEntryType>("EXPENSE");
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");

  useEffect(() => {
    if (!openMenuId) return;
    const handleClose = () => setOpenMenuId(null);
    document.addEventListener("click", handleClose);
    return () => document.removeEventListener("click", handleClose);
  }, [openMenuId]);

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;

    startupData.entries.forEach((entry) => {
      if (entry.type === "INCOME") {
        totalIncome += Number(entry.amount) || 0;
      } else if (entry.type === "EXPENSE") {
        totalExpense += Number(entry.amount) || 0;
      }
    });

    const profit = totalIncome - totalExpense;
    const tenPercent = profit > 0 ? profit * 0.1 : 0;

    return {
      totalIncome,
      totalExpense,
      profit,
      tenPercent,
    };
  }, [startupData.entries]);

  const handleAddEntry = (event: FormEvent) => {
    event.preventDefault();

    const parsedAmount = Number(amount);
    if (
      !title.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      !date
    ) {
      setFormError("বিবরণ, তারিখ এবং সঠিক টাকার পরিমাণ দিন।");
      return;
    }

    createEntry({
      type: entryType,
      title: title.trim(),
      amount: parsedAmount,
      date,
    });
    setFormError("");
    setTitle("");
    setAmount("");
  };

  const startEditing = (entry: StartupEntry) => {
    setEditingId(entry.id);
    setEditType(entry.type);
    setEditTitle(entry.title);
    setEditAmount(String(entry.amount));
    setEditDate(entry.date);
    setFormError("");
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleSaveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (!editingId) return;

    const parsedAmount = Number(editAmount);
    if (
      !editTitle.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      !editDate
    ) {
      setFormError("বিবরণ, তারিখ এবং সঠিক টাকার পরিমাণ দিন।");
      return;
    }

    updateEntry(
      {
        id: editingId,
        type: editType,
        title: editTitle.trim(),
        amount: parsedAmount,
        date: editDate,
      },
      {
        onSuccess: () => {
          setEditingId(null);
          setFormError("");
        },
      }
    );
  };

  const handleEndCycle = () => {
    if (startupData.entries.length === 0) return;

    const earliestEntry = startupData.entries.at(-1);
    endCycle(
      {
        activeCycleId: startupData.activeCycleId,
        entryIds: startupData.entries.map((e) => e.id),
        startedAt: earliestEntry?.created_at,
        total_income: summary.totalIncome,
        total_expense: summary.totalExpense,
        profit: summary.profit,
        ten_percent: summary.tenPercent,
        entry_count: startupData.entries.length,
      },
      {
        onSuccess: () => {
          setConfirmEnd(false);
        },
      }
    );
  };

  const handleDeleteEntry = async (entry: StartupEntry) => {
    const ok = await confirm({
      title: "Delete entry?",
      text: `"${entry.title}" (${formatMoney(entry.amount)}) ডিলিট করতে চান?`,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      isDanger: true,
    });
    if (ok) {
      deleteEntry(entry.id);
    }
  };

  const handleDeleteEndedCycle = async (cycleId: string) => {
    const ok = await confirm({
      title: "Delete history?",
      text: "এই End করা হিসাবের রেকর্ডটি ডিলিট করতে চান?",
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      isDanger: true,
    });
    if (ok) {
      deleteEndedCycle(cycleId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Startup
          </h1>
          <p className="text-sm text-gray-500">
            খরচ, আয়, লাভ ও লাভের ১০% হিসাব
          </p>
        </div>

        {startupData.entries.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmEnd ? (
              <>
                <button
                  type="button"
                  onClick={handleEndCycle}
                  disabled={isEnding}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isEnding ? "Ending..." : "Confirm End"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEnd(false)}
                  disabled={isEnding}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEnd(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                End করুন
              </button>
            )}
          </div>
        )}
      </div>

      {(isError || formError) && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error?.message || formError}
        </div>
      )}

      {/* 4 Simple Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Income (আয়)</p>
          <p className="mt-1.5 text-xl font-bold text-emerald-600">
            {formatMoney(summary.totalIncome)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Expense (খরচ)</p>
          <p className="mt-1.5 text-xl font-bold text-rose-600">
            {formatMoney(summary.totalExpense)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            {summary.profit >= 0 ? "Profit (লাভ)" : "Loss (ক্ষতি)"}
          </p>
          <p
            className={`mt-1.5 text-xl font-bold ${
              summary.profit >= 0 ? "text-gray-900" : "text-rose-600"
            }`}
          >
            {formatMoney(summary.profit)}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
          <p className="text-xs font-medium text-indigo-700">
            10% of Profit
          </p>
          <p className="mt-1.5 text-xl font-bold text-indigo-900">
            {formatMoney(summary.tenPercent)}
          </p>
        </div>
      </div>

      {/* Simple Add Form */}
      <form
        onSubmit={handleAddEntry}
        className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5"
      >
        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => setEntryType("EXPENSE")}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              entryType === "EXPENSE"
                ? "bg-rose-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Expense (খরচ)
          </button>
          <button
            type="button"
            onClick={() => setEntryType("INCOME")}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              entryType === "INCOME"
                ? "bg-emerald-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Income (আয়)
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="বিবরণ (যেমন: Server, Client)"
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 sm:col-span-2"
          />
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="টাকা"
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={isCreating}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {isCreating
            ? "Adding..."
            : entryType === "EXPENSE"
              ? "খরচ যোগ করুন"
              : "আয় যোগ করুন"}
        </button>
      </form>

      {/* Active Cycle Entries */}
      <section className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
          <h2 className="text-sm font-bold text-gray-900">
            চলমান হিসাব ({startupData.entries.length})
          </h2>
        </div>

        {startupData.entries.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-gray-400">
            এখনো কোনো খরচ বা আয় যোগ করা হয়নি।
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {startupData.entries.map((entry) =>
              editingId === entry.id ? (
                <form
                  key={entry.id}
                  onSubmit={handleSaveEdit}
                  className="grid gap-2 bg-gray-50 px-4 py-3 sm:grid-cols-12 sm:items-center sm:px-5"
                >
                  <select
                    value={editType}
                    onChange={(event) =>
                      setEditType(event.target.value as StartupEntryType)
                    }
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-indigo-500 sm:col-span-2"
                  >
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </select>
                  <input
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    placeholder="বিবরণ"
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 sm:col-span-4"
                  />
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={editAmount}
                    onChange={(event) => setEditAmount(event.target.value)}
                    placeholder="টাকা"
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 sm:col-span-2"
                  />
                  <input
                    type="date"
                    value={editDate}
                    onChange={(event) => setEditDate(event.target.value)}
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
                  />
                  <div className="flex items-center justify-end gap-1 sm:col-span-2">
                    <button
                      type="submit"
                      disabled={isUpdating}
                      className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-700 disabled:opacity-50"
                      aria-label="Save entry"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={isUpdating}
                      className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-500 hover:bg-gray-100"
                      aria-label="Cancel edit"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              ) : (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      entry.type === "INCOME"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {entry.type === "INCOME" ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {entry.title}
                    </p>
                    <p className="text-xs text-gray-400">
                      {formatDate(entry.date)} •{" "}
                      {entry.type === "INCOME" ? "Income" : "Expense"}
                    </p>
                  </div>

                  <p
                    className={`text-sm font-bold ${
                      entry.type === "INCOME"
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {entry.type === "INCOME" ? "+" : "-"}
                    {formatMoney(entry.amount)}
                  </p>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenMenuId((prev) =>
                          prev === entry.id ? null : entry.id
                        );
                      }}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      aria-label={`${entry.title} actions`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>

                    {openMenuId === entry.id && (
                      <div
                        onClick={(event) => event.stopPropagation()}
                        className="absolute right-0 z-20 mt-1 w-32 rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            startEditing(entry);
                          }}
                          disabled={isDeleting}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleDeleteEntry(entry);
                          }}
                          disabled={isDeleting}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* Ended Cycles History */}
      {startupData.endedCycles.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3 sm:px-5">
            <History className="h-4 w-4 text-gray-500" />
            <h2 className="text-sm font-bold text-gray-900">
              আগের End করা হিসাব ({startupData.endedCycles.length})
            </h2>
          </div>

          <div className="divide-y divide-gray-100">
            {startupData.endedCycles.map((cycle) => (
              <div
                key={cycle.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div>
                  <p className="text-xs font-semibold text-gray-500">
                    Ended: {formatDateTime(cycle.ended_at)}
                    {cycle.entry_count ? ` • ${cycle.entry_count} entries` : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <span className="text-emerald-600 font-semibold">
                      Income: {formatMoney(Number(cycle.total_income))}
                    </span>
                    <span className="text-rose-600 font-semibold">
                      Expense: {formatMoney(Number(cycle.total_expense))}
                    </span>
                    <span
                      className={`font-bold ${
                        Number(cycle.profit) >= 0
                          ? "text-gray-900"
                          : "text-rose-600"
                      }`}
                    >
                      Profit: {formatMoney(Number(cycle.profit))}
                    </span>
                    <span className="font-bold text-indigo-700">
                      10%: {formatMoney(Number(cycle.ten_percent))}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteEndedCycle(cycle.id)}
                  disabled={isDeletingCycle}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  aria-label="Delete ended cycle"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default StartupPage;
