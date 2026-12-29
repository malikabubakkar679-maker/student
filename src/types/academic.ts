export type UserRole = 'teacher' | 'student';

export type AssignmentStatus = 'draft' | 'published' | 'archived';
export type AssignmentLifecycle = 'draft' | 'scheduled' | 'active' | 'closed' | 'archived';
export type LatePolicy = 'allow_late' | 'reject_late';

export type SubmissionEvalStatus =
  | 'pending_review'
  | 'reviewed'
  | 'approved'
  | 'revision_requested';

export type StudentDisplayStatus =
  | 'approved'
  | 'reviewed'
  | 'revision_requested'
  | 'submitted'
  | 'late'
  | 'pending'
  | 'overdue'
  | 'scheduled';

export type FormQuestionType =
  | 'short_answer'
  | 'long_answer'
  | 'multiple_choice'
  | 'checkboxes'
  | 'dropdown'
  | 'email'
  | 'phone'
  | 'date'
  | 'file_upload'
  | 'linear_rating'
  | 'section';

export type SessionType = 'lecture' | 'workshop' | 'presentation' | 'office_hours';
export type SessionStatus = 'scheduled' | 'waiting' | 'live' | 'completed';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  profileCompleted: boolean;
  studentDocId?: string;
  updatedAt?: string;
}

export interface Batch {
  id: string;
  name: string;
  code: string;
  course: string;
  instructorName: string;
  term: string;
  status: 'active' | 'archived';
}

export interface StudentProfile {
  id: string;
  uid?: string;
  studentId: string;
  fullName: string;
  fatherName?: string;
  email: string;
  whatsapp: string;
  course: string;
  batchId: string;
  batchName: string;
  batchNumber: string;
  gender?: string;
  city?: string;
  address?: string;
  bio?: string;
  avatarUrl?: string;
  status: 'active' | 'inactive' | 'graduated';
  profileCompleted: boolean;
  enrolledAt: string;
}

export interface RubricItem {
  id: string;
  criterion: string;
  maxScore: number;
}

export interface AssignmentAttachment {
  id: string;
  name: string;
  url: string;
  sizeLabel: string;
}

export interface Assignment {
  id: string;
  title: string;
  projectName?: string;
  summary: string;
  instructions: string;
  requirements: string[];
  course: string;
  batchId: string;
  batchName: string;
  targetStudentIds: string[]; // empty means entire batch
  projectType: string;
  startAt: string; // ISO string
  deadlineAt: string; // ISO string
  presentationAt?: string;
  timezone: string;
  maxMarks: number;
  rubric: RubricItem[];
  allowedFileTypes: string[];
  maxFileSizeMb: number;
  requireGithub: boolean;
  requireLiveUrl: boolean;
  attachments: AssignmentAttachment[];
  latePolicy: LatePolicy;
  allowResubmission: boolean;
  status: AssignmentStatus;
  assignmentMode?: 'class' | 'form_proposal';
  sourceFormId?: string;
  sourceResponseId?: string;
  createdBy: string;
  createdAt: string;
}

export interface SubmissionVersion {
  version: number;
  projectTitle: string;
  projectDescription: string;
  githubUrl?: string;
  liveUrl?: string;
  comments?: string;
  attachmentNames: string[];
  submittedAt: string;
  isLate: boolean;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string; // StudentProfile.id
  studentUid?: string;
  studentName: string;
  projectTitle: string;
  projectDescription: string;
  githubUrl?: string;
  liveUrl?: string;
  comments?: string;
  attachments: AssignmentAttachment[];
  submittedAt: string;
  isLate: boolean;
  version: number;
  versions: SubmissionVersion[];
  evaluationStatus: SubmissionEvalStatus;
  marks?: number;
  rubricScores?: Record<string, number>;
  feedback?: string;
  evaluatedAt?: string;
  evaluatedBy?: string;
  checked?: boolean;
  checkedAt?: string;
  checkedBy?: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'general' | 'deadline' | 'event' | 'urgent';
  batchName: string;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  scheduledFor?: string;
  publishedAt?: string;
  authorName: string;
  createdBy: string;
}

export interface FormQuestion {
  id: string;
  type: FormQuestionType;
  label: string;
  description?: string;
  imageUrl?: string;
  required: boolean;
  options?: string[];
  scaleMax?: number;
}

export interface FormDefinition {
  id: string;
  title: string;
  description: string;
  bannerUrl?: string;
  status: 'draft' | 'published' | 'archived';
  batchName: string;
  allowMultipleResponses: boolean;
  restrictToAssigned: boolean;
  opensAt?: string;
  closesAt?: string;
  isProjectProposalForm?: boolean;
  linkedAssignmentId?: string;
  questions: FormQuestion[];
  createdAt: string;
  createdBy: string;
}

export interface FormResponse {
  id: string;
  formId: string;
  respondentUid?: string;
  respondentName: string;
  respondentEmail: string;
  studentId?: string;
  answers: Record<string, string | string[] | number>;
  convertedAssignmentId?: string;
  submittedAt: string;
}

export interface CampusSession {
  id: string;
  title: string;
  description: string;
  type: SessionType;
  batchName: string;
  startAt: string;
  endAt: string;
  meetingUrl?: string;
  linkedAssignmentId?: string;
  linkedFormId?: string;
  resources: AssignmentAttachment[];
  presenterStudentId?: string;
  presenterStudentName?: string;
  presenterProjectTitle?: string;
  presenterGithubUrl?: string;
  presenterLiveUrl?: string;
  evaluationNote?: string;
  evaluationMarks?: number;
  status: SessionStatus;
  createdBy: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type:
    | 'assignment'
    | 'submission'
    | 'deadline'
    | 'announcement'
    | 'grade'
    | 'revision'
    | 'form'
    | 'session';
  recipientRole: 'all' | 'teacher' | 'student';
  recipientId?: string;
  recipientUid?: string;
  actorUid?: string;
  targetId?: string;
  read: boolean;
  createdAt: string;
}

export interface StaffAdmin {
  id: string;
  uid?: string;
  fullName: string;
  email: string;
  staffRole: 'admin' | 'co_instructor' | 'assistant';
  title: string;
  status: 'active' | 'inactive';
  isOwner?: boolean;
  addedBy?: string;
  createdAt: string;
}

export interface WorkspaceSettings {
  campusName: string;
  academicTerm: string;
  timezone: string;
  defaultLatePolicy: LatePolicy;
  defaultMaxFileMb: number;
  autoNotifyStudents?: boolean;
  defaultAllowResubmission?: boolean;
  portalNotice?: string;
  updatedAt?: string;
}

export type TeacherNavPage =
  | 'dashboard'
  | 'assignments'
  | 'submitted_assignments'
  | 'forms'
  | 'announcements'
  | 'students'
  | 'reports'
  | 'staff'
  | 'settings'
  | 'sessions'
  | 'notifications';

export type StudentNavPage =
  | 'dashboard'
  | 'assignments'
  | 'forms'
  | 'results'
  | 'profile';
