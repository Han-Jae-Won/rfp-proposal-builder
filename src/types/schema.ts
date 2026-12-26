export type ProjectStatus = 'draft' | 'parsed' | 'outlined' | 'writing' | 'completed';

export type RequirementCategory = '기능' | '성능' | '보안' | '관리' | '품질' | '기타';

export type PromptStep = 'parse' | 'outline' | 'draft' | 'check';

export type PromptJobStatus = 'waiting' | 'applied' | 'error';

export type AppView = 'home' | 'analysis' | 'outline' | 'workspace' | 'projects';

export interface Project {
  id: string;
  user_id: string | null;
  guest_token: string;
  title: string;
  agency: string;
  budget_text: string;
  period_text: string;
  status: ProjectStatus;
  raw_rfp_text: string;
  created_at: string;
  updated_at: string;
}

export interface RfpRequirement {
  id: string;
  project_id: string;
  req_code: string;
  category: RequirementCategory;
  title: string;
  description: string;
  weight_score: number;
  is_covered: boolean;
}

export interface ProposalSection {
  id: string;
  project_id: string;
  parent_id: string | null;
  order_index: number;
  title: string;
  research_keywords: string[];
  must_include: string;
  user_memo: string;
  draft_content: string;
  missing_notes: string;
  linked_req_ids: string[];
  updated_at: string;
}

export interface PromptJob {
  id: string;
  project_id: string;
  step: PromptStep;
  target_section_id: string | null;
  prompt_text: string;
  raw_response: string;
  status: PromptJobStatus;
  error_message: string;
  created_at: string;
  applied_at: string | null;
}

export interface ParseStepResult {
  project_info: {
    title: string;
    agency: string;
    budget_text: string;
    period_text: string;
  };
  requirements: Array<{
    req_code: string;
    category?: string;
    title: string;
    description?: string;
    weight_score?: number;
  }>;
}

export interface OutlineStepResult {
  sections: Array<{
    order_index?: number;
    title: string;
    linked_req_ids: string[];
    research_keywords: string[];
    must_include?: string;
  }>;
}

export interface DraftStepResult {
  draft_content: string;
  covered_req_ids?: string[];
  missing_notes?: string;
}
