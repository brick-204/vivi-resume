<template>
  <div class="section-navigator" :class="{ 'section-navigator--collapsed': collapsed }">
    <!-- 模块目录独立滚动 -->
    <div ref="navigatorListRef" class="navigator__middle">
      <div class="navigator__list">
        <draggable
          v-model="sortableSections"
          item-key="id"
          :handle="collapsed ? '.nav-item:not(.nav-item--basic)' : '.nav-item__drag-handle'"
          :animation="200"
          ghost-class="nav-item--ghost"
          chosen-class="nav-item--chosen"
          drag-class="nav-item--drag"
          :scroll="navigatorListRef"
          :scroll-sensitivity="80"
          :scroll-speed="10"
          @start="flipNav.recordPositions"
          @end="flipNav.animateFlip"
        >
          <template #item="{ element: item }">
            <div
              class="nav-item"
              :class="{
                'nav-item--active': activeSectionId === item.id,
                'nav-item--basic': item.id === 'basic',
                'nav-item--hidden': !item.visible
              }"
              tabindex="0"
              :title="collapsed ? item.label : undefined"
              :data-flip-id="item.id"
              @click="handleSelect(item.id)"
              @keydown.enter.self="handleSelect(item.id)"
              @keydown.space.self.prevent="handleSelect(item.id)"
            >
              <span class="nav-item__icon">
                <Icon :icon="item.icon" :width="16" :height="16" />
              </span>
              <span v-if="!collapsed" class="nav-item__label">{{ item.label }}</span>
              <button
                v-if="!collapsed"
                class="nav-item__hide"
                :title="item.visible ? '隐藏模块' : '显示模块'"
                @click.stop="handleToggleVisible(item.id)"
              >
                <Icon :icon="item.visible ? EYE_ICON : EYE_OFF_ICON" :width="16" :height="16" />
              </button>
              <n-popconfirm v-if="!collapsed && item.id !== 'basic'" negative-text="取消" positive-text="删除" @positive-click="removeSection(item.id)">
                <template #trigger>
                  <button class="nav-item__remove" title="删除模块" @click.stop>
                    <Icon :icon="TRASH_ICON" :width="16" :height="16" />
                  </button>
                </template>
                确定删除「{{ resumeStore.currentResume ? getSectionTitle(resumeStore.currentResume, item.id) : item.label }}」？删除后可在「回收箱」恢复或者通过「添加模块」重新添加空模块。
              </n-popconfirm>
              <span
                v-if="!collapsed && item.id !== 'basic'"
                class="nav-item__drag-handle"
                title="拖拽调整模块顺序"
                @click.stop
              >
                <Icon icon="mdi:drag-horizontal-variant" :width="18" :height="18" />
              </span>
            </div>
          </template>
        </draggable>
      </div>
    </div>

    <!-- 添加模块按钮（常驻） -->
    <button class="navigator__add" title="添加模块" @click="showAddModal = true">
      <Icon :icon="PLUS_ICON" :width="14" :height="14" />
      <span v-if="!collapsed">添加模块</span>
    </button>

    <!-- 添加模块弹窗 -->
    <AddSectionModal
      :visible="showAddModal"
      :hidden-sections="hiddenSections"
      @close="showAddModal = false"
      @add="handleAddSection"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { NPopconfirm } from 'naive-ui'
import { useResumeStore } from '@/stores/resumeStore'
import { useEditorLayoutStore } from '@/stores/editorLayoutStore'
import { useFlipAnimation } from '@/composables/useFlipAnimation'
import { SECTION_CONFIG, getSectionTitle, isCustomSection } from '@/types/resume'
import { getSectionIcon, PLUS_ICON, TRASH_ICON, EYE_ICON, EYE_OFF_ICON } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'
import draggable from 'vuedraggable'
import AddSectionModal from './AddSectionModal.vue'

defineProps<{ collapsed?: boolean }>()

const resumeStore = useResumeStore()
const layoutStore = useEditorLayoutStore()

const navigatorListRef = ref<HTMLElement>()

const flipNav = useFlipAnimation(() => navigatorListRef.value, '.nav-item')

const emit = defineEmits<{
  'click-section': [sectionId: string, itemId?: string]
}>()

// 可见模块列表（vuedraggable 双向绑定）
const sortableSections = computed({
  get: () => {
    const order = resumeStore.getSectionOrder()
    const hidden = resumeStore.currentResume?.hiddenSections || []
    const resume = resumeStore.currentResume
    return order.map(id => ({
      id,
      label: resume ? getSectionTitle(resume, id) : (SECTION_CONFIG[id]?.label || id),
      icon: getSectionIcon(id),
      visible: !hidden.includes(id)
    }))
  },
  set: (newList) => {
    const sorted = [...newList]
    const basicIndex = sorted.findIndex(item => item.id === 'basic')
    if (basicIndex > 0) {
      const [basic] = sorted.splice(basicIndex, 1)
      sorted.unshift(basic)
    }
    resumeStore.updateSectionOrder(sorted.map(item => item.id))
  }
})

// 隐藏的模块列表（用于添加模块弹窗）
const hiddenSections = computed(() => {
  const visibleIds = resumeStore.getSectionOrder()
  const result: string[] = []
  for (const id of Object.keys(SECTION_CONFIG)) {
    if (!visibleIds.includes(id) && id !== 'customText' && id !== 'customCard') {
      result.push(id)
    }
  }
  result.push('customText', 'customCard')
  return result
})

const activeSectionId = computed(() => layoutStore.activeSectionId)
const showAddModal = ref(false)

watch(hiddenSections, (val) => {
  if (val.length === 0) showAddModal.value = false
})

watch(sortableSections, (sections) => {
  if (!sections.find(s => s.id === activeSectionId.value)) {
    layoutStore.setActiveSection(sections[0]?.id || 'basic')
  }
}, { immediate: true })

const handleSelect = (sectionId: string) => {
  emit('click-section', sectionId)
}

const handleAddSection = (sectionId: string) => {
  let newSectionId = sectionId
  if (sectionId === 'customText') {
    newSectionId = resumeStore.addCustomTextSection()
  } else if (sectionId === 'customCard') {
    newSectionId = resumeStore.addCustomCardSection()
  } else {
    resumeStore.addSection(sectionId)
  }
  showAddModal.value = false
  handleSelect(newSectionId)
}

const handleToggleVisible = (sectionId: string) => {
  const hidden = resumeStore.currentResume?.hiddenSections || []
  if (hidden.includes(sectionId)) {
    resumeStore.showSection(sectionId)
  } else {
    resumeStore.hideSection(sectionId)
  }
}

const removeSection = (sectionId: string) => {
  if (sectionId === 'basic') return
  // ponytail: section 删除时暂存到 deletedSections
  resumeStore.trashSection(sectionId)
  if (isCustomSection(sectionId)) {
    resumeStore.removeCustomSection(sectionId)
  }
  if (activeSectionId.value === sectionId) {
    layoutStore.setActiveSection(sortableSections.value[0]?.id || 'basic')
  }
}
</script>

<style lang="scss" scoped>
.section-navigator {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: $spacing-md;
  gap: $spacing-sm;
  position: relative;
}

.navigator__middle {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  min-height: 0;
  overflow-y: auto;
  @include scrollbar;
}

.navigator__list {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-xs $spacing-sm $spacing-xs 12px;
  min-height: 40px;
  border-radius: $radius-sm;
  cursor: pointer;
  transition: all 0.15s;
  user-select: none;
  position: relative;

  & + & {
    margin-top: 2px;
  }

  &__icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: $text-secondary;
  }

  &__label {
    flex: 1;
    min-width: 0;
    font-size: $font-size-sm;
    font-weight: 500;
    color: $text-secondary;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__drag-handle {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: $radius-sm;
    color: $text-light;
    cursor: grab;

    &:hover {
      color: $text-primary;
      background: $bg-glass-hover;
    }

    &:active {
      cursor: grabbing;
    }
  }

  &__hide {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: transparent;
    border: none;
    border-radius: $radius-sm;
    color: $text-light;
    cursor: pointer;
    opacity: 0;
    transition: all 0.15s;

    &:hover {
      background: $bg-glass-hover;
      color: $primary-light;
    }
  }

  &__remove {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: transparent;
    border: none;
    border-radius: $radius-sm;
    color: $error-color;
    cursor: pointer;
    opacity: 0;
    transition: all 0.15s;

    &:hover {
      background: rgba($error-color, 0.15);
    }
  }

  &:hover,
  &:focus-within {
    background: $bg-glass-hover;

    .nav-item__icon,
    .nav-item__label {
      color: $text-primary;
    }

    .nav-item__hide,
    .nav-item__remove {
      opacity: 1;
    }
  }

  &--active {
    background: rgba($primary-color, 0.16);
    color: $text-primary;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 8px;
      bottom: 8px;
      width: 3px;
      border-radius: 2px;
      background: $primary-color;
      pointer-events: none;
    }

    .nav-item__icon,
    .nav-item__label {
      color: $text-primary;
    }

    &:hover,
    &:focus-within {
      background: rgba($primary-color, 0.20);
    }
  }

  &--chosen {
    z-index: 10;
  }

  &--drag {
    background: var(--editor-panel-bg);
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.16);
    z-index: 100;
    opacity: 0.95;
  }

  &--ghost {
    opacity: 0.3;
    border: 1px dashed $primary-color;
    background: rgba($primary-color, 0.05);
  }

  &--basic .nav-item__hide {
    margin-right: 72px; // 与其他模块的隐藏按钮对齐（预留删除和拖拽位置）
  }

  &--hidden {
    .nav-item__icon,
    .nav-item__label {
      opacity: 0.4;
      text-decoration: line-through;
    }
  }
}

.navigator__add {
  flex-shrink: 0;
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  width: 100%;
  padding: $spacing-sm $spacing-md;
  border: 1px dashed $border-glass;
  border-radius: $radius-sm;
  background: transparent;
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

.section-navigator--collapsed {
  padding: $spacing-xs;

  .nav-item,
  .navigator__add {
    justify-content: center;
    padding: $spacing-sm;
  }

  .nav-item:not(.nav-item--basic) {
    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }
}
</style>
