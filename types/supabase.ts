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
      beta_applications: {
        Row: {
          applied_at: string
          email: string
          id: string
          name: string
          reason: string | null
          status: string
        }
        Insert: {
          applied_at?: string
          email: string
          id?: string
          name: string
          reason?: string | null
          status?: string
        }
        Update: {
          applied_at?: string
          email?: string
          id?: string
          name?: string
          reason?: string | null
          status?: string
        }
        Relationships: []
      }
      beta_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      beta_feedback: {
        Row: {
          frustrating: string | null
          id: string
          missing_feature: string | null
          most_valuable: string
          pay_likelihood: number
          rating: number
          submitted_at: string
          user_id: string
        }
        Insert: {
          frustrating?: string | null
          id?: string
          missing_feature?: string | null
          most_valuable: string
          pay_likelihood: number
          rating: number
          submitted_at?: string
          user_id: string
        }
        Update: {
          frustrating?: string | null
          id?: string
          missing_feature?: string | null
          most_valuable?: string
          pay_likelihood?: number
          rating?: number
          submitted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      beta_invites: {
        Row: {
          created_at: string
          email: string | null
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          token?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      beta_reports: {
        Row: {
          created_at: string
          id: string
          message: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      captures: {
        Row: {
          created_at: string
          id: string
          raw_text: string
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          raw_text: string
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          raw_text?: string
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      founder_memory: {
        Row: {
          anti_beliefs: Json
          beliefs: Json
          created_at: string
          founder_dictionary: Json
          founder_type: string | null
          id: string
          recurring_themes: Json
          story_vault: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          anti_beliefs?: Json
          beliefs?: Json
          created_at?: string
          founder_dictionary?: Json
          founder_type?: string | null
          id?: string
          recurring_themes?: Json
          story_vault?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          anti_beliefs?: Json
          beliefs?: Json
          created_at?: string
          founder_dictionary?: Json
          founder_type?: string | null
          id?: string
          recurring_themes?: Json
          story_vault?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "founder_memory_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_feedback: {
        Row: {
          angle: string | null
          created_at: string
          id: string
          idea: string | null
          reason: string | null
          user_id: string
          user_rating: number | null
          variation_text: string
        }
        Insert: {
          angle?: string | null
          created_at?: string
          id?: string
          idea?: string | null
          reason?: string | null
          user_id: string
          user_rating?: number | null
          variation_text: string
        }
        Update: {
          angle?: string | null
          created_at?: string
          id?: string
          idea?: string | null
          reason?: string | null
          user_id?: string
          user_rating?: number | null
          variation_text?: string
        }
        Relationships: []
      }
      linkedin_connections: {
        Row: {
          access_token: string
          connected_at: string
          email: string | null
          expires_at: string | null
          linkedin_sub: string
          name: string | null
          picture: string | null
          scope: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          connected_at?: string
          email?: string | null
          expires_at?: string | null
          linkedin_sub: string
          name?: string | null
          picture?: string | null
          scope?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          connected_at?: string
          email?: string | null
          expires_at?: string | null
          linkedin_sub?: string
          name?: string | null
          picture?: string | null
          scope?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      post_analytics: {
        Row: {
          created_at: string
          edit_diff: Json | null
          final_content: string | null
          first_draft_accepted: boolean | null
          id: string
          original_draft: string | null
          post_id: string
          recognition_score: number | null
          specificity_survival: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          edit_diff?: Json | null
          final_content?: string | null
          first_draft_accepted?: boolean | null
          id?: string
          original_draft?: string | null
          post_id: string
          recognition_score?: number | null
          specificity_survival?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          edit_diff?: Json | null
          final_content?: string | null
          first_draft_accepted?: boolean | null
          id?: string
          original_draft?: string | null
          post_id?: string
          recognition_score?: number | null
          specificity_survival?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_analytics_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_analytics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          angle: string | null
          capture_id: string | null
          content: string
          created_at: string
          feedback_text: string | null
          followup_answer: string | null
          followup_question: string | null
          id: string
          linkedin_post_urn: string | null
          media_type: string | null
          media_url: string | null
          mentions: Json | null
          original_content: string | null
          publish_attempts: number
          publish_error: string | null
          published_at: string | null
          quality_signal: string | null
          scheduled_for: string | null
          source_idea: string | null
          status: string
          updated_at: string
          user_id: string
          user_rating: number | null
          variations: Json | null
        }
        Insert: {
          angle?: string | null
          capture_id?: string | null
          content?: string
          created_at?: string
          feedback_text?: string | null
          followup_answer?: string | null
          followup_question?: string | null
          id?: string
          linkedin_post_urn?: string | null
          media_type?: string | null
          media_url?: string | null
          mentions?: Json | null
          original_content?: string | null
          publish_attempts?: number
          publish_error?: string | null
          published_at?: string | null
          quality_signal?: string | null
          scheduled_for?: string | null
          source_idea?: string | null
          status?: string
          updated_at?: string
          user_id: string
          user_rating?: number | null
          variations?: Json | null
        }
        Update: {
          angle?: string | null
          capture_id?: string | null
          content?: string
          created_at?: string
          feedback_text?: string | null
          followup_answer?: string | null
          followup_question?: string | null
          id?: string
          linkedin_post_urn?: string | null
          media_type?: string | null
          media_url?: string | null
          mentions?: Json | null
          original_content?: string | null
          publish_attempts?: number
          publish_error?: string | null
          published_at?: string | null
          quality_signal?: string | null
          scheduled_for?: string | null
          source_idea?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          user_rating?: number | null
          variations?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_capture_id_fkey"
            columns: ["capture_id"]
            isOneToOne: false
            referencedRelation: "captures"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          is_admin: boolean
          last_seen_at: string | null
          onboarding_completed: boolean
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          is_admin?: boolean
          last_seen_at?: string | null
          onboarding_completed?: boolean
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          is_admin?: boolean
          last_seen_at?: string | null
          onboarding_completed?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          ab_cohort: string | null
          billing_cycle: string | null
          created_at: string | null
          current_period_end: string | null
          id: string
          is_beta: boolean
          lemonsqueezy_customer_id: string | null
          lemonsqueezy_subscription_id: string | null
          plan: string | null
          polar_customer_id: string | null
          polar_subscription_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_end: string | null
          trial_ends_at: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          ab_cohort?: string | null
          billing_cycle?: string | null
          created_at?: string | null
          current_period_end?: string | null
          id?: string
          is_beta?: boolean
          lemonsqueezy_customer_id?: string | null
          lemonsqueezy_subscription_id?: string | null
          plan?: string | null
          polar_customer_id?: string | null
          polar_subscription_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          ab_cohort?: string | null
          billing_cycle?: string | null
          created_at?: string | null
          current_period_end?: string | null
          id?: string
          is_beta?: boolean
          lemonsqueezy_customer_id?: string | null
          lemonsqueezy_subscription_id?: string | null
          plan?: string | null
          polar_customer_id?: string | null
          polar_subscription_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json
          user_id?: string
        }
        Relationships: []
      }
      user_sessions: {
        Row: {
          ended_at: string | null
          id: string
          last_heartbeat_at: string
          started_at: string
          user_id: string
        }
        Insert: {
          ended_at?: string | null
          id?: string
          last_heartbeat_at?: string
          started_at?: string
          user_id: string
        }
        Update: {
          ended_at?: string | null
          id?: string
          last_heartbeat_at?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_profiles: {
        Row: {
          answers: Json
          capitalization_style: string | null
          contrarian_score: number | null
          created_at: string
          favorite_patterns: Json
          favorite_transitions: Json
          feedback_learnings: Json | null
          generated_profile: Json | null
          id: string
          last_enriched_at: string | null
          lesson_style: string | null
          opening_style: string | null
          post_footer: string | null
          specificity_score: number | null
          storytelling_pref: string | null
          updated_at: string
          user_id: string
          vulnerability_score: number | null
        }
        Insert: {
          answers?: Json
          capitalization_style?: string | null
          contrarian_score?: number | null
          created_at?: string
          favorite_patterns?: Json
          favorite_transitions?: Json
          feedback_learnings?: Json | null
          generated_profile?: Json | null
          id?: string
          last_enriched_at?: string | null
          lesson_style?: string | null
          opening_style?: string | null
          post_footer?: string | null
          specificity_score?: number | null
          storytelling_pref?: string | null
          updated_at?: string
          user_id: string
          vulnerability_score?: number | null
        }
        Update: {
          answers?: Json
          capitalization_style?: string | null
          contrarian_score?: number | null
          created_at?: string
          favorite_patterns?: Json
          favorite_transitions?: Json
          feedback_learnings?: Json | null
          generated_profile?: Json | null
          id?: string
          last_enriched_at?: string | null
          lesson_style?: string | null
          opening_style?: string | null
          post_footer?: string | null
          specificity_score?: number | null
          storytelling_pref?: string | null
          updated_at?: string
          user_id?: string
          vulnerability_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "voice_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
