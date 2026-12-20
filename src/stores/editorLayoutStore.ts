import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref } from 'vue'

const LAYOUT_CONFIG = {
  MIN_EDITOR_WIDTH: 550,
  MAX_EDITOR_WIDTH: 800,
  MIN_PREVIEW_WIDTH: 400,
  DEFAULT_EDITOR_WIDTH: 550,
  COLLAPSED_EDITOR_WIDTH: 48,
  RESIZE_HANDLE_WIDTH: 4,
  STORAGE_KEY: 'vivi-editor-layout',
  STORAGE_VERSION: 3,
}

export const useEditorLayoutStore = defineStore('editorLayout', () => {
  const preferredEditorWidth = ref(LAYOUT_CONFIG.DEFAULT_EDITOR_WIDTH)
  const editorCollapsed = ref(false)
  const activeSectionId = ref('basic')
  const windowWidth = ref(typeof window === 'undefined' ? 1200 : window.innerWidth)

  // 窗口变窄时让两列仍然可见；窗口恢复后继续使用用户保存的宽度。
  const availableWidth = computed(() => Math.max(0, windowWidth.value - LAYOUT_CONFIG.RESIZE_HANDLE_WIDTH))
  const minEditorWidth = computed(() => Math.min(LAYOUT_CONFIG.MIN_EDITOR_WIDTH, Math.floor(availableWidth.value / 2)))
  const maxEditorWidth = computed(() => Math.max(
    minEditorWidth.value,
    Math.min(LAYOUT_CONFIG.MAX_EDITOR_WIDTH, availableWidth.value - LAYOUT_CONFIG.MIN_PREVIEW_WIDTH),
  ))
  const clampWidth = (width: number) => Math.max(minEditorWidth.value, Math.min(maxEditorWidth.value, width))
  const editorWidth = computed(() => editorCollapsed.value
    ? LAYOUT_CONFIG.COLLAPSED_EDITOR_WIDTH
    : clampWidth(preferredEditorWidth.value))
  const editorAtMin = computed(() => editorWidth.value <= minEditorWidth.value)
  const editorAtMax = computed(() => editorWidth.value >= maxEditorWidth.value)

  const setEditorWidth = (width: number) => {
    preferredEditorWidth.value = clampWidth(width)
  }

  const setActiveSection = (sectionId: string) => {
    activeSectionId.value = sectionId
  }

  const saveLayout = () => {
    localStorage.setItem(LAYOUT_CONFIG.STORAGE_KEY, JSON.stringify({
      version: LAYOUT_CONFIG.STORAGE_VERSION,
      editorWidth: preferredEditorWidth.value,
      editorCollapsed: editorCollapsed.value,
    }))
  }

  const loadLayout = () => {
    try {
      const saved = localStorage.getItem(LAYOUT_CONFIG.STORAGE_KEY)
      if (!saved) return
      const data = JSON.parse(saved)
      // 兼容旧三列布局，只读取原编辑区宽度。
      if ((data.version === 2 || data.version === LAYOUT_CONFIG.STORAGE_VERSION)
        && typeof data.editorWidth === 'number' && Number.isFinite(data.editorWidth)) {
        preferredEditorWidth.value = Math.max(0, Math.min(LAYOUT_CONFIG.MAX_EDITOR_WIDTH, data.editorWidth))
      }
      if (data.version === LAYOUT_CONFIG.STORAGE_VERSION) {
        editorCollapsed.value = data.editorCollapsed === true
      }
    } catch (e) {
      console.error('Failed to load layout:', e)
    }
  }

  const resetEditorWidth = () => {
    preferredEditorWidth.value = LAYOUT_CONFIG.DEFAULT_EDITOR_WIDTH
    saveLayout()
  }

  const toggleEditorCollapse = () => {
    editorCollapsed.value = !editorCollapsed.value
    saveLayout()
  }

  const expandEditor = () => {
    if (editorCollapsed.value) toggleEditorCollapse()
  }

  loadLayout()

  if (typeof window !== 'undefined') {
    const handleWindowResize = () => { windowWidth.value = window.innerWidth }
    window.addEventListener('resize', handleWindowResize)
    onScopeDispose(() => window.removeEventListener('resize', handleWindowResize))
  }

  return {
    editorWidth,
    editorCollapsed,
    activeSectionId,
    editorAtMin,
    editorAtMax,
    setEditorWidth,
    setActiveSection,
    saveLayout,
    resetEditorWidth,
    toggleEditorCollapse,
    expandEditor,
  }
})
