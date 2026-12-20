<template>
  <div class="section skills">
    <h3 class="section__title">
      <span class="title__icon">
        <Icon :icon="ZAP_ICON" :width="18" :height="18" />
      </span>
      <SectionTitleEditor section-id="skills" />
    </h3>

    <div class="skills-content">
      <RichTextEditor
        v-model="content"
        placeholder="请列举你的技能，例如：Vue / React、TypeScript、Node.js"
        compact
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resumeStore'
import SectionTitleEditor from '../SectionTitleEditor.vue'
import { ZAP_ICON } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'
import RichTextEditor from '@/components/common/RichTextEditor.vue'

const store = useResumeStore()

const content = computed({
  get: () => store.currentResume?.skills?.[0]?.content || '',
  set: (value) => {
    store.updateCurrentResume({
      skills: [{ id: 'skills-text', content: value }]
    })
  }
})
</script>

<style lang="scss" scoped>
@include text-section($yellow-color);
</style>
