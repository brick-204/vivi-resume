<template>
  <div class="editor-skeleton">
    <!-- Header 骨架 -->
    <header class="editor-skeleton__header">
      <div class="sk-header__left">
        <div class="skeleton-circle" style="width: 28px; height: 28px;" />
        <div class="skeleton-bar" style="width: 100px; height: 20px;" />
        <div class="sk-header__nav-pills">
          <div class="skeleton-pill" style="width: 56px; height: 26px;" />
          <div class="skeleton-pill" style="width: 56px; height: 26px;" />
        </div>
      </div>
      <div class="sk-header__center">
        <div class="skeleton-bar" style="width: 180px; height: 28px; border-radius: 8px;" />
        <div class="skeleton-pill" style="width: 48px; height: 18px;" />
        <span class="loading-text">加载中...</span>
      </div>
      <div class="sk-header__right">
        <div class="skeleton-pill sk-btn" style="width: 72px; height: 28px;" />
        <div class="skeleton-pill sk-btn" style="width: 64px; height: 28px;" />
        <div class="skeleton-pill sk-btn" style="width: 64px; height: 28px;" />
        <div class="skeleton-pill sk-btn" style="width: 64px; height: 28px;" />
        <div class="skeleton-pill sk-btn--accent" style="width: 56px; height: 28px;" />
        <div class="skeleton-circle sk-theme-btn" style="width: 36px; height: 36px;" />
      </div>
    </header>

    <!-- 双列骨架 -->
    <main class="editor-skeleton__body">
      <aside
        class="editor-skeleton__editor"
        :class="{ 'editor-skeleton__editor--collapsed': layoutStore.editorCollapsed }"
        :style="{ width: layoutStore.editorWidth + 'px' }"
      >
        <div class="sk-editor-tabs">
          <div v-for="i in 4" :key="i" class="skeleton-pill" :style="{ width: layoutStore.editorCollapsed ? '28px' : '100px', height: '28px' }" />
        </div>
        <div class="sk-editor-directory">
          <div
            v-for="(item, i) in navItems"
            :key="i"
            class="sk-nav-item"
            :class="{ 'sk-nav-item--active': i === 0 }"
            :style="{ animationDelay: `${i * 0.06}s` }"
          >
            <div class="skeleton-circle" style="width: 16px; height: 16px;" />
            <div v-if="!layoutStore.editorCollapsed" class="skeleton-bar" :style="{ width: item.barWidth }" />
          </div>
        </div>
      </aside>

      <!-- 预览列 -->
      <section class="editor-skeleton__preview">
        <div class="sk-page">
          <!-- 页面头部 -->
          <div class="sk-page__header">
            <div class="skeleton-circle" style="width: 48px; height: 48px;" />
            <div class="sk-page__header-text">
              <div class="skeleton-bar" style="width: 120px; height: 16px;" />
              <div class="skeleton-bar" style="width: 80px; height: 10px; margin-top: 6px;" />
              <div class="sk-page__contact-row">
                <div class="skeleton-bar" style="width: 60px; height: 8px;" />
                <div class="skeleton-bar" style="width: 70px; height: 8px;" />
                <div class="skeleton-bar" style="width: 50px; height: 8px;" />
              </div>
            </div>
          </div>
          <!-- 分隔线 -->
          <div class="sk-page__divider" />
          <!-- Section 块 -->
          <div v-for="i in 3" :key="i" class="sk-page__section">
            <div class="skeleton-bar" style="width: 30%; height: 12px;" />
            <div class="sk-page__section-content">
              <div class="skeleton-bar" style="width: 90%; height: 8px;" />
              <div class="skeleton-bar" style="width: 75%; height: 8px; margin-top: 4px;" />
              <div class="skeleton-bar" style="width: 60%; height: 8px; margin-top: 4px;" />
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useEditorLayoutStore } from '@/stores/editorLayoutStore'

const layoutStore = useEditorLayoutStore()

// 模块目录行
const navItems = [
  { barWidth: '84px' },
  { barWidth: '96px' },
  { barWidth: '80px' },
  { barWidth: '96px' },
  { barWidth: '76px' },
  { barWidth: '88px' },
  { barWidth: '84px' },
]
</script>

<style lang="scss" scoped>
// ponytail: 改用 opacity 动画（composite-only），避免 background-position 的 paint 开销（K）
@keyframes skeleton-shimmer {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 0.8; }
}

.editor-skeleton {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $bg-secondary;

  // ========== Header ==========
  &__header {
    height: $header-height;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 $spacing-lg;
    background: var(--header-bg);
    border-bottom: 1px solid $border-glass;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    display: flex;
    overflow: hidden;
  }

  // ========== 编辑列 ==========
  &__editor {
    flex-shrink: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: var(--editor-panel-bg);
    border-right: 1px solid $border-glass;
    overflow: hidden;
  }

  // ========== 预览列 ==========
  &__preview {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: $spacing-xl;
    overflow: hidden;
  }
}

// ========== Header 子元素 ==========
.sk-header__left {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.sk-header__nav-pills {
  display: flex;
  gap: 4px;
  margin-left: $spacing-sm;
}

.sk-header__center {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.sk-header__right {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

// ========== 模块目录 ==========
.sk-editor-tabs {
  display: flex;
  gap: $spacing-xs;
  padding: $spacing-sm $spacing-md;
  border-bottom: 1px solid $border-glass;
}

.sk-editor-directory {
  padding: $spacing-md;
}

.editor-skeleton__editor--collapsed {
  .sk-editor-tabs {
    flex-direction: column;
    align-items: center;
    padding: $spacing-xs;
  }

  .sk-editor-directory {
    padding: $spacing-xs;
  }

  .sk-nav-item {
    justify-content: center;
    padding: $spacing-sm;
  }
}

.sk-nav-item {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  padding: $spacing-xs $spacing-sm;
  border-radius: $radius-md;
  border-left: 2px solid transparent;

  &--active {
    background: rgba($primary-color, 0.08);
    border-left-color: $primary-color;

    .skeleton-circle,
    .skeleton-bar {
      opacity: 1;
    }
  }
}

// ========== 预览页面 ==========
.sk-page {
  width: 100%;
  max-width: 820px;
  min-height: 800px;
  background: #ffffff;
  border-radius: $radius-lg;
  box-shadow: $shadow-md;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: $spacing-md;

  &__header {
    display: flex;
    align-items: center;
    gap: $spacing-md;
  }

  &__header-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__contact-row {
    display: flex;
    gap: $spacing-sm;
    margin-top: 4px;
  }

  &__divider {
    height: 1px;
    background: var(--bg-glass);
    margin: $spacing-xs 0;
  }

  &__section {
    display: flex;
    flex-direction: column;
    gap: $spacing-xs;
  }

  &__section-content {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-left: $spacing-sm;
  }
}

// ========== 基础骨架元素 ==========
// ponytail: 静态渐变背景 + opacity 动画，省去 background-position repaint（K）
.skeleton-bar {
  background: linear-gradient(
    90deg,
    var(--bg-glass) 25%,
    var(--bg-glass-hover) 50%,
    var(--bg-glass) 75%
  );
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
  border-radius: $radius-sm;
}

.skeleton-circle {
  border-radius: 50%;
  flex-shrink: 0;
  background: linear-gradient(
    90deg,
    var(--bg-glass) 25%,
    var(--bg-glass-hover) 50%,
    var(--bg-glass) 75%
  );
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

.skeleton-pill {
  border-radius: 100px;
  background: linear-gradient(
    90deg,
    var(--bg-glass) 25%,
    var(--bg-glass-hover) 50%,
    var(--bg-glass) 75%
  );
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

// Header 按钮样式
.sk-btn {
  border: 1px solid $border-glass;
  opacity: 0.5;
}

.sk-btn--accent {
  opacity: 0.6;
  background: linear-gradient(
    90deg,
    rgba($primary-color, 0.15) 25%,
    rgba($primary-color, 0.25) 50%,
    rgba($primary-color, 0.15) 75%
  ) !important;
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

.sk-theme-btn {
  border: 1px solid $border-glass;
  opacity: 0.5;
}

// ========== 响应式 ==========
@include tablet {
  .sk-header__nav-pills {
    display: none;
  }

  .sk-btn,
  .sk-btn--accent {
    width: 28px !important;
  }
}
</style>
