<template>
  <div class="section-editor">
    <!-- 内容区 -->
    <div ref="editorContentRef" class="editor__content" @focusin="handleCardFocus">
      <BasicInfo v-if="activeSectionId === 'basic'" />
      <Summary v-else-if="activeSectionId === 'summary'" />
      <WorkExperience v-else-if="activeSectionId === 'work'" ref="workRef" @click-entry="(itemId) => emit('click-entry', itemId)" />
      <Education v-else-if="activeSectionId === 'education'" ref="educationRef" @click-entry="(itemId) => emit('click-entry', itemId)" />
      <Projects v-else-if="activeSectionId === 'projects'" ref="projectsRef" @click-entry="(itemId) => emit('click-entry', itemId)" />
      <Skills v-else-if="activeSectionId === 'skills'" />
      <SelfEvaluation v-else-if="activeSectionId === 'evaluation'" />
      <CustomText v-else-if="isCustomText" :section-id="activeSectionId" />
      <CustomCard v-else-if="isCustomCard" ref="customCardRef" :section-id="activeSectionId" @click-entry="(itemId) => emit('click-entry', itemId)" />

      <!-- 添加按钮，随内容滚动 -->
      <button v-if="canAdd" class="editor__add-btn" @click="handleAdd">
        <Icon :icon="PLUS_ICON" :width="14" :height="14" />
        <span>添加</span>
      </button>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, provide, ref, watch } from 'vue'
import { useEditorLayoutStore } from '@/stores/editorLayoutStore'
import { getCustomSectionType } from '@/types/resume'
import { PLUS_ICON } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'
import { ScrollContainerKey } from './scrollContainerKey'
import BasicInfo from './sections/BasicInfo.vue'
import Summary from './sections/Summary.vue'
import WorkExperience from './sections/WorkExperience.vue'
import Education from './sections/Education.vue'
import Projects from './sections/Projects.vue'
import Skills from './sections/Skills.vue'
import SelfEvaluation from './sections/SelfEvaluation.vue'
import CustomText from './sections/CustomText.vue'
import CustomCard from './sections/CustomCard.vue'

const layoutStore = useEditorLayoutStore()

const editorContentRef = ref<HTMLElement>()
provide(ScrollContainerKey, editorContentRef)

const emit = defineEmits<{ 'click-entry': [itemId: string] }>()

const handleCardFocus = (event: FocusEvent) => {
  const card = (event.target as HTMLElement | null)?.closest<HTMLElement>('.card[data-item-id]')
  if (card?.dataset.itemId) emit('click-entry', card.dataset.itemId)
}

const workRef = ref<InstanceType<typeof WorkExperience>>()
const educationRef = ref<InstanceType<typeof Education>>()
const projectsRef = ref<InstanceType<typeof Projects>>()
const customCardRef = ref<InstanceType<typeof CustomCard>>()

// 当前选中模块
const activeSectionId = computed(() => layoutStore.activeSectionId)
watch(activeSectionId, () => {
  if (editorContentRef.value) editorContentRef.value.scrollTop = 0
}, { flush: 'post' })

const isCustomText = computed(() => getCustomSectionType(activeSectionId.value) === 'customText')
const isCustomCard = computed(() => getCustomSectionType(activeSectionId.value) === 'customCard')

// 是否可添加条目
const canAdd = computed(() =>
  ['work', 'education', 'projects'].includes(activeSectionId.value) || isCustomCard.value
)

// 添加条目
const handleAdd = async () => {
  await nextTick()
  const sectionId = activeSectionId.value
  if (sectionId === 'work') workRef.value?.addItem()
  else if (sectionId === 'education') educationRef.value?.addItem()
  else if (sectionId === 'projects') projectsRef.value?.addItem()
  else if (isCustomCard.value) customCardRef.value?.addItem()
  await nextTick()
  const cards = editorContentRef.value?.querySelectorAll<HTMLElement>('.card[data-item-id]')
  const itemId = cards?.[cards.length - 1]?.dataset.itemId
  if (itemId) {
    emit('click-entry', itemId)
    scrollToCard(itemId)
  }
}

const scrollToCard = (itemId: string) => {
  const cardEl = editorContentRef.value?.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`)
  if (cardEl) {
    cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

defineExpose({ scrollToCard })
</script>

<style lang="scss" scoped>
.section-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--editor-panel-bg);
}

.editor__content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: $spacing-lg;
  display: flex;
  flex-direction: column;
  @include scrollbar;
}

.editor__add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $spacing-xs;
  margin-top: $spacing-lg;
  padding: $spacing-sm $spacing-md;
  background: $bg-glass;
  border: 1px dashed $border-glass;
  border-radius: $radius-lg;
  color: $text-light;
  cursor: pointer;
  transition: all 0.15s;
  font-size: $font-size-sm;
  font-family: $font-family;

  &:hover {
    border-color: $primary-color;
    color: $primary-light;
    background: rgba($primary-color, 0.1);
  }
}
</style>
