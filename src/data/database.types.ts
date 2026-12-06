export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      departments: Table<{
        id: string;
        school_id: string;
        name_en: string;
        name_ar: string;
        created_at: string;
      }>;
      locations: Table<{
        id: string;
        school_id: string;
        name_en: string;
        name_ar: string;
        created_at: string;
      }>;
      profiles: Table<{
        id: string;
        school_id: string;
        full_name: string;
        email: string;
        department_id: string | null;
        job_title_en: string;
        job_title_ar: string;
        active: boolean;
        created_at: string;
      }>;
      user_roles: Table<{
        id: string;
        user_id: string;
        role: "admin" | "it_manager" | "technician" | "staff";
        created_at: string;
        updated_at: string;
      }>;
      assets: Table<{
        id: string;
        school_id: string;
        tag: string;
        name: string;
        category: string;
        brand: string;
        model: string;
        serial_number: string;
        department_id: string;
        location_id: string;
        assigned_user_id: string | null;
        status: "in_use" | "in_stock" | "in_repair" | "retired";
        created_at: string;
        updated_at: string;
      }>;
      tickets: Table<
        {
          id: string;
          school_id: string;
          subject: string;
          description: string;
          requester_id: string;
          department_id: string;
          location_id: string;
          category: string;
          priority: "low" | "medium" | "high" | "critical";
          status: "open" | "in_progress" | "pending" | "resolved" | "closed";
          assignee_id: string | null;
          asset_id: string | null;
          created_at: string;
          updated_at: string;
          due_at: string;
          resolved_at: string | null;
        },
        "id" | "created_at" | "updated_at" | "status" | "assignee_id" | "resolved_at"
      >;
      ticket_comments: Table<{
        id: string;
        ticket_id: string;
        author_id: string;
        body: string;
        internal: boolean;
        created_at: string;
      }>;
      ticket_history: Table<{
        id: string;
        ticket_id: string;
        actor_id: string | null;
        event_type: string;
        changes: Json;
        created_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      save_ticket_with_events: {
        Args: { p_ticket_id: string | null; p_values: Json; p_expected_updated_at?: string; p_expected_status?: string; p_expected_assignee_id?: string };
        Returns: Database["public"]["Tables"]["tickets"]["Row"];
      };
      ticket_participant_names: {
        Args: never;
        Returns: { user_id: string; full_name: string }[];
      };
      has_role: {
        Args: { _user_id: string; _role: "admin" | "it_manager" | "technician" | "staff" };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

type Table<
  Row,
  Optional extends keyof Row = Extract<keyof Row, "created_at" | "updated_at" | "id">,
> = {
  Row: Row;
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};
