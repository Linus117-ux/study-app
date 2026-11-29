
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "active_sessions": {
                  Row: {
                    "broken_at": string | null,"detail": string | null,"ends_at": string,"kind": string,"lock": boolean,"started_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "broken_at"?: string | null,"detail"?: string | null,"ends_at": string,"kind": string,"lock"?: boolean,"started_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "broken_at"?: string | null,"detail"?: string | null,"ends_at"?: string,"kind"?: string,"lock"?: boolean,"started_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ai_results": {
                  Row: {
                    "cache_key": string,"created_at": string,"id": string,"input_tokens": number,"kind": string,"model": string | null,"output": NonNullable<Json>,"output_tokens": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cache_key": string,"created_at"?: string,"id"?: string,"input_tokens"?: number,"kind": string,"model"?: string | null,"output": NonNullable<Json>,"output_tokens"?: number,"user_id"?: string
                  }
                  Update: {
                    "cache_key"?: string,"created_at"?: string,"id"?: string,"input_tokens"?: number,"kind"?: string,"model"?: string | null,"output"?: NonNullable<Json>,"output_tokens"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"case_briefs": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"facts": string,"holding": string,"id": string,"issue": string,"name": string,"notes": string | null,"rule": string,"unit_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"facts"?: string,"holding"?: string,"id"?: string,"issue"?: string,"name": string,"notes"?: string | null,"rule"?: string,"unit_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"facts"?: string,"holding"?: string,"id"?: string,"issue"?: string,"name"?: string,"notes"?: string | null,"rule"?: string,"unit_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "case_briefs_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "case_briefs_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "case_briefs_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"channel_sessions": {
                  Row: {
                    "created_at": string,"ended_at": string,"id": string,"kind": string,"minutes": number,"started_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ended_at"?: string,"id": string,"kind": string,"minutes": number,"started_at": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"ended_at"?: string,"id"?: string,"kind"?: string,"minutes"?: number,"started_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"channel_stats": {
                  Row: {
                    "day": string,"subscribers": number | null,"user_id": string,"videos": number | null,"views": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"subscribers"?: number | null,"user_id"?: string,"videos"?: number | null,"views"?: number | null
                  }
                  Update: {
                    "day"?: string,"subscribers"?: number | null,"user_id"?: string,"videos"?: number | null,"views"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"chapters": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"in_scope": boolean,"position": number,"status": Database["public"]['Enums']["chapter_status"],"status_locked": boolean,"title": string,"unit_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"in_scope"?: boolean,"position"?: number,"status"?: Database["public"]['Enums']["chapter_status"],"status_locked"?: boolean,"title": string,"unit_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"in_scope"?: boolean,"position"?: number,"status"?: Database["public"]['Enums']["chapter_status"],"status_locked"?: boolean,"title"?: string,"unit_id"?: string,"updated_at"?: string,"user_id"?: string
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
                },"clips": {
                  Row: {
                    "caption": string | null,"created_at": string,"description": string | null,"hashtags": string | null,"id": string,"moment_id": string | null,"platforms": NonNullable<Json>,"position": number,"posted_at": string | null,"scheduled_at": string | null,"source_id": string | null,"status": Database["public"]['Enums']["clip_status"],"title": string,"type": Database["public"]['Enums']["clip_type"],"updated_at": string,"user_id": string,"youtube_video_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"description"?: string | null,"hashtags"?: string | null,"id"?: string,"moment_id"?: string | null,"platforms"?: NonNullable<Json>,"position"?: number,"posted_at"?: string | null,"scheduled_at"?: string | null,"source_id"?: string | null,"status"?: Database["public"]['Enums']["clip_status"],"title": string,"type"?: Database["public"]['Enums']["clip_type"],"updated_at"?: string,"user_id"?: string,"youtube_video_id"?: string | null
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"description"?: string | null,"hashtags"?: string | null,"id"?: string,"moment_id"?: string | null,"platforms"?: NonNullable<Json>,"position"?: number,"posted_at"?: string | null,"scheduled_at"?: string | null,"source_id"?: string | null,"status"?: Database["public"]['Enums']["clip_status"],"title"?: string,"type"?: Database["public"]['Enums']["clip_type"],"updated_at"?: string,"user_id"?: string,"youtube_video_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clips_moment_id_fkey"
      columns: ["moment_id"]
isOneToOne: false
      referencedRelation: "source_moments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clips_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "creator_sources"
      referencedColumns: ["id"]
    }
                  ]
                },"creator_sources": {
                  Row: {
                    "created_at": string,"creator_name": string | null,"credit_line": string | null,"id": string,"is_news": boolean,"notes": string | null,"permission": Database["public"]['Enums']["permission_status"],"platform": string | null,"status": string,"title": string | null,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"creator_name"?: string | null,"credit_line"?: string | null,"id"?: string,"is_news"?: boolean,"notes"?: string | null,"permission"?: Database["public"]['Enums']["permission_status"],"platform"?: string | null,"status"?: string,"title"?: string | null,"url": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"creator_name"?: string | null,"credit_line"?: string | null,"id"?: string,"is_news"?: boolean,"notes"?: string | null,"permission"?: Database["public"]['Enums']["permission_status"],"platform"?: string | null,"status"?: string,"title"?: string | null,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"creator_templates": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"kind": string,"name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"kind": string,"name": string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"device_tokens": {
                  Row: {
                    "created_at": string,"id": string,"last_seen_at": string | null,"name": string,"token_hash": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name": string,"token_hash": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name"?: string,"token_hash"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"files": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"extracted_text": string | null,"id": string,"kind": Database["public"]['Enums']["file_kind"],"mime_type": string | null,"name": string,"search": unknown,"size_bytes": number | null,"storage_path": string | null,"summary": string | null,"text_source": string | null,"transcript_segments": Json | null,"unit_id": string,"url": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"extracted_text"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"mime_type"?: string | null,"name": string,"search"?: never,"size_bytes"?: number | null,"storage_path"?: string | null,"summary"?: string | null,"text_source"?: string | null,"transcript_segments"?: Json | null,"unit_id": string,"url"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"extracted_text"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"mime_type"?: string | null,"name"?: string,"search"?: never,"size_bytes"?: number | null,"storage_path"?: string | null,"summary"?: string | null,"text_source"?: string | null,"transcript_segments"?: Json | null,"unit_id"?: string,"url"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "files_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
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
                    "ai_generated": boolean,"archived_at": string | null,"back": string,"chapter_id": string,"created_at": string,"difficulty": number,"due": string,"elapsed_days": number,"front": string,"id": string,"lapses": number,"last_review": string | null,"learning_steps": number,"reps": number,"scheduled_days": number,"search": unknown,"source_file_id": string | null,"stability": number,"state": number,"topic_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_generated"?: boolean,"archived_at"?: string | null,"back": string,"chapter_id": string,"created_at"?: string,"difficulty"?: number,"due"?: string,"elapsed_days"?: number,"front": string,"id"?: string,"lapses"?: number,"last_review"?: string | null,"learning_steps"?: number,"reps"?: number,"scheduled_days"?: number,"search"?: never,"source_file_id"?: string | null,"stability"?: number,"state"?: number,"topic_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "ai_generated"?: boolean,"archived_at"?: string | null,"back"?: string,"chapter_id"?: string,"created_at"?: string,"difficulty"?: number,"due"?: string,"elapsed_days"?: number,"front"?: string,"id"?: string,"lapses"?: number,"last_review"?: string | null,"learning_steps"?: number,"reps"?: number,"scheduled_days"?: number,"search"?: never,"source_file_id"?: string | null,"stability"?: number,"state"?: number,"topic_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "flashcards_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "flashcards_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flashcards_source_file_id_fkey"
      columns: ["source_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flashcards_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"formulas": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"id": string,"latex": string,"note": string | null,"position": number,"title": string,"unit_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"id"?: string,"latex": string,"note"?: string | null,"position"?: number,"title": string,"unit_id": string,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"id"?: string,"latex"?: string,"note"?: string | null,"position"?: number,"title"?: string,"unit_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "formulas_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "formulas_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "formulas_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"irac_answers": {
                  Row: {
                    "application": string,"conclusion": string,"created_at": string,"feedback": Json | null,"id": string,"issue": string,"prompt": string,"rule": string,"unit_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "application"?: string,"conclusion"?: string,"created_at"?: string,"feedback"?: Json | null,"id"?: string,"issue"?: string,"prompt": string,"rule"?: string,"unit_id": string,"user_id"?: string
                  }
                  Update: {
                    "application"?: string,"conclusion"?: string,"created_at"?: string,"feedback"?: Json | null,"id"?: string,"issue"?: string,"prompt"?: string,"rule"?: string,"unit_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "irac_answers_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"mastery_snapshots": {
                  Row: {
                    "chapter_id": string,"day": string,"mastery": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"day": string,"mastery": number,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string,"day"?: string,"mastery"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mastery_snapshots_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "mastery_snapshots_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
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
                },"plan_days": {
                  Row: {
                    "created_at": string,"day": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"plan_items": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"day": string,"done_minutes": number,"id": string,"kind": string,"minutes": number,"position": number,"reason": string | null,"status": string,"unit_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"day": string,"done_minutes"?: number,"id"?: string,"kind": string,"minutes": number,"position"?: number,"reason"?: string | null,"status"?: string,"unit_id"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"day"?: string,"done_minutes"?: number,"id"?: string,"kind"?: string,"minutes"?: number,"position"?: number,"reason"?: string | null,"status"?: string,"unit_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_items_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "plan_items_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_items_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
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
                    "ai_generated": boolean,"answer": string | null,"archived_at": string | null,"chapter_id": string,"created_at": string,"difficulty": string | null,"id": string,"marks": number | null,"options": Json | null,"question": string,"search": unknown,"solution": string,"source": string | null,"source_file_id": string | null,"topic_id": string | null,"type": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_generated"?: boolean,"answer"?: string | null,"archived_at"?: string | null,"chapter_id": string,"created_at"?: string,"difficulty"?: string | null,"id"?: string,"marks"?: number | null,"options"?: Json | null,"question": string,"search"?: never,"solution"?: string,"source"?: string | null,"source_file_id"?: string | null,"topic_id"?: string | null,"type"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "ai_generated"?: boolean,"answer"?: string | null,"archived_at"?: string | null,"chapter_id"?: string,"created_at"?: string,"difficulty"?: string | null,"id"?: string,"marks"?: number | null,"options"?: Json | null,"question"?: string,"search"?: never,"solution"?: string,"source"?: string | null,"source_file_id"?: string | null,"topic_id"?: string | null,"type"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "questions_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_source_file_id_fkey"
      columns: ["source_file_id"]
isOneToOne: false
      referencedRelation: "files"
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
                },"screen_time_usage": {
                  Row: {
                    "created_at": string,"day": string,"id": string,"minutes": number,"source": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"id"?: string,"minutes": number,"source"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"id"?: string,"minutes"?: number,"source"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings": {
                  Row: {
                    "allowed_sites": (string)[],"auto_dnd": boolean,"bedtime_end": string,"bedtime_start": string,"blocked_apps": (string)[],"blocked_sites": (string)[],"blocking_mode": string,"calendar_token": string,"channel_daily_min": number,"creator_unlock_minutes": number,"daily_minutes": number,"earn_minutes_per_hour": number,"edit_days": (number)[],"exam_bedtime_start": string,"exam_week_channel_min": number,"lock_phrase": string,"max_upload_mb": number,"phone_down_challenge": boolean,"pomodoro_break_min": number,"pomodoro_focus_min": number,"research_cap_min": number,"timezone": string,"updated_at": string,"user_id": string,"weekly_goal_chapters": number,"weekly_goal_hours": number,"youtube_channel_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "allowed_sites"?: (string)[],"auto_dnd"?: boolean,"bedtime_end"?: string,"bedtime_start"?: string,"blocked_apps"?: (string)[],"blocked_sites"?: (string)[],"blocking_mode"?: string,"calendar_token"?: string,"channel_daily_min"?: number,"creator_unlock_minutes"?: number,"daily_minutes"?: number,"earn_minutes_per_hour"?: number,"edit_days"?: (number)[],"exam_bedtime_start"?: string,"exam_week_channel_min"?: number,"lock_phrase"?: string,"max_upload_mb"?: number,"phone_down_challenge"?: boolean,"pomodoro_break_min"?: number,"pomodoro_focus_min"?: number,"research_cap_min"?: number,"timezone"?: string,"updated_at"?: string,"user_id"?: string,"weekly_goal_chapters"?: number,"weekly_goal_hours"?: number,"youtube_channel_id"?: string | null
                  }
                  Update: {
                    "allowed_sites"?: (string)[],"auto_dnd"?: boolean,"bedtime_end"?: string,"bedtime_start"?: string,"blocked_apps"?: (string)[],"blocked_sites"?: (string)[],"blocking_mode"?: string,"calendar_token"?: string,"channel_daily_min"?: number,"creator_unlock_minutes"?: number,"daily_minutes"?: number,"earn_minutes_per_hour"?: number,"edit_days"?: (number)[],"exam_bedtime_start"?: string,"exam_week_channel_min"?: number,"lock_phrase"?: string,"max_upload_mb"?: number,"phone_down_challenge"?: boolean,"pomodoro_break_min"?: number,"pomodoro_focus_min"?: number,"research_cap_min"?: number,"timezone"?: string,"updated_at"?: string,"user_id"?: string,"weekly_goal_chapters"?: number,"weekly_goal_hours"?: number,"youtube_channel_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"source_moments": {
                  Row: {
                    "created_at": string,"end_seconds": number | null,"id": string,"note": string | null,"source_id": string,"start_seconds": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_seconds"?: number | null,"id"?: string,"note"?: string | null,"source_id": string,"start_seconds": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"end_seconds"?: number | null,"id"?: string,"note"?: string | null,"source_id"?: string,"start_seconds"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "source_moments_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "creator_sources"
      referencedColumns: ["id"]
    }
                  ]
                },"study_sessions": {
                  Row: {
                    "chapter_id": string | null,"created_at": string,"ended_at": string,"focus_minutes": number,"id": string,"mode": string,"plan_item_id": string | null,"started_at": string,"unit_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"created_at"?: string,"ended_at"?: string,"focus_minutes": number,"id"?: string,"mode"?: string,"plan_item_id"?: string | null,"started_at": string,"unit_id"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "chapter_id"?: string | null,"created_at"?: string,"ended_at"?: string,"focus_minutes"?: number,"id"?: string,"mode"?: string,"plan_item_id"?: string | null,"started_at"?: string,"unit_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_sessions_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
      foreignKeyName: "study_sessions_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_sessions_plan_item_id_fkey"
      columns: ["plan_item_id"]
isOneToOne: false
      referencedRelation: "plan_items"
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
      referencedRelation: "chapter_progress"
      referencedColumns: ["chapter_id"]
    },{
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
            "chapter_progress": {
                  Row: {
                    "attempted": number | null,"chapter_id": string,"due_cards": number | null,"mastery": number | null,"n_cards": number | null,"n_questions": number | null,"unit_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "chapters_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "calendar_events":
{ Args: { "token": string }; Returns: {
              "kind": string,"minutes": number,"starts_on": string,"title": string,"uid": string
            }[]
                           },
"compute_enforcement":
{ Args: { "uid": string }; Returns: Json
                           },
"device_break_session":
{ Args: { "p_token": string }; Returns: Json
                           },
"device_report_usage":
{ Args: { "p_minutes": number,"p_token": string }; Returns: Json
                           },
"device_start_free_time":
{ Args: { "p_minutes": number,"p_token": string }; Returns: Json
                           },
"device_state":
{ Args: { "p_token": string }; Returns: Json
                           },
"device_user":
{ Args: { "p_token": string }; Returns: string
                           },
"my_enforcement":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"owns_chapter":
{ Args: { "c": string }; Returns: boolean
                           },
"owns_flashcard":
{ Args: { "f": string }; Returns: boolean
                           },
"owns_question":
{ Args: { "q": string }; Returns: boolean
                           },
"owns_source":
{ Args: { "s": string }; Returns: boolean
                           },
"owns_unit":
{ Args: { "u": string }; Returns: boolean
                           },
"refresh_chapter_status":
{ Args: { "ch": string }; Returns: undefined
                           },
"search_all":
{ Args: { "q": string }; Returns: {
              "chapter_id": string,"id": string,"kind": string,"rank": number,"snippet": string,"title": string,"unit_id": string
            }[]
                           },
"seed_user":
{ Args: { "uid": string }; Returns: undefined
                           }
          }
          Enums: {
            "chapter_status": "not_started"|"learning"|"revising"|"mastered","clip_status": "found"|"clipped"|"edited"|"captioned"|"posted","clip_type": "news"|"leak"|"gameplay"|"reaction"|"trailer"|"other","file_kind": "file"|"link","permission_status": "unknown"|"requested"|"granted"|"denied"|"not_needed"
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
            "chapter_status": ["not_started", "learning", "revising", "mastered"],"clip_status": ["found", "clipped", "edited", "captioned", "posted"],"clip_type": ["news", "leak", "gameplay", "reaction", "trailer", "other"],"file_kind": ["file", "link"],"permission_status": ["unknown", "requested", "granted", "denied", "not_needed"]
          }
        }
} as const
