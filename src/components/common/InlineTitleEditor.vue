<template>
  <span class="inline-title-editor" :class="{ 'inline-title-editor--editing': editing }">
    <input
      v-if="editing"
      ref="titleInput"
      v-model="draft"
      type="text"
      class="inline-title-editor__input"
      :title="label"
      :placeholder="placeholder"
      @blur="save"
      @keydown.enter="handleEnter"
      @keydown.esc="cancel"
    />
    <template v-else>
      <span class="inline-title-editor__text" :class="{ 'inline-title-editor__text--placeholder': !value }" :title="value">{{ value || placeholder }}</span>
      <button
        ref="editButton"
        type="button"
        class="inline-title-editor__button"
        :title="`编辑${label}`"
        :disabled="disabled"
        @click="startEditing"
      >
        <Icon icon="mdi:pencil-outline" :width="16" :height="16" />
      </button>
    </template>
  </span>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { Icon } from '@iconify/vue'

const props = defineProps<{
  value: string
  label: string
  placeholder?: string
  disabled?: boolean
}>()

const emit = defineEmits<{ save: [value: string] }>()
const editing = ref(false)
const draft = ref('')
const titleInput = ref<HTMLInputElement>()
const editButton = ref<HTMLButtonElement>()

const startEditing = async () => {
  draft.value = props.value
  editing.value = true
  await nextTick()
  titleInput.value?.focus()
  titleInput.value?.select()
}

const save = () => {
  if (!editing.value) return
  editing.value = false
  emit('save', draft.value)
}

const handleEnter = async (event: KeyboardEvent) => {
  if (event.isComposing) return
  event.preventDefault()
  save()
  await nextTick()
  editButton.value?.focus()
}

const cancel = async (event: KeyboardEvent) => {
  if (event.isComposing) return
  event.preventDefault()
  editing.value = false
  await nextTick()
  editButton.value?.focus()
}

</script>

<style lang="scss" scoped>
.inline-title-editor {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;

  &--editing {
    flex: 1;
  }

  &__text {
    min-width: 0;
    overflow-wrap: anywhere;

    &--placeholder {
      color: $text-light;
    }
  }

  &__button {
    flex: 0 0 26px;
    width: 26px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: $text-secondary;
    cursor: pointer;

    &:hover {
      background: $bg-glass-hover;
      color: $primary-light;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  &__input {
    width: 100%;
    min-width: 0;
    max-width: 360px;
    padding: 2px 6px;
    border: 1px solid $primary-color;
    border-radius: 6px;
    background: var(--input-focus-bg);
    font: inherit;
    color: inherit;
    outline: none;
  }
}
</style>
