import type { WorkItem, EducationItem, ProjectItem, CustomCardItem } from '@/types/resume'

export type ResumeCard = WorkItem | EducationItem | ProjectItem | CustomCardItem
export type ResumeCardType = 'work' | 'education' | 'project' | 'customCard'

export const isCardEmpty = (item: ResumeCard, type: ResumeCardType): boolean => {
  if (type === 'work') {
    const work = item as WorkItem
    return !work.position && !work.company && !work.startDate && !work.endDate && !work.description
  }
  if (type === 'education') {
    const education = item as EducationItem
    return !education.school && !education.degree && !education.major && !education.startDate && !education.endDate && !education.description
  }
  if (type === 'project') {
    const project = item as ProjectItem
    return !project.name && !project.role && !project.startDate && !project.endDate && !project.description && !project.technologies?.length
  }
  const card = item as CustomCardItem
  return !card.name && !card.role && !card.startDate && !card.endDate && !card.description && !card.keywords?.length
}
