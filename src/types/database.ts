export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      abroad_checks: {
        Row: {
          created_at: string;
          id: string;
          input: NonNullable<Json>;
          summary: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          input: NonNullable<Json>;
          summary?: NonNullable<Json>;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          input?: NonNullable<Json>;
          summary?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [];
      };
      achievements: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          level: string | null;
          place: number | null;
          score: number | null;
          subject: string | null;
          taken_on: string | null;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          level?: string | null;
          place?: number | null;
          score?: number | null;
          subject?: string | null;
          taken_on?: string | null;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          level?: string | null;
          place?: number | null;
          score?: number | null;
          subject?: string | null;
          taken_on?: string | null;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      admission_checks: {
        Row: {
          created_at: string;
          id: number;
          score: number;
          subjects: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          score: number;
          subjects: NonNullable<Json>;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          score?: number;
          subjects?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [];
      };
      admission_requirements: {
        Row: {
          accepts: string[];
          act_25: number | null;
          act_75: number | null;
          act_min: number | null;
          application_fee_note: Json | null;
          application_fee_usd: number | null;
          country_code: string | null;
          deadlines: NonNullable<Json>;
          details: Json | null;
          documents: NonNullable<Json>;
          dtm_contract: number | null;
          dtm_grant: number | null;
          dtm_subjects: string[];
          duolingo: number | null;
          english: Json | null;
          exams: string[];
          fetched_at: string | null;
          gpa: number | null;
          id: number;
          ielts: number | null;
          internal_exam: boolean | null;
          language_test: string | null;
          notes: Json | null;
          program_id: string | null;
          sat_25: number | null;
          sat_75: number | null;
          sat_min: number | null;
          scope: string;
          source_name: string;
          source_url: string | null;
          toefl: number | null;
          university_id: string | null;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          accepts?: string[];
          act_25?: number | null;
          act_75?: number | null;
          act_min?: number | null;
          application_fee_note?: Json | null;
          application_fee_usd?: number | null;
          country_code?: string | null;
          deadlines?: NonNullable<Json>;
          details?: Json | null;
          documents?: NonNullable<Json>;
          dtm_contract?: number | null;
          dtm_grant?: number | null;
          dtm_subjects?: string[];
          duolingo?: number | null;
          english?: Json | null;
          exams?: string[];
          fetched_at?: string | null;
          gpa?: number | null;
          id?: never;
          ielts?: number | null;
          internal_exam?: boolean | null;
          language_test?: string | null;
          notes?: Json | null;
          program_id?: string | null;
          sat_25?: number | null;
          sat_75?: number | null;
          sat_min?: number | null;
          scope: string;
          source_name: string;
          source_url?: string | null;
          toefl?: number | null;
          university_id?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          accepts?: string[];
          act_25?: number | null;
          act_75?: number | null;
          act_min?: number | null;
          application_fee_note?: Json | null;
          application_fee_usd?: number | null;
          country_code?: string | null;
          deadlines?: NonNullable<Json>;
          details?: Json | null;
          documents?: NonNullable<Json>;
          dtm_contract?: number | null;
          dtm_grant?: number | null;
          dtm_subjects?: string[];
          duolingo?: number | null;
          english?: Json | null;
          exams?: string[];
          fetched_at?: string | null;
          gpa?: number | null;
          id?: never;
          ielts?: number | null;
          internal_exam?: boolean | null;
          language_test?: string | null;
          notes?: Json | null;
          program_id?: string | null;
          sat_25?: number | null;
          sat_75?: number | null;
          sat_min?: number | null;
          scope?: string;
          source_name?: string;
          source_url?: string | null;
          toefl?: number | null;
          university_id?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'admission_requirements_country_code_fkey';
            columns: ['country_code'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'admission_requirements_program_id_fkey';
            columns: ['program_id'];
            isOneToOne: false;
            referencedRelation: 'programs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'admission_requirements_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      admission_stories: {
        Row: {
          activities: string | null;
          advice: string | null;
          consent: boolean;
          country_code: string;
          created_at: string;
          gpa: number | null;
          id: string;
          ielts: number | null;
          result: string;
          sat: number | null;
          scholarship: string | null;
          status: string;
          university_id: string | null;
          university_name: string;
          user_id: string;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          activities?: string | null;
          advice?: string | null;
          consent: boolean;
          country_code: string;
          created_at?: string;
          gpa?: number | null;
          id?: string;
          ielts?: number | null;
          result: string;
          sat?: number | null;
          scholarship?: string | null;
          status?: string;
          university_id?: string | null;
          university_name: string;
          user_id?: string;
          year: number;
        };
        Update: {
          activities?: string | null;
          advice?: string | null;
          consent?: boolean;
          country_code?: string;
          created_at?: string;
          gpa?: number | null;
          id?: string;
          ielts?: number | null;
          result?: string;
          sat?: number | null;
          scholarship?: string | null;
          status?: string;
          university_id?: string | null;
          university_name?: string;
          user_id?: string;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'admission_stories_country_code_fkey';
            columns: ['country_code'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'admission_stories_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      ambassador_updates: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          status?: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ambassadors: {
        Row: {
          approved_at: string | null;
          contact: string;
          created_at: string;
          district: string;
          first_name: string;
          id: string;
          motivation: string;
          region: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          contact: string;
          created_at?: string;
          district: string;
          first_name: string;
          id?: string;
          motivation: string;
          region: string;
          status?: string;
          user_id?: string;
        };
        Update: {
          approved_at?: string | null;
          contact?: string;
          created_at?: string;
          district?: string;
          first_name?: string;
          id?: string;
          motivation?: string;
          region?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      blocked_email_domains: {
        Row: {
          created_at: string;
          domain: string;
          note: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          domain: string;
          note?: string | null;
        };
        Update: {
          created_at?: string;
          domain?: string;
          note?: string | null;
        };
        Relationships: [];
      };
      buddy_pairs: {
        Row: {
          a_agreed: boolean;
          b_agreed: boolean;
          created_at: string;
          id: string;
          status: string;
          user_a: string;
          user_b: string;
        };
        ComputedFields: never;
        Insert: {
          a_agreed?: boolean;
          b_agreed?: boolean;
          created_at?: string;
          id?: string;
          status?: string;
          user_a: string;
          user_b: string;
        };
        Update: {
          a_agreed?: boolean;
          b_agreed?: boolean;
          created_at?: string;
          id?: string;
          status?: string;
          user_a?: string;
          user_b?: string;
        };
        Relationships: [];
      };
      buddy_profiles: {
        Row: {
          active: boolean;
          contact: string;
          created_at: string;
          first_name: string;
          over16: boolean;
          region: string;
          scholarship: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          contact: string;
          created_at?: string;
          first_name: string;
          over16: boolean;
          region: string;
          scholarship?: string | null;
          user_id?: string;
        };
        Update: {
          active?: boolean;
          contact?: string;
          created_at?: string;
          first_name?: string;
          over16?: boolean;
          region?: string;
          scholarship?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      buddy_tasks: {
        Row: {
          created_by: string;
          done: boolean;
          id: string;
          pair_id: string;
          text: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string;
          done?: boolean;
          id?: string;
          pair_id: string;
          text: string;
          updated_at?: string;
        };
        Update: {
          created_by?: string;
          done?: boolean;
          id?: string;
          pair_id?: string;
          text?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'buddy_tasks_pair_id_fkey';
            columns: ['pair_id'];
            isOneToOne: false;
            referencedRelation: 'buddy_pairs';
            referencedColumns: ['id'];
          },
        ];
      };
      cities: {
        Row: {
          country_code: string;
          fetched_at: string | null;
          id: number;
          key: string;
          name_en: string;
          name_ru: string | null;
          name_uz: string | null;
          source_name: string | null;
          source_url: string | null;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          country_code: string;
          fetched_at?: string | null;
          id?: never;
          key: string;
          name_en: string;
          name_ru?: string | null;
          name_uz?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          country_code?: string;
          fetched_at?: string | null;
          id?: never;
          key?: string;
          name_en?: string;
          name_ru?: string | null;
          name_uz?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'cities_country_code_fkey';
            columns: ['country_code'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['code'];
          },
        ];
      };
      compare_items: {
        Row: {
          created_at: string;
          position: number;
          university_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          position?: number;
          university_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          position?: number;
          university_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      cost_items: {
        Row: {
          amount: number;
          currency: string;
          grant_covers: boolean;
          id: string;
          kind: string;
          note: Json | null;
          per: string;
          source_url: string;
          stage: string;
          university_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          currency?: string;
          grant_covers?: boolean;
          id?: string;
          kind: string;
          note?: Json | null;
          per?: string;
          source_url: string;
          stage: string;
          university_id: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          currency?: string;
          grant_covers?: boolean;
          id?: string;
          kind?: string;
          note?: Json | null;
          per?: string;
          source_url?: string;
          stage?: string;
          university_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cost_items_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      countdown_plans: {
        Row: {
          country_code: string;
          degree: string;
          done: string[];
          intake: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          country_code: string;
          degree: string;
          done?: string[];
          intake: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          country_code?: string;
          degree?: string;
          done?: string[];
          intake?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      countries: {
        Row: {
          admissions_note: Json | null;
          code: string;
          fetched_at: string | null;
          flag_url: string | null;
          name_en: string;
          name_ru: string | null;
          name_uz: string | null;
          source_name: string | null;
          source_url: string | null;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          admissions_note?: Json | null;
          code: string;
          fetched_at?: string | null;
          flag_url?: string | null;
          name_en: string;
          name_ru?: string | null;
          name_uz?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          admissions_note?: Json | null;
          code?: string;
          fetched_at?: string | null;
          flag_url?: string | null;
          name_en?: string;
          name_ru?: string | null;
          name_uz?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [];
      };
      data_sources: {
        Row: {
          description: NonNullable<Json>;
          fetched_at: string | null;
          id: string;
          license: string | null;
          name: string;
          official: boolean;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          description?: NonNullable<Json>;
          fetched_at?: string | null;
          id: string;
          license?: string | null;
          name: string;
          official?: boolean;
          updated_at?: string;
          url: string;
        };
        Update: {
          description?: NonNullable<Json>;
          fetched_at?: string | null;
          id?: string;
          license?: string | null;
          name?: string;
          official?: boolean;
          updated_at?: string;
          url?: string;
        };
        Relationships: [];
      };
      deleted_universities: {
        Row: {
          deleted_at: string;
          deleted_by: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          deleted_at?: string;
          deleted_by?: string | null;
          id: string;
        };
        Update: {
          deleted_at?: string;
          deleted_by?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      exchange_rates: {
        Row: {
          code: string;
          fetched_at: string;
          rate_date: string;
          rate_uzs: number;
          source_name: string;
          source_url: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          fetched_at?: string;
          rate_date: string;
          rate_uzs: number;
          source_name: string;
          source_url: string;
          verified?: boolean;
        };
        Update: {
          code?: string;
          fetched_at?: string;
          rate_date?: string;
          rate_uzs?: number;
          source_name?: string;
          source_url?: string;
          verified?: boolean;
        };
        Relationships: [];
      };
      fact_checks: {
        Row: {
          created_at: string;
          id: string;
          new_value: string | null;
          source_url: string | null;
          status: string;
          topic: string;
          university_id: string;
          user_id: string;
          verdict: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          new_value?: string | null;
          source_url?: string | null;
          status?: string;
          topic: string;
          university_id: string;
          user_id?: string;
          verdict: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          new_value?: string | null;
          source_url?: string | null;
          status?: string;
          topic?: string;
          university_id?: string;
          user_id?: string;
          verdict?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fact_checks_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      faculties: {
        Row: {
          fetched_at: string | null;
          fields: string[];
          id: number;
          name: string;
          qid: string | null;
          source_name: string | null;
          source_url: string | null;
          university_id: string;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          fetched_at?: string | null;
          fields?: string[];
          id?: never;
          name: string;
          qid?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          university_id: string;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          fetched_at?: string | null;
          fields?: string[];
          id?: never;
          name?: string;
          qid?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          university_id?: string;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'faculties_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      favorites: {
        Row: {
          created_at: string;
          university_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          university_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          university_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      fields: {
        Row: {
          about: NonNullable<Json>;
          abroad_exams: string[];
          directory_keyword: string | null;
          fetched_at: string | null;
          id: string;
          name_en: string;
          name_ru: string;
          name_uz: string;
          school_subjects: string[];
          sort: number;
          source_name: string | null;
          source_url: string | null;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          about?: NonNullable<Json>;
          abroad_exams?: string[];
          directory_keyword?: string | null;
          fetched_at?: string | null;
          id: string;
          name_en: string;
          name_ru: string;
          name_uz: string;
          school_subjects?: string[];
          sort?: number;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          about?: NonNullable<Json>;
          abroad_exams?: string[];
          directory_keyword?: string | null;
          fetched_at?: string | null;
          id?: string;
          name_en?: string;
          name_ru?: string;
          name_uz?: string;
          school_subjects?: string[];
          sort?: number;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [];
      };
      interview_attempts: {
        Row: {
          answer: string;
          checks: NonNullable<Json>;
          created_at: string;
          id: string;
          program: string;
          question: string;
          seconds: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          checks?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          program: string;
          question: string;
          seconds?: number;
          user_id?: string;
        };
        Update: {
          answer?: string;
          checks?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          program?: string;
          question?: string;
          seconds?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      interview_questions: {
        Row: {
          id: string;
          position: number;
          program: string;
          question: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          position?: number;
          program: string;
          question: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          position?: number;
          program?: string;
          question?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      mentor_requests: {
        Row: {
          created_at: string;
          id: string;
          mentor_id: string;
          message: string;
          over16: boolean;
          status: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          mentor_id: string;
          message: string;
          over16: boolean;
          status?: string;
          student_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          mentor_id?: string;
          message?: string;
          over16?: boolean;
          status?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'mentor_requests_mentor_id_fkey';
            columns: ['mentor_id'];
            isOneToOne: false;
            referencedRelation: 'mentors';
            referencedColumns: ['id'];
          },
        ];
      };
      mentors: {
        Row: {
          about: string | null;
          country_code: string;
          created_at: string;
          first_name: string;
          id: string;
          over16: boolean;
          region: string;
          status: string;
          telegram: string;
          university_name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          about?: string | null;
          country_code: string;
          created_at?: string;
          first_name: string;
          id?: string;
          over16: boolean;
          region: string;
          status?: string;
          telegram: string;
          university_name: string;
          user_id?: string;
        };
        Update: {
          about?: string | null;
          country_code?: string;
          created_at?: string;
          first_name?: string;
          id?: string;
          over16?: boolean;
          region?: string;
          status?: string;
          telegram?: string;
          university_name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      parent_guides: {
        Row: {
          body: NonNullable<Json>;
          photos: string[];
          section: string;
          source_url: string;
          university_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: NonNullable<Json>;
          photos?: string[];
          section: string;
          source_url: string;
          university_id: string;
          updated_at?: string;
        };
        Update: {
          body?: NonNullable<Json>;
          photos?: string[];
          section?: string;
          source_url?: string;
          university_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'parent_guides_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      passing_scores: {
        Row: {
          contract_score: number | null;
          fetched_at: string | null;
          grant_score: number | null;
          program_id: string;
          source_name: string | null;
          source_url: string | null;
          verified: boolean;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          contract_score?: number | null;
          fetched_at?: string | null;
          grant_score?: number | null;
          program_id: string;
          source_name?: string | null;
          source_url?: string | null;
          verified?: boolean;
          year: number;
        };
        Update: {
          contract_score?: number | null;
          fetched_at?: string | null;
          grant_score?: number | null;
          program_id?: string;
          source_name?: string | null;
          source_url?: string | null;
          verified?: boolean;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'passing_scores_program_id_fkey';
            columns: ['program_id'];
            isOneToOne: false;
            referencedRelation: 'programs';
            referencedColumns: ['id'];
          },
        ];
      };
      preparation_steps: {
        Row: {
          condition: string | null;
          description: NonNullable<Json>;
          id: number;
          months_before: number;
          position: number;
          source_name: string | null;
          source_url: string | null;
          title: NonNullable<Json>;
          track: string;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          condition?: string | null;
          description: NonNullable<Json>;
          id?: never;
          months_before: number;
          position?: number;
          source_name?: string | null;
          source_url?: string | null;
          title: NonNullable<Json>;
          track: string;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          condition?: string | null;
          description?: NonNullable<Json>;
          id?: never;
          months_before?: number;
          position?: number;
          source_name?: string | null;
          source_url?: string | null;
          title?: NonNullable<Json>;
          track?: string;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [];
      };
      profession_fields: {
        Row: {
          field_id: string;
          position: number;
          profession_id: string;
        };
        ComputedFields: never;
        Insert: {
          field_id: string;
          position?: number;
          profession_id: string;
        };
        Update: {
          field_id?: string;
          position?: number;
          profession_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profession_fields_field_id_fkey';
            columns: ['field_id'];
            isOneToOne: false;
            referencedRelation: 'fields';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profession_fields_profession_id_fkey';
            columns: ['profession_id'];
            isOneToOne: false;
            referencedRelation: 'professions';
            referencedColumns: ['id'];
          },
        ];
      };
      professions: {
        Row: {
          fetched_at: string | null;
          id: string;
          names: NonNullable<Json>;
          search_text: string;
          source_name: string | null;
          source_url: string | null;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          fetched_at?: string | null;
          id: string;
          names: NonNullable<Json>;
          search_text?: string;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          fetched_at?: string | null;
          id?: string;
          names?: NonNullable<Json>;
          search_text?: string;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          preferred_language: string | null;
          theme: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
          preferred_language?: string | null;
          theme?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          preferred_language?: string | null;
          theme?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      programs: {
        Row: {
          contract_fee_uzs: number | null;
          contract_quota: number | null;
          degree: string;
          dtm_id: number | null;
          duration_years: number | null;
          fetched_at: string | null;
          fields: string[];
          form: string | null;
          grant_quota: number | null;
          id: string;
          language: string | null;
          name: string;
          name_en: string | null;
          name_ru: string | null;
          search_text: string | null;
          source_name: string | null;
          source_url: string | null;
          subjects: string[];
          tuition_usd: number | null;
          university_id: string;
          updated_at: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          contract_fee_uzs?: number | null;
          contract_quota?: number | null;
          degree: string;
          dtm_id?: number | null;
          duration_years?: number | null;
          fetched_at?: string | null;
          fields?: string[];
          form?: string | null;
          grant_quota?: number | null;
          id: string;
          language?: string | null;
          name: string;
          name_en?: string | null;
          name_ru?: string | null;
          search_text?: never;
          source_name?: string | null;
          source_url?: string | null;
          subjects?: string[];
          tuition_usd?: number | null;
          university_id: string;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          contract_fee_uzs?: number | null;
          contract_quota?: number | null;
          degree?: string;
          dtm_id?: number | null;
          duration_years?: number | null;
          fetched_at?: string | null;
          fields?: string[];
          form?: string | null;
          grant_quota?: number | null;
          id?: string;
          language?: string | null;
          name?: string;
          name_en?: string | null;
          name_ru?: string | null;
          search_text?: never;
          source_name?: string | null;
          source_url?: string | null;
          subjects?: string[];
          tuition_usd?: number | null;
          university_id?: string;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'programs_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      reported_agencies: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          reason: string;
          source_url: string | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          reason: string;
          source_url?: string | null;
          status?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          reason?: string;
          source_url?: string | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      roadmap_steps: {
        Row: {
          body: NonNullable<Json>;
          id: string;
          position: number;
          source_url: string | null;
          stage: string;
          title: NonNullable<Json>;
          track: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: NonNullable<Json>;
          id?: string;
          position?: number;
          source_url?: string | null;
          stage: string;
          title: NonNullable<Json>;
          track: string;
          updated_at?: string;
        };
        Update: {
          body?: NonNullable<Json>;
          id?: string;
          position?: number;
          source_url?: string | null;
          stage?: string;
          title?: NonNullable<Json>;
          track?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      saved_searches: {
        Row: {
          created_at: string;
          filters: NonNullable<Json>;
          id: number;
          query: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          filters?: NonNullable<Json>;
          id?: never;
          query: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          filters?: NonNullable<Json>;
          id?: never;
          query?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      scholarships: {
        Row: {
          amount: Json | null;
          country_code: string | null;
          coverage: string;
          description: NonNullable<Json>;
          fetched_at: string | null;
          for_women: boolean;
          id: string;
          name: NonNullable<Json>;
          source_name: string | null;
          source_url: string | null;
          updated_at: string;
          url: string | null;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          amount?: Json | null;
          country_code?: string | null;
          coverage: string;
          description?: NonNullable<Json>;
          fetched_at?: string | null;
          for_women?: boolean;
          id: string;
          name: NonNullable<Json>;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          url?: string | null;
          verified?: boolean;
        };
        Update: {
          amount?: Json | null;
          country_code?: string | null;
          coverage?: string;
          description?: NonNullable<Json>;
          fetched_at?: string | null;
          for_women?: boolean;
          id?: string;
          name?: NonNullable<Json>;
          source_name?: string | null;
          source_url?: string | null;
          updated_at?: string;
          url?: string | null;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'scholarships_country_code_fkey';
            columns: ['country_code'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['code'];
          },
        ];
      };
      story_drafts: {
        Row: {
          answers: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      story_questions: {
        Row: {
          id: string;
          position: number;
          question: NonNullable<Json>;
          theme: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          position?: number;
          question: NonNullable<Json>;
          theme: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          position?: number;
          question?: NonNullable<Json>;
          theme?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      sync_runs: {
        Row: {
          counts: NonNullable<Json>;
          finished_at: string | null;
          id: number;
          log: string;
          source: string;
          started_at: string;
          status: string;
          trigger: string;
        };
        ComputedFields: never;
        Insert: {
          counts?: NonNullable<Json>;
          finished_at?: string | null;
          id?: never;
          log?: string;
          source: string;
          started_at?: string;
          status?: string;
          trigger?: string;
        };
        Update: {
          counts?: NonNullable<Json>;
          finished_at?: string | null;
          id?: never;
          log?: string;
          source?: string;
          started_at?: string;
          status?: string;
          trigger?: string;
        };
        Relationships: [];
      };
      universities: {
        Row: {
          acceptance_rate: number | null;
          address: string | null;
          admissions_url: string | null;
          city_id: number | null;
          country_code: string;
          degree_levels: string[];
          description: Json | null;
          direction_count: number | null;
          dtm_id: number | null;
          edited_by_admin: boolean;
          email: string | null;
          facts_source_name: string | null;
          facts_source_url: string | null;
          facts_verified: boolean;
          fee_max_uzs: number | null;
          fee_min_uzs: number | null;
          fetched_at: string | null;
          fields: string[];
          fields_source: string | null;
          founded: number | null;
          has_scholarship: boolean;
          id: string;
          intake_months: number[];
          ipeds_id: number | null;
          kind: string | null;
          languages: string[];
          logo_url: string | null;
          name: string;
          name_en: string | null;
          name_ru: string | null;
          name_uz: string | null;
          notability: number;
          ownership: string | null;
          partner_country: string | null;
          partner_name: string | null;
          phone: string | null;
          photo_credit: Json | null;
          photo_url: string | null;
          qid: string | null;
          rank: number | null;
          region: string | null;
          score_max: number | null;
          score_min: number | null;
          score_year: number | null;
          search_text: string;
          section: string;
          short_name: string | null;
          source_name: string | null;
          source_url: string | null;
          students: number | null;
          tests: string[];
          tuition_max_usd: number | null;
          tuition_min_usd: number | null;
          updated_at: string;
          verified: boolean;
          website: string | null;
          website_source: string | null;
          wiki_description: Json | null;
          university_card: Json | null;
        };
        ComputedFields: 'university_card';
        Insert: {
          acceptance_rate?: number | null;
          address?: string | null;
          admissions_url?: string | null;
          city_id?: number | null;
          country_code: string;
          degree_levels?: string[];
          description?: Json | null;
          direction_count?: number | null;
          dtm_id?: number | null;
          edited_by_admin?: boolean;
          email?: string | null;
          facts_source_name?: string | null;
          facts_source_url?: string | null;
          facts_verified?: boolean;
          fee_max_uzs?: number | null;
          fee_min_uzs?: number | null;
          fetched_at?: string | null;
          fields?: string[];
          fields_source?: string | null;
          founded?: number | null;
          has_scholarship?: boolean;
          id: string;
          intake_months?: number[];
          ipeds_id?: number | null;
          kind?: string | null;
          languages?: string[];
          logo_url?: string | null;
          name: string;
          name_en?: string | null;
          name_ru?: string | null;
          name_uz?: string | null;
          notability?: number;
          ownership?: string | null;
          partner_country?: string | null;
          partner_name?: string | null;
          phone?: string | null;
          photo_credit?: Json | null;
          photo_url?: string | null;
          qid?: string | null;
          rank?: number | null;
          region?: string | null;
          score_max?: number | null;
          score_min?: number | null;
          score_year?: number | null;
          search_text?: string;
          section: string;
          short_name?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          students?: number | null;
          tests?: string[];
          tuition_max_usd?: number | null;
          tuition_min_usd?: number | null;
          updated_at?: string;
          verified?: boolean;
          website?: string | null;
          website_source?: string | null;
          wiki_description?: Json | null;
        };
        Update: {
          acceptance_rate?: number | null;
          address?: string | null;
          admissions_url?: string | null;
          city_id?: number | null;
          country_code?: string;
          degree_levels?: string[];
          description?: Json | null;
          direction_count?: number | null;
          dtm_id?: number | null;
          edited_by_admin?: boolean;
          email?: string | null;
          facts_source_name?: string | null;
          facts_source_url?: string | null;
          facts_verified?: boolean;
          fee_max_uzs?: number | null;
          fee_min_uzs?: number | null;
          fetched_at?: string | null;
          fields?: string[];
          fields_source?: string | null;
          founded?: number | null;
          has_scholarship?: boolean;
          id?: string;
          intake_months?: number[];
          ipeds_id?: number | null;
          kind?: string | null;
          languages?: string[];
          logo_url?: string | null;
          name?: string;
          name_en?: string | null;
          name_ru?: string | null;
          name_uz?: string | null;
          notability?: number;
          ownership?: string | null;
          partner_country?: string | null;
          partner_name?: string | null;
          phone?: string | null;
          photo_credit?: Json | null;
          photo_url?: string | null;
          qid?: string | null;
          rank?: number | null;
          region?: string | null;
          score_max?: number | null;
          score_min?: number | null;
          score_year?: number | null;
          search_text?: string;
          section?: string;
          short_name?: string | null;
          source_name?: string | null;
          source_url?: string | null;
          students?: number | null;
          tests?: string[];
          tuition_max_usd?: number | null;
          tuition_min_usd?: number | null;
          updated_at?: string;
          verified?: boolean;
          website?: string | null;
          website_source?: string | null;
          wiki_description?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: 'universities_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'universities_country_code_fkey';
            columns: ['country_code'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['code'];
          },
        ];
      };
      university_scholarships: {
        Row: {
          scholarship_id: string;
          university_id: string;
        };
        ComputedFields: never;
        Insert: {
          scholarship_id: string;
          university_id: string;
        };
        Update: {
          scholarship_id?: string;
          university_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'university_scholarships_scholarship_id_fkey';
            columns: ['scholarship_id'];
            isOneToOne: false;
            referencedRelation: 'scholarships';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'university_scholarships_university_id_fkey';
            columns: ['university_id'];
            isOneToOne: false;
            referencedRelation: 'universities';
            referencedColumns: ['id'];
          },
        ];
      };
      user_reports: {
        Row: {
          created_at: string;
          id: string;
          reason: string;
          reporter: string;
          status: string;
          target_id: string;
          target_kind: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          reason: string;
          reporter?: string;
          status?: string;
          target_id: string;
          target_kind: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          reason?: string;
          reporter?: string;
          status?: string;
          target_id?: string;
          target_kind?: string;
        };
        Relationships: [];
      };
      weekly_progress: {
        Row: {
          tasks: string[];
          user_id: string;
          week_start: string;
        };
        ComputedFields: never;
        Insert: {
          tasks?: string[];
          user_id?: string;
          week_start: string;
        };
        Update: {
          tasks?: string[];
          user_id?: string;
          week_start?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      checker_pairs: {
        Row: {
          programs: number | null;
          subject1: string | null;
          subject2: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      admin_list_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          confirmed: boolean;
          created_at: string;
          email: string;
          favorites: number;
          full_name: string;
          id: string;
          is_admin: boolean;
          last_sign_in_at: string;
        }[];
      };
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      ambassador_list: {
        Args: Record<PropertyKey, never>;
        Returns: {
          approved_at: string;
          district: string;
          first_name: string;
          id: string;
          region: string;
        }[];
      };
      ambassador_news: {
        Args: Record<PropertyKey, never>;
        Returns: {
          body: string;
          created_at: string;
          district: string;
          first_name: string;
          id: string;
          region: string;
        }[];
      };
      browse_universities: { Args: { f: Json }; Returns: Json };
      buddy_agree: { Args: { p_pair: string }; Returns: undefined };
      buddy_leave: { Args: { p_pair: string }; Returns: undefined };
      checker_rows: { Args: Record<PropertyKey, never>; Returns: Json };
      cleanup_unconfirmed_users: {
        Args: { older_than?: string };
        Returns: number;
      };
      delete_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      email_problem: { Args: { p_email: string }; Returns: string };
      email_status: { Args: { p_email: string }; Returns: string };
      fact_check_summary: {
        Args: { p_university: string };
        Returns: {
          last_confirmed: string;
          people: number;
          topic: string;
        }[];
      };
      field_overview: { Args: { p_field: string }; Returns: Json };
      filter_universities: {
        Args: { f: Json };
        Returns: {
          acceptance_rate: number | null;
          address: string | null;
          admissions_url: string | null;
          city_id: number | null;
          country_code: string;
          degree_levels: string[];
          description: Json | null;
          direction_count: number | null;
          dtm_id: number | null;
          edited_by_admin: boolean;
          email: string | null;
          facts_source_name: string | null;
          facts_source_url: string | null;
          facts_verified: boolean;
          fee_max_uzs: number | null;
          fee_min_uzs: number | null;
          fetched_at: string | null;
          fields: string[];
          fields_source: string | null;
          founded: number | null;
          has_scholarship: boolean;
          id: string;
          intake_months: number[];
          ipeds_id: number | null;
          kind: string | null;
          languages: string[];
          logo_url: string | null;
          name: string;
          name_en: string | null;
          name_ru: string | null;
          name_uz: string | null;
          notability: number;
          ownership: string | null;
          partner_country: string | null;
          partner_name: string | null;
          phone: string | null;
          photo_credit: Json | null;
          photo_url: string | null;
          qid: string | null;
          rank: number | null;
          region: string | null;
          score_max: number | null;
          score_min: number | null;
          score_year: number | null;
          search_text: string;
          section: string;
          short_name: string | null;
          source_name: string | null;
          source_url: string | null;
          students: number | null;
          tests: string[];
          tuition_max_usd: number | null;
          tuition_min_usd: number | null;
          updated_at: string;
          verified: boolean;
          website: string | null;
          website_source: string | null;
          wiki_description: Json | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'universities';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      find_buddy: { Args: Record<PropertyKey, never>; Returns: string };
      find_reported_agencies: {
        Args: { p_query: string };
        Returns: {
          created_at: string;
          id: string;
          name: string;
          reason: string;
          source_url: string;
        }[];
      };
      hook_before_user_created: { Args: { event: Json }; Returns: Json };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      keepalive: { Args: Record<PropertyKey, never>; Returns: string };
      mentor_is_open: { Args: { p_mentor: string }; Returns: boolean };
      mentor_list: {
        Args: Record<PropertyKey, never>;
        Returns: {
          about: string;
          country_code: string;
          first_name: string;
          id: string;
          region: string;
          university_name: string;
        }[];
      };
      my_buddy: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contact: string;
          created_at: string;
          first_name: string;
          i_agreed: boolean;
          pair_id: string;
          region: string;
          scholarship: string;
          they_agreed: boolean;
        }[];
      };
      my_mentor_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          first_name: string;
          id: string;
          mentor_id: string;
          status: string;
          telegram: string;
          university_name: string;
        }[];
      };
      published_stories: {
        Args: { p_country?: string; p_university?: string };
        Returns: {
          activities: string;
          advice: string;
          country_code: string;
          gpa: number;
          id: string;
          ielts: number;
          result: string;
          sat: number;
          scholarship: string;
          university_id: string;
          university_name: string;
          year: number;
        }[];
      };
      request_sync: { Args: Record<PropertyKey, never>; Returns: number };
      search_programs: {
        Args: { match_fields: string[]; q: string };
        Returns: {
          approximate: boolean;
          degree: string;
          name: string;
          relevance: number;
          score: number;
          score_year: number;
          subjects: string[];
          university_id: string;
        }[];
      };
      search_university_names: {
        Args: { max_rows?: number; q: string };
        Returns: {
          country_code: string;
          id: string;
          logo_url: string;
          name: string;
          name_en: string;
          name_ru: string;
          name_uz: string;
          score: number;
          section: string;
          short_name: string;
        }[];
      };
      site_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      sp_normalize: { Args: { value: string }; Returns: string };
      sp_text_array: { Args: { v: Json }; Returns: string[] };
      university_card: {
        Args: {
          u: Omit<
            Database['public']['Tables']['universities']['Row'],
            Database['public']['Tables']['universities']['ComputedFields']
          >;
        };
        Returns: Json;
      };
      university_filter_options: { Args: { p_section?: string }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
