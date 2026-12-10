import { useEffect, useState } from 'react';
import type { StudyStore } from '../types';

export const EMPTY_STORE: StudyStore = {
  quiz: {},
  speakBest: {},
  myTranslations: {},
  flaggedVi: {},
  explanationViCache: {},
  selectedPack: 'cbap',
  activityDays: {},
};

const KEY = 'cbap-studio:v1';

/** Toàn bộ tiến trình học nằm trong localStorage của trình duyệt — không cần tài khoản/server. */
export function useStudyStore(): [StudyStore, (updater: (s: StudyStore) => StudyStore) => void] {
  const [store, setStore] = useState<StudyStore>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return EMPTY_STORE;
      const parsed = JSON.parse(raw) as Partial<StudyStore>;
      return { ...EMPTY_STORE, ...parsed };
    } catch {
      return EMPTY_STORE;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      // Hết dung lượng/quota: bỏ qua, app vẫn chạy (chỉ mất lưu tiến trình).
    }
  }, [store]);

  const update = (updater: (s: StudyStore) => StudyStore) =>
    setStore((prev) => updater(prev));

  return [store, update];
}
