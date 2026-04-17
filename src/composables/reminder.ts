import {
  Pausable,
  useIntervalFn,
  usePermission,
  useTitle,
  whenever,
} from "@vueuse/core";
import { logicAnd } from "@vueuse/math";
import { computed, ref, watch, shallowRef } from "vue";
import { MINUTE_IN_MS, TITLE_BASE } from "../constants";
import { showNotification } from "../utils/notification";
import { useDrinks } from "./drinks";
import { useCups } from "./cups";
import { useSettings } from "./settings";

const ESCALATION_MESSAGES = [
  { title: "Time to hydrate! 💧", body: "Your body could use some water." },
  { title: "Don't forget to drink water! 🚰", body: "Staying hydrated helps you focus." },
  { title: "Your body needs water! ⚠️", body: "You're falling behind on your hydration goal." },
  { title: "DRINK NOW! 🚨", body: "You're getting dehydrated! Drink immediately!" },
];

const VIBRATION_PATTERNS: number[][] = [
  [200],    // Level 0: 200ms
  [300],    // Level 1: 300ms
  [500],    // Level 2: 500ms
  [200, 100, 200], // Level 3+: double pulse
];

let reminderInterval: Pausable;
const shouldRunReminder = ref(true);
const missedReminders = ref(0);

const triggerVibration = (level: number) => {
  if (!navigator.vibrate) return;
  const pattern = VIBRATION_PATTERNS[Math.min(level, VIBRATION_PATTERNS.length - 1)];
  navigator.vibrate(pattern);
};

export function useHydrateReminder() {
  const { checkIsDehydrated, getExpectedAmountDifference } = useDrinks();
  const { getCupsCoveringAmount } = useCups();
  const { settings } = useSettings();

  const title = useTitle();
  title.value = TITLE_BASE;
  let titleDrinkReminder: Pausable;

  const notificationPermission = usePermission("notifications", {
    controls: true,
  });
  const isNotificationPermissionReady = computed(
    () => notificationPermission.state.value !== undefined
  );
  const hasNotificationPermission = computed(() => {
    return notificationPermission.state.value === "granted";
  });
  const requestNotificationPermission = async () => {
    await Notification.requestPermission();
  };

  const startTitleDrinkReminder = () => {
    if (titleDrinkReminder?.isActive) return;
    if (reminderInterval) {
      reminderInterval.resume();
    }

    let show = true;
    titleDrinkReminder = useIntervalFn(() => {
      title.value = show
        ? "Drink something!"
        : "############################################";
      show = !show;
    }, 1000);
  };

  const stopTitleDrinkReminder = () => {
    titleDrinkReminder?.pause();
    title.value = TITLE_BASE;
  };

  const runReminder = () => {
    if (!settings.value.reminderEnabled) return;
    shouldRunReminder.value = true;
    executeReminderInterval();

    watch(hasNotificationPermission, (hasPermission, previousHasPermission) => {
      if (hasPermission && !previousHasPermission) {
        checkDehydration();
      }
    });
  };

  const cancelCurrentReminder = () => {
    stopTitleDrinkReminder();
    missedReminders.value = 0;
  };

  const getEscalationMessage = () => {
    const level = Math.min(missedReminders.value, ESCALATION_MESSAGES.length - 1);
    return ESCALATION_MESSAGES[level];
  };

  const checkDehydration = () => {
    if (!settings.value.reminderEnabled) return;
    
    const isDehydrated = checkIsDehydrated();
    if (!isDehydrated) {
      missedReminders.value = 0;
      return;
    }

    missedReminders.value++;

    const missing = getExpectedAmountDifference();
    const cupsToCatchUp = getCupsCoveringAmount(missing);
    const message = getEscalationMessage();
    let textBody = message.body;
    if (cupsToCatchUp.text) {
      textBody += ` ${cupsToCatchUp.text} should do it!`;
    }

    startTitleDrinkReminder();

    if (settings.value.vibrationEnabled) {
      const level = Math.min(missedReminders.value, VIBRATION_PATTERNS.length - 1);
      triggerVibration(level);
    }

    if (hasNotificationPermission.value) {
      showNotification({
        title: message.title,
        body: textBody,
        tag: "drink-notification",
        renotify: true,
      });
    }
  };

  const reminderIntervalMs = computed(() => {
    return (settings.value.reminderIntervalMinutes || 15) * MINUTE_IN_MS;
  });

  const executeReminderInterval = () => {
    if (reminderInterval) {
      return;
    }

    reminderInterval = useIntervalFn(
      () => {
        checkDehydration();
      },
      reminderIntervalMs.value,
      {
        immediateCallback: true,
      }
    );
  };

  return {
    hasNotificationPermission,
    requestNotificationPermission,
    runReminder,
    cancelCurrentReminder,
    missedReminders,
  };

  /**
   * Scrolling message in tab title.
   * Looks cool, but gets slow when tab is inactive.
   * This is due to the fact that the interval for inactive tabs is reduced by the browser.
   */
  // const TITLE_BASE = `woah!`;
  // const title = useTitle();
  // title.value = TITLE_BASE;
  // const REMINDER_TITLE = `----- DRINK SOMETHING! ----- DRINK SOMETHING! `;
  // let reminderTitleIndex = 0;

  // useIntervalFn(() => {
  //   const [cut, remainder] = [
  //     REMINDER_TITLE.slice(0, reminderTitleIndex),
  //     REMINDER_TITLE.slice(reminderTitleIndex),
  //   ];
  //   title.value = remainder + cut;
  //   reminderTitleIndex = (reminderTitleIndex + 1) % REMINDER_TITLE.length;
  // }, 100);
}
