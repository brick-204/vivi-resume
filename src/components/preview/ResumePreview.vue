<template>
  <div class="resume-preview-shell">
    <div ref="previewRef" class="resume-preview" :style="previewStyle">
      <!-- A4 分页线 -->
      <div
        v-for="(top, i) in pageBreaks"
        :key="'break-' + i"
        class="page-break-line"
        :style="{ top: top + 'px' }"
      />
      <!-- 左外侧页码指示器 -->
      <div
        v-for="(top, i) in pageBreaks"
        :key="'label-' + i"
        class="page-break-label"
        :style="{ top: top + 'px' }"
      >
        <Icon icon="mdi:file-document-outline" :width="16" />
        <span class="page-break-label__num">{{ i + 1 }}</span>
      </div>
      <!-- 简历内容 -->
      <ResumeDocument
        v-if="resume"
        :resume="resume"
        :template-id="templateId"
        @click-section="(s: string, i?: string) => emit('click-section', s, i)"
      />
    </div>
    <PreviewEditingIndicator
      :preview-element="previewRef"
      :section-id="activeSectionId"
      :item-id="activeItemId"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useResumeStore } from '@/stores/resumeStore'
import { DEFAULT_PAGE_PADDING } from '@/types/resume'
import { usePageBreaks, A4_WIDTH_PX } from '@/composables/usePageBreaks'
import { Icon } from '@iconify/vue'
import ResumeDocument from './ResumeDocument.vue'
import PreviewEditingIndicator from './PreviewEditingIndicator.vue'

defineProps<{
  activeSectionId?: string
  activeItemId?: string
}>()

const store = useResumeStore()
const previewRef = ref<HTMLElement>()

const templateId = computed(() => store.currentResume?.templateId || 'classic')
const resume = computed(() => store.currentResume)
const pagePadding = computed(() =>
  store.currentResume?.pagePadding ?? DEFAULT_PAGE_PADDING
)

const previewStyle = computed(() => {
  const p = pagePadding.value
  return {
    width: `${A4_WIDTH_PX}px`,
    padding: `${p}px`,
  }
})

// A4 分页线
const { pageBreaks } = usePageBreaks(previewRef, pagePadding)

const emit = defineEmits<{
  'click-section': [tabId: string, itemId?: string]
}>()

// 滚动到指定模块
const scrollToSection = (sectionId: string) => {
  const section = previewRef.value?.querySelector(`[data-section="${CSS.escape(sectionId)}"]`)
  if (section) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// 滚动到指定条目
const scrollToEntry = (sectionId: string, itemId: string) => {
  const entry = previewRef.value?.querySelector(`[data-section="${CSS.escape(sectionId)}"] [data-item-id="${CSS.escape(itemId)}"]`)
  if (entry) entry.scrollIntoView({ behavior: 'smooth', block: 'center' })
  else scrollToSection(sectionId)
}

defineExpose({
  getElement: () => previewRef.value,
  scrollToSection,
  scrollToEntry
})
</script>

<style lang="scss" scoped>
.resume-preview-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  width: fit-content;
  min-height: 100%;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18), 0 1px 4px rgba(0, 0, 0, 0.12);
}

.resume-preview {
  position: relative;
  flex: 1;
  min-height: 100%;
  background: #ffffff;
  @include scrollbar;

  // 编辑预览保持实际布局，供分页和选中描边共用，避免自动跳过渲染导致闪烁。
  :deep(.resume__section),
  :deep(.entry),
  :deep(.sidebar__section),
  :deep(.main__entry) {
    content-visibility: visible;
    contain-intrinsic-size: none;
  }
}

// A4 分页线（紫色虚线）
.page-break-line {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: repeating-linear-gradient(
    90deg,
    rgba($primary-color, 0.4) 0,
    rgba($primary-color, 0.4) 6px,
    transparent 6px,
    transparent 12px
  );
  pointer-events: none;
  z-index: 10;
}

// 左外侧页码指示器（文件图标 + 页码）
.page-break-label {
  position: absolute;
  left: -32px;
  height: 24px;
  padding: 0 6px;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 2px;
  color: #ffffff;
  background: rgba($primary-color, 0.85);
  border-radius: 4px;
  pointer-events: none;
  z-index: 10;
  box-shadow: 0 2px 8px rgba($primary-color, 0.3);

  &__num {
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
  }
}
</style>
