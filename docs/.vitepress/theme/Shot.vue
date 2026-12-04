<script setup lang="ts">
// A screenshot. Until the file exists it shows a frame that says what to capture.
import { computed, onMounted, ref, watch } from 'vue';
import { useData, withBase } from 'vitepress';

const props = defineProps<{
  /** File name in docs/public/screenshots, without the extension. */
  name: string;
  alt: string;
  caption?: string;
  /** What to capture, shown while the file is missing. */
  hint?: string;
  /** Looks for name-light.png and name-dark.png and shows the one that matches the theme. */
  themed?: boolean;
}>();
const { isDark } = useData();
const missing = ref(false);
const image = ref<HTMLImageElement | null>(null);
// The image can fail before this page has hydrated, so look again once it has.
const check = () => {
  const el = image.value;
  if (el && el.complete && el.naturalWidth === 0) missing.value = true;
};
onMounted(check);
const file = computed(() => (props.themed ? `${props.name}-${isDark.value ? 'dark' : 'light'}` : props.name));
watch(file, () => {
  missing.value = false;
});
</script>

<template>
  <figure class="shot">
    <div class="frame">
      <img
        v-if="!missing"
        ref="image"
        :key="file"
        :src="withBase(`/screenshots/${file}.png`)"
        :alt="alt"
        loading="lazy"
        @error="missing = true"
      />
      <div v-else class="placeholder">
        <strong>Screenshot to add</strong>
        <code>docs/public/screenshots/{{ file }}.png</code>
        <span>{{ hint || alt }}</span>
      </div>
    </div>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.shot {
  margin: 24px 0;
}
.frame {
  border-radius: 14px;
  overflow: hidden;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04),
    0 18px 50px -18px rgba(0, 0, 0, 0.28);
}
img {
  display: block;
  width: 100%;
  height: auto;
}
.placeholder {
  display: grid;
  gap: 6px;
  place-content: center;
  justify-items: center;
  min-height: 240px;
  padding: 24px;
  text-align: center;
  border: 1.5px dashed var(--vp-c-divider);
  border-radius: 14px;
  margin: -1px;
  color: var(--vp-c-text-2);
  font-size: 14px;
}
.placeholder strong {
  color: var(--vp-c-text-1);
}
.placeholder span {
  max-width: 520px;
}
figcaption {
  margin-top: 10px;
  text-align: center;
  color: var(--vp-c-text-2);
  font-size: 13.5px;
}
</style>
