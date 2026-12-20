<template>
  <div class="section custom-text">
    <h3 class="section__title">
      <span class="title__icon">
        <Icon :icon="TEXT_EDIT_ICON" :width="18" :height="18" />
      </span>
      <SectionTitleEditor :section-id="sectionId" />
    </h3>
    <div class="section__form">
      <RichTextEditor
        v-model="content"
        placeholder="输入自定义内容..."
        compact
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resumeStore'
import SectionTitleEditor from '../SectionTitleEditor.vue'
import { TEXT_EDIT_ICON } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'
import RichTextEditor from '@/components/common/RichTextEditor.vue'

const props = defineProps<{
  sectionId: string
}>()

const store = useResumeStore()

const sectionIndex = computed(() => {
  const match = props.sectionId.match(/^customText_(\d+)$/)
  return match ? parseInt(match[1]) : -1
})

const content = computed({
  get: () => store.currentResume?.customTexts[sectionIndex.value]?.content || '',
  set: (value) => {
    if (sectionIndex.value < 0) return
    const texts = [...store.currentResume!.customTexts]
    texts[sectionIndex.value] = { ...texts[sectionIndex.value], content: value }
    store.updateCurrentResume({ customTexts: texts })
  }
})
</script>

<style lang="scss" scoped>
@include text-section;
</style>
