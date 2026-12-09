export type MainRole =
  | 'Hostel Resident'
  | 'Warden and Maintenance'
  | 'Campus Sustainability Volunteer'
  | 'Administrator';

export type SubRole =
  | 'Student'
  | 'Faculty'
  | 'Warden'
  | 'Maintenance'
  | 'Volunteer'
  | 'Admin';

export type TipCategory = 'tap' | 'shower' | 'flush' | 'laundry' | 'garden';

export type LeakStatus = 'Pending' | 'Assigned' | 'In Progress' | 'Resolved';

export interface UserProfile {
  id: number;
  full_name: string;
  college_id: string;
  email: string;
  role: MainRole;
  sub_role: SubRole;
  hostel: string | null;
  department: string | null;
  club_name: string | null;
  is_active: boolean;
  must_change_password: boolean;
}

export interface TipRecord {
  id: number;
  title: string;
  action: string;
  source: string;
  category: TipCategory;
  hostel_area: string;
  litres_saved_per_day: number;
}

export interface QuizQuestionRecord {
  id: number;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_choice?: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
}

export interface QuizAnswerRecord {
  id: number;
  user_id: number;
  question_id: number;
  choice: 'A' | 'B' | 'C' | 'D';
  is_correct: boolean;
  answered_at: string;
  question?: string;
  correct_choice?: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
}

export interface PledgeRecord {
  id: number;
  user_id: number;
  tip_id: number;
  start_date: string;
  completed: boolean;
  completed_date: string | null;
  tip_title?: string;
  tip_action?: string;
  tip_category?: TipCategory;
  tip_hostel_area?: string;
}

export interface LeakRecord {
  id: number;
  reporter_id: number;
  reporter_name?: string;
  reporter_college_id?: string;
  hostel: string;
  location: string;
  description: string;
  status: LeakStatus;
  photo_path: string | null;
  after_photo_path: string | null;
  assigned_to: number | null;
  assigned_to_name?: string | null;
  repair_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignRecord {
  id: number;
  title: string;
  description: string;
  created_by: number;
  creator_name?: string;
  club_name?: string | null;
  status: 'Pending Approval' | 'Active' | 'Completed';
  campaign_type: 'Campaign' | 'Daily Challenge' | 'Awareness Event';
  target_hostel: string;
  start_date: string;
  end_date: string;
  participants_count: number;
  is_registered?: boolean;
}

export interface NotificationRecord {
  id: number;
  user_id: number;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface PointsLogRecord {
  id: number;
  user_id: number;
  reason: string;
  points: number;
  created_at: string;
}

export interface RewardRuleRecord {
  id: number;
  action_key: string;
  label: string;
  points: number;
}
