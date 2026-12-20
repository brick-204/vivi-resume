<template>
  <div class="editor-view">
    <!-- 公共头部 -->
    <AppHeader
      show-editor-center
      show-editor-right
      @export-json="exportJSON"
      @export-pdf="exportPDF"
      @export-image="exportImage"
      @export-docx="exportDOCX"
      @ai-eval="showEvalModal = true"
      @jd-scan="showJDScanModal = true"
      @interview-prep="showInterviewModal = true"
      @full-optimize="showFullOptimizeModal = true"
      @change-template="goToTemplates"
      @sync-extension="showExtensionSyncModal = true"
      @save-title="saveTitle"
    />

    <!-- 加载中：骨架屏 → 加载完成：真实编辑器（淡入过渡） -->
    <Transition name="editor-fade">
      <EditorSkeleton v-if="!isReady" key="skeleton" />

      <main v-else id="main-content" key="editor" class="editor-body">
      <!-- 左列：模块目录 / 内容编辑 / 样式设置 / 回收箱 -->
      <aside
        class="editor-body__editor"
        :class="{ 'editor-body__editor--collapsed': layoutStore.editorCollapsed }"
        :style="{ width: layoutStore.editorWidth + 'px' }"
      >
        <div class="panel-tabs editor-tabs">
          <button
            v-for="tab in editorTabs"
            :key="tab.id"
            type="button"
            class="panel-tab"
            :class="{ 'panel-tab--active': editorTab === tab.id }"
            :title="tab.label"
            @click="selectEditorTab(tab.id)"
          >
            <Icon :icon="tab.icon" :width="16" />
            <span v-if="!layoutStore.editorCollapsed">{{ tab.label }}</span>
          </button>
        </div>
        <div class="editor-panel">
          <SectionNavigator
            v-show="editorTab === 'sections' || layoutStore.editorCollapsed"
            :collapsed="layoutStore.editorCollapsed"
            @click-section="handleClickSection"
          />
          <SectionEditor v-show="!layoutStore.editorCollapsed && editorTab === 'content'" ref="sectionEditorRef" @click-entry="handleClickEntry" />
          <ResumeStyleSettings v-show="!layoutStore.editorCollapsed && editorTab === 'style'" />
          <TrashBinPanel v-if="!layoutStore.editorCollapsed && editorTab === 'trash'" />
        </div>
        <div class="editor-footer">
          <button
            type="button"
            class="editor-collapse-btn"
            :title="layoutStore.editorCollapsed ? '展开编辑区' : '收起编辑区'"
            @click="layoutStore.toggleEditorCollapse"
          >
            <Icon :icon="layoutStore.editorCollapsed ? 'mdi:chevron-double-right' : 'mdi:chevron-double-left'" :width="18" />
            <span v-if="!layoutStore.editorCollapsed">收起编辑区</span>
          </button>
        </div>
      </aside>

      <!-- 两列间拖拽手柄 -->
      <ResizeHandle
        v-if="!layoutStore.editorCollapsed"
        :current-width="layoutStore.editorWidth"
        :at-min="layoutStore.editorAtMin"
        :at-max="layoutStore.editorAtMax"
        @resize="handleEditorResize"
        @resize-end="layoutStore.saveLayout"
        @reset="layoutStore.resetEditorWidth"
      />

      <!-- 右列：实时简历预览 -->
      <section class="editor-body__preview">
        <div class="panel-tabs">
          <span class="panel-tab panel-tab--active preview-label">
            <Icon icon="mdi:file-document-outline" :width="16" />
            预览
          </span>
          <span v-if="editingTargetLabel" class="preview-editing-target" :title="editingTargetLabel">
            <Icon class="preview-editing-target__icon" icon="mdi:pencil-outline" :width="16" :height="16" />
            <span class="preview-editing-target__text">{{ editingTargetLabel }}</span>
          </span>
        </div>
        <!-- 内容 -->
        <div class="preview-wrapper">
          <!-- ponytail: 分帧渲染 — 预览区延迟到下一帧，避免阻塞挂载帧（INP） -->
          <ResumePreview
            v-if="previewReady"
            ref="previewRef"
            :active-section-id="previewActiveSectionId"
            :active-item-id="activeItemId"
            @click-section="handleClickSection"
          />
        </div>
      </section>
    </main>
    </Transition>

    <!-- 弹窗只在首次打开时渲染（懒挂载，降低初始 load 成本） -->
    <!-- ponytail: AI 弹窗懒挂载 — 未打开时不渲染，零 setup 成本 -->
    <ResumeEvaluationModal
      v-if="showEvalModal"
      :show="showEvalModal"
      @close="showEvalModal = false"
    />

    <JDScanModal
      v-if="showJDScanModal"
      :visible="showJDScanModal"
      :config="aiConfigStore.activeConfig ?? null"
      @close="showJDScanModal = false"
    />

    <FullResumeOptimizeModal
      v-if="showFullOptimizeModal"
      :show="showFullOptimizeModal"
      @close="showFullOptimizeModal = false"
      @apply="handleFullOptimizeApply"
    />

    <InterviewPrepModal
      v-if="showInterviewModal"
      :visible="showInterviewModal"
      :config="aiConfigStore.activeConfig ?? null"
      @close="showInterviewModal = false"
    />
    <ExtensionSyncModal v-if="showExtensionSyncModal" @close="showExtensionSyncModal = false" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useResumeStore } from '@/stores/resumeStore'
import { useAIConfigStore } from '@/stores/aiConfigStore'
import { useEditorLayoutStore } from '@/stores/editorLayoutStore'
import { usePetStore } from '@/stores/petStore'
import { downloadJSON } from '@/utils/export'
import { formatTimestamp } from '@/utils/timestamp'
import { isCardEmpty, type ResumeCardType } from '@/utils/resumeCards'
import { isElectron } from '@/utils/runtime'
// ponytail: 导出工具动态导入 — docx/modern-screenshot 等重库移出 EditorView 静态依赖图，
// 让路由组件加载更快、编辑器骨架屏尽早显示；导出按钮点击时才拉取对应 chunk
import { DEFAULT_PAGE_PADDING, getCustomSectionIndex, getSectionTitle } from '@/types/resume'
import { message as naiveMessage } from '@/plugins/naive-ui'
import { Icon } from '@iconify/vue'
import AppHeader from '@/components/common/AppHeader.vue'
import EditorSkeleton from '@/components/common/EditorSkeleton.vue'
import SectionNavigator from '@/components/editor/SectionNavigator.vue'
import SectionEditor from '@/components/editor/SectionEditor.vue'
import ResumeStyleSettings from '@/components/editor/ResumeStyleSettings.vue'
import TrashBinPanel from '@/components/editor/TrashBinPanel.vue'
import ResizeHandle from '@/components/common/ResizeHandle.vue'
import ResumePreview from '@/components/preview/ResumePreview.vue'
// ponytail: AI 弹窗异步加载 — 它们静态拉入 turndown/markdownConverter/resumeSerializer（~90KB+），
// 移出 EditorView 主图，首次打开时才拉取，编辑器进入更快
const ResumeEvaluationModal = defineAsyncComponent(() => import('@/components/ai/ResumeEvaluationModal.vue'))
const JDScanModal = defineAsyncComponent(() => import('@/components/ai/JDScanModal.vue'))
const FullResumeOptimizeModal = defineAsyncComponent(() => import('@/components/ai/FullResumeOptimizeModal.vue'))
const InterviewPrepModal = defineAsyncComponent(() => import('@/components/ai/InterviewPrepModal.vue'))
const ExtensionSyncModal = defineAsyncComponent(() => import('@/components/editor/ExtensionSyncModal.vue'))

const route = useRoute()
const router = useRouter()
const store = useResumeStore()
const aiConfigStore = useAIConfigStore()
const petStore = usePetStore()
const layoutStore = useEditorLayoutStore()
const previewRef = ref<InstanceType<typeof ResumePreview>>()
const sectionEditorRef = ref<InstanceType<typeof SectionEditor>>()
const editorTabs = [
  { id: 'sections', label: '模块目录', icon: 'mdi:format-list-bulleted' },
  { id: 'content', label: '内容编辑', icon: 'mdi:pencil-outline' },
  { id: 'style', label: '样式设置', icon: 'mdi:palette-outline' },
  { id: 'trash', label: '回收箱', icon: 'mdi:delete-restore' },
] as const
const editorTab = ref<(typeof editorTabs)[number]['id']>('sections')
const activeItemId = ref<string>()
const previewActiveSectionId = computed(() =>
  editorTab.value === 'content' && !layoutStore.editorCollapsed ? layoutStore.activeSectionId : undefined,
)

const activeSectionItems = computed(() => {
  const resume = store.currentResume
  if (!resume) return []
  switch (layoutStore.activeSectionId) {
    case 'work': return resume.workExperience
    case 'education': return resume.education
    case 'projects': return resume.projects
    default: {
      const sectionId = layoutStore.activeSectionId
      const index = getCustomSectionIndex(sectionId)
      return sectionId.startsWith('customCard_') && index !== null ? resume.customCards[index]?.items || [] : []
    }
  }
})

const activeEntry = computed(() => activeSectionItems.value.find(item => item.id === activeItemId.value))

const activeCardType = computed<ResumeCardType | undefined>(() => {
  const sectionId = layoutStore.activeSectionId
  if (sectionId === 'work' || sectionId === 'education') return sectionId
  if (sectionId === 'projects') return 'project'
  if (sectionId.startsWith('customCard_')) return 'customCard'
})

// 与简历模板使用同一套可见性判断，跳过隐藏及尚未填写的卡片。
const firstVisibleItemId = computed(() => {
  const type = activeCardType.value
  if (!type) return undefined
  return activeSectionItems.value.find(item => !item.hidden && !isCardEmpty(item, type))?.id
})

// 卡片定位只属于当前编辑页。切换模块或简历时立即清除旧的卡片定位。
watch([() => layoutStore.activeSectionId, () => store.currentResume?.id], () => {
  activeItemId.value = undefined
}, { flush: 'sync' })
watch([activeItemId, activeEntry, firstVisibleItemId], ([itemId, entry, first]) => {
  if (itemId && entry) return
  activeItemId.value = editorTab.value === 'content' ? first : undefined
})

const editingTargetLabel = computed(() => {
  const sectionId = previewActiveSectionId.value
  if (!sectionId || !store.currentResume) return ''
  const parts = [getSectionTitle(store.currentResume, sectionId)]
  const entry = activeEntry.value
  if (entry) {
    const name = 'company' in entry ? (entry.company || entry.position) : 'school' in entry ? entry.school : entry.name
    parts.push(name || `第 ${activeSectionItems.value.findIndex(item => item.id === entry.id) + 1} 条`)
  }
  const hidden = !store.isSectionVisible(sectionId) || entry?.hidden
  return `编辑中 · ${parts.join(' / ')}${hidden ? '（已隐藏）' : ''}`
})

const scrollToActivePreview = () => {
  const sectionId = layoutStore.activeSectionId
  if (activeItemId.value) previewRef.value?.scrollToEntry(sectionId, activeItemId.value)
  else previewRef.value?.scrollToSection(sectionId)
}

const selectEditorTab = async (tab: typeof editorTab.value) => {
  editorTab.value = tab
  layoutStore.expandEditor()
  if (tab === 'content') {
    activeItemId.value ??= firstVisibleItemId.value
    await nextTick()
    scrollToActivePreview()
    if (activeItemId.value) sectionEditorRef.value?.scrollToCard(activeItemId.value)
  }
}
const showEvalModal = ref(false)
const showJDScanModal = ref(false)
const showFullOptimizeModal = ref(false)
const showInterviewModal = ref(false)
const showExtensionSyncModal = ref(false)
const isReady = ref(false)
// ponytail: 预览区延迟一帧渲染，让导航+编辑区先绘制（降低 INP）
const previewReady = ref(false)

const saveTitle = async () => {
  await store.saveCurrentResumeNow()
}

// 路由离开守卫：确保脏数据在导航前保存
onBeforeRouteLeave(async () => {
  if (store.isDirty) {
    await store.saveCurrentResumeNow()
  }
})

// 点击导航或预览区模块时，同步激活状态并滚动
const handleClickSection = async (sectionId: string, itemId?: string) => {
  layoutStore.setActiveSection(sectionId)
  activeItemId.value = itemId
  await selectEditorTab('content')
}

// 编辑器 card 点击 → 滚动预览到对应 entry
const handleClickEntry = async (itemId: string) => {
  if (activeItemId.value === itemId) return
  activeItemId.value = itemId
  await nextTick()
  scrollToActivePreview()
}

// 拖拽调节编辑区宽度
const handleEditorResize = (newWidth: number) => {
  layoutStore.setEditorWidth(newWidth)
}

const goToTemplates = () => {
  const id = route.params.id as string
  if (id) {
    router.push(`/templates/${id}`)
  }
}

const exportJSON = async () => {
  try {
    const json = store.exportToJSON()
    if (!json) return
    if (isElectron) {
      // 桌面端：主进程 showSaveDialog 确认后再写盘，避免提前提示
      // 桌面端 isElectron 分支内 electronAPI 必存在（preload contextBridge 注入）
      const res = await window.electronAPI!.saveFile({
        defaultName: `${store.currentResume?.title || 'resume'}_vivi-resume_${formatTimestamp()}.json`,
        filters: [{ name: 'JSON', extensions: ['json'] }],
        content: json,
        encoding: 'utf8',
      })
      if (res.saved) {
        naiveMessage.success('JSON 导出成功')
        petStore.sayCategory('export')
      } else if (res.error) {
        naiveMessage.error('JSON 导出失败，请重试')
      }
      return
    }
    downloadJSON(json, store.currentResume?.title || 'resume')
    naiveMessage.success('JSON 导出成功')
    petStore.sayCategory('export')
  } catch (e) {
    console.error('[exportJSON] 导出 JSON 失败:', e)
    naiveMessage.error('JSON 导出失败，请重试')
  }
}

/** 应用一键优化结果 */
const handleFullOptimizeApply = (updates: Record<string, unknown>) => {
  if (!store.currentResume) return
  store.updateCurrentResume(updates)
  store.saveCurrentResumeNow()
}

const exportPDF = async () => {
  const el = previewRef.value?.getElement()
  if (!el) {
    console.warn('[exportPDF] 预览元素未就绪')
    return
  }
  if (isElectron) {
    // 桌面端：主进程 printToPDF + showSaveDialog（Electron 打印对话框无「另存为 PDF」）
    const { buildResumePrintHtml } = await import('@/utils/print')
    try {
      const html = await buildResumePrintHtml(
        el,
        store.currentResume?.pagePadding ?? DEFAULT_PAGE_PADDING,
        store.currentResume?.title || 'resume',
      )
      const res = await window.electronAPI!.exportPdf({
        html,
        defaultName: `${store.currentResume?.title || 'resume'}.pdf`,
      })
      if (res.saved) {
        naiveMessage.success('PDF 导出成功')
        petStore.sayCategory('export')
      } else if (!res.error) {
        // 用户取消保存框
        return
      } else {
        naiveMessage.error('PDF 导出失败，请重试')
      }
    } catch (e) {
      console.error('[exportPDF] 导出 PDF 失败:', e)
      naiveMessage.error('PDF 导出失败，请重试')
    }
    return
  }
  // Web 端：iframe 打印方案（浏览器打印对话框自带「另存为 PDF」）
  // ponytail: 动态加载 print 模块，不阻塞编辑器首屏
  try {
    const { printViaIframe } = await import('@/utils/print')
    await printViaIframe({
      target: el,
      margin: store.currentResume?.pagePadding ?? DEFAULT_PAGE_PADDING,
      filename: store.currentResume?.title || 'resume',
    })
    naiveMessage.success('PDF 导出成功')
    petStore.sayCategory('export')
  } catch (e) {
    console.error('[exportPDF] 导出 PDF 失败:', e)
    naiveMessage.error('PDF 导出失败，请重试')
  }
}

const exportImage = async () => {
  const el = previewRef.value?.getElement()
  if (!el) {
    console.warn('[exportImage] 预览元素未就绪')
    return
  }
  try {
    // ponytail: 动态加载 modern-screenshot，不阻塞编辑器首屏
    const { exportAsImage } = await import('@/utils/exportImage')
    if (isElectron) {
      // 桌面端：exportAsImage returnBlob → 走 IPC showSaveDialog
      const blob = await exportAsImage(
        el,
        store.currentResume?.title || 'resume',
        store.currentResume?.pagePadding ?? DEFAULT_PAGE_PADDING,
        true,
      )
      if (!blob) return
      // ponytail: 用 FileReader.readAsDataURL 替代 btoa 循环拼接，大 blob 内存友好
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve((reader.result as string).split(',')[1])
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      })
      const res = await window.electronAPI!.saveFile({
        defaultName: `${store.currentResume?.title || 'resume'}_vivi-resume_${formatTimestamp()}.png`,
        filters: [{ name: 'PNG', extensions: ['png'] }],
        content: base64,
        encoding: 'base64',
      })
      if (res.saved) {
        naiveMessage.success('图片导出成功')
        petStore.sayCategory('export')
      } else if (res.error) {
        naiveMessage.error('图片导出失败，请重试')
      }
      return
    }
    await exportAsImage(
      el,
      store.currentResume?.title || 'resume',
      store.currentResume?.pagePadding ?? DEFAULT_PAGE_PADDING,
    )
    naiveMessage.success('图片导出成功')
    petStore.sayCategory('export')
  } catch (e) {
    console.error('[exportImage] 导出图片失败:', e)
    naiveMessage.error('图片导出失败，请重试')
  }
}

const exportDOCX = async () => {
  if (!store.currentResume) return
  try {
    // ponytail: 动态加载 docx 库，不阻塞编辑器首屏
    const { exportDocx } = await import('@/utils/exportDocx')
    if (isElectron) {
      // 桌面端：exportDocx 返回 blob → 走 IPC showSaveDialog，用户确认后再提示
      const blob = await exportDocx(store.currentResume, store.currentResume.title || 'resume')
      if (!blob) return
      // ponytail: 用 FileReader.readAsDataURL 替代 btoa 循环拼接，大 blob 内存友好
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve((reader.result as string).split(',')[1])
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
      })
      const res = await window.electronAPI!.saveFile({
        defaultName: `${store.currentResume?.title || 'resume'}_vivi-resume_${formatTimestamp()}.docx`,
        filters: [{ name: 'DOCX', extensions: ['docx'] }],
        content: base64,
        encoding: 'base64',
      })
      if (res.saved) {
        naiveMessage.success('DOCX 导出成功')
        petStore.sayCategory('export')
      } else if (res.error) {
        naiveMessage.error('DOCX 导出失败，请重试')
      }
      return
    }
    await exportDocx(store.currentResume, store.currentResume.title || 'resume')
    naiveMessage.success('DOCX 导出成功')
    petStore.sayCategory('export')
  } catch (e) {
    console.error('[exportDOCX] 导出 DOCX 失败:', e)
    naiveMessage.error('DOCX 导出失败，请重试')
  }
}

onMounted(async () => {
  // ponytail: 两个 store 并行等待，节省串行时间（E）
  await Promise.all([store.ready, aiConfigStore.ready])
  const id = route.params.id as string
  if (id) {
    if (!(await store.loadResume(id))) {
      router.push('/dashboard')
      return
    }
    // ponytail: 延后清理，不阻塞首帧（I）
    setTimeout(() => store.cleanupDeletedData(), 100)
  } else {
    router.push('/dashboard')
    return
  }
  isReady.value = true
  petStore.setInEditor(true)
  petStore.sayCategory('enterEditor')
  // 下一帧再渲染预览区，避免与挂载帧的长任务叠加（INP 优化）
  requestAnimationFrame(() => { previewReady.value = true })
})

onBeforeUnmount(() => {
  petStore.setInEditor(false)
})
</script>

<style lang="scss" scoped>

.editor-view {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $bg-secondary;
}

// 主体 - 双列布局
.editor-body {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;

  &__editor {
    flex-shrink: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: var(--editor-panel-bg);
    border-right: 1px solid $border-glass;
    overflow: hidden;
    will-change: width;
  }

  &__preview {
    flex: 1;
    min-width: 0;
    background: $bg-secondary;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    @include scrollbar;
  }
}

.editor-panel {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

// 两列共用 Tab 切换栏样式
.panel-tabs {
  flex-shrink: 0;
  display: flex;
  gap: $spacing-xs;
  padding: $spacing-sm $spacing-md;
  border-bottom: 1px solid $border-glass;
  background: var(--editor-panel-bg);
}

.panel-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  white-space: nowrap;
  padding: $spacing-xs $spacing-md;
  border: none;
  border-radius: $radius-md;
  background: transparent;
  color: $text-secondary;
  font-size: $font-size-sm;
  font-family: $font-family;
  line-height: normal;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: $bg-glass-hover;
    color: $text-primary;
  }

  &--active,
  &--active:hover {
    background: $primary-bg-active;
    color: $text-white;
  }
}

.preview-label {
  cursor: default;
}

.preview-editing-target {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: $spacing-sm;
  min-width: 0;
  font-size: $font-size-xs;
  color: $text-secondary;

  &__text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__icon {
    flex-shrink: 0;
    color: #ef4444;
  }
}

.editor-tabs {
  overflow-x: auto;
  @include scrollbar;
}

.editor-footer {
  flex-shrink: 0;
  padding: $spacing-sm $spacing-md;
  border-top: 1px solid $border-glass;
}

.editor-collapse-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $spacing-xs;
  width: 100%;
  padding: $spacing-sm;
  border: 1px solid $border-glass;
  border-radius: $radius-md;
  background: transparent;
  color: $text-secondary;
  font: inherit;
  font-size: $font-size-sm;
  cursor: pointer;

  &:hover {
    background: $bg-glass-hover;
    color: $text-primary;
  }
}

.editor-body__editor--collapsed {
  .editor-tabs {
    flex-direction: column;
    padding: $spacing-xs;

    .panel-tab {
      justify-content: center;
      padding: $spacing-sm;
    }
  }

  .editor-footer {
    padding: $spacing-xs;
  }
}

// 预览区独立滚动，保持 A4 纸张尺寸
.preview-wrapper {
  flex: 1;
  min-height: 0;
  position: relative;
  max-width: 880px;
  width: 100%;
  margin: 0 auto;
  @include glass;
  padding: $spacing-xl;
  overflow: auto;
  @include scrollbar;
}

// 骨架屏 → 编辑器淡入过渡
.editor-fade-enter-active,
.editor-fade-leave-active {
  transition: opacity 0.2s ease;
}
.editor-fade-enter-from,
.editor-fade-leave-to {
  opacity: 0;
}
</style>
