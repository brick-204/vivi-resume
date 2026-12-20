<template>
  <n-modal
    :show="visible"
    preset="card"
    title="添加模块"
    :style="{ width: 'min(560px, calc(100vw - 32px))' }"
    :mask-closable="true"
    @update:show="v => { if (!v) $emit('close') }"
  >
    <p class="add-section-hint">选择适合简历内容的模块类型</p>
    <div class="add-section-list">
      <button
        v-for="section in sections"
        :key="section.id"
        type="button"
        class="add-section-item"
        @click="$emit('add', section.id)"
      >
        <span class="add-section-item__icon">
          <Icon :icon="section.icon" :width="22" :height="22" />
        </span>
        <span class="add-section-item__label">{{ section.label }}</span>
        <span class="add-section-item__description">{{ section.description }}</span>
      </button>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { NModal } from 'naive-ui'
import { useResumeStore } from '@/stores/resumeStore'
import { SECTION_CONFIG, getSectionTitle } from '@/types/resume'
import { getSectionIcon } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'

const props = defineProps<{
  visible: boolean
  hiddenSections: string[]
}>()

defineEmits<{
  close: []
  add: [sectionId: string]
}>()

const resumeStore = useResumeStore()

const sectionDescriptions: Record<string, string> = {
  basic: '姓名、联系方式与个人基本资料',
  summary: '介绍职业背景和核心竞争力',
  work: '记录任职公司、职位与工作成果',
  education: '记录学校、学历与教育背景',
  projects: '展示项目经历、职责与技术栈',
  skills: '总结擅长的技术与专业能力',
  evaluation: '展示个人优势和职业特质',
  customText: '自由编辑富文本，适合简介、证书等内容',
  customCard: '添加多条结构化记录，适合经历、项目等内容',
}

const sections = computed(() => {
  return props.hiddenSections.map(id => ({
    id,
    label: resumeStore.currentResume ? getSectionTitle(resumeStore.currentResume, id) : (SECTION_CONFIG[id]?.label || id),
    icon: getSectionIcon(id),
    description: sectionDescriptions[id] || '',
  }))
})
</script>

<style lang="scss" scoped>
.add-section-hint {
  margin: 0 0 $spacing-md;
  font-size: $font-size-sm;
  color: $text-secondary;
}

.add-section-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  max-height: min(560px, calc(100vh - 180px));
  overflow-y: auto;
  padding: 2px;
  @include scrollbar;
}

.add-section-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: $spacing-sm;
  min-width: 0;
  min-height: 156px;
  padding: 20px;
  background: $bg-glass;
  border: 1px solid $border-glass;
  border-radius: 12px;
  color: $text-primary;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background $transition-fast, border-color $transition-fast;

  &:hover,
  &:focus-visible {
    background: rgba($primary-color, 0.06);
    border-color: $primary-color;
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 10px;
    background: rgba($primary-color, 0.13);
    color: $link-color;
    margin-bottom: $spacing-xs;
  }

  &__label {
    font-size: $font-size-md;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  &__description {
    font-size: 13px;
    color: $text-secondary;
    line-height: 1.6;
  }
}

:global([data-theme="light"]) .add-section-item__icon {
  color: $primary-color;
}

@media (max-width: 480px) {
  .add-section-list {
    grid-template-columns: 1fr;
  }
}
</style>
