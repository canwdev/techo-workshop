<script setup lang="ts">
interface Option {
  label: string
  value: string | number
}

defineProps<{
  options: Option[]
  modelValue: string | number
  small?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [string | number] }>()
</script>

<template>
  <div class="seg" :class="{ small }">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      class="seg-item"
      :class="{ active: o.value === modelValue }"
      @click="emit('update:modelValue', o.value)"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<style scoped>
.seg {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  background: var(--c-bg-sunken);
  border-radius: 6px;
}

.seg-item {
  border: 0;
  background: transparent;
  padding: 0 10px;
  height: 24px;
  border-radius: 4px;
  font-size: 12px;
  color: var(--c-ink-2);
  cursor: pointer;
  transition:
    background 0.12s ease,
    color 0.12s ease;
}

.seg.small .seg-item {
  height: 21px;
  padding: 0 8px;
  font-size: 11px;
}

.seg-item:hover {
  color: var(--c-ink);
}

.seg-item.active {
  background: var(--c-surface);
  color: var(--c-ink);
  box-shadow: 0 1px 2px rgb(35 34 32 / 8%);
}
</style>
