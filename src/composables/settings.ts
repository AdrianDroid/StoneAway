import { useStorage } from "@vueuse/core";
import { DAY_END, DAY_START } from "../constants";

const DEFAULT_QUICK_ADD_AMOUNTS = [100, 200, 250, 500];
const DEFAULT_REMINDER_INTERVAL = 15;

const settings = useStorage(
  "settings",
  {
    dailyTargetAmount: 2500,
    dayStartHour: DAY_START,
    dayEndHour: DAY_END,
    quickAddAmounts: DEFAULT_QUICK_ADD_AMOUNTS,
    reminderEnabled: true,
    reminderIntervalMinutes: DEFAULT_REMINDER_INTERVAL,
    vibrationEnabled: false,
  },
  localStorage,
  { mergeDefaults: true }
);

export function useSettings() {
  return {
    settings,
  };
}
