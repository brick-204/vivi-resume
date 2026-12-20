import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// ponytail: vi.hoisted 让 mock 引用的 spy 在 mock factory 提升时已就绪
const { saveResumeList, setCurrentId } = vi.hoisted(() => ({
  saveResumeList: vi.fn(() => Promise.resolve()),
  setCurrentId: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/utils/storageAdapter', () => ({
  saveResumeList,
  setCurrentId,
  migrateFromLocalStorage: vi.fn(() => Promise.resolve()),
  getAllResumes: vi.fn(() => Promise.resolve([])),
  getCurrentId: vi.fn(() => Promise.resolve(null)),
  getResumes: vi.fn(() => Promise.resolve([])),
  getMeta: vi.fn(() => Promise.resolve({})),
  setMeta: vi.fn(() => Promise.resolve()),
  getTrash: vi.fn(() => Promise.resolve([])),
  saveTrash: vi.fn(() => Promise.resolve()),
  getTrashRetentionDays: vi.fn(() => Promise.resolve(7)),
  setTrashRetentionDays: vi.fn(() => Promise.resolve()),
  getTrashBinRetentionDays: vi.fn(() => Promise.resolve(7)),
  setTrashBinRetentionDays: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/plugins/naive-ui', () => ({
  message: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

vi.mock('@/stores/settingsStore', () => ({
  useSettingsStore: () => ({
    isDirectoryMode: { value: false },
    ready: Promise.resolve(),
    notifyStoresReload: vi.fn(),
    isLocked: { value: false },
  }),
}))

import { useResumeStore } from '@/stores/resumeStore'
import { createEmptyResume } from '@/types/resume'

beforeEach(() => {
  setActivePinia(createPinia())
  saveResumeList.mockClear()
  setCurrentId.mockClear()
})

/**
 * P0-3 死锁回归保护：updateCurrentResume 触发 scheduleAutoSave（1s 防抖）后，
 * 保存链不应死锁——isDirty 最终清零、saveResumeList 被调用。
 * 历史缺陷：saveToStorageNow 内 await _savePromise 与 scheduleAutoSave 链回调
 * 形成循环 await，首次编辑后保存链永久挂起。
 */
describe('resumeStore 保存链路（P0-3 死锁回归）', () => {
  it('编辑后防抖触发保存，isDirty 清零且写盘被调用', async () => {
    const store = useResumeStore()
    await store.ready

    // 建一份简历并设为 current
    await store.createResumeWithData({
      id: 'r1',
      title: '测试简历',
      templateId: 'sidebar',
      basicInfo: {
        name: '', title: '', photo: '', email: '', phone: '', location: '',
        website: '', summary: '', gender: '', birthday: '', age: '',
        expectedCity: '', workExperience: '', wechat: '', qq: '', salaryRange: '',
        hiddenFields: {}, customFields: [], fieldOrder: [], fieldDisplayMode: {},
      },
      workExperience: [], education: [], projects: [], skills: [],
      selfEvaluation: '', customTexts: [], customCards: [],
      sectionOrder: [], sectionTitles: {}, hiddenSections: [],
      createdAt: '', updatedAt: '',
    })

    // 触发一次编辑 → scheduleAutoSave 设 1s 防抖
    store.updateCurrentResume({ basicInfo: { ...store.currentResume!.basicInfo, name: '改后' } })
    expect(store.isDirty).toBe(true)

    // 等待防抖（1s）+ 写盘完成
    await new Promise(r => setTimeout(r, 1300))

    expect(store.isDirty).toBe(false)
    expect(saveResumeList).toHaveBeenCalled()
  })
})

describe('resumeStore 回收箱', () => {
  it.each([
    { name: '仅有模块', hasDeletedCard: false },
    { name: '同时有模块与卡片', hasDeletedCard: true },
  ])('$name 时清空回收箱并持久化', async ({ hasDeletedCard }) => {
    const store = useResumeStore()
    await store.ready
    const deletedAt = new Date().toISOString()
    const skills = [{ id: 'active-skill', content: '保留的技能' }]
    const resume = createEmptyResume()
    await store.createResumeWithData({
      ...resume,
      skills,
      deletedItems: hasDeletedCard ? {
        skills: [{ data: { id: 'deleted-skill', content: '已删除技能' }, deletedAt }],
      } : {},
      deletedSections: {
        evaluation: { data: '已删除的评价', deletedAt },
        customTexts: { customText_0: { data: { id: 'text', content: '已删除文本' }, deletedAt } },
        customCards: { customCard_0: { data: { id: 'card', items: [] }, deletedAt } },
      },
    })

    store.clearDeletedData()

    expect(store.currentResume?.deletedItems).toEqual({})
    expect(store.currentResume?.deletedSections).toEqual({})
    expect(store.currentResume?.skills).toEqual(skills)
    await store.saveCurrentResumeNow()
    expect(saveResumeList).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: resume.id, deletedItems: {}, deletedSections: {}, skills }),
    ])
  })
})
