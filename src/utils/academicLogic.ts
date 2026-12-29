import type {
  Assignment,
  AssignmentLifecycle,
  CampusSession,
  FormDefinition,
  FormResponse,
  NotificationItem,
  StudentDisplayStatus,
  StudentNavPage,
  StudentProfile,
  Submission,
  TeacherNavPage,
  UserRole,
} from '../types/academic';

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function isSafeExternalUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export interface NotificationRouteTarget {
  portal: UserRole;
  page: StudentNavPage | TeacherNavPage;
  targetId?: string;
  shareFormId?: string;
}

export function resolveNotificationTarget(
  notif: Pick<NotificationItem, 'type' | 'targetId'>,
  role: UserRole
): NotificationRouteTarget {
  if (role === 'teacher') {
    switch (notif.type) {
      case 'submission':
      case 'grade':
      case 'revision':
        return { portal: 'teacher', page: 'submitted_assignments', targetId: notif.targetId };
      case 'assignment':
      case 'deadline':
        return { portal: 'teacher', page: 'assignments', targetId: notif.targetId };
      case 'form':
        return { portal: 'teacher', page: 'forms', targetId: notif.targetId };
      case 'announcement':
        return { portal: 'teacher', page: 'announcements', targetId: notif.targetId };
      default:
        return { portal: 'teacher', page: 'dashboard', targetId: notif.targetId };
    }
  }

  switch (notif.type) {
    case 'assignment':
    case 'deadline':
    case 'revision':
      return { portal: 'student', page: 'assignments', targetId: notif.targetId };
    case 'grade':
      return { portal: 'student', page: 'results', targetId: notif.targetId };
    case 'form':
      return {
        portal: 'student',
        page: 'forms',
        targetId: notif.targetId,
        shareFormId: notif.targetId,
      };
    case 'announcement':
      return { portal: 'student', page: 'dashboard', targetId: notif.targetId };
    default:
      return { portal: 'student', page: 'dashboard', targetId: notif.targetId };
  }
}

export function sortAssignmentsNewestFirst(assignments: Assignment[]): Assignment[] {
  return [...assignments].sort((a, b) => {
    const tA = new Date(a.createdAt || a.startAt).getTime();
    const tB = new Date(b.createdAt || b.startAt).getTime();
    return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
  });
}

export function isAssignmentDeadlineOver(
  assignment: Pick<Assignment, 'deadlineAt'>,
  now: Date = new Date()
): boolean {
  const deadlineMs = new Date(assignment.deadlineAt).getTime();
  return Number.isFinite(deadlineMs) && now.getTime() > deadlineMs;
}

export function getAssignmentLifecycle(
  assignment: Pick<Assignment, 'status' | 'startAt' | 'deadlineAt'>,
  now: Date = new Date()
): AssignmentLifecycle {
  if (assignment.status === 'draft') return 'draft';
  if (assignment.status === 'archived') return 'archived';

  const nowMs = now.getTime();
  const startMs = new Date(assignment.startAt).getTime();
  const deadlineMs = new Date(assignment.deadlineAt).getTime();

  if (Number.isFinite(startMs) && nowMs < startMs) return 'scheduled';
  if (Number.isFinite(deadlineMs) && nowMs > deadlineMs) return 'closed';
  return 'active';
}

export function getAssignedStudents(
  assignment: Pick<Assignment, 'batchId' | 'targetStudentIds'>,
  students: StudentProfile[]
): StudentProfile[] {
  const activeStudents = students.filter((s) => s.status !== 'inactive');
  if (assignment.targetStudentIds && assignment.targetStudentIds.length > 0) {
    const targetSet = new Set(assignment.targetStudentIds);
    return activeStudents.filter((s) => targetSet.has(s.id));
  }
  if (assignment.batchId === 'all') return activeStudents;
  return activeStudents.filter((s) => s.batchId === assignment.batchId);
}

export function getStudentSubmissionStatus(
  assignment: Pick<Assignment, 'startAt' | 'deadlineAt' | 'status'>,
  submission: Submission | undefined,
  now: Date = new Date()
): StudentDisplayStatus {
  if (submission) {
    if (submission.evaluationStatus === 'approved') return 'approved';
    if (submission.evaluationStatus === 'revision_requested') return 'revision_requested';
    if (submission.evaluationStatus === 'reviewed') return 'reviewed';
    return submission.isLate ? 'late' : 'submitted';
  }
  const nowMs = now.getTime();
  const startMs = new Date(assignment.startAt).getTime();
  const deadlineMs = new Date(assignment.deadlineAt).getTime();

  if (Number.isFinite(startMs) && nowMs < startMs) return 'scheduled';
  if (Number.isFinite(deadlineMs) && nowMs > deadlineMs) return 'overdue';
  return 'pending';
}

export function formatCountdown(deadlineIso: string, now: Date = new Date()): string {
  const diff = new Date(deadlineIso).getTime() - now.getTime();
  if (!Number.isFinite(diff)) return 'No deadline';
  if (diff <= 0) {
    const pastHours = Math.floor(Math.abs(diff) / (1000 * 60 * 60));
    if (pastHours < 24) return `Closed ${pastHours}h ago`;
    const pastDays = Math.floor(pastHours / 24);
    return `Closed ${pastDays}d ago`;
  }
  const totalMinutes = Math.floor(diff / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

export function calculateProfileCompletion(profile: Partial<StudentProfile>): {
  percentage: number;
  completedCount: number;
  totalRequired: number;
  missingFields: string[];
} {
  const checks: Array<{ key: string; label: string; ok: boolean }> = [
    { key: 'fullName', label: 'Full name', ok: Boolean(profile.fullName?.trim() && profile.fullName.trim().length >= 2) },
    { key: 'email', label: 'Email address', ok: Boolean(profile.email?.trim() && profile.email.includes('@')) },
    { key: 'whatsapp', label: 'WhatsApp number', ok: Boolean(profile.whatsapp?.trim() && profile.whatsapp.replace(/\D/g, '').length >= 8) },
    { key: 'course', label: 'Course / program', ok: Boolean(profile.course?.trim()) },
    { key: 'batchName', label: 'Batch name', ok: Boolean(profile.batchName?.trim()) },
    { key: 'batchNumber', label: 'Batch number', ok: Boolean(profile.batchNumber?.trim()) },
    { key: 'studentId', label: 'Student ID', ok: Boolean(profile.studentId?.trim() && profile.studentId.trim().length >= 3) },
  ];
  const completedCount = checks.filter((c) => c.ok).length;
  const missingFields = checks.filter((c) => !c.ok).map((c) => c.label);
  const percentage = Math.round((completedCount / checks.length) * 100);
  return { percentage, completedCount, totalRequired: checks.length, missingFields };
}

export function validateSubmissionPayload(
  assignment: Pick<Assignment, 'startAt' | 'deadlineAt' | 'latePolicy' | 'requireGithub' | 'requireLiveUrl' | 'status'>,
  payload: {
    projectTitle: string;
    projectDescription: string;
    githubUrl?: string;
    liveUrl?: string;
  },
  now: Date = new Date()
): { valid: boolean; errors: string[]; isLate: boolean } {
  const errors: string[] = [];
  if (assignment.status !== 'published') {
    errors.push('This assignment is not currently open for submissions.');
  }

  const nowMs = now.getTime();
  const startMs = new Date(assignment.startAt).getTime();
  const deadlineMs = new Date(assignment.deadlineAt).getTime();

  if (Number.isFinite(startMs) && nowMs < startMs - 86400000) {
    errors.push('This assignment has not opened yet.');
  }

  const isLate = Number.isFinite(deadlineMs) && nowMs > deadlineMs;
  if (isLate && assignment.latePolicy === 'reject_late') {
    errors.push('The deadline has passed and late submissions are disabled for this assignment.');
  }

  if (!payload.projectTitle || payload.projectTitle.trim().length < 2) {
    errors.push('Project title must be at least 2 characters.');
  }
  if (!payload.projectDescription || payload.projectDescription.trim().length < 10) {
    errors.push('Please provide a short project description (at least 10 characters).');
  }
  if (assignment.requireGithub) {
    if (!payload.githubUrl?.trim()) {
      errors.push('A GitHub repository URL is required.');
    } else if (!isSafeExternalUrl(payload.githubUrl)) {
      errors.push('Please enter a valid http/https GitHub URL.');
    }
  } else if (payload.githubUrl?.trim() && !isSafeExternalUrl(payload.githubUrl)) {
    errors.push('GitHub URL must start with http:// or https://.');
  }

  if (assignment.requireLiveUrl) {
    if (!payload.liveUrl?.trim()) {
      errors.push('A live website/demo URL is required.');
    } else if (!isSafeExternalUrl(payload.liveUrl)) {
      errors.push('Please enter a valid http/https live demo URL.');
    }
  } else if (payload.liveUrl?.trim() && !isSafeExternalUrl(payload.liveUrl)) {
    errors.push('Live URL must start with http:// or https://.');
  }

  return { valid: errors.length === 0, errors, isLate };
}

export interface DashboardMetrics {
  totalStudents: number;
  activeAssignments: number;
  totalSubmissions: number;
  pendingReviews: number;
  unsubmittedSlots: number;
  overdueSlots: number;
  formsResponses: number;
  upcomingPresentations: number;
  submissionRate: number;
  submissionSplit: Array<{ name: string; value: number; color: string }>;
  monthlyActivity: Array<{ month: string; assignments: number; submissions: number }>;
  trendSeries: Array<{ label: string; submissions: number; reviewed: number }>;
  batchPerformance: Array<{ batch: string; avgScore: number; submissionRate: number }>;
}

export function computeDashboardMetrics(
  students: StudentProfile[],
  assignments: Assignment[],
  submissions: Submission[],
  forms: FormDefinition[],
  formResponses: FormResponse[],
  sessions: CampusSession[],
  batchFilter: string = 'all',
  now: Date = new Date()
): DashboardMetrics {
  const filteredStudents =
    batchFilter === 'all' ? students : students.filter((s) => s.batchName === batchFilter || s.batchId === batchFilter);
  const filteredAssignments =
    batchFilter === 'all'
      ? assignments
      : assignments.filter((a) => a.batchName === batchFilter || a.batchId === batchFilter);

  const assignedIdSet = new Set(filteredAssignments.map((a) => a.id));
  const studentIdSet = new Set(filteredStudents.map((s) => s.id));
  const filteredSubmissions = submissions.filter(
    (sub) => assignedIdSet.has(sub.assignmentId) && (batchFilter === 'all' || studentIdSet.has(sub.studentId))
  );

  const publishedAssignments = filteredAssignments.filter((a) => a.status === 'published');
  const publishedIdSet = new Set(publishedAssignments.map((a) => a.id));
  const publishedSubmissions = filteredSubmissions.filter((sub) => publishedIdSet.has(sub.assignmentId));
  const activeAssignments = publishedAssignments.filter((a) => getAssignmentLifecycle(a, now) === 'active').length;

  let totalExpected = 0;
  let unsubmittedSlots = 0;
  let overdueSlots = 0;

  for (const asgn of publishedAssignments) {
    const roster = getAssignedStudents(asgn, filteredStudents);
    totalExpected += roster.length;
    const isPastDeadline = new Date(asgn.deadlineAt).getTime() < now.getTime();
    for (const student of roster) {
      const hasSub = publishedSubmissions.some(
        (sub) => sub.assignmentId === asgn.id && sub.studentId === student.id
      );
      if (!hasSub) {
        unsubmittedSlots += 1;
        if (isPastDeadline) overdueSlots += 1;
      }
    }
  }

  const pendingReviews = filteredSubmissions.filter((s) => s.evaluationStatus === 'pending_review').length;
  const totalSubmissions = filteredSubmissions.length;
  const submissionRate = totalExpected > 0 ? Math.min(100, Math.round((publishedSubmissions.length / totalExpected) * 100)) : 0;

  const filteredFormIds = new Set(
    (batchFilter === 'all' ? forms : forms.filter((f) => f.batchName === 'All Batches' || f.batchName === batchFilter)).map(
      (f) => f.id
    )
  );
  const formsResponses = formResponses.filter((r) => filteredFormIds.has(r.formId)).length;

  const upcomingPresentations = sessions.filter(
    (s) =>
      s.type === 'presentation' &&
      s.status !== 'completed' &&
      (batchFilter === 'all' || s.batchName === batchFilter || s.batchName === 'All Batches')
  ).length;

  const submittedOnTime = publishedSubmissions.filter((s) => !s.isLate).length;
  const submittedLate = publishedSubmissions.filter((s) => s.isLate).length;

  const submissionSplit = [
    { name: 'On Time', value: submittedOnTime, color: '#2563EB' },
    { name: 'Late', value: submittedLate, color: '#F59E0B' },
    { name: 'Unsubmitted', value: Math.max(0, unsubmittedSlots - overdueSlots), color: '#64748B' },
    { name: 'Overdue', value: overdueSlots, color: '#EF4444' },
  ].filter((item) => item.value > 0);

  // Build monthly activity across recent 6 months
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthMap = new Map<string, { month: string; sortKey: number; assignments: number; submissions: number }>();

  const touchMonth = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
        sortKey: d.getFullYear() * 12 + d.getMonth(),
        assignments: 0,
        submissions: 0,
      });
    }
    return monthMap.get(key)!;
  };

  for (const a of filteredAssignments) {
    const bucket = touchMonth(a.createdAt || a.startAt);
    if (bucket) bucket.assignments += 1;
  }
  for (const s of filteredSubmissions) {
    const bucket = touchMonth(s.submittedAt);
    if (bucket) bucket.submissions += 1;
  }

  const monthlyActivity = Array.from(monthMap.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-6)
    .map(({ month, assignments: aCount, submissions: sCount }) => ({
      month,
      assignments: aCount,
      submissions: sCount,
    }));

  // Trend series grouped by submission day (last 8 active dates)
  const trendMap = new Map<string, { label: string; sortKey: number; submissions: number; reviewed: number }>();
  for (const sub of filteredSubmissions) {
    const d = new Date(sub.submittedAt);
    if (Number.isNaN(d.getTime())) continue;
    const dayKey = d.toISOString().slice(0, 10);
    if (!trendMap.has(dayKey)) {
      trendMap.set(dayKey, {
        label: `${monthNames[d.getMonth()]} ${d.getDate()}`,
        sortKey: d.getTime(),
        submissions: 0,
        reviewed: 0,
      });
    }
    const point = trendMap.get(dayKey)!;
    point.submissions += 1;
    if (sub.evaluationStatus === 'approved' || sub.evaluationStatus === 'reviewed') {
      point.reviewed += 1;
    }
  }
  const trendSeries = Array.from(trendMap.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-8)
    .map(({ label, submissions: sCount, reviewed }) => ({ label, submissions: sCount, reviewed }));

  // Batch performance comparison
  const batchNames = Array.from(new Set(filteredStudents.map((s) => s.batchName)));
  const batchPerformance = batchNames.map((bName) => {
    const bStudents = filteredStudents.filter((s) => s.batchName === bName);
    const bStudentIds = new Set(bStudents.map((s) => s.id));
    const bAssigns = publishedAssignments.filter((a) => a.batchName === bName || a.batchId === 'all');
    const bSubs = filteredSubmissions.filter((s) => bStudentIds.has(s.studentId));
    const scored = bSubs.filter((s) => typeof s.marks === 'number');
    let avgScore = 0;
    if (scored.length > 0) {
      const pctSum = scored.reduce((acc, s) => {
        const asgn = assignments.find((a) => a.id === s.assignmentId);
        const max = asgn?.maxMarks || 100;
        return acc + ((s.marks ?? 0) / max) * 100;
      }, 0);
      avgScore = Math.round(pctSum / scored.length);
    }
    const expected = bAssigns.length * bStudents.length;
    const rate = expected > 0 ? Math.min(100, Math.round((bSubs.length / expected) * 100)) : 0;
    return {
      batch: bName.length > 18 ? `${bName.slice(0, 16)}…` : bName,
      avgScore,
      submissionRate: rate,
    };
  });

  return {
    totalStudents: filteredStudents.length,
    activeAssignments,
    totalSubmissions,
    pendingReviews,
    unsubmittedSlots,
    overdueSlots,
    formsResponses,
    upcomingPresentations,
    submissionRate,
    submissionSplit,
    monthlyActivity,
    trendSeries,
    batchPerformance,
  };
}

export interface StudentAnalyticsRow {
  studentId: string;
  rollNo: string;
  fullName: string;
  email: string;
  batchName: string;
  status: StudentProfile['status'];
  assignedCount: number;
  submittedCount: number;
  onTimeCount: number;
  lateCount: number;
  checkedCount: number;
  gradedCount: number;
  completionPct: number;
  avgScorePct: number | null;
  standing: 'Excellent' | 'On Track' | 'Needs Attention' | 'At Risk';
}

export function computeStudentAnalytics(
  students: StudentProfile[],
  assignments: Assignment[],
  submissions: Submission[]
): StudentAnalyticsRow[] {
  const published = assignments.filter((a) => a.status === 'published');

  return students.map((stu) => {
    const assigned = published.filter((a) => {
      if (a.targetStudentIds?.length > 0) return a.targetStudentIds.includes(stu.id);
      return a.batchId === 'all' || a.batchId === stu.batchId || a.batchName === stu.batchName;
    });
    const assignedIds = new Set(assigned.map((a) => a.id));
    const stuSubs = submissions.filter(
      (sub) => (sub.studentId === stu.id || (stu.uid && sub.studentUid === stu.uid)) && assignedIds.has(sub.assignmentId)
    );

    const uniqueSubmittedIds = new Set(stuSubs.map((s) => s.assignmentId));
    const submittedCount = uniqueSubmittedIds.size;
    const assignedCount = assigned.length;
    const onTimeCount = stuSubs.filter((s) => !s.isLate).length;
    const lateCount = stuSubs.filter((s) => s.isLate).length;
    const checkedCount = stuSubs.filter((s) => Boolean(s.checked) || s.evaluationStatus === 'approved' || s.evaluationStatus === 'reviewed').length;

    const graded = stuSubs.filter((s) => typeof s.marks === 'number');
    let avgScorePct: number | null = null;
    if (graded.length > 0) {
      const pctSum = graded.reduce((acc, s) => {
        const asgn = assignments.find((a) => a.id === s.assignmentId);
        const max = asgn?.maxMarks || 100;
        return acc + Math.min(100, Math.round(((s.marks ?? 0) / max) * 100));
      }, 0);
      avgScorePct = Math.round(pctSum / graded.length);
    }

    const completionPct =
      assignedCount > 0 ? Math.min(100, Math.round((submittedCount / assignedCount) * 100)) : 0;

    let standing: StudentAnalyticsRow['standing'] = 'On Track';
    if (completionPct >= 85 && (avgScorePct === null || avgScorePct >= 80)) {
      standing = 'Excellent';
    } else if (completionPct >= 60 && (avgScorePct === null || avgScorePct >= 60)) {
      standing = 'On Track';
    } else if (completionPct >= 30) {
      standing = 'Needs Attention';
    } else {
      standing = 'At Risk';
    }

    return {
      studentId: stu.id,
      rollNo: stu.studentId,
      fullName: stu.fullName,
      email: stu.email,
      batchName: stu.batchName,
      status: stu.status,
      assignedCount,
      submittedCount,
      onTimeCount,
      lateCount,
      checkedCount,
      gradedCount: graded.length,
      completionPct,
      avgScorePct,
      standing,
    };
  });
}

export interface HistoryYearGroup {
  year: number;
  months: Array<{
    monthIndex: number;
    monthLabel: string;
    assignments: Assignment[];
  }>;
}

export function groupAssignmentsByYearMonth(assignments: Assignment[]): HistoryYearGroup[] {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const years = new Map<number, Map<number, Assignment[]>>();

  for (const a of assignments) {
    const d = new Date(a.deadlineAt || a.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const y = d.getFullYear();
    const m = d.getMonth();
    if (!years.has(y)) years.set(y, new Map());
    const yMap = years.get(y)!;
    if (!yMap.has(m)) yMap.set(m, []);
    yMap.get(m)!.push(a);
  }

  return Array.from(years.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, mMap]) => ({
      year,
      months: Array.from(mMap.entries())
        .sort((a, b) => b[0] - a[0])
        .map(([monthIndex, list]) => ({
          monthIndex,
          monthLabel: monthNames[monthIndex],
          assignments: list.sort(
            (x, y) => new Date(y.deadlineAt).getTime() - new Date(x.deadlineAt).getTime()
          ),
        })),
    }));
}

export function csvEscape(value: unknown): string {
  const raw = String(value ?? '');
  // Guard against spreadsheet formula injection
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const lines = [
    headers.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCsvStudents(csvText: string): Array<{
  fullName: string;
  email: string;
  studentId: string;
  course: string;
  batchName: string;
  batchNumber: string;
  whatsapp: string;
  city?: string;
}> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));

  const nameIdx = idx(['fullname', 'name', 'studentname']);
  const emailIdx = idx(['email', 'emailaddress']);
  const idIdx = idx(['studentid', 'id', 'rollno', 'rollnumber']);
  const courseIdx = idx(['course', 'program']);
  const batchIdx = idx(['batch', 'batchname']);
  const batchNumIdx = idx(['batchnumber', 'batchno']);
  const waIdx = idx(['whatsapp', 'phone', 'mobile']);
  const cityIdx = idx(['city', 'location']);

  if (nameIdx === -1 || emailIdx === -1) return [];

  const parsed = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const fullName = cols[nameIdx]?.trim();
    const email = cols[emailIdx]?.trim();
    if (!fullName || !email || !email.includes('@')) continue;
    parsed.push({
      fullName,
      email,
      studentId: cols[idIdx]?.trim() || `SMIT-${Date.now().toString().slice(-4)}-${i}`,
      course: cols[courseIdx]?.trim() || 'Web & Mobile App Development',
      batchName: cols[batchIdx]?.trim() || 'Batch 5',
      batchNumber: cols[batchNumIdx]?.trim() || '12',
      whatsapp: cols[waIdx]?.trim() || '+92 300 0000000',
      city: cols[cityIdx]?.trim() || undefined,
    });
  }
  return parsed;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
