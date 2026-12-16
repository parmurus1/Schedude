
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_credentials": {
                  Row: {
                    "key_ciphertext": string,"key_hint": string | null,"provider": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key_ciphertext": string,"key_hint"?: string | null,"provider": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "key_ciphertext"?: string,"key_hint"?: string | null,"provider"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"body_measurements": {
                  Row: {
                    "arm_cm": number | null,"chest_cm": number | null,"created_at": string,"date": string,"id": string,"notes": string | null,"photo_path": string | null,"thigh_cm": number | null,"user_id": string,"waist_cm": number | null,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arm_cm"?: number | null,"chest_cm"?: number | null,"created_at"?: string,"date": string,"id"?: string,"notes"?: string | null,"photo_path"?: string | null,"thigh_cm"?: number | null,"user_id"?: string,"waist_cm"?: number | null,"weight_kg"?: number | null
                  }
                  Update: {
                    "arm_cm"?: number | null,"chest_cm"?: number | null,"created_at"?: string,"date"?: string,"id"?: string,"notes"?: string | null,"photo_path"?: string | null,"thigh_cm"?: number | null,"user_id"?: string,"waist_cm"?: number | null,"weight_kg"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"daily_wins": {
                  Row: {
                    "created_at": string,"date": string,"done": boolean,"id": string,"position": number,"text": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"done"?: boolean,"id"?: string,"position": number,"text"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"done"?: boolean,"id"?: string,"position"?: number,"text"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"events": {
                  Row: {
                    "all_day": boolean,"created_at": string,"end_at": string,"id": string,"location": string | null,"notes": string | null,"start_at": string,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "all_day"?: boolean,"created_at"?: string,"end_at": string,"id"?: string,"location"?: string | null,"notes"?: string | null,"start_at": string,"title": string,"user_id"?: string
                  }
                  Update: {
                    "all_day"?: boolean,"created_at"?: string,"end_at"?: string,"id"?: string,"location"?: string | null,"notes"?: string | null,"start_at"?: string,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"exercises": {
                  Row: {
                    "cues": string,"equipment": string | null,"group_slug": string,"level": number,"name": string,"pattern": string,"slug": string,"unilateral": boolean,"unit": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cues"?: string,"equipment"?: string | null,"group_slug": string,"level": number,"name": string,"pattern": string,"slug": string,"unilateral"?: boolean,"unit"?: string
                  }
                  Update: {
                    "cues"?: string,"equipment"?: string | null,"group_slug"?: string,"level"?: number,"name"?: string,"pattern"?: string,"slug"?: string,"unilateral"?: boolean,"unit"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fin_bills": {
                  Row: {
                    "amount": number,"category_id": string | null,"created_at": string,"due_date": string,"id": string,"name": string,"paid_at": string | null,"pot_id": string | null,"recurrence": string,"remind_days_before": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category_id"?: string | null,"created_at"?: string,"due_date": string,"id"?: string,"name": string,"paid_at"?: string | null,"pot_id"?: string | null,"recurrence"?: string,"remind_days_before"?: number,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"category_id"?: string | null,"created_at"?: string,"due_date"?: string,"id"?: string,"name"?: string,"paid_at"?: string | null,"pot_id"?: string | null,"recurrence"?: string,"remind_days_before"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fin_bills_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "fin_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fin_bills_pot_id_fkey"
      columns: ["pot_id"]
isOneToOne: false
      referencedRelation: "fin_pot_balances"
      referencedColumns: ["pot_id"]
    },{
      foreignKeyName: "fin_bills_pot_id_fkey"
      columns: ["pot_id"]
isOneToOne: false
      referencedRelation: "fin_pots"
      referencedColumns: ["id"]
    }
                  ]
                },"fin_categories": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"icon": string,"id": string,"monthly_budget": number | null,"name": string,"position": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"icon"?: string,"id"?: string,"monthly_budget"?: number | null,"name": string,"position"?: number,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"icon"?: string,"id"?: string,"monthly_budget"?: number | null,"name"?: string,"position"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fin_income_sources": {
                  Row: {
                    "active": boolean,"amount": number,"created_at": string,"day_of_month": number | null,"id": string,"name": string,"rule": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"amount": number,"created_at"?: string,"day_of_month"?: number | null,"id"?: string,"name": string,"rule": string,"user_id"?: string
                  }
                  Update: {
                    "active"?: boolean,"amount"?: number,"created_at"?: string,"day_of_month"?: number | null,"id"?: string,"name"?: string,"rule"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fin_investment_snapshots": {
                  Row: {
                    "created_at": string,"current_value": number,"date": string,"id": string,"invested_amount": number,"investment_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_value": number,"date": string,"id"?: string,"invested_amount": number,"investment_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"current_value"?: number,"date"?: string,"id"?: string,"invested_amount"?: number,"investment_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fin_investment_snapshots_investment_id_fkey"
      columns: ["investment_id"]
isOneToOne: false
      referencedRelation: "fin_investments"
      referencedColumns: ["id"]
    }
                  ]
                },"fin_investments": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"current_value": number,"id": string,"invested_amount": number,"name": string,"notes": string | null,"start_date": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"current_value"?: number,"id"?: string,"invested_amount"?: number,"name": string,"notes"?: string | null,"start_date": string,"type"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"current_value"?: number,"id"?: string,"invested_amount"?: number,"name"?: string,"notes"?: string | null,"start_date"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fin_pots": {
                  Row: {
                    "alloc_type": string,"alloc_value": number,"archived_at": string | null,"created_at": string,"description": string | null,"id": string,"kind": string,"name": string,"position": number,"reached_at": string | null,"target_amount": number | null,"target_date": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alloc_type"?: string,"alloc_value"?: number,"archived_at"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"kind"?: string,"name": string,"position"?: number,"reached_at"?: string | null,"target_amount"?: number | null,"target_date"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "alloc_type"?: string,"alloc_value"?: number,"archived_at"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"kind"?: string,"name"?: string,"position"?: number,"reached_at"?: string | null,"target_amount"?: number | null,"target_date"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fin_transactions": {
                  Row: {
                    "amount": number,"bill_id": string | null,"category_id": string | null,"created_at": string,"date": string,"description": string | null,"group_id": string | null,"id": string,"income_month": string | null,"income_source_id": string | null,"kind": string,"pot_id": string | null,"to_pot_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"bill_id"?: string | null,"category_id"?: string | null,"created_at"?: string,"date": string,"description"?: string | null,"group_id"?: string | null,"id"?: string,"income_month"?: string | null,"income_source_id"?: string | null,"kind": string,"pot_id"?: string | null,"to_pot_id"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"bill_id"?: string | null,"category_id"?: string | null,"created_at"?: string,"date"?: string,"description"?: string | null,"group_id"?: string | null,"id"?: string,"income_month"?: string | null,"income_source_id"?: string | null,"kind"?: string,"pot_id"?: string | null,"to_pot_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fin_transactions_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "fin_bills"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fin_transactions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "fin_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fin_transactions_income_source_id_fkey"
      columns: ["income_source_id"]
isOneToOne: false
      referencedRelation: "fin_income_sources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fin_transactions_pot_id_fkey"
      columns: ["pot_id"]
isOneToOne: false
      referencedRelation: "fin_pot_balances"
      referencedColumns: ["pot_id"]
    },{
      foreignKeyName: "fin_transactions_pot_id_fkey"
      columns: ["pot_id"]
isOneToOne: false
      referencedRelation: "fin_pots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fin_transactions_to_pot_id_fkey"
      columns: ["to_pot_id"]
isOneToOne: false
      referencedRelation: "fin_pot_balances"
      referencedColumns: ["pot_id"]
    },{
      foreignKeyName: "fin_transactions_to_pot_id_fkey"
      columns: ["to_pot_id"]
isOneToOne: false
      referencedRelation: "fin_pots"
      referencedColumns: ["id"]
    }
                  ]
                },"food_logs": {
                  Row: {
                    "carbs_g": number,"created_at": string,"date": string,"fat_g": number,"food_id": number | null,"grams": number | null,"id": string,"items": Json | null,"kcal": number,"meal_type": string,"name": string,"photo_path": string | null,"protein_g": number,"user_food_id": string | null,"user_id": string,"user_meal_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_g"?: number,"created_at"?: string,"date": string,"fat_g"?: number,"food_id"?: number | null,"grams"?: number | null,"id"?: string,"items"?: Json | null,"kcal"?: number,"meal_type"?: string,"name": string,"photo_path"?: string | null,"protein_g"?: number,"user_food_id"?: string | null,"user_id"?: string,"user_meal_id"?: string | null
                  }
                  Update: {
                    "carbs_g"?: number,"created_at"?: string,"date"?: string,"fat_g"?: number,"food_id"?: number | null,"grams"?: number | null,"id"?: string,"items"?: Json | null,"kcal"?: number,"meal_type"?: string,"name"?: string,"photo_path"?: string | null,"protein_g"?: number,"user_food_id"?: string | null,"user_id"?: string,"user_meal_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "food_logs_food_id_fkey"
      columns: ["food_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "food_logs_user_food_id_fkey"
      columns: ["user_food_id"]
isOneToOne: false
      referencedRelation: "user_foods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "food_logs_user_meal_id_fkey"
      columns: ["user_meal_id"]
isOneToOne: false
      referencedRelation: "user_meals"
      referencedColumns: ["id"]
    }
                  ]
                },"foods": {
                  Row: {
                    "carbs_g": number | null,"category": string,"fat_g": number | null,"fiber_g": number | null,"id": number,"kcal": number | null,"name": string,"name_search": string | null,"protein_g": number | null,"sodium_mg": number | null,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_g"?: number | null,"category": string,"fat_g"?: number | null,"fiber_g"?: number | null,"id": number,"kcal"?: number | null,"name": string,"name_search"?: never,"protein_g"?: number | null,"sodium_mg"?: number | null,"source"?: string
                  }
                  Update: {
                    "carbs_g"?: number | null,"category"?: string,"fat_g"?: number | null,"fiber_g"?: number | null,"id"?: number,"kcal"?: number | null,"name"?: string,"name_search"?: never,"protein_g"?: number | null,"sodium_mg"?: number | null,"source"?: string
                  }
                  Relationships: [
                    
                  ]
                },"habit_logs": {
                  Row: {
                    "created_at": string,"date": string,"habit_id": string,"id": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"habit_id": string,"id"?: string,"status"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"habit_id"?: string,"id"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_logs_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    }
                  ]
                },"habits": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"icon": string,"id": string,"jokers_per_month": number,"name": string,"position": number,"reminder_time": string | null,"required_weekdays": (number)[],"user_id": string,"weekend_rest": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"icon"?: string,"id"?: string,"jokers_per_month"?: number,"name": string,"position"?: number,"reminder_time"?: string | null,"required_weekdays"?: (number)[],"user_id"?: string,"weekend_rest"?: boolean
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"icon"?: string,"id"?: string,"jokers_per_month"?: number,"name"?: string,"position"?: number,"reminder_time"?: string | null,"required_weekdays"?: (number)[],"user_id"?: string,"weekend_rest"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"jarvis_messages": {
                  Row: {
                    "action_status": string | null,"content": string,"created_at": string,"id": string,"proposed_action": Json | null,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_status"?: string | null,"content": string,"created_at"?: string,"id"?: string,"proposed_action"?: Json | null,"role": string,"user_id"?: string
                  }
                  Update: {
                    "action_status"?: string | null,"content"?: string,"created_at"?: string,"id"?: string,"proposed_action"?: Json | null,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"journal_entries": {
                  Row: {
                    "created_at": string,"date": string,"energy": number | null,"id": string,"mood": number | null,"sleep_hours": number | null,"text": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"energy"?: number | null,"id"?: string,"mood"?: number | null,"sleep_hours"?: number | null,"text"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"energy"?: number | null,"id"?: string,"mood"?: number | null,"sleep_hours"?: number | null,"text"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_log": {
                  Row: {
                    "id": string,"kind": string,"ref": string,"sent_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind": string,"ref": string,"sent_at"?: string,"user_id": string
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"ref"?: string,"sent_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_settings": {
                  Row: {
                    "bills_enabled": boolean,"habits_enabled": boolean,"habits_time": string,"training_enabled": boolean,"training_time": string,"updated_at": string,"user_id": string,"weekly_report_enabled": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "bills_enabled"?: boolean,"habits_enabled"?: boolean,"habits_time"?: string,"training_enabled"?: boolean,"training_time"?: string,"updated_at"?: string,"user_id"?: string,"weekly_report_enabled"?: boolean
                  }
                  Update: {
                    "bills_enabled"?: boolean,"habits_enabled"?: boolean,"habits_time"?: string,"training_enabled"?: boolean,"training_time"?: string,"updated_at"?: string,"user_id"?: string,"weekly_report_enabled"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"plan_exercises": {
                  Row: {
                    "created_at": string,"day_label": string,"exercise_slug": string,"group_slug": string,"id": string,"last_change": string | null,"last_change_at": string | null,"plan_id": string,"position": number,"rest_seconds": number,"sets": number,"target_max": number,"target_min": number,"top_since": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day_label": string,"exercise_slug": string,"group_slug": string,"id"?: string,"last_change"?: string | null,"last_change_at"?: string | null,"plan_id": string,"position": number,"rest_seconds"?: number,"sets": number,"target_max": number,"target_min": number,"top_since"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day_label"?: string,"exercise_slug"?: string,"group_slug"?: string,"id"?: string,"last_change"?: string | null,"last_change_at"?: string | null,"plan_id"?: string,"position"?: number,"rest_seconds"?: number,"sets"?: number,"target_max"?: number,"target_min"?: number,"top_since"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_exercises_exercise_slug_fkey"
      columns: ["exercise_slug"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "plan_exercises_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "training_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "activity_level": string,"age_years": number | null,"ai_model": string | null,"ai_provider": string,"birth_date": string | null,"calorie_offset": number,"created_at": string,"display_name": string | null,"equipment": (string)[],"free_pot_id": string | null,"height_cm": number | null,"onboarded_at": string | null,"protein_g_per_kg": number,"pushup_max": number | null,"sex": string | null,"training_days": number,"training_level": string,"training_weekdays": (number)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_level"?: string,"age_years"?: number | null,"ai_model"?: string | null,"ai_provider"?: string,"birth_date"?: string | null,"calorie_offset"?: number,"created_at"?: string,"display_name"?: string | null,"equipment"?: (string)[],"free_pot_id"?: string | null,"height_cm"?: number | null,"onboarded_at"?: string | null,"protein_g_per_kg"?: number,"pushup_max"?: number | null,"sex"?: string | null,"training_days"?: number,"training_level"?: string,"training_weekdays"?: (number)[],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "activity_level"?: string,"age_years"?: number | null,"ai_model"?: string | null,"ai_provider"?: string,"birth_date"?: string | null,"calorie_offset"?: number,"created_at"?: string,"display_name"?: string | null,"equipment"?: (string)[],"free_pot_id"?: string | null,"height_cm"?: number | null,"onboarded_at"?: string | null,"protein_g_per_kg"?: number,"pushup_max"?: number | null,"sex"?: string | null,"training_days"?: number,"training_level"?: string,"training_weekdays"?: (number)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_free_pot_fk"
      columns: ["free_pot_id"]
isOneToOne: false
      referencedRelation: "fin_pot_balances"
      referencedColumns: ["pot_id"]
    },{
      foreignKeyName: "profiles_free_pot_fk"
      columns: ["free_pot_id"]
isOneToOne: false
      referencedRelation: "fin_pots"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"task_recurrences": {
                  Row: {
                    "active": boolean,"created_at": string,"due_time": string | null,"end_date": string | null,"generated_until": string | null,"id": string,"kind": string,"month_day": number | null,"notes": string | null,"priority": number,"start_date": string,"title": string,"user_id": string,"weekdays": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"due_time"?: string | null,"end_date"?: string | null,"generated_until"?: string | null,"id"?: string,"kind": string,"month_day"?: number | null,"notes"?: string | null,"priority"?: number,"start_date": string,"title": string,"user_id"?: string,"weekdays"?: (number)[]
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"due_time"?: string | null,"end_date"?: string | null,"generated_until"?: string | null,"id"?: string,"kind"?: string,"month_day"?: number | null,"notes"?: string | null,"priority"?: number,"start_date"?: string,"title"?: string,"user_id"?: string,"weekdays"?: (number)[]
                  }
                  Relationships: [
                    
                  ]
                },"tasks": {
                  Row: {
                    "block_end": string | null,"block_start": string | null,"completed_at": string | null,"created_at": string,"due_date": string | null,"due_time": string | null,"id": string,"notes": string | null,"priority": number,"recurrence_date": string | null,"recurrence_id": string | null,"status": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "block_end"?: string | null,"block_start"?: string | null,"completed_at"?: string | null,"created_at"?: string,"due_date"?: string | null,"due_time"?: string | null,"id"?: string,"notes"?: string | null,"priority"?: number,"recurrence_date"?: string | null,"recurrence_id"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "block_end"?: string | null,"block_start"?: string | null,"completed_at"?: string | null,"created_at"?: string,"due_date"?: string | null,"due_time"?: string | null,"id"?: string,"notes"?: string | null,"priority"?: number,"recurrence_date"?: string | null,"recurrence_id"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_recurrence_id_fkey"
      columns: ["recurrence_id"]
isOneToOne: false
      referencedRelation: "task_recurrences"
      referencedColumns: ["id"]
    }
                  ]
                },"training_plans": {
                  Row: {
                    "active": boolean,"created_at": string,"days_per_week": number,"id": string,"name": string,"next_day_label": string,"phase": number,"started_on": string,"user_id": string,"weekdays": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"days_per_week"?: number,"id"?: string,"name": string,"next_day_label"?: string,"phase"?: number,"started_on": string,"user_id"?: string,"weekdays"?: (number)[]
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"days_per_week"?: number,"id"?: string,"name"?: string,"next_day_label"?: string,"phase"?: number,"started_on"?: string,"user_id"?: string,"weekdays"?: (number)[]
                  }
                  Relationships: [
                    
                  ]
                },"user_foods": {
                  Row: {
                    "barcode": string | null,"brand": string | null,"carbs_g": number,"created_at": string,"fat_g": number,"fiber_g": number | null,"id": string,"kcal": number,"name": string,"name_search": string | null,"protein_g": number,"serving_g": number | null,"source": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barcode"?: string | null,"brand"?: string | null,"carbs_g"?: number,"created_at"?: string,"fat_g"?: number,"fiber_g"?: number | null,"id"?: string,"kcal"?: number,"name": string,"name_search"?: never,"protein_g"?: number,"serving_g"?: number | null,"source"?: string,"user_id"?: string
                  }
                  Update: {
                    "barcode"?: string | null,"brand"?: string | null,"carbs_g"?: number,"created_at"?: string,"fat_g"?: number,"fiber_g"?: number | null,"id"?: string,"kcal"?: number,"name"?: string,"name_search"?: never,"protein_g"?: number,"serving_g"?: number | null,"source"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_meal_items": {
                  Row: {
                    "food_id": number | null,"grams": number,"id": string,"meal_id": string,"position": number,"user_food_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "food_id"?: number | null,"grams": number,"id"?: string,"meal_id": string,"position"?: number,"user_food_id"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "food_id"?: number | null,"grams"?: number,"id"?: string,"meal_id"?: string,"position"?: number,"user_food_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_meal_items_food_id_fkey"
      columns: ["food_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_meal_items_meal_id_fkey"
      columns: ["meal_id"]
isOneToOne: false
      referencedRelation: "user_meals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_meal_items_user_food_id_fkey"
      columns: ["user_food_id"]
isOneToOne: false
      referencedRelation: "user_foods"
      referencedColumns: ["id"]
    }
                  ]
                },"user_meals": {
                  Row: {
                    "created_at": string,"default_meal_type": string | null,"id": string,"last_used_at": string | null,"name": string,"notes": string | null,"use_count": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_meal_type"?: string | null,"id"?: string,"last_used_at"?: string | null,"name": string,"notes"?: string | null,"use_count"?: number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_meal_type"?: string | null,"id"?: string,"last_used_at"?: string | null,"name"?: string,"notes"?: string | null,"use_count"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"weekly_reports": {
                  Row: {
                    "ai_narrative": string | null,"created_at": string,"data": NonNullable<Json>,"id": string,"narrative": string,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_narrative"?: string | null,"created_at"?: string,"data": NonNullable<Json>,"id"?: string,"narrative": string,"user_id"?: string,"week_start": string
                  }
                  Update: {
                    "ai_narrative"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"narrative"?: string,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"workout_sessions": {
                  Row: {
                    "created_at": string,"date": string,"day_label": string | null,"duration_min": number | null,"energy": number | null,"finished_at": string | null,"id": string,"notes": string | null,"plan_id": string | null,"rpe": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"day_label"?: string | null,"duration_min"?: number | null,"energy"?: number | null,"finished_at"?: string | null,"id"?: string,"notes"?: string | null,"plan_id"?: string | null,"rpe"?: number | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"day_label"?: string | null,"duration_min"?: number | null,"energy"?: number | null,"finished_at"?: string | null,"id"?: string,"notes"?: string | null,"plan_id"?: string | null,"rpe"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_sessions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "training_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_sets": {
                  Row: {
                    "created_at": string,"exercise_slug": string,"id": string,"notes": string | null,"reps": number | null,"rpe": number | null,"seconds": number | null,"session_id": string,"set_number": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_slug": string,"id"?: string,"notes"?: string | null,"reps"?: number | null,"rpe"?: number | null,"seconds"?: number | null,"session_id": string,"set_number": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"exercise_slug"?: string,"id"?: string,"notes"?: string | null,"reps"?: number | null,"rpe"?: number | null,"seconds"?: number | null,"session_id"?: string,"set_number"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_sets_exercise_slug_fkey"
      columns: ["exercise_slug"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "workout_sets_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "fin_pot_balances": {
                  Row: {
                    "balance": number | null,"pot_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "apply_owner_rls":
{ Args: { "tbl": unknown }; Returns: undefined
                           },
"bootstrap_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"f_unaccent":
{ Args: { "": string }; Returns: string
                           },
"generate_task_instances":
{ Args: { "p_today": string,"p_until": string }; Returns: number
                           },
"search_foods":
{ Args: { "lim"?: number,"q": string }; Returns: {
              "carbs_g": number,"detail": string,"fat_g": number,"id": string,"kcal": number,"kind": string,"name": string,"protein_g": number,"score": number,"serving_g": number
            }[]
                           },
"search_norm":
{ Args: { "": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
