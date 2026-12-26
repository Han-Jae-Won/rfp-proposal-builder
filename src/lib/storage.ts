import type {
  Project,
  PromptJob,
  ProposalSection,
  RfpRequirement,
} from '../types/schema';

const STORAGE_KEYS = {
  guestToken: 'rfp_builder_guest_token',
  projects: 'rfp_builder_projects',
  requirements: 'rfp_builder_requirements',
  sections: 'rfp_builder_sections',
  jobs: 'rfp_builder_jobs',
} as const;

export interface StoreSnapshot {
  projects: Project[];
  requirements: RfpRequirement[];
  sections: ProposalSection[];
  jobs: PromptJob[];
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateGuestToken(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.guestToken);
    if (existing) return existing;
    const token = `guest_${createId()}`;
    localStorage.setItem(STORAGE_KEYS.guestToken, token);
    return token;
  } catch {
    return `guest_${createId()}`;
  }
}

function readArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeArray<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // storage quota fallback
  }
}

export function loadStore(): StoreSnapshot {
  return {
    projects: readArray<Project>(STORAGE_KEYS.projects),
    requirements: readArray<RfpRequirement>(STORAGE_KEYS.requirements),
    sections: readArray<ProposalSection>(STORAGE_KEYS.sections),
    jobs: readArray<PromptJob>(STORAGE_KEYS.jobs),
  };
}

export function saveProjects(projects: Project[]): void {
  writeArray(STORAGE_KEYS.projects, projects);
}

export function saveRequirements(requirements: RfpRequirement[]): void {
  writeArray(STORAGE_KEYS.requirements, requirements);
}

export function saveSections(sections: ProposalSection[]): void {
  writeArray(STORAGE_KEYS.sections, sections);
}

export function saveJobs(jobs: PromptJob[]): void {
  writeArray(STORAGE_KEYS.jobs, jobs);
}
