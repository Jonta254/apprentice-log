"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  downloadName,
  browserStorage,
  loadData,
  recoverLastValid,
  saveData,
  type DataIssue,
  type DataLoadResult,
} from "../lib/data-store";
import type { AppDataEnvelope } from "../lib/data-model";

type DataContextValue = {
  data: AppDataEnvelope | null;
  loaded: boolean;
  issue: DataIssue | null;
  save: (next: AppDataEnvelope) => boolean;
  reload: () => void;
};

const DataContext = createContext<DataContextValue | null>(null);

function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [result, setResult] = useState<DataLoadResult | null>(null);
  const [saveIssue, setSaveIssue] = useState<DataIssue | null>(null);

  const reload = useCallback(() => {
    const next = loadData(browserStorage);
    setResult(next);
    if (next.data) setSaveIssue(null);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(reload, 0);
    const handleStatus = (event: Event) => {
      const customEvent = event as CustomEvent<DataIssue | null>;
      setSaveIssue(customEvent.detail);
      if (!customEvent.detail) reload();
    };
    window.addEventListener("apprentice-log:data-status", handleStatus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("apprentice-log:data-status", handleStatus);
    };
  }, [reload]);

  const save = useCallback((next: AppDataEnvelope) => {
    const saved = saveData(browserStorage, next);
    if (saved.ok) {
      setResult({ status: "ready", data: saved.data });
      setSaveIssue(null);
      return true;
    }
    setSaveIssue(saved.issue);
    setResult((current) => current?.data ? { status: "ready", data: current.data } : current);
    return false;
  }, []);

  const value = useMemo<DataContextValue>(() => ({
    data: result?.data ?? null,
    loaded: result !== null,
    issue: saveIssue ?? (result?.status === "recovery-required" ? result.issue : null),
    save,
    reload,
  }), [reload, result, save, saveIssue]);

  const recovery = result?.status === "recovery-required" ? result : null;

  function restoreSnapshot() {
    let restored;
    try { restored = recoverLastValid(browserStorage); }
    catch { reload(); return; }
    if (restored?.ok) {
      setResult({ status: "ready", data: restored.data });
      setSaveIssue(null);
    } else if (restored && !restored.ok) {
      setSaveIssue(restored.issue);
    }
  }

  return (
    <DataContext.Provider value={value}>
      {(saveIssue || recovery) && (
        <section className="data-alert" role="alert" aria-labelledby="data-alert-title">
          <div>
            <strong id="data-alert-title">Your records need attention</strong>
            <p>{(saveIssue ?? recovery?.issue)?.message}</p>
          </div>
          <div className="data-alert-actions">
            {recovery?.raw && (
              <button type="button" onClick={() => downloadText(recovery.raw, downloadName("apprentice-log-recovery"))}>
                Download affected data
              </button>
            )}
            {recovery?.issue.code === "storage-unavailable" && (
              <button type="button" onClick={reload}>Retry storage access</button>
            )}
            {recovery?.lastValid && (
              <button type="button" onClick={restoreSnapshot}>
                Restore last valid snapshot
              </button>
            )}
          </div>
        </section>
      )}
      {children}
    </DataContext.Provider>
  );
}

export function useAppData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error("useAppData must be used inside DataProvider.");
  return context;
}
