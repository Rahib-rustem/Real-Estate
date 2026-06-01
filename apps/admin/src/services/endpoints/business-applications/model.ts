import type { User } from '@apartments/shared';

export interface BusinessApplication {
  id: string;
  userId?: string;
  user?: User;
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: 'agency' | 'residential_complex';
  companyName: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  applicantNote?: string;
  applicantNoteAt?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type EntityStatus = 'draft' | 'pending_review' | 'active' | 'inactive' | 'suspended';
