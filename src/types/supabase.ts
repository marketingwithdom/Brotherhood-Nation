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
      chapters: {
        Row: {
          city: string | null
          created_at: string | null
          id: string
          name: string
          org_id: string | null
          region: string | null
          slug: string
          state: string | null
          status: string | null
          visibility: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string | null
          id?: string
          name: string
          org_id?: string | null
          region?: string | null
          slug: string
          state?: string | null
          status?: string | null
          visibility?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string | null
          id?: string
          name?: string
          org_id?: string | null
          region?: string | null
          slug?: string
          state?: string | null
          status?: string | null
          visibility?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapters_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_rsvps: {
        Row: {
          created_at: string | null
          event_id: string
          status: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          event_id: string
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          event_id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          chapter_id: string | null
          created_at: string | null
          description: string | null
          end_time: string | null
          id: string
          location: string | null
          start_time: string
          title: string
          type: string | null
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          end_time?: string | null
          id?: string
          location?: string | null
          start_time: string
          title: string
          type?: string | null
        }
        Update: {
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          end_time?: string | null
          id?: string
          location?: string | null
          start_time?: string
          title?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      license_applications: {
        Row: {
          city_region: string | null
          created_at: string | null
          id: string
          status: string | null
          user_id: string | null
        }
        Insert: {
          city_region?: string | null
          created_at?: string | null
          id?: string
          status?: string | null
          user_id?: string | null
        }
        Update: {
          city_region?: string | null
          created_at?: string | null
          id?: string
          status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "license_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          chapter_id: string | null
          created_at: string | null
          follow_up_action: string | null
          id: string
          notes: string | null
          receiver_id: string | null
          requester_id: string | null
          scheduled_at: string | null
          status: string | null
          type: string | null
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string | null
          follow_up_action?: string | null
          id?: string
          notes?: string | null
          receiver_id?: string | null
          requester_id?: string | null
          scheduled_at?: string | null
          status?: string | null
          type?: string | null
        }
        Update: {
          chapter_id?: string | null
          created_at?: string | null
          follow_up_action?: string | null
          id?: string
          notes?: string | null
          receiver_id?: string | null
          requester_id?: string | null
          scheduled_at?: string | null
          status?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meetings_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          author_id: string | null
          chapter_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_approved: boolean | null
          requires_review: boolean | null
          status: string | null
          type: string | null
        }
        Insert: {
          author_id?: string | null
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_approved?: boolean | null
          requires_review?: boolean | null
          status?: string | null
          type?: string | null
        }
        Update: {
          author_id?: string | null
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_approved?: boolean | null
          requires_review?: boolean | null
          status?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          advisor_interest: boolean | null
          bio: string | null
          business_name: string | null
          city: string | null
          created_at: string | null
          full_name: string | null
          goals: string[] | null
          id: string
          industry: string | null
          job_title: string | null
          linkedin_url: string | null
          mentorship_interest: boolean | null
          national_visibility: boolean | null
          needs: string[] | null
          profile_photo_url: string | null
          skills: string[] | null
          startup_interests: string[] | null
          state: string | null
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          advisor_interest?: boolean | null
          bio?: string | null
          business_name?: string | null
          city?: string | null
          created_at?: string | null
          full_name?: string | null
          goals?: string[] | null
          id: string
          industry?: string | null
          job_title?: string | null
          linkedin_url?: string | null
          mentorship_interest?: boolean | null
          national_visibility?: boolean | null
          needs?: string[] | null
          profile_photo_url?: string | null
          skills?: string[] | null
          startup_interests?: string[] | null
          state?: string | null
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          advisor_interest?: boolean | null
          bio?: string | null
          business_name?: string | null
          city?: string | null
          created_at?: string | null
          full_name?: string | null
          goals?: string[] | null
          id?: string
          industry?: string | null
          job_title?: string | null
          linkedin_url?: string | null
          mentorship_interest?: boolean | null
          national_visibility?: boolean | null
          needs?: string[] | null
          profile_photo_url?: string | null
          skills?: string[] | null
          startup_interests?: string[] | null
          state?: string | null
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          business_model: string | null
          chapter_id: string | null
          created_at: string | null
          description: string | null
          id: string
          leader_id: string | null
          name: string
          problem: string | null
          solution: string | null
          status: string | null
          visibility: string | null
        }
        Insert: {
          business_model?: string | null
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          leader_id?: string | null
          name: string
          problem?: string | null
          solution?: string | null
          status?: string | null
          visibility?: string | null
        }
        Update: {
          business_model?: string | null
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          leader_id?: string | null
          name?: string
          problem?: string | null
          solution?: string | null
          status?: string | null
          visibility?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_leader_id_fkey"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          chapter_id: string | null
          created_at: string | null
          description: string | null
          estimated_value: number | null
          follow_up_date: string | null
          id: string
          notes: string | null
          outcome: string | null
          receiver_id: string | null
          sender_id: string | null
          status: string | null
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          estimated_value?: number | null
          follow_up_date?: string | null
          id?: string
          notes?: string | null
          outcome?: string | null
          receiver_id?: string | null
          sender_id?: string | null
          status?: string | null
        }
        Update: {
          chapter_id?: string | null
          created_at?: string | null
          description?: string | null
          estimated_value?: number | null
          follow_up_date?: string | null
          id?: string
          notes?: string | null
          outcome?: string | null
          receiver_id?: string | null
          sender_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referrals_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          chapter_id: string | null
          created_at: string | null
          id: string
          org_id: string | null
          role: Database["public"]["Enums"]["user_role_type"]
          user_id: string | null
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string | null
          id?: string
          org_id?: string | null
          role: Database["public"]["Enums"]["user_role_type"]
          user_id?: string | null
        }
        Update: {
          chapter_id?: string | null
          created_at?: string | null
          id?: string
          org_id?: string | null
          role?: Database["public"]["Enums"]["user_role_type"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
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
      [_ in never]: never
    }
    Enums: {
      user_role_type:
        | "platform_admin"
        | "affiliate"
        | "chapter_leader"
        | "member"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
