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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      assets: {
        Row: {
          assigned_user_id: string | null
          brand: string
          category: string
          created_at: string
          department_id: string
          id: string
          location_id: string
          model: string
          name: string
          school_id: string
          serial_number: string
          status: string
          tag: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_user_id?: string | null
          brand: string
          category: string
          created_at?: string
          department_id: string
          id?: string
          location_id: string
          model: string
          name: string
          school_id: string
          serial_number: string
          status: string
          tag: string
          updated_at?: string
        }
        Update: {
          assigned_user_id?: string | null
          brand?: string
          category?: string
          created_at?: string
          department_id?: string
          id?: string
          location_id?: string
          model?: string
          name?: string
          school_id?: string
          serial_number?: string
          status?: string
          tag?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_school_id_assigned_user_id_fkey"
            columns: ["school_id", "assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "assets_school_id_department_id_fkey"
            columns: ["school_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "assets_school_id_location_id_fkey"
            columns: ["school_id", "location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          id: string
          name_ar: string
          name_en: string
          school_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name_ar: string
          name_en: string
          school_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          created_at: string
          id: string
          name_ar: string
          name_en: string
          school_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name_ar: string
          name_en: string
          school_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          department_id: string | null
          email: string
          full_name: string
          id: string
          job_title_ar: string
          job_title_en: string
          school_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          department_id?: string | null
          email: string
          full_name: string
          id: string
          job_title_ar?: string
          job_title_en?: string
          school_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department_id?: string | null
          email?: string
          full_name?: string
          id?: string
          job_title_ar?: string
          job_title_en?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_department_id_fkey"
            columns: ["school_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      ticket_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          internal: boolean
          ticket_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          internal?: boolean
          ticket_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          internal?: boolean
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_comments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          from_assignee_id: string | null
          from_priority: string | null
          from_status: string | null
          id: string
          school_id: string
          ticket_id: string
          to_assignee_id: string | null
          to_priority: string | null
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          from_assignee_id?: string | null
          from_priority?: string | null
          from_status?: string | null
          id?: string
          school_id: string
          ticket_id: string
          to_assignee_id?: string | null
          to_priority?: string | null
          to_status?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          from_assignee_id?: string | null
          from_priority?: string | null
          from_status?: string | null
          id?: string
          school_id?: string
          ticket_id?: string
          to_assignee_id?: string | null
          to_priority?: string | null
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_events_school_id_actor_id_fkey"
            columns: ["school_id", "actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "ticket_events_school_id_from_assignee_id_fkey"
            columns: ["school_id", "from_assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "ticket_events_school_id_ticket_id_fkey"
            columns: ["school_id", "ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "ticket_events_school_id_to_assignee_id_fkey"
            columns: ["school_id", "to_assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "ticket_events_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_history: {
        Row: {
          actor_id: string | null
          changes: NonNullable<Json>
          created_at: string
          event_type: string
          id: string
          ticket_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          event_type: string
          id?: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          event_type?: string
          id?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_history_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          asset_id: string | null
          assignee_id: string | null
          category: string
          created_at: string
          department_id: string
          description: string
          due_at: string
          id: string
          location_id: string
          priority: string
          requester_id: string
          resolved_at: string | null
          school_id: string
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          assignee_id?: string | null
          category: string
          created_at?: string
          department_id: string
          description: string
          due_at: string
          id?: string
          location_id: string
          priority: string
          requester_id: string
          resolved_at?: string | null
          school_id: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          assignee_id?: string | null
          category?: string
          created_at?: string
          department_id?: string
          description?: string
          due_at?: string
          id?: string
          location_id?: string
          priority?: string
          requester_id?: string
          resolved_at?: string | null
          school_id?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_school_id_asset_id_fkey"
            columns: ["school_id", "asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "tickets_school_id_assignee_id_fkey"
            columns: ["school_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "tickets_school_id_department_id_fkey"
            columns: ["school_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "tickets_school_id_location_id_fkey"
            columns: ["school_id", "location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "tickets_school_id_requester_id_fkey"
            columns: ["school_id", "requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_ticket: { Args: { target_ticket: string }; Returns: boolean }
      current_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      current_school_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      read_ticket_events: {
        Args: { p_offset?: number; p_ticket_id: string }
        Returns: {
          action: string
          actor_id: string
          actor_name: string
          created_at: string
          from_assignee_id: string
          from_assignee_name: string
          from_priority: string
          from_status: string
          id: string
          school_id: string
          ticket_id: string
          to_assignee_id: string
          to_assignee_name: string
          to_priority: string
          to_status: string
        }[]
      }
      save_ticket_with_events: {
        Args: {
          p_expected_assignee_id?: string
          p_expected_status?: string
          p_expected_updated_at?: string
          p_ticket_id: string
          p_values: Json
        }
        Returns: {
          asset_id: string | null
          assignee_id: string | null
          category: string
          created_at: string
          department_id: string
          description: string
          due_at: string
          id: string
          location_id: string
          priority: string
          requester_id: string
          resolved_at: string | null
          school_id: string
          status: string
          subject: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tickets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ticket_participant_names: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          user_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "it_manager" | "technician" | "staff"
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
      app_role: ["admin", "it_manager", "technician", "staff"],
    },
  },
} as const
