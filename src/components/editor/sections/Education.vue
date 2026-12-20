<template>
  <div class="section">
    <div class="section__header">
      <h3 class="section__title">
        <span class="title__icon">
          <Icon :icon="EDUCATION_ICON" :width="18" :height="18" />
        </span>
        <SectionTitleEditor section-id="education" />
      </h3>
    </div>

    <div v-if="items.length === 0" class="section__empty">
      <span>暂无教育经历，点击下方按钮添加</span>
    </div>

    <draggable v-else v-model="items" item-key="id" handle=".card__drag-handle" :animation="200" ghost-class="card--ghost" chosen-class="card--chosen" drag-class="card--drag" class="section__list" :scroll="scrollContainer" :scroll-sensitivity="80" :scroll-speed="10" @start="flipCards.recordPositions" @end="flipCards.animateFlip">
      <template #item="{ element: item }">
        <div class="card" :class="{ 'card--hidden': item.hidden }" :data-item-id="item.id" :data-flip-id="item.id" @click="emit('click-entry', item.id)">
          <div class="card__header">
            <span class="card__drag-handle" title="拖拽调整顺序" @click.stop>
              <Icon icon="mdi:drag-horizontal-variant" :width="18" :height="18" />
            </span>
            <span class="card__school">{{ item.school || '未填写学校' }}</span>
            <div class="card__actions">
              <button class="card__toggle-visibility" :title="item.hidden ? '显示' : '隐藏'" @click.stop="updateItemField(item.id, 'hidden', !item.hidden)">
                <Icon :icon="item.hidden ? EYE_OFF_ICON : EYE_ICON" :width="18" :height="18" />
              </button>
              <button class="card__duplicate" title="复制" @click.stop="duplicateItem(item.id)">
                <Icon icon="mdi:content-copy" :width="18" :height="18" />
              </button>
              <n-popconfirm negative-text="取消" positive-text="删除" @positive-click="deleteItem(item.id)">
                <template #trigger>
                  <button class="card__delete" title="删除" @click.stop>
                    <Icon :icon="TRASH_ICON" :width="18" :height="18" />
                  </button>
                </template>
                确定要删除这条教育经历吗？
              </n-popconfirm>
              <button class="card__toggle-collapse" :title="collapsedIds.has(item.id) ? '展开' : '收起'" @click.stop="toggleCollapse(item.id)">
                <Icon :icon="collapsedIds.has(item.id) ? CHEVRON_DOWN_ICON : CHEVRON_UP_ICON" :width="18" :height="18" />
              </button>
            </div>
          </div>
          <div v-show="!collapsedIds.has(item.id)" class="card__form">
            <div class="form-field">
              <span class="form-field__label">学校名称</span>
              <n-input :value="item.school" placeholder="请输入学校名称" size="small" @update:value="(val: string) => updateItemField(item.id, 'school', val)" />
            </div>
            <div class="form__row">
              <div class="form-field">
                <span class="form-field__label">学历</span>
                <n-input :value="item.degree" placeholder="如：本科" size="small" @update:value="(val: string) => updateItemField(item.id, 'degree', val)" />
              </div>
              <div class="form-field">
                <span class="form-field__label">专业</span>
                <n-input :value="item.major" placeholder="请输入专业" size="small" @update:value="(val: string) => updateItemField(item.id, 'major', val)" />
              </div>
            </div>
            <div class="form__row">
              <div class="form-field">
                <span class="form-field__label">开始时间</span>
                <MonthDatePicker
                  :value="item.startDate"
                  @update:value="(val: string) => updateItemField(item.id, 'startDate', val)"
                />
              </div>
              <div class="date-field">
                <span class="form-field__label">结束时间</span>
                <div class="date-field__controls">
                  <div class="date-field__picker">
                    <MonthDatePicker
                      :value="item.endDate === '至今' ? '' : item.endDate"
                      :disabled="item.endDate === '至今'"
                      @update:value="(val: string) => updateItemField(item.id, 'endDate', val)"
                    />
                  </div>
                  <div class="date-field__present">
                    <n-checkbox :checked="item.endDate === '至今'" @update:checked="(val: boolean) => updateItemField(item.id, 'endDate', val ? '至今' : '')">至今</n-checkbox>
                  </div>
                </div>
              </div>
            </div>
            <RichTextEditor :model-value="item.description" label="补充说明" placeholder="如：GPA、获奖情况等..." compact :ai-context="`${item.school || '学校'}`" @update:model-value="(val: string) => updateItemField(item.id, 'description', val)" />
          </div>
        </div>
      </template>
    </draggable>
</div>
</template>

<script setup lang="ts">
import { computed, inject, ref, toRaw } from 'vue'
import { useResumeStore } from '@/stores/resumeStore'
import { generateId } from '@/types/resume'
import SectionTitleEditor from '../SectionTitleEditor.vue'
import draggable from 'vuedraggable'
import type { EducationItem } from '@/types/resume'
import { TRASH_ICON, EDUCATION_ICON, EYE_ICON, EYE_OFF_ICON, CHEVRON_UP_ICON, CHEVRON_DOWN_ICON } from '@/components/icons/SectionIcons'
import { Icon } from '@iconify/vue'
import { NInput, NPopconfirm, NCheckbox } from 'naive-ui'
import RichTextEditor from '@/components/common/RichTextEditor.vue'
import MonthDatePicker from '@/components/common/MonthDatePicker.vue'
import { ScrollContainerKey } from '../scrollContainerKey'
import { useFlipAnimation } from '@/composables/useFlipAnimation'

const store = useResumeStore()
const scrollContainer = inject(ScrollContainerKey)
const flipCards = useFlipAnimation(() => scrollContainer?.value, '.card')
const emit = defineEmits<{ 'click-entry': [itemId: string] }>()
const collapsedIds = ref<Set<string>>(new Set())

const toggleCollapse = (id: string) => {
  const next = new Set(collapsedIds.value)
  if (next.has(id)) next.delete(id); else next.add(id)
  collapsedIds.value = next
}

const items = computed({
  get: () => store.currentResume?.education || [],
  set: (value) => store.updateCurrentResume({ education: value })
})

const updateItemField = (id: string, field: string, value: any) => {
  const updated = items.value.map(item =>
    item.id === id ? { ...item, [field]: value } : item
  )
  store.updateCurrentResume({ education: updated })
}

const addItem = () => {
  const newItem: EducationItem = {
    id: generateId(),
    school: '',
    degree: '',
    major: '',
    startDate: '',
    endDate: '',
    description: ''
  }
  store.updateCurrentResume({
    education: [...items.value, newItem]
  })
}

const deleteItem = (id: string) => {
  const item = items.value.find(i => i.id === id);
  if (!item) return;
  store.trashCard('education', item);
  store.updateCurrentResume({
    education: items.value.filter((item) => item.id !== id),
  });
}

const duplicateItem = (id: string) => {
  const index = items.value.findIndex(item => item.id === id)
  if (index === -1) return
  const copy: EducationItem = { ...structuredClone(toRaw(items.value[index])), id: generateId() }
  const updated = [...items.value]
  updated.splice(index + 1, 0, copy)
  store.updateCurrentResume({ education: updated })
}

defineExpose({ addItem })
</script>

<style lang="scss" scoped>

.section {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: $spacing-lg;
    padding-bottom: $spacing-md;
    position: relative;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 1px;
      background: linear-gradient(90deg, $accent-color, transparent);
    }
  }

  &__title {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    font-size: $font-size-lg;
    font-weight: 700;
    color: $text-primary;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: $spacing-md;
    text-align: center;
    padding: $spacing-xl;
    color: $text-light;
    background: $bg-glass;
    border: 1px dashed $border-glass;
    border-radius: $radius-xl;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: $spacing-md;
  }
}

.title__icon {
  display: flex;
  color: $accent-light;
}

.card {
  @include glass;
  padding: $spacing-md;
  border-left: 3px solid $accent-color;
  border-radius: 12px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $spacing-sm;
  }

  &__school {
    flex: 1;
    font-size: 16px;
    font-weight: 600;
    color: $text-primary;
    overflow-wrap: anywhere;
    min-width: 0;
  }


  &__form {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid $border-glass;
  }
}

.form__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $spacing-md;
}

@include date-field;
@include card-actions;
@include card-drag;

.form-field {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;

  &__label {
    font-size: 13px;
    font-weight: 500;
    color: $text-primary;
  }
}
</style>