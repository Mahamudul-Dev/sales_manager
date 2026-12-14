import { useCallback, useEffect, useRef, useState } from 'react';

export const DEFAULT_CATEGORIES = {
  sale: ['Counter sale', 'Online', 'Wholesale', 'Service'],
  expense: ['Stock purchase', 'Rent', 'Salary', 'Electricity', 'Internet', 'Transport', 'Repairs', 'Other'],
  invest: ['Capital', 'Equipment', 'Furniture', 'Renovation'],
};

export const DEFAULT_DATA = {
  version: 1,
  settings: {
    shopName: 'My Shop',
    currency: '$',
    weekStart: 1, // 0 = Sunday, 1 = Monday, 6 = Saturday
  },
  entries: [],
};

const LS_KEY = 'shop-ledger-data';
const hasApi = () => typeof window !== 'undefined' && window.api;

async function loadRaw() {
  if (hasApi()) return window.api.load();
  const raw = localStorage.getItem(LS_KEY);
  return raw ? JSON.parse(raw) : null;
}

async function saveRaw(data) {
  if (hasApi()) return window.api.save(data);
  localStorage.setItem(LS_KEY, JSON.stringify(data));
  return true;
}

export function normalize(raw) {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_DATA);
  return {
    ...DEFAULT_DATA,
    ...raw,
    settings: { ...DEFAULT_DATA.settings, ...(raw.settings || {}) },
    entries: Array.isArray(raw.entries)
      ? raw.entries
          .filter((e) => e && e.date && e.type && !Number.isNaN(Number(e.amount)))
          .map((e) => ({ ...e, amount: Number(e.amount) }))
      : [],
  };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function useStore() {
  const [data, setData] = useState(null);
  const [saveState, setSaveState] = useState('saved');
  const timer = useRef(null);
  const loaded = useRef(false);

  useEffect(() => {
    loadRaw()
      .then((raw) => setData(normalize(raw)))
      .catch(() => setData(structuredClone(DEFAULT_DATA)));
  }, []);

  // Debounced autosave on every change.
  useEffect(() => {
    if (!data) return;
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    setSaveState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      saveRaw(data)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'));
    }, 300);
  }, [data]);

  const upsertEntry = useCallback((entry) => {
    setData((d) => {
      const exists = d.entries.some((e) => e.id === entry.id);
      const entries = exists
        ? d.entries.map((e) => (e.id === entry.id ? { ...entry, updatedAt: Date.now() } : e))
        : [...d.entries, { ...entry, id: entry.id || newId(), createdAt: Date.now() }];
      return { ...d, entries };
    });
  }, []);

  const deleteEntry = useCallback((id) => {
    setData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));
  }, []);

  const updateSettings = useCallback((patch) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const replaceAll = useCallback((raw) => setData(normalize(raw)), []);

  return { data, saveState, upsertEntry, deleteEntry, updateSettings, replaceAll };
}
