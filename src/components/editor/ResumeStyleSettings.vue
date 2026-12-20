<template>
  <div class="resume-style-settings">
    <section class="settings-group">
      <h3 class="settings-group__title">主题色</h3>
      <div class="theme-presets">
        <button
          v-for="color in THEME_PRESET_COLORS"
          :key="color"
          type="button"
          class="theme-swatch"
          :class="{ 'theme-swatch--active': isThemeSwatchActive(color) }"
          :style="{ background: color }"
          :title="color"
          @click="selectThemeColor(color)"
        />
        <n-color-picker
          :value="themeAccentHex"
          :show-alpha="false"
          :modes="['hex', 'rgb']"
          :swatches="THEME_EXTRA_COLORS"
          size="small"
          placement="bottom"
          @update:value="onThemeColorPickerChange"
        >
          <template #trigger="{ onClick }">
            <button
              type="button"
              class="theme-more-btn"
              :class="{ 'theme-more-btn--active': isCustomThemeColor }"
              :style="isCustomThemeColor ? { borderColor: themeAccentHex } : undefined"
              :title="isCustomThemeColor ? `更多颜色（${themeAccentHex}）` : '更多颜色'"
              @click="onClick"
            >
              <Icon icon="mdi:plus" :width="16" />
            </button>
          </template>
        </n-color-picker>
      </div>
      <div class="setting-row">
        <span class="setting-label">透明度</span>
        <n-slider :value="themeAlpha" class="setting-slider" :min="0" :max="100" :step="1" size="small" @update:value="onThemeAlphaChange" />
        <span class="setting-value">{{ themeAlpha }}%</span>
      </div>
    </section>

    <section class="settings-group">
      <h3 class="settings-group__title">文字设置</h3>
      <div class="setting-row">
        <span class="setting-label">字体</span>
        <n-select
          class="setting-select"
          :value="currentFontFamily"
          :options="fontFamilyOptions"
          size="small"
          @update:value="v => resumeStore.updateCurrentResume({ fontFamily: v })"
        />
      </div>
      <div class="setting-row">
        <span class="setting-label">行高</span>
        <div class="setting-number">
          <n-input-number :value="currentLineHeight" :min="1" :max="2" :step="0.1" :precision="1" size="small" button-placement="both" :input-props="{ title: '行高' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ lineHeight: v }) }" />
          <span class="setting-unit"></span>
        </div>
      </div>
      <div class="setting-row">
        <span class="setting-label">正文字号</span>
        <div class="setting-number">
          <n-input-number :value="currentBodyFontSize" :min="FONT_SIZE_MIN" :max="FONT_SIZE_MAX" :step="1" :precision="0" size="small" button-placement="both" :input-props="{ title: '正文字号' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ bodyFontSize: v }) }" />
          <span class="setting-unit">px</span>
        </div>
      </div>
      <div class="setting-row">
        <span class="setting-label">一级标题</span>
        <div class="setting-number">
          <n-input-number :value="currentSectionTitleFontSize" :min="FONT_SIZE_MIN" :max="FONT_SIZE_MAX" :step="1" :precision="0" size="small" button-placement="both" :input-props="{ title: '一级标题' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ sectionTitleFontSize: v }) }" />
          <span class="setting-unit">px</span>
        </div>
      </div>
      <div class="setting-row">
        <span class="setting-label">二级标题</span>
        <div class="setting-number">
          <n-input-number :value="currentEntryTitleFontSize" :min="FONT_SIZE_MIN" :max="FONT_SIZE_MAX" :step="1" :precision="0" size="small" button-placement="both" :input-props="{ title: '二级标题' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ entryTitleFontSize: v }) }" />
          <span class="setting-unit">px</span>
        </div>
      </div>
    </section>

    <section class="settings-group">
      <h3 class="settings-group__title">间距设置</h3>
      <div class="setting-row">
        <span class="setting-label">页边距</span>
        <n-slider :value="currentPagePadding" class="setting-slider" :min="0" :max="100" :step="1" size="small" @update:value="v => resumeStore.updateCurrentResume({ pagePadding: v })" />
        <div class="setting-number">
          <n-input-number :value="currentPagePadding" :min="0" :max="100" size="small" button-placement="both" :input-props="{ title: '页边距' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ pagePadding: v }) }" />
          <span class="setting-unit">px</span>
        </div>
      </div>
      <div class="setting-row">
        <span class="setting-label">模块间距</span>
        <n-slider :value="currentModuleSpacing" class="setting-slider" :min="0" :max="50" :step="1" size="small" @update:value="v => resumeStore.updateCurrentResume({ moduleSpacing: v })" />
        <div class="setting-number">
          <n-input-number :value="currentModuleSpacing" :min="0" :max="50" size="small" button-placement="both" :input-props="{ title: '模块间距' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ moduleSpacing: v }) }" />
          <span class="setting-unit">px</span>
        </div>
      </div>
      <div class="setting-row">
        <span class="setting-label">段落间距</span>
        <n-slider :value="currentParagraphSpacing" class="setting-slider" :min="0" :max="50" :step="1" size="small" @update:value="v => resumeStore.updateCurrentResume({ paragraphSpacing: v })" />
        <div class="setting-number">
          <n-input-number :value="currentParagraphSpacing" :min="0" :max="50" size="small" button-placement="both" :input-props="{ title: '段落间距' }" @update:value="v => { if (v !== null) resumeStore.updateCurrentResume({ paragraphSpacing: v }) }" />
          <span class="setting-unit">px</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { NColorPicker, NSelect, NSlider, NInputNumber } from 'naive-ui'
import { useResumeStore } from '@/stores/resumeStore'
import { DEFAULT_LINE_HEIGHT, DEFAULT_PAGE_PADDING, DEFAULT_MODULE_SPACING, DEFAULT_PARAGRAPH_SPACING } from '@/types/resume'
import { getTemplate } from '@/config/templates'
import { FONT_SIZE_MIN, FONT_SIZE_MAX, FONT_FAMILY_OPTIONS, DEFAULT_FONT_FAMILY } from '@/config/fonts'
import { Icon } from '@iconify/vue'

const resumeStore = useResumeStore()

// ---- 主题色功能 ----
const THEME_PRESET_COLORS = [
  '#7c5cfc', '#06b6d4', '#475569', '#f97316',
  '#059669', '#2563eb', '#3b82f6', '#db2777',
  '#dc2626', '#ca8a04', '#7c3aed', '#92400e',
]
// 更多颜色弹窗中的色板——排除与预设重复的颜色
const THEME_EXTRA_COLORS = [
  '#ef4444', '#f59e0b', '#84cc16', '#22c55e',
  '#14b8a6', '#0ea5e9', '#6366f1', '#a855f7',
  '#ec4899', '#f43f5e', '#8b5cf6', '#d946ef',
]

const themeColor = computed(() => {
  const color = resumeStore.currentResume?.themeAccentColor || ''
  const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
  if (rgbaMatch) {
    const r = parseInt(rgbaMatch[1]).toString(16).padStart(2, '0')
    const g = parseInt(rgbaMatch[2]).toString(16).padStart(2, '0')
    const b = parseInt(rgbaMatch[3]).toString(16).padStart(2, '0')
    return {
      hex: `#${r}${g}${b}`,
      alpha: rgbaMatch[4] !== undefined ? Math.round(parseFloat(rgbaMatch[4]) * 100) : 100,
    }
  }
  return { hex: color.startsWith('#') ? color : '#4f6df5', alpha: 100 }
})

const themeAccentHex = computed(() => themeColor.value.hex)
const themeAlpha = computed(() => themeColor.value.alpha)

const isThemeSwatchActive = (swatchHex: string): boolean => {
  return themeAccentHex.value.toLowerCase() === swatchHex.toLowerCase()
}

const isCustomThemeColor = computed(() => !THEME_PRESET_COLORS.some(isThemeSwatchActive))

const selectThemeColor = (color: string) => {
  resumeStore.updateCurrentResume({ themeAccentColor: color })
}

const onThemeAlphaChange = (alpha: number) => {
  resumeStore.updateCurrentResume({ themeAccentColor: buildRgba(themeAccentHex.value, alpha) })
}

const onThemeColorPickerChange = (value: string) => {
  // NColorPicker with show-alpha=false always returns hex like "#7c5cfc"
  // Only update the hue/saturation, keep alpha controlled by the external slider
  resumeStore.updateCurrentResume({ themeAccentColor: buildRgba(value, themeAlpha.value) })
}

function buildRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const n = parseInt(clean, 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${(alpha / 100).toFixed(2)})`
}

// ---- 文字设置功能 ----
const fontFamilyOptions = FONT_FAMILY_OPTIONS.map(f => ({ label: f.label, value: f.value }))

const currentFontFamily = computed(() =>
  resumeStore.currentResume?.fontFamily || DEFAULT_FONT_FAMILY
)
const currentBodyFontSize = computed(() => {
  const t = getTemplate(resumeStore.currentResume?.templateId || 'sidebar')
  const fd = t.style.fontDefaults || {}
  return resumeStore.currentResume?.bodyFontSize || fd.bodyFontSize || 14
})
const currentSectionTitleFontSize = computed(() => {
  const t = getTemplate(resumeStore.currentResume?.templateId || 'sidebar')
  const fd = t.style.fontDefaults || {}
  return resumeStore.currentResume?.sectionTitleFontSize || fd.sectionTitleFontSize || 16
})
const currentEntryTitleFontSize = computed(() => {
  const t = getTemplate(resumeStore.currentResume?.templateId || 'sidebar')
  const fd = t.style.fontDefaults || {}
  return resumeStore.currentResume?.entryTitleFontSize || fd.entryTitleFontSize || 14
})
const currentLineHeight = computed(() =>
  resumeStore.currentResume?.lineHeight || DEFAULT_LINE_HEIGHT
)

// ---- 间距设置功能 ----
const currentPagePadding = computed(() =>
  resumeStore.currentResume?.pagePadding ?? DEFAULT_PAGE_PADDING
)
const currentModuleSpacing = computed(() =>
  resumeStore.currentResume?.moduleSpacing ?? DEFAULT_MODULE_SPACING
)
const currentParagraphSpacing = computed(() =>
  resumeStore.currentResume?.paragraphSpacing ?? DEFAULT_PARAGRAPH_SPACING
)

</script>

<style lang="scss" scoped>
.resume-style-settings {
  height: 100%;
  padding: $spacing-lg;
  overflow-y: auto;
  @include scrollbar;
}

.settings-group {
  max-width: 640px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: $spacing-lg 0;

  &:first-child {
    padding-top: 0;
  }

  & + & {
    border-top: 1px solid $border-glass;
  }

  &__title {
    font-size: $font-size-sm;
    font-weight: 600;
    color: $text-primary;
    margin-bottom: $spacing-xs;
  }
}

.setting-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 34px;
}

.setting-label {
  flex: 0 0 76px;
  color: $text-secondary;
  font-size: $font-size-sm;
  white-space: nowrap;
}

.setting-slider {
  flex: 1;
  min-width: 0;
}

.setting-select {
  width: 220px;
  max-width: calc(100% - 88px);
  margin-left: auto;

  :deep(.n-base-selection) {
    --n-border-radius: 8px;
  }
}

.setting-number {
  flex: 0 0 132px;
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: $spacing-xs;

  :deep(.n-input-number) {
    min-width: 0;
    flex: 1;
  }

  :deep(.n-input) {
    --n-border-radius: 8px;
  }

  :deep(.n-input__input-el) {
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
}

.setting-unit {
  flex: 0 0 18px;
  color: $text-light;
  font-size: $font-size-xs;
}

.setting-value {
  flex: 0 0 46px;
  color: $text-secondary;
  font-size: $font-size-sm;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.theme-presets {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: $spacing-sm;
  padding: $spacing-xs 0;
}

.theme-swatch,
.theme-more-btn {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border: 1px solid $border-glass;
  border-radius: 50%;
  cursor: pointer;
  transition: all $transition-fast;
}

.theme-swatch {
  &:hover {
    transform: scale(1.1);
  }

  &--active {
    outline: 2px solid $primary-color;
    outline-offset: 2px;
  }
}

.theme-more-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: $text-secondary;
  border-color: $border-bold;

  &--active {
    border-width: 3px;
    outline: 2px solid $primary-color;
    outline-offset: 2px;
  }

  &:hover {
    color: $primary-light;
    border-color: $primary-light;
    background: $bg-glass-hover;
  }
}
</style>
