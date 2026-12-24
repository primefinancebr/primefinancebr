import { useCallback, useEffect, useState } from 'react';
import { INITIAL_PRESETS } from '../data/presets';
import type { AnswerEntry, FunnelConfig, LeadRecord, NicheId, SessionStatus } from '../types/funnel';

const STORAGE_KEY_CONFIGS = 'conversachat_configs_v1';
const STORAGE_KEY_ACTIVE = 'conversachat_active_niche_v1';
const STORAGE_KEY_LEADS = 'conversachat_leads_v1';
const STORAGE_KEY_VISITS = 'conversachat_visits_v1';

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function migrateAttendantName(config: FunnelConfig): FunnelConfig {
  if (config.attendantName !== 'Ana') return config;
  return {
    ...config,
    attendantName: 'Alice',
    initialMessage: config.initialMessage.replaceAll('Sou a Ana', 'Sou a Alice'),
  };
}

export function useFunnelStore() {
  const [configs, setConfigs] = useState<Record<NicheId, FunnelConfig>>(() => {
    const saved = safeParseJson<Partial<Record<NicheId, FunnelConfig>> | null>(
      localStorage.getItem(STORAGE_KEY_CONFIGS),
      null
    );
    return {
      commerce: saved?.commerce
        ? migrateAttendantName(saved.commerce)
        : INITIAL_PRESETS.commerce,
      uber: saved?.uber ? migrateAttendantName(saved.uber) : INITIAL_PRESETS.uber,
      custom: saved?.custom ? migrateAttendantName(saved.custom) : INITIAL_PRESETS.custom,
    };
  });

  const [activeNiche, setActiveNiche] = useState<NicheId>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (saved === 'commerce' || saved === 'uber' || saved === 'custom') return saved;
    return 'commerce';
  });

  const [leads, setLeads] = useState<LeadRecord[]>(() =>
    safeParseJson<LeadRecord[]>(localStorage.getItem(STORAGE_KEY_LEADS), [])
  );

  const [visits, setVisits] = useState<number>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY_VISITS));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CONFIGS, JSON.stringify(configs));
  }, [configs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_ACTIVE, activeNiche);
  }, [activeNiche]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LEADS, JSON.stringify(leads));
  }, [leads]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_VISITS, String(visits));
  }, [visits]);

  const activeConfig = configs[activeNiche];

  const updateConfig = useCallback((niche: NicheId, next: FunnelConfig) => {
    setConfigs((prev) => ({ ...prev, [niche]: next }));
  }, []);

  const resetPreset = useCallback((niche: NicheId) => {
    setConfigs((prev) => ({ ...prev, [niche]: INITIAL_PRESETS[niche] }));
  }, []);

  const registerVisit = useCallback(() => {
    setVisits((prev) => prev + 1);
  }, []);

  const upsertLead = useCallback(
    (payload: {
      id: string;
      funnelId: NicheId;
      funnelName: string;
      name: string;
      status: SessionStatus;
      reason: string;
      stepReached: number;
      totalSteps: number;
      answers: AnswerEntry[];
      clickedAt?: string | null;
    }) => {
      const now = new Date().toISOString();
      setLeads((prev) => {
        const index = prev.findIndex((item) => item.id === payload.id);
        if (index === -1) {
          const created: LeadRecord = {
            ...payload,
            createdAt: now,
            updatedAt: now,
            clickedAt: payload.clickedAt ?? null,
          };
          return [created, ...prev];
        }
        const existing = prev[index];
        const updated: LeadRecord = {
          ...existing,
          ...payload,
          updatedAt: now,
          clickedAt: payload.clickedAt !== undefined ? payload.clickedAt : existing.clickedAt,
        };
        const copy = [...prev];
        copy[index] = updated;
        return copy;
      });
    },
    []
  );

  const deleteLead = useCallback((id: string) => {
    setLeads((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearLeads = useCallback(() => {
    setLeads([]);
    setVisits(0);
  }, []);

  return {
    configs,
    activeNiche,
    activeConfig,
    leads,
    visits,
    setActiveNiche,
    updateConfig,
    resetPreset,
    registerVisit,
    upsertLead,
    deleteLead,
    clearLeads,
  };
}
