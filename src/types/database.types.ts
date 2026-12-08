import type { UserRole } from './auth.types';
import type { IssueCategory, IssuePriority, IssueStatus } from './issue.types';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          student_id: string | null;
          department_id: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: UserRole;
          student_id?: string | null;
          department_id?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          role?: UserRole;
          student_id?: string | null;
          department_id?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      departments: {
        Row: {
          id: string;
          name: string;
          code: string;
          contact_email: string | null;
          sla_target_hours: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          contact_email?: string | null;
          sla_target_hours?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          code?: string;
          contact_email?: string | null;
          sla_target_hours?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      complaints: {
        Row: {
          id: string;
          ticket_code: string;
          title: string;
          description: string;
          category: IssueCategory;
          priority: IssuePriority;
          status: IssueStatus;
          reporter_id: string;
          assigned_department_id: string | null;
          assigned_to_id: string | null;
          location_building: string;
          location_detail: string | null;
          people_affected: number;
          resolution_notes: string | null;
          attachment_urls: string[];
          ai_confidence: number | null;
          ai_priority_score: number | null;
          ai_summary: string | null;
          sla_due_at: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ticket_code?: string;
          title: string;
          description: string;
          category?: IssueCategory;
          priority?: IssuePriority;
          status?: IssueStatus;
          reporter_id: string;
          assigned_department_id?: string | null;
          assigned_to_id?: string | null;
          location_building: string;
          location_detail?: string | null;
          people_affected?: number;
          resolution_notes?: string | null;
          attachment_urls?: string[];
          ai_confidence?: number | null;
          ai_priority_score?: number | null;
          ai_summary?: string | null;
          sla_due_at?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          category?: IssueCategory;
          priority?: IssuePriority;
          status?: IssueStatus;
          assigned_department_id?: string | null;
          assigned_to_id?: string | null;
          location_building?: string;
          location_detail?: string | null;
          people_affected?: number;
          resolution_notes?: string | null;
          attachment_urls?: string[];
          ai_confidence?: number | null;
          ai_priority_score?: number | null;
          ai_summary?: string | null;
          sla_due_at?: string | null;
          resolved_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      complaint_updates: {
        Row: {
          id: string;
          complaint_id: string;
          author_id: string;
          previous_status: IssueStatus | null;
          new_status: IssueStatus | null;
          body: string;
          is_internal: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          complaint_id: string;
          author_id: string;
          previous_status?: IssueStatus | null;
          new_status?: IssueStatus | null;
          body: string;
          is_internal?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          is_internal?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<string, never>;
        Returns: UserRole;
      };
      current_user_department_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      list_duplicate_check_candidates: {
        Args: Record<string, never>;
        Returns: Array<{
          id: string;
          ticket_code: string;
          title: string;
          category: IssueCategory;
          location_building: string;
          location_detail: string | null;
          status: IssueStatus;
          created_at: string;
        }>;
      };
    };
    Enums: {
      user_role: UserRole;
      complaint_status: IssueStatus;
      complaint_priority: IssuePriority;
      complaint_category: IssueCategory;
    };
  };
}
