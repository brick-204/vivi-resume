<template>
  <div class="preview-editing-indicator" aria-hidden="true">
    <div v-if="highlightStyle" class="preview-editing-indicator__highlight" :style="highlightStyle" />
    <span v-if="badgeStyle" class="preview-editing-indicator__badge" :style="badgeStyle">
      <Icon icon="mdi:pencil-outline" :width="15" :height="15" />
      编辑中
    </span>
  </div>
</template>

<script setup lang="ts">
import { shallowRef, watch, type CSSProperties, type ShallowRef } from 'vue'
import { Icon } from '@iconify/vue'
import { getCustomSectionType } from '@/types/resume'

const props = defineProps<{
  previewElement?: HTMLElement
  sectionId?: string
  itemId?: string
}>()

const highlightStyle = shallowRef<CSSProperties>()
const badgeStyle = shallowRef<CSSProperties>()

const updateStyle = (target: ShallowRef<CSSProperties | undefined>, next?: CSSProperties) => {
  const previous = target.value
  if (previous?.left === next?.left && previous?.top === next?.top
    && previous?.width === next?.width && previous?.height === next?.height
    && previous?.transform === next?.transform) return
  target.value = next
}

// 标记绘制在预览元素外部，图片和 PDF 导出只读取原始简历元素。
watch([() => props.previewElement, () => props.sectionId, () => props.itemId], ([root, sectionId, itemId], _, onCleanup) => {
  if (!root || !sectionId) {
    highlightStyle.value = undefined
    badgeStyle.value = undefined
    return
  }

  let frame: number | undefined
  const isCardSection = ['work', 'education', 'projects'].includes(sectionId) || getCustomSectionType(sectionId) === 'customCard'
  const sectionSelector = `[data-section="${CSS.escape(sectionId)}"]:not(.section-reorder-leave-active)`
  let observedTarget: HTMLElement | undefined
  const resizeObserver = new ResizeObserver(scheduleUpdate)

  function updateIndicator() {
    const section = root?.querySelector<HTMLElement>(sectionSelector)
    if (!root || !section) {
      if (observedTarget) resizeObserver.unobserve(observedTarget)
      observedTarget = undefined
      highlightStyle.value = undefined
      badgeStyle.value = undefined
      return
    }

    const origin = root.getBoundingClientRect()
    const sectionRect = section.getBoundingClientRect()
    if (!sectionRect.width || !sectionRect.height) {
      highlightStyle.value = undefined
      badgeStyle.value = undefined
      return
    }

    const entry = isCardSection && itemId
      ? section.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(itemId)}"]`)
      : null
    // 存在可见卡片时，只标记真正选中的卡片。隐藏或未填写的卡片仍可在左侧编辑。
    if (isCardSection && !entry && section.querySelector('[data-item-id]')) {
      highlightStyle.value = undefined
      badgeStyle.value = undefined
      return
    }
    const target = entry || section

    // 卡片高度或位置改变时，跟随其实际尺寸重新绘制高亮。
    if (observedTarget !== target) {
      if (observedTarget) resizeObserver.unobserve(observedTarget)
      resizeObserver.observe(target)
      observedTarget = target
    }

    const bounds = target.getBoundingClientRect()
    let bottom = bounds.bottom
    // 侧边栏模板的基本信息容器还承载技能，避免把技能圈进基本信息标记。
    if (sectionId === 'basic' && target.classList.contains('sidebar__left')) {
      const basicChildren = Array.from(target.children).filter(child => !child.matches('[data-section="skills"]'))
      if (basicChildren.length) {
        bottom = Math.min(bottom, Math.max(...basicChildren.map(child => child.getBoundingClientRect().bottom)) + 8)
      }
      const skills = target.querySelector('[data-section="skills"]')
      if (skills) bottom = Math.min(bottom, skills.getBoundingClientRect().top)
    }
    updateStyle(highlightStyle, bounds.width && bottom > bounds.top ? {
      left: `${bounds.left - origin.left}px`,
      top: `${bounds.top - origin.top}px`,
      width: `${bounds.width}px`,
      height: `${bottom - bounds.top}px`,
    } : undefined)

    // 具体卡片的标签贴在该卡片上方，避开卡片标题和右侧日期。
    if (entry) {
      updateStyle(badgeStyle, {
        left: `${bounds.right - origin.left - 6}px`,
        top: `${Math.max(28, bounds.top - origin.top - 3)}px`,
        transform: 'translate(-100%, -100%)',
      })
      return
    }

    // 模块级编辑状态统一放在模块标题一侧。
    const heading = sectionId === 'basic' ? null : section.querySelector('h2, .sidebar__section-title')
    const headingRect = heading?.getBoundingClientRect()
    const badgeCenter = headingRect ? headingRect.top + headingRect.height / 2 : sectionRect.top + 16
    updateStyle(badgeStyle, {
      left: `${sectionRect.right - origin.left - 6}px`,
      top: `${Math.max(14, badgeCenter - origin.top)}px`,
    })
  }

  function scheduleUpdate() {
    if (frame !== undefined) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      updateIndicator()
    })
  }

  const mutationObserver = new MutationObserver(scheduleUpdate)
  mutationObserver.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'data-section', 'data-item-id'],
  })
  resizeObserver.observe(root)
  root.addEventListener('transitionend', scheduleUpdate)
  root.addEventListener('load', scheduleUpdate, true)
  // 高亮和简历跟随同一滚动容器移动，无需在每次滚动时重新测量。
  updateIndicator()

  onCleanup(() => {
    mutationObserver.disconnect()
    resizeObserver.disconnect()
    root.removeEventListener('transitionend', scheduleUpdate)
    root.removeEventListener('load', scheduleUpdate, true)
    if (frame !== undefined) cancelAnimationFrame(frame)
  })
}, { immediate: true, flush: 'post' })
</script>

<style lang="scss" scoped>
.preview-editing-indicator {
  position: absolute;
  inset: 0;
  z-index: 11;
  pointer-events: none;

  &__highlight {
    position: absolute;
    border-radius: 6px;
    background: rgba(220, 38, 38, 0.04);
  }

  &__badge {
    position: absolute;
    transform: translate(-100%, -50%);
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px;
    border: 1px solid #fecaca;
    border-radius: 6px;
    background: #fff1f2;
    color: #b91c1c;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
    box-shadow: 0 1px 4px rgba(185, 28, 28, 0.12);

    svg {
      flex-shrink: 0;
      color: #dc2626;
    }
  }
}
</style>
