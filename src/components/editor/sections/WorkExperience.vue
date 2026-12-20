<template>
  <div class="section">
    <div class="section__header">
      <h3 class="section__title">
        <span class="title__icon">
          <Icon :icon="BRIEFCASE_ICON" :width="18" :height="18" />
        </span>
        <SectionTitleEditor section-id="work" />
      </h3>
    </div>

    <div v-if="items.length === 0" class="section__empty">
      <span>暂无工作经历，点击下方按钮添加</span>
    </div>

    <draggable v-else v-model="items" item-key="id" handle=".card__drag-handle" :animation="200" ghost-class="card--ghost" chosen-class="card--chosen" drag-class="card--drag" class="section__list" :scroll="scrollContainer" :scroll-sensitivity="80" :scroll-speed="10" @start="flipCards.recordPositions" @end="flipCards.animateFlip">
      <template #item="{ element: item }">
        <div class="card" :class="{ 'card--hidden': item.hidden }" :data-item-id="item.id" :data-flip-id="item.id" @click="emit('click-entry', item.id)">
          <div class="card__header">
            <span class="card__drag-handle" title="拖拽调整顺序" @click.stop>
              <Icon icon="mdi:drag-horizontal-variant" :width="18" :height="18" />
            </span>
            <div class="card__info">
              <span class="card__position">{{
                item.position || "未填写职位"
              }}</span>
              <span class="card__company">@ {{ item.company || "未填写公司" }}</span>
            </div>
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
                确定要删除这条工作经历吗？
              </n-popconfirm>
              <button class="card__toggle-collapse" :title="collapsedIds.has(item.id) ? '展开' : '收起'" @click.stop="toggleCollapse(item.id)">
                <Icon :icon="collapsedIds.has(item.id) ? CHEVRON_DOWN_ICON : CHEVRON_UP_ICON" :width="18" :height="18" />
              </button>
            </div>
          </div>
          <div v-show="!collapsedIds.has(item.id)" class="card__form">
            <div class="form__row">
              <div class="form-field">
                <span class="form-field__label">公司名称</span>
                <n-input :value="item.company" placeholder="请输入公司名称" size="small" @update:value="(val: string) => updateItemField(item.id, 'company', val)" />
              </div>
              <div class="form-field">
                <span class="form-field__label">职位</span>
                <n-input :value="item.position" placeholder="请输入职位" size="small" @update:value="(val: string) => updateItemField(item.id, 'position', val)" />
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
            <RichTextEditor
              :model-value="item.description"
              label="工作描述"
              placeholder="描述你的主要职责和成就..."
              compact
              :ai-context="`${item.position || '职位'} @ ${item.company || '公司'}`"
              @update:model-value="(val: string) => updateItemField(item.id, 'description', val)"
            />
          </div>
        </div>
      </template>
    </draggable>
</div>
</template>

<script setup lang="ts">
import { computed, inject, ref, toRaw } from "vue";
import { useResumeStore } from "@/stores/resumeStore";
import { generateId } from "@/types/resume";
import SectionTitleEditor from '../SectionTitleEditor.vue'
import draggable from 'vuedraggable'
import type { WorkItem } from "@/types/resume";
import { TRASH_ICON, BRIEFCASE_ICON, EYE_ICON, EYE_OFF_ICON, CHEVRON_UP_ICON, CHEVRON_DOWN_ICON } from "@/components/icons/SectionIcons";
import { Icon } from "@iconify/vue";
import { NInput, NPopconfirm, NCheckbox } from 'naive-ui';
import RichTextEditor from "@/components/common/RichTextEditor.vue";
import MonthDatePicker from "@/components/common/MonthDatePicker.vue";
import { ScrollContainerKey } from '../scrollContainerKey'
import { useFlipAnimation } from '@/composables/useFlipAnimation'

const store = useResumeStore();
const scrollContainer = inject(ScrollContainerKey)
const flipCards = useFlipAnimation(() => scrollContainer?.value, '.card')
const emit = defineEmits<{ 'click-entry': [itemId: string] }>()
const collapsedIds = ref<Set<string>>(new Set());

const toggleCollapse = (id: string) => {
  const next = new Set(collapsedIds.value);
  if (next.has(id)) next.delete(id); else next.add(id);
  collapsedIds.value = next;
};

const items = computed({
  get: () => store.currentResume?.workExperience || [],
  set: (value) => store.updateCurrentResume({ workExperience: value }),
});

const updateItemField = (id: string, field: string, value: any) => {
  const updated = items.value.map(item =>
    item.id === id ? { ...item, [field]: value } : item
  )
  store.updateCurrentResume({ workExperience: updated })
}

const addItem = () => {
  const newItem: WorkItem = {
    id: generateId(),
    company: "",
    position: "",
    startDate: "",
    endDate: "",
    description: "",
  };
  store.updateCurrentResume({
    workExperience: [...items.value, newItem],
  });
};

const deleteItem = (id: string) => {
  const item = items.value.find(i => i.id === id);
  if (!item) return;
  // ponytail: 先暂存到 deletedItems，再从列表移除
  store.trashCard('work', item);
  store.updateCurrentResume({
    workExperience: items.value.filter((item) => item.id !== id),
  });
};

const duplicateItem = (id: string) => {
  const index = items.value.findIndex((item) => item.id === id);
  if (index === -1) return;
  const copy: WorkItem = { ...structuredClone(toRaw(items.value[index])), id: generateId() };
  const updated = [...items.value];
  updated.splice(index + 1, 0, copy);
  store.updateCurrentResume({ workExperience: updated });
};

defineExpose({ addItem });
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
      content: "";
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 1px;
      background: linear-gradient(90deg, $primary-color, transparent);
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
  color: $primary-light;
}

.card {
  @include glass;
  padding: $spacing-md;
  border-left: 3px solid $primary-color;
  border-radius: 12px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $spacing-sm;
  }

  &__info {
    flex: 1;
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: $spacing-xs;
    min-width: 0;
  }

  &__position {
    font-size: 16px;
    font-weight: 600;
    color: $text-primary;
    overflow-wrap: anywhere;
  }

  &__company {
    font-size: 13px;
    overflow-wrap: anywhere;
    color: $text-secondary;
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
