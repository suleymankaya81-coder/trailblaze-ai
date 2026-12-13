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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      click_events: {
        Row: {
          destination_slug: string | null
          id: string
          offer_id: string
          outcome: string | null
          referrer_page: string | null
          session_id: string | null
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          destination_slug?: string | null
          id?: string
          offer_id: string
          outcome?: string | null
          referrer_page?: string | null
          session_id?: string | null
          timestamp?: string
        }
        Update: {
          destination_slug?: string | null
          id?: string
          offer_id?: string
          outcome?: string | null
          referrer_page?: string | null
          session_id?: string | null
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "click_events_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
        }
        Relationships: []
      }
      content_pipeline_jobs: {
        Row: {
          completed: number
          job_key: string
          lease_until: string | null
          pause_reason: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed?: number
          job_key: string
          lease_until?: string | null
          pause_reason?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed?: number
          job_key?: string
          lease_until?: string | null
          pause_reason?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_translations: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          fields: NonNullable<Json>
          id: string
          locale: string
          reviewed_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          fields?: NonNullable<Json>
          id?: string
          locale: string
          reviewed_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          fields?: NonNullable<Json>
          id?: string
          locale?: string
          reviewed_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      destinations: {
        Row: {
          access_type: string
          affiliate_potential: NonNullable<Json>
          airport_lat: number | null
          airport_lng: number | null
          aliases: string[]
          avg_daily_budget: number | null
          best_season: string | null
          best_seasons: string[]
          camping_score: number | null
          country_code: string
          created_at: string
          currency: string
          destination_type: string | null
          drive_miles: number | null
          drive_minutes: number | null
          experience_tags: string[]
          gallery: string[]
          gateway_cities: string[]
          hero_image: string | null
          homepage_eligible: boolean
          id: string
          inventory_priority: string | null
          lat: number | null
          lng: number | null
          name: string
          nearest_airport_code: string | null
          nearest_airport_name: string | null
          notes: string | null
          parent_slug: string | null
          park_authority: string | null
          permit_headline: string | null
          permit_level: Database["public"]["Enums"]["permit_level"] | null
          permit_note: string | null
          permit_source_url: string | null
          photo_credit: string | null
          plan_builder_eligible: boolean
          primary_keyword: string | null
          recommended_duration: string | null
          region: string | null
          region_slug: string | null
          relevance: NonNullable<Json>
          scenic_score: number | null
          secondary_keywords: string[]
          seo_description: string | null
          seo_eligible: boolean
          seo_title: string | null
          similar_slugs: string[]
          slug: string
          state: string | null
          status: string
          tagline: string | null
          tier: string | null
          travel_plan: Json | null
          trip_duration_days: string | null
          trip_tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_type?: string
          affiliate_potential?: NonNullable<Json>
          airport_lat?: number | null
          airport_lng?: number | null
          aliases?: string[]
          avg_daily_budget?: number | null
          best_season?: string | null
          best_seasons?: string[]
          camping_score?: number | null
          country_code?: string
          created_at?: string
          currency?: string
          destination_type?: string | null
          drive_miles?: number | null
          drive_minutes?: number | null
          experience_tags?: string[]
          gallery?: string[]
          gateway_cities?: string[]
          hero_image?: string | null
          homepage_eligible?: boolean
          id?: string
          inventory_priority?: string | null
          lat?: number | null
          lng?: number | null
          name: string
          nearest_airport_code?: string | null
          nearest_airport_name?: string | null
          notes?: string | null
          parent_slug?: string | null
          park_authority?: string | null
          permit_headline?: string | null
          permit_level?: Database["public"]["Enums"]["permit_level"] | null
          permit_note?: string | null
          permit_source_url?: string | null
          photo_credit?: string | null
          plan_builder_eligible?: boolean
          primary_keyword?: string | null
          recommended_duration?: string | null
          region?: string | null
          region_slug?: string | null
          relevance?: NonNullable<Json>
          scenic_score?: number | null
          secondary_keywords?: string[]
          seo_description?: string | null
          seo_eligible?: boolean
          seo_title?: string | null
          similar_slugs?: string[]
          slug: string
          state?: string | null
          status?: string
          tagline?: string | null
          tier?: string | null
          travel_plan?: Json | null
          trip_duration_days?: string | null
          trip_tags?: string[]
          updated_at?: string
        }
        Update: {
          access_type?: string
          affiliate_potential?: NonNullable<Json>
          airport_lat?: number | null
          airport_lng?: number | null
          aliases?: string[]
          avg_daily_budget?: number | null
          best_season?: string | null
          best_seasons?: string[]
          camping_score?: number | null
          country_code?: string
          created_at?: string
          currency?: string
          destination_type?: string | null
          drive_miles?: number | null
          drive_minutes?: number | null
          experience_tags?: string[]
          gallery?: string[]
          gateway_cities?: string[]
          hero_image?: string | null
          homepage_eligible?: boolean
          id?: string
          inventory_priority?: string | null
          lat?: number | null
          lng?: number | null
          name?: string
          nearest_airport_code?: string | null
          nearest_airport_name?: string | null
          notes?: string | null
          parent_slug?: string | null
          park_authority?: string | null
          permit_headline?: string | null
          permit_level?: Database["public"]["Enums"]["permit_level"] | null
          permit_note?: string | null
          permit_source_url?: string | null
          photo_credit?: string | null
          plan_builder_eligible?: boolean
          primary_keyword?: string | null
          recommended_duration?: string | null
          region?: string | null
          region_slug?: string | null
          relevance?: NonNullable<Json>
          scenic_score?: number | null
          secondary_keywords?: string[]
          seo_description?: string | null
          seo_eligible?: boolean
          seo_title?: string | null
          similar_slugs?: string[]
          slug?: string
          state?: string | null
          status?: string
          tagline?: string | null
          tier?: string | null
          travel_plan?: Json | null
          trip_duration_days?: string | null
          trip_tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      email_leads: {
        Row: {
          created_at: string
          destination_id: string | null
          email: string
          id: string
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_id?: string | null
          email: string
          id?: string
          session_id?: string | null
        }
        Update: {
          created_at?: string
          destination_id?: string | null
          email?: string
          id?: string
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_leads_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      flight_price_cache: {
        Row: {
          airport_code: string
          fetched_at: string
          origin: string | null
          price: number | null
        }
        ComputedFields: never
        Insert: {
          airport_code: string
          fetched_at?: string
          origin?: string | null
          price?: number | null
        }
        Update: {
          airport_code?: string
          fetched_at?: string
          origin?: string | null
          price?: number | null
        }
        Relationships: []
      }
      offers: {
        Row: {
          category: Database["public"]["Enums"]["offer_category"]
          commissionable: boolean
          created_at: string
          description: string | null
          destination_id: string | null
          duration: string | null
          external_url: string | null
          id: string
          image: string | null
          network: string | null
          network_mid: number | null
          partner: string | null
          price_display: string | null
          price_unit: string | null
          price_value: number | null
          subcategory: string | null
          title: string
          updated_at: string
          why_recommended: string | null
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["offer_category"]
          commissionable?: boolean
          created_at?: string
          description?: string | null
          destination_id?: string | null
          duration?: string | null
          external_url?: string | null
          id?: string
          image?: string | null
          network?: string | null
          network_mid?: number | null
          partner?: string | null
          price_display?: string | null
          price_unit?: string | null
          price_value?: number | null
          subcategory?: string | null
          title: string
          updated_at?: string
          why_recommended?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["offer_category"]
          commissionable?: boolean
          created_at?: string
          description?: string | null
          destination_id?: string | null
          duration?: string | null
          external_url?: string | null
          id?: string
          image?: string | null
          network?: string | null
          network_mid?: number | null
          partner?: string | null
          price_display?: string | null
          price_unit?: string | null
          price_value?: number | null
          subcategory?: string | null
          title?: string
          updated_at?: string
          why_recommended?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "offers_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      official_access_rules: {
        Row: {
          applies_to: string | null
          conflict: boolean
          conflict_source_url: string | null
          conflict_text: string | null
          designation: string
          fetched_at: string
          id: string
          notes: string | null
          park_code: string | null
          place_slug: string
          required_text: string | null
          reviewed: boolean
          rule_type: string
          scope: string | null
          season_text: string | null
          season_year: number | null
          shared_place_slugs: string[] | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          applies_to?: string | null
          conflict?: boolean
          conflict_source_url?: string | null
          conflict_text?: string | null
          designation?: string
          fetched_at?: string
          id?: string
          notes?: string | null
          park_code?: string | null
          place_slug: string
          required_text?: string | null
          reviewed?: boolean
          rule_type: string
          scope?: string | null
          season_text?: string | null
          season_year?: number | null
          shared_place_slugs?: string[] | null
          source_url?: string | null
        }
        Update: {
          applies_to?: string | null
          conflict?: boolean
          conflict_source_url?: string | null
          conflict_text?: string | null
          designation?: string
          fetched_at?: string
          id?: string
          notes?: string | null
          park_code?: string | null
          place_slug?: string
          required_text?: string | null
          reviewed?: boolean
          rule_type?: string
          scope?: string | null
          season_text?: string | null
          season_year?: number | null
          shared_place_slugs?: string[] | null
          source_url?: string | null
        }
        Relationships: []
      }
      official_alerts: {
        Row: {
          category: string | null
          description: string | null
          external_id: string
          id: string
          place_slug: string
          published_at: string | null
          retrieved_at: string
          source_id: string
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          description?: string | null
          external_id: string
          id?: string
          place_slug: string
          published_at?: string | null
          retrieved_at: string
          source_id: string
          title: string
          url?: string | null
        }
        Update: {
          category?: string | null
          description?: string | null
          external_id?: string
          id?: string
          place_slug?: string
          published_at?: string | null
          retrieved_at?: string
          source_id?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "official_alerts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "official_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      official_facts: {
        Row: {
          external_id: string
          id: string
          kind: string
          payload: NonNullable<Json>
          place_slug: string
          retrieved_on: string
          source_id: string
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          external_id: string
          id?: string
          kind: string
          payload?: NonNullable<Json>
          place_slug: string
          retrieved_on: string
          source_id: string
          source_url?: string | null
        }
        Update: {
          external_id?: string
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          place_slug?: string
          retrieved_on?: string
          source_id?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "official_facts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "official_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      official_media: {
        Row: {
          alt: string | null
          caption: string | null
          copyright_flag: boolean
          credit: string | null
          id: string
          place_slug: string
          retrieved_on: string
          source_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          caption?: string | null
          copyright_flag?: boolean
          credit?: string | null
          id?: string
          place_slug: string
          retrieved_on: string
          source_id: string
          url: string
        }
        Update: {
          alt?: string | null
          caption?: string | null
          copyright_flag?: boolean
          credit?: string | null
          id?: string
          place_slug?: string
          retrieved_on?: string
          source_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "official_media_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "official_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      official_place_map: {
        Row: {
          confidence: string
          created_at: string
          external_id: string
          matched_by: string
          place_slug: string
          reviewed: boolean
          source_id: string
        }
        ComputedFields: never
        Insert: {
          confidence: string
          created_at?: string
          external_id: string
          matched_by: string
          place_slug: string
          reviewed?: boolean
          source_id: string
        }
        Update: {
          confidence?: string
          created_at?: string
          external_id?: string
          matched_by?: string
          place_slug?: string
          reviewed?: boolean
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "official_place_map_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "official_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      official_sources: {
        Row: {
          attribution: string | null
          id: string
          licence: string | null
          name: string
          refresh_interval: string | null
          terms_url: string | null
          verified_on: string | null
        }
        ComputedFields: never
        Insert: {
          attribution?: string | null
          id: string
          licence?: string | null
          name: string
          refresh_interval?: string | null
          terms_url?: string | null
          verified_on?: string | null
        }
        Update: {
          attribution?: string | null
          id?: string
          licence?: string | null
          name?: string
          refresh_interval?: string | null
          terms_url?: string | null
          verified_on?: string | null
        }
        Relationships: []
      }
      pin_assets: {
        Row: {
          channel: string
          created_at: string
          description: string | null
          feed: string
          image_url: string
          key: string
          kind: string
          link: string | null
          release_at: string
          template_version: number
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          description?: string | null
          feed: string
          image_url: string
          key: string
          kind: string
          link?: string | null
          release_at?: string
          template_version?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          description?: string | null
          feed?: string
          image_url?: string
          key?: string
          kind?: string
          link?: string | null
          release_at?: string
          template_version?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      regions: {
        Row: {
          country_code: string
          created_at: string
          id: string
          intro: string | null
          name: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_code: string
          created_at?: string
          id?: string
          intro?: string | null
          name: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          country_code?: string
          created_at?: string
          id?: string
          intro?: string | null
          name?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      saved_plans: {
        Row: {
          created_at: string
          destination_slug: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_slug: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          destination_slug?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      seo_landing_pages: {
        Row: {
          canonical_url: string | null
          content_sections: NonNullable<Json>
          content_status: Database["public"]["Enums"]["landing_content_status"]
          cover_image: string | null
          cover_photo_credit: string | null
          cover_photo_license: string | null
          cover_photo_source: string | null
          created_at: string
          destination_id: string
          id: string
          indexable: boolean
          intro_content: string | null
          inventory_filter: Json | null
          inventory_requirements: NonNullable<Json>
          keyword_difficulty: number | null
          last_content_reviewed_at: string | null
          noindex_reason: string | null
          page_type: Database["public"]["Enums"]["landing_page_type"]
          path: string
          priority: number
          published_at: string | null
          schema_version: number
          search_volume: number | null
          seo_description: string | null
          seo_title: string | null
          status: Database["public"]["Enums"]["landing_publication_status"]
          target_keyword: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          content_sections?: NonNullable<Json>
          content_status?: Database["public"]["Enums"]["landing_content_status"]
          cover_image?: string | null
          cover_photo_credit?: string | null
          cover_photo_license?: string | null
          cover_photo_source?: string | null
          created_at?: string
          destination_id: string
          id?: string
          indexable?: boolean
          intro_content?: string | null
          inventory_filter?: Json | null
          inventory_requirements?: NonNullable<Json>
          keyword_difficulty?: number | null
          last_content_reviewed_at?: string | null
          noindex_reason?: string | null
          page_type: Database["public"]["Enums"]["landing_page_type"]
          path: string
          priority?: number
          published_at?: string | null
          schema_version?: number
          search_volume?: number | null
          seo_description?: string | null
          seo_title?: string | null
          status?: Database["public"]["Enums"]["landing_publication_status"]
          target_keyword?: string | null
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          content_sections?: NonNullable<Json>
          content_status?: Database["public"]["Enums"]["landing_content_status"]
          cover_image?: string | null
          cover_photo_credit?: string | null
          cover_photo_license?: string | null
          cover_photo_source?: string | null
          created_at?: string
          destination_id?: string
          id?: string
          indexable?: boolean
          intro_content?: string | null
          inventory_filter?: Json | null
          inventory_requirements?: NonNullable<Json>
          keyword_difficulty?: number | null
          last_content_reviewed_at?: string | null
          noindex_reason?: string | null
          page_type?: Database["public"]["Enums"]["landing_page_type"]
          path?: string
          priority?: number
          published_at?: string | null
          schema_version?: number
          search_volume?: number | null
          seo_description?: string | null
          seo_title?: string | null
          status?: Database["public"]["Enums"]["landing_publication_status"]
          target_keyword?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_landing_pages_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      viator_place_cache: {
        Row: {
          fetched_at: string
          items: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          items?: NonNullable<Json>
          slug: string
        }
        Update: {
          fetched_at?: string
          items?: NonNullable<Json>
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      official_alerts_live: {
        Row: {
          attribution: string | null
          category: string | null
          description: string | null
          external_id: string | null
          place_slug: string | null
          published_at: string | null
          retrieved_at: string | null
          source_id: string | null
          source_name: string | null
          title: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "official_alerts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "official_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      official_media_public: {
        Row: {
          alt: string | null
          caption: string | null
          credit: string | null
          licence: string | null
          place_slug: string | null
          retrieved_on: string | null
          source_id: string | null
          source_name: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "official_media_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "official_sources"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      save_trip_plan: {
        Args: { p_destination_slug: string; p_email: string }
        Returns: undefined
      }
    }
    Enums: {
      landing_content_status: "draft" | "ready" | "published"
      landing_page_type:
        | "destination"
        | "camping"
        | "rv_rental"
        | "glamping"
        | "trip_planner"
        | "lodging"
        | "activities"
        | "transportation"
        | "other"
        | "cabins"
        | "rv_parks"
        | "hotels"
        | "things_to_do"
        | "hiking"
        | "best_time"
        | "near_city"
      landing_publication_status: "draft" | "published" | "archived"
      offer_category:
        | "stay"
        | "rv_rental"
        | "gear_rental"
        | "gear_purchase"
        | "activity"
        | "insurance"
        | "esim"
        | "offline_maps"
        | "car_rental"
        | "travel_card"
        | "park_pass"
      permit_level: "high" | "moderate" | "none"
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
      landing_content_status: ["draft", "ready", "published"],
      landing_page_type: [
        "destination",
        "camping",
        "rv_rental",
        "glamping",
        "trip_planner",
        "lodging",
        "activities",
        "transportation",
        "other",
        "cabins",
        "rv_parks",
        "hotels",
        "things_to_do",
        "hiking",
        "best_time",
        "near_city",
      ],
      landing_publication_status: ["draft", "published", "archived"],
      offer_category: [
        "stay",
        "rv_rental",
        "gear_rental",
        "gear_purchase",
        "activity",
        "insurance",
        "esim",
        "offline_maps",
        "car_rental",
        "travel_card",
        "park_pass",
      ],
      permit_level: ["high", "moderate", "none"],
    },
  },
} as const
