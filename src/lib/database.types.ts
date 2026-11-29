
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "chapters": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"position": number,"status": Database["public"]['Enums']["chapter_status"],"title": string,"unit_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"position"?: number,"status"?: Database["public"]['Enums']["chapter_status"],"title": string,"unit_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"position"?: number,"status"?: Database["public"]['Enums']["chapter_status"],"title"?: string,"unit_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapters_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"files": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"id": string,"kind": Database["public"]['Enums']["file_kind"],"mime_type": string | null,"name": string,"size_bytes": number | null,"storage_path": string | null,"unit_id": string,"url": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"mime_type"?: string | null,"name": string,"size_bytes"?: number | null,"storage_path"?: string | null,"unit_id": string,"url"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"mime_type"?: string | null,"name"?: string,"size_bytes"?: number | null,"storage_path"?: string | null,"unit_id"?: string,"url"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "files_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "files_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"flashcards": {
                  Row: {
                    "archived_at": string | null,"back": string,"chapter_id": string,"created_at": string,"difficulty": number,"due": string,"elapsed_days": number,"front": string,"id": string,"lapses": number,"last_review": string | null,"learning_steps": number,"reps": number,"scheduled_days": number,"stability": number,"state": number,"topic_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"back": string,"chapter_id": string,"created_at"?: string,"difficulty"?: number,"due"?: string,"elapsed_days"?: number,"front": string,"id"?: string,"lapses"?: number,"last_review"?: string | null,"learning_steps"?: number,"reps"?: number,"scheduled_days"?: number,"stability"?: number,"state"?: number,"topic_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"back"?: string,"chapter_id"?: string,"created_at"?: string,"difficulty"?: number,"due"?: string,"elapsed_days"?: number,"front"?: string,"id"?: string,"lapses"?: number,"last_review"?: string | null,"learning_steps"?: number,"reps"?: number,"scheduled_days"?: number,"stability"?: number,"state"?: number,"topic_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "flashcards_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flashcards_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"mistakes": {
                  Row: {
                    "correct_streak": number,"created_at": string,"due_at": string,"id": string,"last_answer": string | null,"last_wrong_at": string,"question_id": string,"resolved_at": string | null,"user_id": string,"wrong_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "correct_streak"?: number,"created_at"?: string,"due_at"?: string,"id"?: string,"last_answer"?: string | null,"last_wrong_at"?: string,"question_id": string,"resolved_at"?: string | null,"user_id"?: string,"wrong_count"?: number
                  }
                  Update: {
                    "correct_streak"?: number,"created_at"?: string,"due_at"?: string,"id"?: string,"last_answer"?: string | null,"last_wrong_at"?: string,"question_id"?: string,"resolved_at"?: string | null,"user_id"?: string,"wrong_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "mistakes_question_id_fkey"
      columns: ["question_id"]
isOneToOne: true
      referencedRelation: "questions"
      referencedColumns: ["id"]
    }
                  ]
                },"question_attempts": {
                  Row: {
                    "answer": string | null,"correct": boolean,"created_at": string,"id": string,"question_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string | null,"correct": boolean,"created_at"?: string,"id"?: string,"question_id": string,"user_id"?: string
                  }
                  Update: {
                    "answer"?: string | null,"correct"?: boolean,"created_at"?: string,"id"?: string,"question_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_attempts_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    }
                  ]
                },"questions": {
                  Row: {
                    "archived_at": string | null,"chapter_id": string,"created_at": string,"id": string,"marks": number | null,"question": string,"solution": string,"source": string | null,"topic_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"chapter_id": string,"created_at"?: string,"id"?: string,"marks"?: number | null,"question": string,"solution"?: string,"source"?: string | null,"topic_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"chapter_id"?: string,"created_at"?: string,"id"?: string,"marks"?: number | null,"question"?: string,"solution"?: string,"source"?: string | null,"topic_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"review_logs": {
                  Row: {
                    "created_at": string,"difficulty": number,"due": string,"elapsed_days": number,"flashcard_id": string,"id": string,"last_elapsed_days": number,"learning_steps": number,"rating": number,"reviewed_at": string,"scheduled_days": number,"stability": number,"state": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"difficulty": number,"due": string,"elapsed_days": number,"flashcard_id": string,"id": string,"last_elapsed_days": number,"learning_steps"?: number,"rating": number,"reviewed_at": string,"scheduled_days": number,"stability": number,"state": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"difficulty"?: number,"due"?: string,"elapsed_days"?: number,"flashcard_id"?: string,"id"?: string,"last_elapsed_days"?: number,"learning_steps"?: number,"rating"?: number,"reviewed_at"?: string,"scheduled_days"?: number,"stability"?: number,"state"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_logs_flashcard_id_fkey"
      columns: ["flashcard_id"]
isOneToOne: false
      referencedRelation: "flashcards"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "max_upload_mb": number,"pomodoro_break_min": number,"pomodoro_focus_min": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "max_upload_mb"?: number,"pomodoro_break_min"?: number,"pomodoro_focus_min"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "max_upload_mb"?: number,"pomodoro_break_min"?: number,"pomodoro_focus_min"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"study_sessions": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"ended_at": string,"focus_minutes": number,"id": string,"mode": string,"started_at": string,"unit_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"ended_at"?: string,"focus_minutes": number,"id"?: string,"mode"?: string,"started_at": string,"unit_id"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"ended_at"?: string,"focus_minutes"?: number,"id"?: string,"mode"?: string,"started_at"?: string,"unit_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_sessions_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_sessions_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"topics": {
                  Row: {
                    "archived_at": string | null,"chapter_id": string,"created_at": string,"id": string,"position": number,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"chapter_id": string,"created_at"?: string,"id"?: string,"position"?: number,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"chapter_id"?: string,"created_at"?: string,"id"?: string,"position"?: number,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "topics_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    }
                  ]
                },"unit_cats": {
                  Row: {
                    "created_at": string,"date": string,"id": string,"title": string,"unit_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"id"?: string,"title"?: string,"unit_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"id"?: string,"title"?: string,"unit_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "unit_cats_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"units": {
                  Row: {
                    "archived_at": string | null,"code": string | null,"colour": string,"created_at": string,"credit_weight": number,"exam_date": string | null,"id": string,"lecturer": string | null,"name": string,"position": number,"semester": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"code"?: string | null,"colour"?: string,"created_at"?: string,"credit_weight"?: number,"exam_date"?: string | null,"id"?: string,"lecturer"?: string | null,"name": string,"position"?: number,"semester"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"code"?: string | null,"colour"?: string,"created_at"?: string,"credit_weight"?: number,"exam_date"?: string | null,"id"?: string,"lecturer"?: string | null,"name"?: string,"position"?: number,"semester"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "owns_chapter":
{ Args: { "c": string }; Returns: boolean
                           },
"owns_flashcard":
{ Args: { "f": string }; Returns: boolean
                           },
"owns_question":
{ Args: { "q": string }; Returns: boolean
                           },
"owns_unit":
{ Args: { "u": string }; Returns: boolean
                           },
"seed_user":
{ Args: { "uid": string }; Returns: undefined
                           }
          }
          Enums: {
            "chapter_status": "not_started"|"learning"|"revising"|"mastered","file_kind": "file"|"link"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "chapter_status": ["not_started", "learning", "revising", "mastered"],"file_kind": ["file", "link"]
          }
        }
} as const
