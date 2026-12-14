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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          published_value: string | null
          updated_at: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          published_value?: string | null
          updated_at?: string
          value?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          published_value?: string | null
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      blocked_ips: {
        Row: {
          blocked_at: string | null
          id: string
          ip: string
          reason: string | null
        }
        Insert: {
          blocked_at?: string | null
          id?: string
          ip: string
          reason?: string | null
        }
        Update: {
          blocked_at?: string | null
          id?: string
          ip?: string
          reason?: string | null
        }
        Relationships: []
      }
      faq_items: {
        Row: {
          active: boolean
          answer: string
          created_at: string | null
          id: string
          position: number
          question: string
        }
        Insert: {
          active?: boolean
          answer: string
          created_at?: string | null
          id?: string
          position?: number
          question: string
        }
        Update: {
          active?: boolean
          answer?: string
          created_at?: string | null
          id?: string
          position?: number
          question?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          bathrooms: number
          bedrooms: number
          card_image_urls: string[] | null
          created_at: string
          display_order: number | null
          floor_area: number
          floor_plan_image: string | null
          full_description: string
          gallery_images: string[] | null
          id: string
          installment_enabled: boolean
          installment_value: string | null
          location: string
          main_image: string | null
          parking_spots: number
          price: string | null
          published_data: Json | null
          short_description: string
          simulation_label: string | null
          simulation_url: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          bathrooms?: number
          bedrooms?: number
          card_image_urls?: string[] | null
          created_at?: string
          display_order?: number | null
          floor_area?: number
          floor_plan_image?: string | null
          full_description?: string
          gallery_images?: string[] | null
          id?: string
          installment_enabled?: boolean
          installment_value?: string | null
          location?: string
          main_image?: string | null
          parking_spots?: number
          price?: string | null
          published_data?: Json | null
          short_description?: string
          simulation_label?: string | null
          simulation_url?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          bathrooms?: number
          bedrooms?: number
          card_image_urls?: string[] | null
          created_at?: string
          display_order?: number | null
          floor_area?: number
          floor_plan_image?: string | null
          full_description?: string
          gallery_images?: string[] | null
          id?: string
          installment_enabled?: boolean
          installment_value?: string | null
          location?: string
          main_image?: string | null
          parking_spots?: number
          price?: string | null
          published_data?: Json | null
          short_description?: string
          simulation_label?: string | null
          simulation_url?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visitor_logs: {
        Row: {
          city: string | null
          country: string | null
          device_type: string | null
          duration_seconds: number | null
          id: string
          ip: string
          is_proxy: boolean | null
          isp: string | null
          language: string | null
          latitude: number | null
          longitude: number | null
          path: string | null
          referrer: string | null
          region: string | null
          timezone: string | null
          user_agent: string | null
          visited_at: string | null
          zip_code: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          device_type?: string | null
          duration_seconds?: number | null
          id?: string
          ip: string
          is_proxy?: boolean | null
          isp?: string | null
          language?: string | null
          latitude?: number | null
          longitude?: number | null
          path?: string | null
          referrer?: string | null
          region?: string | null
          timezone?: string | null
          user_agent?: string | null
          visited_at?: string | null
          zip_code?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          device_type?: string | null
          duration_seconds?: number | null
          id?: string
          ip?: string
          is_proxy?: boolean | null
          isp?: string | null
          language?: string | null
          latitude?: number | null
          longitude?: number | null
          path?: string | null
          referrer?: string | null
          region?: string | null
          timezone?: string | null
          user_agent?: string | null
          visited_at?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ip_bloqueado: {
        Args: { p_ip: string }
        Returns: boolean
      }
      get_catalog_properties: {
        Args: never
        Returns: {
          bathrooms: number
          bedrooms: number
          card_images: string[]
          floor_area: number
          id: string
          installment_enabled: boolean
          installment_value: string
          location: string
          parking_spots: number
          price: string
          short_description: string
          status: string
          title: string
        }[]
      }
      get_property_visitor_durations: {
        Args: { p_limit?: number; p_property_id: string }
        Returns: {
          city: string
          ip: string
          last_seen: string
          region: string
          total_seconds: number
          views: number
        }[]
      }
      get_top_properties: {
        Args: { p_limit?: number }
        Returns: {
          avg_seconds: number
          path: string
          property_id: string
          title: string
          total_seconds: number
          total_views: number
          unique_visitors: number
        }[]
      }
      get_top_visitor_ips: {
        Args: { p_limit?: number }
        Returns: {
          ip: string
          last_seen: string
          total: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      publish_all_changes: { Args: never; Returns: undefined }
      record_visit_duration: {
        Args: { p_id: string; p_seconds: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
