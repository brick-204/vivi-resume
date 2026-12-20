<template>
  <div class="section self-evaluation">
    <h3 class="section__title">
      <span class="title__icon">
        <Icon :icon="STAR_ICON" :width="18" :height="18" />
      </span>
      <SectionTitleEditor section-id="evaluation" />
    </h3>
    <div class="section__form">
      <RichTextEditor
        v-model="selfEvaluation"
        placeholder="简要介绍自己的优势、职业目标和个人特质..."
        compact
      />
      <div class="section__tip">
        <Icon :icon="INFO_ICON" :width="16" :height="16" />
        <span>提示：写 3-5 点核心优势，突出与目标岗位的匹配度</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resumeStore'
import { STAR_ICON, INFO_ICON } from '@/components/icons/SectionIcons'
import SectionTitleEditor from '../SectionTitleEditor.vue'
import { Icon } from '@iconify/vue'
import RichTextEditor from '@/components/common/RichTextEditor.vue'

const store = useResumeStore()

const selfEvaluation = computed({
  get: () => store.currentResume?.selfEvaluation || '',
  set: (value) => store.updateCurrentResume({ selfEvaluation: value })
})
</script>

<style lang="scss" scoped>
@include text-section;

.section__tip {
  display: flex;
  align-items: flex-start;
  gap: $spacing-xs;
  margin-top: $spacing-sm;
  font-size: $font-size-xs;
  color: $text-light;

  svg {
    flex-shrink: 0;
  }
}
</style>
