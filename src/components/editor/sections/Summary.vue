<template>
  <div class="section summary">
    <h3 class="section__title">
      <span class="title__icon">
        <Icon :icon="MESSAGE_ICON" :width="18" :height="18" />
      </span>
      <SectionTitleEditor section-id="summary" />
    </h3>
    <div class="section__form">
      <RichTextEditor
        v-model="summary"
        label="简介内容"
        placeholder="简短介绍自己的职业背景和核心能力..."
        compact
      />
      <p class="section__hint">
        建议：突出你的核心竞争力、工作经验年限、擅长领域等关键信息
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resumeStore'
import SectionTitleEditor from '../SectionTitleEditor.vue'
import { MESSAGE_ICON } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'
import RichTextEditor from '@/components/common/RichTextEditor.vue'

const store = useResumeStore()

const summary = computed({
  get: () => store.currentResume?.basicInfo?.summary || '',
  set: (value) => {
    if (store.currentResume) {
      store.updateCurrentResume({
        basicInfo: { ...store.currentResume.basicInfo, summary: value }
      })
    }
  }
})
</script>

<style lang="scss" scoped>
@include text-section;

.section__hint {
  font-size: $font-size-xs;
  color: $text-light;
  margin-top: $spacing-sm;
}
</style>
