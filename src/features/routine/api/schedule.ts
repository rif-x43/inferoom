import type { Enums } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

/**
 * Everything the routine needs in one round trip: time zone, week start, period, courses,
 * sections and slots. The calendar reuses it for its pickers and colours.
 */
export async function fetchSchedule(classroomId: string) {
  const { data, error } = await supabase
    .from('classrooms')
    .select(
      `timezone, week_start, routine_period,
      courses (id, code, title, teacher, color),
      sections (id, name, parent_id),
      routine_slots (id, course_id, title, label, section_id, weekday, start_time, end_time, room, teacher, effective_from, effective_to, repeat_weeks, week_offset)`,
    )
    .eq('id', classroomId)
    .single()
  if (error) throw error
  return data
}

export type Schedule = Awaited<ReturnType<typeof fetchSchedule>>
export type ScheduleCourse = Schedule['courses'][number]
export type ScheduleSection = Schedule['sections'][number]
export type ScheduleSlot = Schedule['routine_slots'][number]

export async function fetchMySection(classroomId: string, userId: string) {
  const { data, error } = await supabase
    .from('classroom_members')
    .select('section_id')
    .eq('classroom_id', classroomId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data?.section_id ?? null
}

export async function setMySection(classroomId: string, sectionId: string) {
  const { error } = await supabase.rpc('set_my_section', {
    p_classroom_id: classroomId,
    p_section_id: sectionId,
  })
  if (error) throw error
}

// Courses ---------------------------------------------------------------------

export type CourseInput = {
  code: string
  title: string
  teacher: string | null
  color: Enums<'course_color'>
}

export async function createCourse(classroomId: string, input: CourseInput) {
  const { error } = await supabase.from('courses').insert({ classroom_id: classroomId, ...input })
  if (error) throw error
}

export async function updateCourse(id: string, input: CourseInput) {
  const { data, error } = await supabase.from('courses').update(input).eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can edit courses.')
}

export async function deleteCourse(id: string) {
  const { data, error } = await supabase.from('courses').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can delete courses.')
}

// Sections --------------------------------------------------------------------

export type SectionInput = { name: string; parent_id: string | null }

export async function createSection(classroomId: string, input: SectionInput) {
  const { error } = await supabase.from('sections').insert({ classroom_id: classroomId, ...input })
  if (error) throw error
}

export async function updateSection(id: string, input: SectionInput) {
  const { data, error } = await supabase.from('sections').update(input).eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can edit sections.')
}

export async function deleteSection(id: string) {
  const { data, error } = await supabase.from('sections').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can delete sections.')
}

// Slots -----------------------------------------------------------------------

export type SlotInput = {
  /** null for a class that isn't one of the courses; it has a title of its own. */
  course_id: string | null
  title: string | null
  label: string | null
  section_id: string | null
  weekday: number
  start_time: string
  end_time: string
  room: string | null
  teacher: string | null
  effective_from: string
  effective_to: string
  /** 1 = every week, 2 = every other week. */
  repeat_weeks: number
  /** Week of the cycle it runs in, counted from the week holding effective_from (0 = that week). */
  week_offset: number
}

export async function createSlot(classroomId: string, input: SlotInput) {
  const { error } = await supabase
    .from('routine_slots')
    .insert({ classroom_id: classroomId, ...input })
  if (error) throw error
}

export async function updateSlot(id: string, input: SlotInput) {
  const { data, error } = await supabase
    .from('routine_slots')
    .update(input)
    .eq('id', id)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can edit the routine.')
}

export async function deleteSlot(id: string) {
  const { data, error } = await supabase.from('routine_slots').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can edit the routine.')
}

export type DateRange = { from: string; to: string }

/**
 * Moves the semester: every slot that started on the old first day gets the new one,
 * and likewise for the last day. Slots added mid-semester keep their own start, and single
 * classes (first day = last day) keep their date.
 * Two requests, ordered so each row stays valid (end >= start) in between.
 */
export async function updateSemester(classroomId: string, current: DateRange, next: DateRange) {
  const moveFrom = () =>
    supabase
      .from('routine_slots')
      .update({ effective_from: next.from })
      .eq('classroom_id', classroomId)
      .eq('effective_from', current.from)
      .gt('effective_to', current.from)
  const moveTo = () =>
    supabase
      .from('routine_slots')
      .update({ effective_to: next.to })
      .eq('classroom_id', classroomId)
      .eq('effective_to', current.to)
      .lt('effective_from', current.to)

  const steps = next.to > current.to ? [moveTo, moveFrom] : [moveFrom, moveTo]
  for (const step of steps) {
    const { error } = await step()
    if (error) throw error
  }
}

/** Minutes between the week view's time lines. Admins only (RLS). */
export async function updateRoutinePeriod(classroomId: string, minutes: number) {
  const { data, error } = await supabase
    .from('classrooms')
    .update({ routine_period: minutes })
    .eq('id', classroomId)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only admins can change the class period.')
}
