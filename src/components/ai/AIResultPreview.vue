<template>
  <n-modal
    :show="visible"
    preset="card"
    :style="{ maxWidth: '880px', width: '94vw', maxHeight: 'calc(100dvh - 32px)' }"
    :content-style="{ overflowY: 'auto', minHeight: '0' }"
    :mask-closable="false"
    @update:show="v => { if (!v) handleCancel() }"
  >
    <template #header>
      <div class="preview-header">
        <Icon :icon="currentOpInfo.icon" :width="20" />
        <span>AI {{ currentOpInfo.label }}</span>
      </div>
    </template>

    <!-- 操作类型选择 -->
    <div class="preview-setup">
      <div class="operation-selector">
        <div class="operation-selector__options" role="group" aria-label="AI 操作类型">
          <button
            v-for="op in operations"
            :key="op.id"
            class="op-chip"
            :class="{ 'op-chip--active': selectedOperation === op.id }"
            :disabled="isStreaming || (!opAvailable(op.id) && selectedOperation !== op.id)"
            :aria-pressed="selectedOperation === op.id"
            :title="opTip(op.id)"
            @click="selectOperation(op.id)"
          >
            <Icon :icon="op.icon" :width="14" />
            <span>{{ op.label }}</span>
            <span v-if="op.minChars" class="op-chip__badge">≥{{ op.minChars }}字</span>
          </button>
        </div>
        <div v-if="selectedOpMinChars && charCount < selectedOpMinChars" class="operation-selector__warn">
          <Icon icon="mdi:alert-circle-outline" :width="14" />
          当前内容仅 {{ charCount }} 字，{{ currentOpInfo.label }}需要至少 {{ selectedOpMinChars }} 字
        </div>
      </div>

      <!-- 自定义指令输入 -->
      <div class="custom-instruction">
        <div class="section-label">{{ instructionLabel }}</div>
        <n-input
          v-model:value="localCustomInstruction"
          type="textarea"
          :placeholder="instructionPlaceholder"
          :autosize="{ minRows: 2, maxRows: 4 }"
          :input-props="{ 'aria-label': instructionLabel }"
          :disabled="isStreaming"
          @keydown.enter.ctrl="handleStartIfReady"
        />
      </div>

      <!-- 开始 / 重新生成按钮 -->
      <div v-if="showStartButton" class="start-bar">
        <span v-if="!canStart && selectedOperation === 'write'" class="start-bar__hint">
          帮写需要输入要求才能开始
        </span>
        <span v-else-if="!canStart && selectedOperation === 'tailor' && charCount >= selectedOpMinChars" class="start-bar__hint">
          请输入目标职位描述
        </span>
        <n-button
          type="primary"
          size="small"
          :theme-overrides="primaryButtonTheme"
          :disabled="!canStart"
          @click="handleStartGenerate"
        >
          <template #icon>
            <Icon :icon="hasResult ? 'mdi:refresh' : 'mdi:play'" :width="16" />
          </template>
          {{ hasResult ? '重新生成' : '开始生成' }}
        </n-button>
      </div>
    </div>

    <div class="preview-body">
      <!-- 截断警告 -->
      <div v-if="wasTruncated && hasResult && !isStreaming" class="truncation-warning">
        <Icon icon="mdi:alert-outline" :width="16" />
        AI 输出因长度限制被截断，结果可能不完整
      </div>

      <!-- 错误状态 -->
      <div v-if="errorMessage && !isStreaming" class="preview-error-card">
        <Icon icon="mdi:alert-circle-outline" :width="16" />
        <span class="preview-error-card__msg">{{ errorMessage }}</span>
        <n-button size="small" type="primary" ghost @click="handleRetry">
          重试
        </n-button>
      </div>

      <!-- 视图切换 -->
      <div class="preview-toolbar">
        <h3 class="section-label">内容预览</h3>
        <div class="preview-view-tabs" role="group" aria-label="预览方式">
          <button
            v-for="tab in viewTabs"
            :key="tab.id"
            class="preview-view-tab"
            :class="{ 'preview-view-tab--active': displayedView === tab.id }"
            :aria-pressed="displayedView === tab.id"
            :disabled="tab.id === 'diff' && (!hasResult || isStreaming)"
            @click="activeView = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Diff 视图 -->
      <div v-if="displayedView === 'diff'" class="preview-diff">
        <div class="preview-diff__legend">
          <span><i class="diff-added" /> 新增内容</span>
          <span><i class="diff-removed" /> 删除内容</span>
        </div>
        <div class="preview-diff__content">
          <template v-for="(seg, i) in diffSegments" :key="i">
            <span v-if="seg.type === 'equal'" class="diff-equal">{{ seg.value }}</span>
            <span v-else-if="seg.type === 'added'" class="diff-added">{{ seg.value }}</span>
            <span v-else-if="seg.type === 'removed'" class="diff-removed">{{ seg.value }}</span>
          </template>
        </div>
      </div>

      <!-- 原文 | 结果双栏视图 -->
      <div v-else class="preview-panes" :class="{ 'preview-panes--single': displayedView === 'result' }">
        <div v-if="displayedView === 'split'" class="preview-pane">
          <div class="preview-pane__header">
            <Icon icon="mdi:file-document-outline" :width="16" />
            原文
          </div>
          <div class="preview-pane__content">
            <template v-if="originalText.trim()">{{ originalText }}</template>
            <span v-else class="preview-pane__placeholder">暂无原文</span>
          </div>
        </div>
        <div class="preview-pane preview-pane--result">
          <div class="preview-pane__header">
            <Icon icon="mdi:creation" :width="16" />
            AI 生成结果
            <NSpin v-if="isStreaming" :size="14" />
            <span v-if="isStreaming" class="preview-pane__status">
              {{ isConnected ? `${elapsedSeconds}s` : '连接中...' }}
            </span>
          </div>
          <div class="preview-pane__content">
            <template v-if="hasResult">
              <!-- 流式期间显示纯文本（打字机效果），结束后渲染 HTML -->
              <template v-if="isStreaming">{{ resultText }}</template>
              <div v-else-if="displayedView === 'result'" class="preview-pane__rich" v-html="renderedResult" />
              <template v-else>{{ resultText }}</template>
            </template>
            <div v-else class="preview-pane__empty" role="status">
              <Icon icon="mdi:creation" :width="28" />
              <span>{{ isStreaming && !isConnected ? '正在连接 AI 服务...' : isStreaming ? '正在生成...' : errorMessage ? '生成失败，请重试' : '等待生成' }}</span>
              <span v-if="!isStreaming && !errorMessage" class="preview-pane__placeholder">点击「开始生成」后，结果将在此显示</span>
            </div>
            <span v-if="isStreaming && hasResult" class="preview-pane__cursor" aria-hidden="true">▌</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 多轮追问输入区 -->
    <div v-if="showRefineInput && !isStreaming" class="refine-bar">
      <n-input
        v-model:value="refineInstruction"
        type="textarea"
        placeholder="输入修改要求继续优化，如：更简洁一些、突出量化成果..."
        :autosize="{ minRows: 1, maxRows: 2 }"
        @keydown.enter.ctrl="refineGenerate"
      />
      <n-button
        type="primary"
        :theme-overrides="primaryButtonTheme"
        :disabled="!refineInstruction.trim()"
        @click="refineGenerate"
      >
        <template #icon>
          <Icon icon="mdi:refresh" :width="16" />
        </template>
        继续优化
      </n-button>
    </div>

    <template #footer>
      <div class="preview-footer">
        <n-button :autofocus="isStreaming" @click="handleCancel">
          {{ isStreaming ? '取消生成' : hasResult ? '不应用' : '取消' }}
        </n-button>
        <n-button
          type="primary"
          :theme-overrides="primaryButtonTheme"
          :disabled="isStreaming || !hasResult"
          @click="handleApply"
        >
          <template #icon>
            <Icon icon="mdi:check" :width="16" />
          </template>
          应用结果
        </n-button>
      </div>
    </template>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { NModal, NButton, NSpin, NInput } from 'naive-ui'
import type { AIOperation, AIServiceConfig } from '@/types/aiConfig'
import { AI_OPERATIONS } from '@/types/aiConfig'
import { markdownToHtml } from '@/utils/markdownConverter'
import { sanitizeHtml } from '@/utils/sanitizeHtml'
import { performAIOperation, streamChat, AIServiceError, AI_ERROR_MESSAGES } from '@/services/aiService'
import type { ChatMessage } from '@/services/aiService'
import { buildMessages } from '@/services/aiPrompts'
import { useAIConfigStore } from '@/stores/aiConfigStore'
import { message as naiveMessage } from '@/plugins/naive-ui'
import { computeDiff } from '@/utils/textDiff'
import type { DiffSegment } from '@/utils/textDiff'

const aiConfigStore = useAIConfigStore()

// 视图切换
type ViewMode = 'diff' | 'split' | 'result'
const activeView = ref<ViewMode>('split')
const viewTabs = [
  { id: 'split' as ViewMode, label: '原文对比' },
  { id: 'diff' as ViewMode, label: '差异对比' },
  { id: 'result' as ViewMode, label: '仅看结果' },
]

const primaryButtonTheme = {
  textColorPrimary: '#ffffff',
  textColorHoverPrimary: '#ffffff',
  textColorPressedPrimary: '#ffffff',
  textColorFocusPrimary: '#ffffff',
  textColorDisabledPrimary: 'var(--text-secondary)',
  colorDisabledPrimary: 'var(--bg-glass-active)',
  borderDisabledPrimary: '1px solid var(--border-bold)',
  opacityDisabled: '1',
}

/** 计算原文与结果的字符级差异 */
const diffSegments = computed<DiffSegment[]>(() => {
  if (!hasResult.value || isStreaming.value) return []
  return computeDiff(props.originalText, resultText.value)
})

const props = defineProps<{
  visible: boolean
  config: AIServiceConfig | null
  operation: AIOperation | null
  originalText: string
  prefilledInstruction?: string
  /** 场景：resume 简历（默认）/ journal 求职手账（去简历化 prompt，操作选择器隐藏 tailor） */
  scene?: 'resume' | 'journal'
}>()

const emit = defineEmits<{
  close: []
  apply: [html: string]
}>()

// 手账场景过滤掉 tailor（手账无 JD 依赖）
const operations = computed(() =>
  props.scene === 'journal' ? AI_OPERATIONS.filter(op => op.id !== 'tailor') : AI_OPERATIONS,
)
const resultText = ref('')
const isStreaming = ref(false)
const isConnected = ref(false)  // 首个 chunk 是否已到达
const elapsedSeconds = ref(0)   // 生成耗时（秒）
const selectedOperation = ref<AIOperation>('write')
const localCustomInstruction = ref('')
const conversationHistory = ref<ChatMessage[]>([])
const showRefineInput = ref(false)
const refineInstruction = ref('')
const wasTruncated = ref(false)
const errorMessage = ref('')
let abortController: AbortController | null = null
let elapsedTimer: ReturnType<typeof setInterval> | null = null

/** 原文纯文本字符数（去除 Markdown 格式标记） */
const charCount = computed(() => {
  const plain = props.originalText
    .replace(/\*\*(.+?)\*\*/g, '$1')   // 去粗体
    .replace(/\*(.+?)\*/g, '$1')       // 去斜体
    .replace(/__(.+?)__/g, '$1')       // 去下划线
    .replace(/==(.+?)==/g, '$1')       // 去高亮
    .replace(/~~(.+?)~~/g, '$1')       // 去删除线
    .replace(/\[(.+?)\]\(.+?\)/g, '$1') // 去链接，保留文字
    .replace(/^[#\-*>\s]+/gm, '')     // 去列表标记等
  return plain.replace(/\s/g, '').length
})

/** 当前选中操作的配置 */
const currentOpInfo = computed(() => {
  const op = AI_OPERATIONS.find(o => o.id === selectedOperation.value)
  return op || { id: 'write' as AIOperation, label: '帮写', icon: 'mdi:pencil-plus' }
})

/** 当前选中操作的最少字数要求 */
const selectedOpMinChars = computed(() => {
  const op = AI_OPERATIONS.find(o => o.id === selectedOperation.value)
  return op?.minChars ?? 0
})

/** 是否已有生成结果 */
const hasResult = computed(() => resultText.value.length > 0)
const displayedView = computed(() =>
  activeView.value === 'diff' && (!hasResult.value || isStreaming.value) ? 'split' : activeView.value,
)

/** 是否显示「开始」按钮（生成未开始 或 生成已完成） */
const showStartButton = computed(() => !isStreaming.value)

/** 是否可以开始生成 */
const canStart = computed(() => {
  // 帮写必须输入要求
  if (selectedOperation.value === 'write') {
    return localCustomInstruction.value.trim().length > 0
  }
  // 定制模式需要原文 + JD
  if (selectedOperation.value === 'tailor') {
    if (selectedOpMinChars.value && charCount.value < selectedOpMinChars.value) return false
    return localCustomInstruction.value.trim().length > 0
  }
  // 其他操作需满足字数要求
  if (selectedOpMinChars.value && charCount.value < selectedOpMinChars.value) {
    return false
  }
  return true
})

/** 指令输入框 placeholder */
const instructionLabel = computed(() => {
  if (selectedOperation.value === 'write') return '撰写要求'
  if (selectedOperation.value === 'tailor') return '目标职位描述'
  return '额外要求（可选）'
})

const instructionPlaceholder = computed(() => {
  if (selectedOperation.value === 'write') {
    return '请输入撰写要求，如：写一段前端开发的工作经历...'
  }
  if (selectedOperation.value === 'tailor') {
    return '粘贴目标职位的职位描述 (JD)... Ctrl+Enter 快速开始'
  }
  return '输入额外要求（可选），如：使用更正式的语气、突出技术细节... Ctrl+Enter 快速开始'
})

/** 将结果 Markdown 渲染为安全的 HTML（仅非流式时使用） */
const renderedResult = computed(() => {
  if (!resultText.value || isStreaming.value) return ''
  const html = markdownToHtml(resultText.value)
  return sanitizeHtml(html)
})

/** 某个操作是否可用（字数是否满足） */
function opAvailable(opId: AIOperation): boolean {
  const op = AI_OPERATIONS.find(o => o.id === opId)
  if (!op?.minChars) return true
  return charCount.value >= op.minChars
}

/** 操作的提示文字 */
function opTip(opId: AIOperation): string {
  const op = AI_OPERATIONS.find(o => o.id === opId)
  if (!op?.minChars) return op?.label || ''
  if (charCount.value >= op.minChars) return op.label
  return `${op.label}（需至少 ${op.minChars} 字，当前 ${charCount.value} 字）`
}

/** 选择操作类型 */
function selectOperation(opId: AIOperation) {
  if (isStreaming.value) return
  selectedOperation.value = opId
}

/** 弹窗打开时初始化状态 */
watch(() => props.visible, (val) => {
  if (val) {
    // 取消上一个未完成的请求
    if (abortController) {
      abortController.abort()
      abortController = null
    }
    // 重置状态
    resultText.value = ''
    isStreaming.value = false
    isConnected.value = false
    elapsedSeconds.value = 0
    activeView.value = 'split'
    localCustomInstruction.value = props.prefilledInstruction || ''
    conversationHistory.value = []
    showRefineInput.value = false
    refineInstruction.value = ''
    wasTruncated.value = false
    errorMessage.value = ''
    if (elapsedTimer) {
      clearInterval(elapsedTimer)
      elapsedTimer = null
    }

    // 根据传入的 operation 决定默认选中
    if (props.operation) {
      // 如果原操作不是 write，检查字数是否满足
      const op = AI_OPERATIONS.find(o => o.id === props.operation)
      if (op && (!op.minChars || charCount.value >= op.minChars)) {
        selectedOperation.value = props.operation
      } else {
        // 不满足字数要求，回退到 write
        selectedOperation.value = 'write'
      }
    } else {
      selectedOperation.value = 'write'
    }
    // 不自动开始，等用户点击
  }
})

/** 启动 AI 生成 */
const startGenerate = async () => {
  if (!props.config) return
  if (isStreaming.value) return
  if (!canStart.value) return

  // 取消上一个未完成的请求
  if (abortController) {
    abortController.abort()
    abortController = null
  }

  resultText.value = ''
  isStreaming.value = true
  isConnected.value = false
  elapsedSeconds.value = 0
  errorMessage.value = ''
  abortController = new AbortController()

  // 启动计时器
  elapsedTimer = setInterval(() => {
    elapsedSeconds.value++
  }, 1000)

  try {
    const t0 = performance.now()
    const result = await performAIOperation(
      props.config,
      selectedOperation.value,
      props.originalText,
      (chunk) => {
        resultText.value += chunk
      },
      {
        signal: abortController.signal,
        customInstruction: localCustomInstruction.value,
        scene: props.scene,
        onConnected: () => {
          isConnected.value = true
        },
        onUsage: (usage) => {
          aiConfigStore.recordUsage(props.config!.id, {
            ...usage,
            durationMs: performance.now() - t0,
            feature: 'resume',
            modelId: props.config!.modelId,
          })
        },
      },
    )
    wasTruncated.value = result.wasTruncated

    // 生成完成后，构建对话历史，开启追问输入
    if (resultText.value) {
      const initialMessages = buildMessages(selectedOperation.value, props.originalText, localCustomInstruction.value, props.scene)
      conversationHistory.value = [
        ...initialMessages,
        { role: 'assistant', content: resultText.value },
      ]
      showRefineInput.value = true
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      // 用户取消，静默
    } else if (err instanceof AIServiceError) {
      naiveMessage.error(AI_ERROR_MESSAGES[err.code] || err.message)
      errorMessage.value = AI_ERROR_MESSAGES[err.code] || err.message
    } else {
      naiveMessage.error('AI 处理失败，请重试')
      errorMessage.value = 'AI 处理失败，请重试'
    }
  } finally {
    isStreaming.value = false
    isConnected.value = false
    abortController = null
    if (elapsedTimer) {
      clearInterval(elapsedTimer)
      elapsedTimer = null
    }
  }
}

const handleCancel = () => {
  if (isStreaming.value && abortController) {
    abortController.abort()
  }
  emit('close')
}

/** 点击开始 / 重新生成 */
const handleStartGenerate = () => {
  conversationHistory.value = []
  showRefineInput.value = false
  startGenerate()
}

/** Ctrl+Enter 快速开始 */
const handleStartIfReady = () => {
  if (canStart.value) {
    startGenerate()
  }
}

const handleApply = () => {
  if (!hasResult.value) return
  // 只做 markdown→html 转换，sanitize 交由 RichTextEditor.applyAIResult 统一处理
  const html = markdownToHtml(resultText.value)
  emit('apply', html)
  emit('close')
}

/** 多轮追问生成 */
const refineGenerate = async () => {
  if (!props.config || isStreaming.value || !refineInstruction.value.trim()) return

  const messages: ChatMessage[] = [...conversationHistory.value, { role: 'user', content: refineInstruction.value.trim() }]

  // 保留上一轮结果直到新内容到达，避免预览区闪空
  isStreaming.value = true
  isConnected.value = false
  elapsedSeconds.value = 0
  errorMessage.value = ''
  abortController = new AbortController()
  let newContentStarted = false

  elapsedTimer = setInterval(() => {
    elapsedSeconds.value++
  }, 1000)

  try {
    const t0 = performance.now()
    const result = await streamChat(
      props.config,
      messages,
      (chunk) => {
        if (!newContentStarted) {
          newContentStarted = true
          resultText.value = '' // 新内容到达后再清空上一轮结果
        }
        resultText.value += chunk
        if (!isConnected.value) {
          isConnected.value = true
     }
      },
      {
        signal: abortController.signal,
        onUsage: (usage) => {
          aiConfigStore.recordUsage(props.config!.id, {
            ...usage,
            durationMs: performance.now() - t0,
            feature: 'resume',
            modelId: props.config!.modelId,
          })
        },
        maxTokens: 4096,
      },
    )
    wasTruncated.value = result.wasTruncated

    // 更新对话历史
    if (resultText.value) {
      conversationHistory.value = [
        ...messages,
        { role: 'assistant', content: resultText.value },
      ]
    }
    refineInstruction.value = ''
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      // 用户取消，静默
    } else if (err instanceof AIServiceError) {
      naiveMessage.error(AI_ERROR_MESSAGES[err.code] || err.message)
      errorMessage.value = AI_ERROR_MESSAGES[err.code] || err.message
    } else {
      naiveMessage.error('AI 处理失败，请重试')
      errorMessage.value = 'AI 处理失败，请重试'
    }
  } finally {
    isStreaming.value = false
    isConnected.value = false
    abortController = null
    if (elapsedTimer) {
      clearInterval(elapsedTimer)
      elapsedTimer = null
    }
  }
}

/** 错误卡片重试：追问失败时重试追问，否则重新生成 */
const handleRetry = () => {
  errorMessage.value = ''
  if (showRefineInput.value && refineInstruction.value.trim()) {
    refineGenerate()
  } else {
    handleStartGenerate()
  }
}
</script>

<style lang="scss" scoped>
.preview-header {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  font-weight: 600;
  color: $text-primary;

  svg {
    color: color-mix(in srgb, $primary-light 75%, $text-primary);
  }
}

.preview-setup {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
  padding: $spacing-md;
  border: 1px solid $border-bold;
  border-radius: $radius-md;
  background: $bg-tertiary;
}

.section-label {
  margin: 0;
  color: $text-primary;
  font-size: $font-size-sm;
  font-weight: 600;
}

.op-chip:focus-visible,
.preview-view-tab:focus-visible {
  outline: 2px solid $primary-light;
  outline-offset: 2px;
}

// ========== 操作类型选择器 ==========
.operation-selector {
  &__options {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__warn {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: $spacing-xs;
    font-size: $font-size-xs;
    color: $warning-color;
  }
}

.op-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border: 1px solid $border-bold;
  border-radius: $radius-sm;
  background: $bg-primary;
  color: $text-primary;
  font-size: $font-size-xs;
  font-family: $font-family;
  cursor: pointer;
  transition: all $transition-fast;
  white-space: nowrap;

  &:hover:not(:disabled) {
    border-color: rgba($primary-color, 0.3);
    color: $text-primary;
    background: rgba($primary-color, 0.06);
  }

  &--active {
    border-color: color-mix(in srgb, $primary-light 80%, $text-primary);
    color: $text-primary;
    background: rgba($primary-color, 0.18);
    font-weight: 600;

    &:hover {
      background: rgba($primary-color, 0.18);
    }
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  &__badge {
    font-size: 10px;
    color: $text-secondary;
    font-weight: 400;
  }
}

// ========== 自定义指令 ==========
.custom-instruction {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

// ========== 开始按钮栏 ==========
.start-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-md;

  :deep(.n-button) {
    margin-left: auto;
    flex-shrink: 0;
  }

  &__hint {
    font-size: $font-size-xs;
    color: $text-secondary;
  }
}

// ========== 预览区域 ==========
.preview-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-sm;
}

.preview-view-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 3px;
  border: 1px solid $border-bold;
  border-radius: $radius-sm;
  background: $bg-dark;
}

.preview-view-tab {
  padding: 6px 12px;
  font-size: $font-size-xs;
  font-family: $font-family;
  color: $text-secondary;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all $transition-fast;

  &:hover:not(:disabled) {
    color: $text-primary;
    background: $bg-glass-hover;
  }

  &--active {
    color: #fff;
    background: $primary-color;
    font-weight: 600;

    &:hover:not(:disabled) {
      color: #fff;
      background: $primary-light;
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

// ========== Diff 视图 ==========
.preview-diff {
  display: flex;
  flex-direction: column;
  height: clamp(200px, 34vh, 340px);
  border: 1px solid $border-bold;
  border-radius: $radius-md;
  background: $bg-primary;
  overflow: hidden;

  &__legend {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-md;
    padding: $spacing-sm $spacing-md;
    border-bottom: 1px solid $border-glass;
    font-size: $font-size-xs;
    color: $text-secondary;

    span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    i {
      width: 12px;
      height: 12px;
    }
  }

  &__content {
    flex: 1;
    min-height: 0;
    padding: $spacing-md;
    font-size: $font-size-sm;
    line-height: 1.7;
    overflow-y: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    @include scrollbar;
  }
}

.diff-equal {
  color: $text-primary;
}

.diff-added {
  background: var(--diff-added-char-bg);
  color: $text-primary;
  border-radius: 2px;
}

.diff-removed {
  background: var(--diff-removed-char-bg);
  color: $text-primary;
  text-decoration: line-through;
  border-radius: 2px;
}

.preview-body {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  margin-top: $spacing-lg;
}

.preview-panes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $spacing-sm;

  &--single {
    grid-template-columns: minmax(0, 1fr);
  }
}

.preview-pane {
  min-width: 0;
  height: clamp(200px, 34vh, 340px);
  display: flex;
  flex-direction: column;
  background: $bg-dark;
  border: 1px solid $border-bold;
  border-radius: $radius-md;
  overflow: hidden;

  &--result {
    background: $bg-primary;
    border-color: rgba($primary-color, 0.55);

    .preview-pane__header {
      color: $text-primary;
      background: rgba($primary-color, 0.12);
      border-bottom-color: rgba($primary-color, 0.25);

      svg {
        color: color-mix(in srgb, $primary-light 75%, $text-primary);
      }
    }
  }

  &__header {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
    padding: $spacing-sm $spacing-md;
    font-size: $font-size-sm;
    font-weight: 600;
    color: $text-secondary;
    border-bottom: 1px solid $border-glass;
    background: $bg-tertiary;
    min-height: 40px;
    flex-shrink: 0;
  }

  &__content {
    flex: 1;
    min-height: 0;
    padding: $spacing-md;
    font-size: $font-size-sm;
    line-height: 1.7;
    color: $text-primary;
    overflow-y: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    @include scrollbar;
  }

  &__status {
    font-size: 11px;
    color: $text-light;
    font-weight: 400;
    margin-left: auto;
  }

  &__rich {
    :deep(p) {
      margin: 0 0 0.5em;
      &:last-child { margin-bottom: 0; }
    }
    :deep(strong) { font-weight: 700; }
    :deep(em) { font-style: italic; }
    :deep(u) { text-decoration: underline; }
    :deep(s) { text-decoration: line-through; }
    :deep(mark) { border-radius: 2px; padding: 0 2px; }
    :deep(a) { color: $primary-light; text-decoration: underline; }
    :deep(ul) { list-style-type: disc; margin: 0.5em 0; padding-left: 1.5em; }
    :deep(ol) { list-style-type: decimal; margin: 0.5em 0; padding-left: 1.5em; }
  }

  &__placeholder {
    color: $text-secondary;
    font-size: $font-size-xs;
  }

  &__empty {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: $spacing-sm;
    text-align: center;
    color: $text-secondary;
    white-space: normal;

    svg {
      color: color-mix(in srgb, $primary-light 65%, $text-secondary);
    }
  }

  &__cursor {
    color: $primary-light;
    animation: blink 1s step-end infinite;
  }
}

.preview-footer {
  display: flex;
  justify-content: center;
  gap: $spacing-sm;
  padding-top: $spacing-md;
  border-top: 1px solid $border-bold;
}

// ========== 多轮追问栏 ==========
.refine-bar {
  display: flex;
  gap: $spacing-sm;
  margin-top: $spacing-md;
  align-items: flex-end;

  :deep(.n-button) {
    flex-shrink: 0;
  }
}

@keyframes blink {
  50% { opacity: 0; }
}

// ========== 截断警告 ==========
.truncation-warning {
  @include truncation-warning;
}

// ========== 错误卡片 ==========
.preview-error-card {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  padding: $spacing-xs $spacing-md;
  background: rgba($error-color, 0.08);
  border: 1px solid rgba($error-color, 0.25);
  border-radius: $radius-sm;
  font-size: $font-size-xs;
  color: $error-color;

  &__msg {
    flex: 1;
  }
}

@media (max-width: 600px) {
  .preview-setup {
    padding: $spacing-sm;
  }

  .preview-panes {
    grid-template-columns: minmax(0, 1fr);
  }

  .preview-panes:not(.preview-panes--single) .preview-pane {
    height: 180px;
  }

  .preview-view-tab {
    padding-inline: 8px;
  }
}
</style>
