export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  exp_points: number;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: 'admin' | 'user';
}

export interface Post {
  id: string;
  user_id: string;
  original_input: string;
  ai_report: string;
  likes_count: number;
  created_at: string;
  profiles?: Profile;
  user_roles?: UserRole[];
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: Profile;
  user_roles?: UserRole[];
}

export interface Like {
  post_id: string;
  user_id: string;
  created_at: string;
}

export type RankInfo = {
  title: string;
  minExp: number;
  maxExp: number | null;
  color: string;
  borderColor: string;
  glowColor: string;
};

export const RANKS: RankInfo[] = [
  { title: '初级侧写员', minExp: 0, maxExp: 50, color: '#9ca3af', borderColor: '#6b7280', glowColor: 'rgba(156, 163, 175, 0.3)' },
  { title: '洞察者', minExp: 51, maxExp: 200, color: '#60a5fa', borderColor: '#3b82f6', glowColor: 'rgba(96, 165, 250, 0.4)' },
  { title: '行为解码师', minExp: 201, maxExp: 500, color: '#a78bfa', borderColor: '#8b5cf6', glowColor: 'rgba(167, 139, 250, 0.5)' },
  { title: '慧眼导师', minExp: 500, maxExp: null, color: '#fbbf24', borderColor: '#f59e0b', glowColor: 'rgba(251, 191, 36, 0.6)' },
];

export function getRankByExp(exp: number): RankInfo {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (exp >= RANKS[i].minExp) return RANKS[i];
  }
  return RANKS[0];
}
