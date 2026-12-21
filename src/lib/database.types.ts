// Hand-written to match supabase/migrations until the schema is pushed.
// Replace with generated types: `npm run db:types` (supabase gen types typescript --remote).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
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
            foreignKeyName: 'classroom_invites_classroom_id_fkey'
            columns: ['classroom_id']
            isOneToOne: false
            referencedRelation: 'classrooms'
            referencedColumns: ['id']
          },
        ]
      }
      classroom_members: {
        Row: {
          classroom_id: string
          joined_at: string
          role: Database['public']['Enums']['classroom_role']
          user_id: string
        }
        Insert: {
          classroom_id: string
          joined_at?: string
          role?: Database['public']['Enums']['classroom_role']
          user_id: string
        }
        Update: {
          classroom_id?: string
          joined_at?: string
          role?: Database['public']['Enums']['classroom_role']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'classroom_members_classroom_id_fkey'
            columns: ['classroom_id']
            isOneToOne: false
            referencedRelation: 'classrooms'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'classroom_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      classrooms: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          description: string | null
          id: string
          institution_id: string | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          id?: string
          institution_id?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          id?: string
          institution_id?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'classrooms_department_id_fkey'
            columns: ['department_id']
            isOneToOne: false
            referencedRelation: 'departments'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'classrooms_institution_id_fkey'
            columns: ['institution_id']
            isOneToOne: false
            referencedRelation: 'institutions'
            referencedColumns: ['id']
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
            foreignKeyName: 'departments_institution_id_fkey'
            columns: ['institution_id']
            isOneToOne: false
            referencedRelation: 'institutions'
            referencedColumns: ['id']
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
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      create_classroom: {
        Args: { p_description?: string; p_name: string }
        Returns: string
      }
      has_role: {
        Args: {
          p_classroom_id: string
          p_roles: Database['public']['Enums']['classroom_role'][]
        }
        Returns: boolean
      }
      is_member: { Args: { p_classroom_id: string }; Returns: boolean }
      join_classroom: { Args: { p_code: string }; Returns: string }
      my_classrooms: {
        Args: never
        Returns: {
          description: string | null
          id: string
          joined_at: string
          member_count: number
          name: string
          role: Database['public']['Enums']['classroom_role']
        }[]
      }
      preview_invite: {
        Args: { p_code: string }
        Returns: { member_count: number; name: string }[]
      }
      regenerate_invite: {
        Args: { p_classroom_id: string; p_expires_at?: string; p_max_uses?: number }
        Returns: Database['public']['Tables']['classroom_invites']['Row']
      }
      shares_classroom_with: { Args: { p_user_id: string }; Returns: boolean }
    }
    Enums: {
      classroom_role: 'admin' | 'moderator' | 'member'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicSchema = Database['public']

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]

export const Constants = {
  public: {
    Enums: {
      classroom_role: ['admin', 'moderator', 'member'],
    },
  },
} as const
