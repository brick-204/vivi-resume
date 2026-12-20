import { useResumeStore } from '@/stores/resumeStore'
import { getSectionTitle } from '@/types/resume'

export function useSectionTitle() {
  const store = useResumeStore()

  const saveTitle = (title: string, sectionId: string) => {
    const resume = store.currentResume
    if (!resume) return
    const text = title.trim()
    const titles = { ...resume.sectionTitles }
    if (!text) {
      if (!(sectionId in titles)) return
      delete titles[sectionId]
    } else {
      if (text === getSectionTitle(resume, sectionId)) return
      titles[sectionId] = text
    }
    store.updateCurrentResume({ sectionTitles: titles })
  }

  return { saveTitle, getSectionTitle }
}
