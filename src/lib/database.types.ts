export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          author_id: string | null
          body: string | null
          category: Database["public"]["Enums"]["announcement_category"]
          classroom_id: string
          created_at: string
          id: string
          pinned_at: string | null
          section_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string | null
          category?: Database["public"]["Enums"]["announcement_category"]
          classroom_id: string
          created_at?: string
          id?: string
          pinned_at?: string | null
          section_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          body?: string | null
          category?: Database["public"]["Enums"]["announcement_category"]
          classroom_id?: string
          created_at?: string
          id?: string
          pinned_at?: string | null
          section_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_classroom_id_section_id_fkey"
            columns: ["classroom_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["classroom_id", "id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          all_day: boolean
          classroom_id: string
          course_id: string | null
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          kind: Database["public"]["Enums"]["calendar_event_kind"]
          location: string | null
          notes: string | null
          section_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["calendar_event_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          classroom_id: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["calendar_event_kind"]
          location?: string | null
          notes?: string | null
          section_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["calendar_event_status"]
          title: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          classroom_id?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["calendar_event_kind"]
          location?: string | null
          notes?: string | null
          section_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["calendar_event_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_classroom_id_course_id_fkey"
            columns: ["classroom_id", "course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["classroom_id", "id"]
          },
          {
            foreignKeyName: "calendar_events_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_classroom_id_section_id_fkey"
            columns: ["classroom_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["classroom_id", "id"]
          },
        ]
      }
      classroom_invites: {
        Row: {
          classroom_id: string
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number | null
          revoked: boolean
          use_count: number
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          revoked?: boolean
          use_count?: number
        }
        Update: {
          classroom_id?: string
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          revoked?: boolean
          use_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "classroom_invites_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_members: {
        Row: {
          classroom_id: string
          joined_at: string
          role: Database["public"]["Enums"]["classroom_role"]
          section_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          joined_at?: string
          role?: Database["public"]["Enums"]["classroom_role"]
          section_id?: string | null
          user_id: string
        }
        Update: {
          classroom_id?: string
          joined_at?: string
          role?: Database["public"]["Enums"]["classroom_role"]
          section_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_members_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_members_section_fkey"
            columns: ["classroom_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["classroom_id", "id"]
          },
          {
            foreignKeyName: "classroom_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          avatar_icon: string | null
          avatar_path: string | null
          created_at: string
          created_by: string | null
          department_id: string | null
          description: string | null
          id: string
          institution_id: string | null
          name: string
          routine_period: number
          semester_end: string | null
          semester_start: string | null
          timezone: string
          updated_at: string
          week_start: number
          working_days: number[]
        }
        ComputedFields: never
        Insert: {
          avatar_icon?: string | null
          avatar_path?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          id?: string
          institution_id?: string | null
          name: string
          routine_period?: number
          semester_end?: string | null
          semester_start?: string | null
          timezone?: string
          updated_at?: string
          week_start?: number
          working_days?: number[]
        }
        Update: {
          avatar_icon?: string | null
          avatar_path?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          id?: string
          institution_id?: string | null
          name?: string
          routine_period?: number
          semester_end?: string | null
          semester_start?: string | null
          timezone?: string
          updated_at?: string
          week_start?: number
          working_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classrooms_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          classroom_id: string
          code: string
          color: Database["public"]["Enums"]["course_color"]
          created_at: string
          created_by: string | null
          id: string
          teacher: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          code: string
          color?: Database["public"]["Enums"]["course_color"]
          created_at?: string
          created_by?: string | null
          id?: string
          teacher?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          classroom_id?: string
          code?: string
          color?: Database["public"]["Enums"]["course_color"]
          created_at?: string
          created_by?: string | null
          id?: string
          teacher?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          id: string
          institution_id: string
          name: string
          short_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          institution_id: string
          name: string
          short_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string
          name?: string
          short_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          created_at: string
          id: string
          name: string
          short_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          short_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          short_name?: string | null
        }
        Relationships: []
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_admins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          student_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          student_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          student_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      routine_exceptions: {
        Row: {
          classroom_id: string
          created_at: string
          created_by: string | null
          date: string
          id: string
          kind: Database["public"]["Enums"]["routine_exception_kind"]
          late_minutes: number | null
          new_date: string | null
          new_end: string | null
          new_room: string | null
          new_start: string | null
          note: string | null
          slot_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          created_at?: string
          created_by?: string | null
          date: string
          id?: string
          kind: Database["public"]["Enums"]["routine_exception_kind"]
          late_minutes?: number | null
          new_date?: string | null
          new_end?: string | null
          new_room?: string | null
          new_start?: string | null
          note?: string | null
          slot_id: string
          updated_at?: string
        }
        Update: {
          classroom_id?: string
          created_at?: string
          created_by?: string | null
          date?: string
          id?: string
          kind?: Database["public"]["Enums"]["routine_exception_kind"]
          late_minutes?: number | null
          new_date?: string | null
          new_end?: string | null
          new_room?: string | null
          new_start?: string | null
          note?: string | null
          slot_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_exceptions_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routine_exceptions_classroom_id_slot_id_fkey"
            columns: ["classroom_id", "slot_id"]
            isOneToOne: false
            referencedRelation: "routine_slots"
            referencedColumns: ["classroom_id", "id"]
          },
        ]
      }
      routine_slots: {
        Row: {
          classroom_id: string
          course_id: string | null
          created_at: string
          created_by: string | null
          effective_from: string
          effective_to: string
          end_time: string
          id: string
          label: string | null
          repeat_weeks: number
          room: string | null
          section_id: string | null
          start_time: string
          teacher: string | null
          title: string | null
          updated_at: string
          week_offset: number
          weekday: number
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          effective_from: string
          effective_to: string
          end_time: string
          id?: string
          label?: string | null
          repeat_weeks?: number
          room?: string | null
          section_id?: string | null
          start_time: string
          teacher?: string | null
          title?: string | null
          updated_at?: string
          week_offset?: number
          weekday: number
        }
        Update: {
          classroom_id?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string
          end_time?: string
          id?: string
          label?: string | null
          repeat_weeks?: number
          room?: string | null
          section_id?: string | null
          start_time?: string
          teacher?: string | null
          title?: string | null
          updated_at?: string
          week_offset?: number
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "routine_slots_classroom_id_course_id_fkey"
            columns: ["classroom_id", "course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["classroom_id", "id"]
          },
          {
            foreignKeyName: "routine_slots_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routine_slots_classroom_id_section_id_fkey"
            columns: ["classroom_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["classroom_id", "id"]
          },
        ]
      }
      sections: {
        Row: {
          classroom_id: string
          created_at: string
          id: string
          name: string
          parent_id: string | null
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
        }
        Update: {
          classroom_id?: string
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sections_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sections_classroom_id_parent_id_fkey"
            columns: ["classroom_id", "parent_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["classroom_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_deletion_blockers: {
        Args: Record<PropertyKey, never>
        Returns: {
          classroom_id: string
          name: string
        }[]
      }
      admin_classrooms: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          creator_name: string
          id: string
          last_activity_at: string
          members: number
          name: string
        }[]
      }
      admin_daily: {
        Args: Record<PropertyKey, never>
        Returns: {
          activity: number
          day: string
          signups: number
        }[]
      }
      admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          announcements: number
          announcements_7d: number
          calendar_events: number
          calendar_events_7d: number
          classrooms: number
          classrooms_in_use: number
          classrooms_new_7d: number
          database_bytes: number
          memberships: number
          routine_classes: number
          status_updates: number
          status_updates_7d: number
          storage_bytes: number
          users: number
          users_active_30d: number
          users_active_7d: number
          users_google: number
          users_new_7d: number
          users_without_classroom: number
        }[]
      }
      calendar_range: {
        Args: {
          p_classroom_ids: string[]
          p_from: string
          p_section_filter?: string
          p_to: string
        }
        Returns: {
          all_day: boolean
          classroom_id: string
          course_code: string
          course_color: Database["public"]["Enums"]["course_color"]
          course_id: string
          course_title: string
          ends_at: string
          event_id: string
          exception_id: string
          exception_kind: Database["public"]["Enums"]["routine_exception_kind"]
          exception_note: string
          holiday_event_id: string
          holiday_title: string
          item_type: Database["public"]["Enums"]["calendar_item_type"]
          kind: Database["public"]["Enums"]["calendar_event_kind"]
          late_minutes: number
          local_date: string
          moved_from_starts_at: string
          moved_to_ends_at: string
          moved_to_starts_at: string
          notes: string
          occurrence_key: string
          original_room: string
          room: string
          section_id: string
          section_name: string
          slot_id: string
          starts_at: string
          status: Database["public"]["Enums"]["calendar_occurrence_status"]
          teacher: string
          timezone: string
          title: string
        }[]
      }
      can_receive_calendar_topic: {
        Args: { p_topic: string }
        Returns: boolean
      }
      classroom_avatar_owner: { Args: { p_name: string }; Returns: string }
      counted_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          last_sign_in_at: string
        }[]
      }
      create_classroom: {
        Args: { p_description?: string; p_name: string }
        Returns: string
      }
      generate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          p_classroom_id: string
          p_roles: Database["public"]["Enums"]["classroom_role"][]
        }
        Returns: boolean
      }
      in_section_scope: {
        Args: { p_item_section_id: string; p_scope: string[] }
        Returns: boolean
      }
      insert_invite: {
        Args: {
          p_classroom_id: string
          p_expires_at: string
          p_max_uses: number
        }
        Returns: {
          classroom_id: string
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number | null
          revoked: boolean
          use_count: number
        }
        SetofOptions: {
          from: "*"
          to: "classroom_invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invite_membership: { Args: { p_code: string }; Returns: string }
      is_member: { Args: { p_classroom_id: string }; Returns: boolean }
      is_valid_timezone: { Args: { p_timezone: string }; Returns: boolean }
      is_weekday_set: { Args: { p_days: number[] }; Returns: boolean }
      join_classroom: { Args: { p_code: string }; Returns: string }
      moderates_member: { Args: { p_user_id: string }; Returns: boolean }
      my_classrooms: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_icon: string
          avatar_path: string
          description: string
          id: string
          joined_at: string
          member_count: number
          name: string
          role: Database["public"]["Enums"]["classroom_role"]
        }[]
      }
      my_section_scope: { Args: { p_classroom_id: string }; Returns: string[] }
      normalize_invite_code: { Args: { p_code: string }; Returns: string }
      preview_invite: {
        Args: { p_code: string }
        Returns: {
          member_count: number
          name: string
        }[]
      }
      regenerate_invite: {
        Args: {
          p_classroom_id: string
          p_expires_at?: string
          p_max_uses?: number
        }
        Returns: {
          classroom_id: string
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number | null
          revoked: boolean
          use_count: number
        }
        SetofOptions: {
          from: "*"
          to: "classroom_invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_platform_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      routine_runs_on: {
        Args: {
          p_day: string
          p_from: string
          p_offset: number
          p_repeat: number
          p_week_start: number
        }
        Returns: boolean
      }
      section_scope: { Args: { p_section_id: string }; Returns: string[] }
      set_my_section: {
        Args: { p_classroom_id: string; p_section_id: string }
        Returns: undefined
      }
      set_semester: {
        Args: { p_classroom_id: string; p_end: string; p_start: string }
        Returns: undefined
      }
      shares_classroom_with: { Args: { p_user_id: string }; Returns: boolean }
    }
    Enums: {
      announcement_category: "general" | "class" | "exam" | "urgent"
      calendar_event_kind: "class" | "exam" | "deadline" | "event" | "holiday"
      calendar_event_status: "scheduled" | "tentative" | "cancelled"
      calendar_item_type: "routine" | "event"
      calendar_occurrence_status:
        | "scheduled"
        | "tentative"
        | "cancelled"
        | "moved"
        | "rescheduled"
      classroom_role: "creator" | "admin" | "moderator" | "member"
      course_color:
        | "indigo"
        | "violet"
        | "fuchsia"
        | "rose"
        | "orange"
        | "amber"
        | "lime"
        | "emerald"
        | "teal"
        | "sky"
      routine_exception_kind:
        | "cancelled"
        | "room_changed"
        | "late"
        | "rescheduled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      announcement_category: ["general", "class", "exam", "urgent"],
      calendar_event_kind: ["class", "exam", "deadline", "event", "holiday"],
      calendar_event_status: ["scheduled", "tentative", "cancelled"],
      calendar_item_type: ["routine", "event"],
      calendar_occurrence_status: [
        "scheduled",
        "tentative",
        "cancelled",
        "moved",
        "rescheduled",
      ],
      classroom_role: ["creator", "admin", "moderator", "member"],
      course_color: [
        "indigo",
        "violet",
        "fuchsia",
        "rose",
        "orange",
        "amber",
        "lime",
        "emerald",
        "teal",
        "sky",
      ],
      routine_exception_kind: [
        "cancelled",
        "room_changed",
        "late",
        "rescheduled",
      ],
    },
  },
} as const
