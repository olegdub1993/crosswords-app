import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { localDay } from './puzzles';
import { getWeeklySchedule } from './weekly';

export function useWeeklySchedule(startDay?: number, enabled = true) {
  const date = useLocalDate(enabled);
  return { ...getWeeklySchedule(startDay ?? localDay(date), date), date };
}

export function useLocalDate(enabled = true) {
  const [date, setDate] = useState(() => new Date());

  useFocusEffect(useCallback(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      const now = new Date();
      setDate(now);
      clearTimeout(timer);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
    }
    refresh();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [enabled]));

  return date;
}
