<template>
  <InlineTitleEditor
    :key="`${store.currentResume?.id || ''}:${sectionId}`"
    :value="title"
    label="模块标题"
    @save="value => saveTitle(value, sectionId)"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import InlineTitleEditor from '@/components/common/InlineTitleEditor.vue'
import { useResumeStore } from '@/stores/resumeStore'
import { useSectionTitle } from '@/composables/useSectionTitle'

const props = defineProps<{ sectionId: string }>()

const store = useResumeStore()
const { saveTitle, getSectionTitle } = useSectionTitle()
const title = computed(() => getSectionTitle(store.currentResume, props.sectionId))
</script>
