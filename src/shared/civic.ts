export type ProblemCategory =
  | 'Damaged Roads'
  | 'Street Light Problems'
  | 'Drainage Problems'
  | 'Garbage Accumulation'
  | 'Water Supply Problems'
  | 'Electricity Problems'
  | 'Sanitation Issues'
  | 'Other Civic Problems';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Emergency';

export type ComplaintStatus = 'Reported' | 'Under Review' | 'In Progress' | 'Resolved';

export type DepartmentName =
  | 'Public Works Department'
  | 'Electricity Department'
  | 'Rural Development / Panchayat Department'
  | 'Sanitation Department'
  | 'Water Supply Department'
  | 'General Administration';

export const PROBLEM_CATEGORIES: ProblemCategory[] = [
  'Damaged Roads',
  'Street Light Problems',
  'Drainage Problems',
  'Garbage Accumulation',
  'Water Supply Problems',
  'Electricity Problems',
  'Sanitation Issues',
  'Other Civic Problems',
];

export const PRIORITY_LEVELS: PriorityLevel[] = ['Low', 'Medium', 'High', 'Emergency'];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Reported',
  'Under Review',
  'In Progress',
  'Resolved',
];

export const DEPARTMENTS: DepartmentName[] = [
  'Public Works Department',
  'Electricity Department',
  'Rural Development / Panchayat Department',
  'Sanitation Department',
  'Water Supply Department',
  'General Administration',
];

export const CATEGORY_DEPARTMENT_MAP: Record<ProblemCategory, DepartmentName> = {
  'Damaged Roads': 'Public Works Department',
  'Street Light Problems': 'Electricity Department',
  'Drainage Problems': 'Rural Development / Panchayat Department',
  'Garbage Accumulation': 'Sanitation Department',
  'Water Supply Problems': 'Water Supply Department',
  'Electricity Problems': 'Electricity Department',
  'Sanitation Issues': 'Sanitation Department',
  'Other Civic Problems': 'Rural Development / Panchayat Department',
};

export interface StatusHistoryEntry {
  status: ComplaintStatus;
  note: string;
  changedAt: string;
  changedBy: string;
}

export interface FeedbackRecord {
  id: string;
  complaintId: string;
  citizenId: string;
  citizenName: string;
  village: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ComplaintRecord {
  id: string;
  complaintId: string;
  citizenId: string;
  citizenName: string;
  mobile?: string;
  village: string;
  category: ProblemCategory;
  description: string;
  photoUrl: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  priority: PriorityLevel;
  status: ComplaintStatus;
  assignedDepartment: DepartmentName;
  authorityRemarks: string;
  resolutionDetails: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  statusHistory: StatusHistoryEntry[];
  feedback?: FeedbackRecord | null;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  complaintId: string;
  title: string;
  message: string;
  status: ComplaintStatus;
  read: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  role: 'citizen' | 'admin';
  fullName: string;
  email: string;
  mobile?: string;
  village?: string;
  roleTitle?: string;
}

export interface PublicStats {
  total: number;
  pending: number;
  underReview: number;
  inProgress: number;
  resolved: number;
  demoCount: number;
  liveCount: number;
}

export function getSuggestedDepartment(category: ProblemCategory): DepartmentName {
  return CATEGORY_DEPARTMENT_MAP[category] || 'Rural Development / Panchayat Department';
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith('/api/uploads/') ||
    url.startsWith('/src/assets/images/') ||
    url.startsWith('blob:')
  );
}
