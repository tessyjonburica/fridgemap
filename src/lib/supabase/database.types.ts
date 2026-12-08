// Generated from the Supabase schema. Regenerate after changing migrations.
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
      post_private: {
        Row: {
          exact_address: string | null
          exact_location: unknown
          pickup_instructions: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          exact_address?: string | null
          exact_location: unknown
          pickup_instructions?: string | null
          post_id: string
        }
        Update: {
          exact_address?: string | null
          exact_location?: unknown
          pickup_instructions?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_private_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          area_label: string | null
          author_id: string | null
          created_at: string
          ends_at: string
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          lat: number | null
          lng: number | null
          location_mode: Database["public"]["Enums"]["location_mode"]
          note: string | null
          photo_path: string | null
          portions_left: number
          portions_total: number
          public_location: unknown
          spot_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["post_status"]
          tags: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          area_label?: string | null
          author_id?: string | null
          created_at?: string
          ends_at: string
          id?: string
          is_demo?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
          lat?: never
          lng?: never
          location_mode?: Database["public"]["Enums"]["location_mode"]
          note?: string | null
          photo_path?: string | null
          portions_left: number
          portions_total: number
          public_location: unknown
          spot_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["post_status"]
          tags?: string[]
          title: string
        }
        Update: {
          area_label?: string | null
          author_id?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          is_demo?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
          lat?: never
          lng?: never
          location_mode?: Database["public"]["Enums"]["location_mode"]
          note?: string | null
          photo_path?: string | null
          portions_left?: number
          portions_total?: number
          public_location?: unknown
          spot_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["post_status"]
          tags?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_spot_id_fkey"
            columns: ["spot_id"]
            isOneToOne: false
            referencedRelation: "spots"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          is_blocked: boolean
          role: Database["public"]["Enums"]["user_role"]
          shares_count: number
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          id: string
          is_blocked?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          shares_count?: number
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_blocked?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          shares_count?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          note: string | null
          post_id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          post_id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          post_id?: string
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          id: string
          portions: number
          post_id: string
          status: Database["public"]["Enums"]["reservation_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          portions: number
          post_id: string
          status?: Database["public"]["Enums"]["reservation_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          portions?: number
          post_id?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      spots: {
        Row: {
          address: string | null
          area_label: string | null
          created_at: string
          description: string | null
          hours_text: string | null
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["spot_kind"]
          lat: number | null
          lng: number | null
          location: unknown
          name: string
          status: Database["public"]["Enums"]["spot_status"]
          suggested_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          area_label?: string | null
          created_at?: string
          description?: string | null
          hours_text?: string | null
          id?: string
          is_demo?: boolean
          kind?: Database["public"]["Enums"]["spot_kind"]
          lat?: never
          lng?: never
          location: unknown
          name: string
          status?: Database["public"]["Enums"]["spot_status"]
          suggested_by?: string | null
        }
        Update: {
          address?: string | null
          area_label?: string | null
          created_at?: string
          description?: string | null
          hours_text?: string | null
          id?: string
          is_demo?: boolean
          kind?: Database["public"]["Enums"]["spot_kind"]
          lat?: never
          lng?: never
          location?: unknown
          name?: string
          status?: Database["public"]["Enums"]["spot_status"]
          suggested_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spots_suggested_by_fkey"
            columns: ["suggested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_dismiss_reports: { Args: { p_post_id: string }; Returns: undefined }
      admin_report_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          area_label: string | null
          author_blocked: boolean
          author_email: string | null
          author_id: string | null
          author_is_admin: boolean
          author_name: string | null
          created_at: string
          ends_at: string
          is_demo: boolean
          last_reported_at: string
          post_id: string
          report_count: number
          reports: Json
          status: Database["public"]["Enums"]["post_status"]
          tags: string[]
          title: string
        }[]
      }
      admin_search_users: {
        Args: { p_query?: string }
        Returns: {
          created_at: string
          display_name: string
          email: string | null
          id: string
          is_admin: boolean
          is_blocked: boolean
          reports_received: number
          shares_count: number
        }[]
      }
      admin_set_post_hidden: {
        Args: { p_hidden: boolean; p_post_id: string }
        Returns: { id: string; status: Database["public"]["Enums"]["post_status"] }
      }
      admin_set_spot_status: {
        Args: { p_spot_id: string; p_status: Database["public"]["Enums"]["spot_status"] }
        Returns: {
          address: string | null
          area_label: string | null
          created_at: string
          description: string | null
          hours_text: string | null
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["spot_kind"]
          lat: number | null
          lng: number | null
          location: unknown
          name: string
          status: Database["public"]["Enums"]["spot_status"]
          suggested_by: string | null
        }
      }
      admin_set_user_blocked: {
        Args: { p_blocked: boolean; p_user_id: string }
        Returns: undefined
      }
      admin_spot_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string | null
          area_label: string | null
          created_at: string
          description: string | null
          hours_text: string | null
          id: string
          kind: Database["public"]["Enums"]["spot_kind"]
          lat: number
          lng: number
          name: string
          status: Database["public"]["Enums"]["spot_status"]
          suggested_by: string | null
          suggester_email: string | null
          suggester_name: string | null
        }[]
      }
      allowed_food_tags: { Args: Record<PropertyKey, never>; Returns: string[] }
      cancel_reservation: {
        Args: { p_post_id: string }
        Returns: {
          created_at: string
          id: string
          portions: number
          post_id: string
          status: Database["public"]["Enums"]["reservation_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_post: {
        Args: {
          p_area_label?: string
          p_ends_at: string
          p_exact_address?: string
          p_lat: number
          p_lng: number
          p_location_mode?: Database["public"]["Enums"]["location_mode"]
          p_note?: string
          p_photo_path?: string
          p_pickup_instructions?: string
          p_portions: number
          p_spot_id?: string
          p_tags: string[]
          p_title: string
        }
        Returns: {
          area_label: string | null
          author_id: string | null
          created_at: string
          ends_at: string
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          lat: number | null
          lng: number | null
          location_mode: Database["public"]["Enums"]["location_mode"]
          note: string | null
          photo_path: string | null
          portions_left: number
          portions_total: number
          public_location: unknown
          spot_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["post_status"]
          tags: string[]
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_user_can_act: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      expire_posts: { Args: Record<PropertyKey, never>; Returns: number }
      get_pickup_details: {
        Args: { p_post_id: string }
        Returns: {
          address: string
          is_exact: boolean
          lat: number
          lng: number
          pickup_instructions: string
        }[]
      }
      impact_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_now: number
          portions_shared: number
          posts_total: number
          spots_total: number
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_account_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          daily_limit: number
          is_admin: boolean
          is_blocked: boolean
          next_post_at: string | null
          posts_last_24h: number
        }[]
      }
      mark_all_gone: {
        Args: { p_post_id: string }
        Returns: {
          area_label: string | null
          author_id: string | null
          created_at: string
          ends_at: string
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          lat: number | null
          lng: number | null
          location_mode: Database["public"]["Enums"]["location_mode"]
          note: string | null
          photo_path: string | null
          portions_left: number
          portions_total: number
          public_location: unknown
          spot_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["post_status"]
          tags: string[]
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      nearby_posts: {
        Args: {
          p_lat: number
          p_limit?: number
          p_lng: number
          p_radius_m?: number
          p_tags?: string[]
        }
        Returns: {
          area_label: string
          created_at: string
          distance_m: number
          ends_at: string
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          lat: number
          lng: number
          location_mode: Database["public"]["Enums"]["location_mode"]
          note: string
          photo_path: string
          portions_left: number
          portions_total: number
          spot_id: string
          starts_at: string
          tags: string[]
          title: string
        }[]
      }
      nearby_spots: {
        Args: {
          p_lat: number
          p_limit?: number
          p_lng: number
          p_radius_m?: number
        }
        Returns: {
          address: string
          area_label: string
          description: string
          distance_m: number
          hours_text: string
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["spot_kind"]
          last_stocked_at: string
          lat: number
          lng: number
          name: string
        }[]
      }
      refresh_demo_posts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      remove_demo_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      report_post: {
        Args: {
          p_note?: string
          p_post_id: string
          p_reason: Database["public"]["Enums"]["report_reason"]
        }
        Returns: string
      }
      reserve_portions: {
        Args: { p_portions?: number; p_post_id: string }
        Returns: {
          created_at: string
          id: string
          portions: number
          post_id: string
          status: Database["public"]["Enums"]["reservation_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      suggest_spot: {
        Args: {
          p_address?: string
          p_area_label?: string
          p_description?: string
          p_hours_text?: string
          p_kind: Database["public"]["Enums"]["spot_kind"]
          p_lat: number
          p_lng: number
          p_name: string
        }
        Returns: {
          address: string | null
          area_label: string | null
          created_at: string
          description: string | null
          hours_text: string | null
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["spot_kind"]
          lat: number | null
          lng: number | null
          location: unknown
          name: string
          status: Database["public"]["Enums"]["spot_status"]
          suggested_by: string | null
        }
      }
      update_post: {
        Args: {
          p_ends_at?: string
          p_note?: string
          p_post_id: string
          p_tags?: string[]
          p_title?: string
        }
        Returns: {
          area_label: string | null
          author_id: string | null
          created_at: string
          ends_at: string
          id: string
          is_demo: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          lat: number | null
          lng: number | null
          location_mode: Database["public"]["Enums"]["location_mode"]
          note: string | null
          photo_path: string | null
          portions_left: number
          portions_total: number
          public_location: unknown
          spot_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["post_status"]
          tags: string[]
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      location_mode: "exact" | "approximate"
      post_kind: "drop" | "spot_update"
      post_status: "active" | "all_gone" | "expired" | "hidden"
      report_reason: "no_food" | "unsafe" | "spam" | "offensive" | "other"
      reservation_status: "active" | "cancelled" | "collected"
      spot_kind: "fridge" | "food_bank" | "church" | "restaurant" | "other"
      spot_status: "pending" | "approved" | "rejected"
      user_role: "user" | "admin"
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
      location_mode: ["exact", "approximate"],
      post_kind: ["drop", "spot_update"],
      post_status: ["active", "all_gone", "expired", "hidden"],
      report_reason: ["no_food", "unsafe", "spam", "offensive", "other"],
      reservation_status: ["active", "cancelled", "collected"],
      spot_kind: ["fridge", "food_bank", "church", "restaurant", "other"],
      spot_status: ["pending", "approved", "rejected"],
      user_role: ["user", "admin"],
    },
  },
} as const
