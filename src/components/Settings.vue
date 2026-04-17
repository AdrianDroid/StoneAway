<script setup lang="ts">
import { ref } from "vue";
import { useColorMode, useEventBus } from "@vueuse/core";
import { useContents } from "../composables/contents";
import { useCups } from "../composables/cups";
import { useDrinks } from "../composables/drinks";
import { useSettings } from "../composables/settings";
import { COLOR_THEMES, EVENT_DELETED_EVERYTHING } from "../constants";
import BaseInput from "./BaseInput.vue";
import BaseSelect from "./BaseSelect.vue";
import { TrashIcon } from "vue-tabler-icons";

const eventDeletedEverything = useEventBus(EVENT_DELETED_EVERYTHING);

const colorMode = useColorMode({
  emitAuto: true,
  modes: COLOR_THEMES.reduce((acc, cur) => Object.assign(acc, { cur }), {}),
});

const { settings } = useSettings();

const { clearDrinks } = useDrinks();

const { clearCups } = useCups();
const { clearContents } = useContents();

const handleDeleteEverything = () => {
  if (confirm("Are you sure you want to delete everything?")) {
    clearDrinks();
    clearCups();
    clearContents();
    eventDeletedEverything.emit();
  }
};

const REMINDER_INTERVALS = [5, 10, 15, 30, 60];
const reminderIntervalOptions = REMINDER_INTERVALS.map(String);
const newQuickAddAmount = ref("");

const addQuickAddAmount = () => {
  const amount = Number(newQuickAddAmount.value);
  if (amount > 0 && !settings.value.quickAddAmounts.includes(amount)) {
    settings.value.quickAddAmounts.push(amount);
    settings.value.quickAddAmounts.sort((a, b) => a - b);
    newQuickAddAmount.value = "";
  }
};

const removeQuickAddAmount = (amount: number) => {
  settings.value.quickAddAmounts = settings.value.quickAddAmounts.filter((a) => a !== amount);
};
</script>

<template>
  <div class="p-8 space-y-7">
    <h4 class="font-extrabold text-2xl">Settings</h4>

    <div class="!mt-3">
      <div class="text-xs text-gray-400">Settings are saved automatically.</div>
    </div>

    <div>
      <BaseSelect label="Theme" :options="COLOR_THEMES" v-model="colorMode" />
    </div>

    <div>
      <BaseInput
        label="Daily Target Amount (ml)"
        v-model="settings.dailyTargetAmount"
        type="number"
      />
      <div class="text-sm mt-3 text-gray-300">
        An average guideline is 35 ml/kg of body weight, but your required
        amount can vary based on many factors!
      </div>
    </div>

    <div>
      <h3 class="font-bold text-lg mb-3">Your daily routine</h3>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <BaseInput
            label="Day starts at"
            v-model="settings.dayStartHour"
            type="number"
          />
        </div>
        <div>
          <BaseInput
            label="Day ends at"
            v-model="settings.dayEndHour"
            type="number"
            :min="settings.dayStartHour + 1"
            :max="24"
          />
        </div>
      </div>
      <div class="text-sm mt-3 text-gray-300 mb-3">
        Used to calculate how much you should have been drinking at each moment.
        All time values are in 24-hour format.
      </div>
    </div>

    <div>
      <h3 class="font-bold text-lg mb-3">Reminders</h3>
      
      <div class="mb-3">
        <label class="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            v-model="settings.reminderEnabled"
            class="w-5 h-5 rounded text-indigo-500"
          />
          <span>Enable drink reminders</span>
        </label>
      </div>

<div v-if="settings.reminderEnabled" class="space-y-3">
        <BaseSelect
          label="Reminder interval"
          :options="reminderIntervalOptions"
          :model-value="String(settings.reminderIntervalMinutes)"
          @update:model-value="(v: string) => settings.reminderIntervalMinutes = Number(v)"
        />
        <div class="text-sm text-gray-300">
          Remind me every {{ settings.reminderIntervalMinutes }} minutes when dehydrated.
        </div>
        <label class="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            v-model="settings.vibrationEnabled"
            class="w-5 h-5 rounded text-indigo-500"
          />
          <span>Enable vibration (escalates with ignored reminders)</span>
        </label>
      </div>
    </div>

    <div>
      <h3 class="font-bold text-lg mb-3">Quick Add Amounts</h3>
      
      <div class="flex flex-wrap gap-2 mb-3">
        <span
          v-for="amount in settings.quickAddAmounts"
          :key="amount"
          class="inline-flex items-center gap-1 px-2 py-1 bg-gray-700 rounded-lg text-sm"
        >
          {{ amount }} ml
          <button
            @click="removeQuickAddAmount(amount)"
            class="text-gray-400 hover:text-red-400"
          >
            <TrashIcon class="w-4 h-4" />
          </button>
        </span>
      </div>

      <div class="flex gap-2">
        <input
          v-model="newQuickAddAmount"
          type="number"
          placeholder="Add amount (ml)"
          class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 flex-1"
          @keyup.enter="addQuickAddAmount"
        />
        <button
          @click="addQuickAddAmount"
          class="px-3 py-2 bg-indigo-600 rounded-lg hover:bg-indigo-500"
        >
          Add
        </button>
      </div>
    </div>

    <div class="!mt-10">
      <h4 class="font-extrabold text-lg mb-3">Danger Zone</h4>
      <button
        @click="handleDeleteEverything"
        class="rounded-xl bg-red-500 px-4 py-2.5 font-semibold text-sm hover:bg-red-400 transition"
      >
        Delete everything
      </button>
    </div>
  </div>
</template>
