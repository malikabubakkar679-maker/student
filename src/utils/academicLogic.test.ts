import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProfileCompletion,
  computeDashboardMetrics,
  computeStudentAnalytics,
  csvEscape,
  getAssignmentLifecycle,
  getStudentSubmissionStatus,
  groupAssignmentsByYearMonth,
  isAssignmentDeadlineOver,
  isSafeExternalUrl,
  parseCsvStudents,
  resolveNotificationTarget,
  sortAssignmentsNewestFirst,
  stripUndefined,
  validateSubmissionPayload,
} from './academicLogic';
import type { Assignment, CampusSession, FormDefinition, FormResponse, StudentProfile, Submission } from '../types/academic';

const now = new Date('2026-12-28T12:00:00.000Z');

test('stripUndefined removes undefined fields recursively without altering valid data', () => {
  const cleaned = stripUndefined({
    id: 'form_1',
    bannerUrl: undefined,
    nested: { a: 1, b: undefined, c: '' },
    questions: [{ id: 'q1', label: 'Name', imageUrl: undefined, options: ['A', undefined as unknown as string] }],
  });
  assert.equal('bannerUrl' in cleaned, false);
  assert.equal('b' in cleaned.nested, false);
  assert.equal(cleaned.nested.c, '');
  assert.equal('imageUrl' in cleaned.questions[0], false);
  assert.deepEqual(cleaned.questions[0].options, ['A']);
});

test('isSafeExternalUrl accepts http/https and rejects javascript/data', () => {
  assert.equal(isSafeExternalUrl('https://github.com/smit/demo'), true);
  assert.equal(isSafeExternalUrl('http://localhost:3000'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>'), false);
  assert.equal(isSafeExternalUrl(''), false);
});

test('getAssignmentLifecycle evaluates draft, scheduled, active, closed, archived accurately', () => {
  assert.equal(
    getAssignmentLifecycle(
      { status: 'draft', startAt: '2026-12-20T00:00:00Z', deadlineAt: '2026-12-30T00:00:00Z' },
      now
    ),
    'draft'
  );
  assert.equal(
    getAssignmentLifecycle(
      { status: 'published', startAt: '2026-12-29T00:00:00Z', deadlineAt: '2027-01-05T00:00:00Z' },
      now
    ),
    'scheduled'
  );
  assert.equal(
    getAssignmentLifecycle(
      { status: 'published', startAt: '2026-12-20T00:00:00Z', deadlineAt: '2026-12-30T00:00:00Z' },
      now
    ),
    'active'
  );
  assert.equal(
    getAssignmentLifecycle(
      { status: 'published', startAt: '2026-12-01T00:00:00Z', deadlineAt: '2026-12-20T00:00:00Z' },
      now
    ),
    'closed'
  );
  assert.equal(
    getAssignmentLifecycle(
      { status: 'archived', startAt: '2026-12-01T00:00:00Z', deadlineAt: '2026-12-20T00:00:00Z' },
      now
    ),
    'archived'
  );
});

test('getStudentSubmissionStatus computes overdue, pending, late, and approved accurately', () => {
  const closedAsgn = { status: 'published' as const, startAt: '2026-12-01T00:00:00Z', deadlineAt: '2026-12-20T00:00:00Z' };
  const activeAsgn = { status: 'published' as const, startAt: '2026-12-20T00:00:00Z', deadlineAt: '2027-01-05T00:00:00Z' };

  assert.equal(getStudentSubmissionStatus(closedAsgn, undefined, now), 'overdue');
  assert.equal(getStudentSubmissionStatus(activeAsgn, undefined, now), 'pending');

  const lateSub: Submission = {
    id: 'sub1',
    assignmentId: 'a1',
    studentId: 's1',
    studentName: 'Ali',
    projectTitle: 'Portfolio',
    projectDescription: 'Responsive app built with React.',
    attachments: [],
    submittedAt: '2026-12-22T00:00:00Z',
    isLate: true,
    version: 1,
    versions: [],
    evaluationStatus: 'pending_review',
  };
  assert.equal(getStudentSubmissionStatus(closedAsgn, lateSub, now), 'late');
  assert.equal(
    getStudentSubmissionStatus(closedAsgn, { ...lateSub, evaluationStatus: 'approved' }, now),
    'approved'
  );
});

test('validateSubmissionPayload enforces late policy and required URLs', () => {
  const strictAsgn = {
    status: 'published' as const,
    startAt: '2026-12-01T00:00:00Z',
    deadlineAt: '2026-12-20T00:00:00Z',
    latePolicy: 'reject_late' as const,
    requireGithub: true,
    requireLiveUrl: true,
  };
  const result = validateSubmissionPayload(
    strictAsgn,
    { projectTitle: 'App', projectDescription: 'Built with Next and TS', githubUrl: '', liveUrl: 'javascript:bad' },
    now
  );
  assert.equal(result.valid, false);
  assert.equal(result.isLate, true);
  assert.ok(result.errors.some((e) => e.includes('late submissions are disabled')));
  assert.ok(result.errors.some((e) => e.includes('GitHub')));
});

test('calculateProfileCompletion tracks required fields accurately', () => {
  const partial = calculateProfileCompletion({
    fullName: 'Ayesha Khan',
    email: 'ayesha@smit.edu',
    whatsapp: '+92 300 1234567',
  });
  assert.equal(partial.completedCount, 3);
  assert.equal(partial.totalRequired, 7);
  assert.ok(partial.missingFields.includes('Student ID'));

  const complete = calculateProfileCompletion({
    fullName: 'Ayesha Khan',
    email: 'ayesha@smit.edu',
    whatsapp: '+92 300 1234567',
    course: 'Web & Mobile',
    batchName: 'WMA Batch 12',
    batchNumber: '12',
    studentId: 'SMIT-1201',
  });
  assert.equal(complete.percentage, 100);
  assert.equal(complete.missingFields.length, 0);
});

test('computeDashboardMetrics calculates metrics strictly from real records', () => {
  const students: StudentProfile[] = [
    {
      id: 's1', studentId: 'SMIT-101', fullName: 'A', email: 'a@smit.edu', whatsapp: '12345678',
      course: 'WMA', batchId: 'b1', batchName: 'Batch 1', batchNumber: '1', status: 'active',
      profileCompleted: true, enrolledAt: '2026-10-01T00:00:00Z',
    },
    {
      id: 's2', studentId: 'SMIT-102', fullName: 'B', email: 'b@smit.edu', whatsapp: '12345678',
      course: 'WMA', batchId: 'b1', batchName: 'Batch 1', batchNumber: '1', status: 'active',
      profileCompleted: true, enrolledAt: '2026-10-02T00:00:00Z',
    },
  ];
  const assignments: Assignment[] = [
    {
      id: 'a1', title: 'Task 1', summary: '', instructions: '', requirements: [], course: 'WMA',
      batchId: 'b1', batchName: 'Batch 1', targetStudentIds: [], projectType: 'Web',
      startAt: '2026-12-20T00:00:00Z', deadlineAt: '2027-01-05T00:00:00Z', timezone: 'Asia/Karachi',
      maxMarks: 100, rubric: [], allowedFileTypes: [], maxFileSizeMb: 10, requireGithub: true,
      requireLiveUrl: false, attachments: [], latePolicy: 'allow_late', allowResubmission: true,
      status: 'published', createdBy: 't1', createdAt: '2026-12-20T00:00:00Z',
    },
  ];
  const submissions: Submission[] = [
    {
      id: 'sub1', assignmentId: 'a1', studentId: 's1', studentName: 'A', projectTitle: 'P1',
      projectDescription: 'Full stack project description', attachments: [], submittedAt: '2026-12-25T10:00:00Z',
      isLate: false, version: 1, versions: [], evaluationStatus: 'pending_review',
    },
  ];
  const forms: FormDefinition[] = [];
  const formResponses: FormResponse[] = [];
  const sessions: CampusSession[] = [];

  const metrics = computeDashboardMetrics(students, assignments, submissions, forms, formResponses, sessions, 'all', now);
  assert.equal(metrics.totalStudents, 2);
  assert.equal(metrics.activeAssignments, 1);
  assert.equal(metrics.totalSubmissions, 1);
  assert.equal(metrics.unsubmittedSlots, 1);
  assert.equal(metrics.pendingReviews, 1);
  assert.equal(metrics.submissionRate, 50);
});

test('groupAssignmentsByYearMonth sorts descending by year and month', () => {
  const sample = [
    { id: '1', deadlineAt: '2026-10-15T00:00:00Z', createdAt: '2026-10-01T00:00:00Z' },
    { id: '2', deadlineAt: '2026-12-10T00:00:00Z', createdAt: '2026-12-01T00:00:00Z' },
    { id: '3', deadlineAt: '2025-11-20T00:00:00Z', createdAt: '2025-11-01T00:00:00Z' },
  ] as Assignment[];
  const grouped = groupAssignmentsByYearMonth(sample);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].year, 2026);
  assert.equal(grouped[0].months[0].monthLabel, 'December');
  assert.equal(grouped[1].year, 2025);
});

test('sortAssignmentsNewestFirst places latest assignments on top and isAssignmentDeadlineOver tracks expiration', () => {
  const list = [
    { id: 'old', createdAt: '2026-12-01T00:00:00Z', startAt: '2026-12-01T00:00:00Z', deadlineAt: '2026-12-20T00:00:00Z' },
    { id: 'new', createdAt: '2026-12-27T00:00:00Z', startAt: '2026-12-27T00:00:00Z', deadlineAt: '2027-01-05T00:00:00Z' },
  ] as Assignment[];
  const sorted = sortAssignmentsNewestFirst(list);
  assert.equal(sorted[0].id, 'new');
  assert.equal(sorted[1].id, 'old');
  assert.equal(isAssignmentDeadlineOver(list[0], now), true);
  assert.equal(isAssignmentDeadlineOver(list[1], now), false);
});

test('csvEscape neutralizes formula injection and parseCsvStudents imports valid rows', () => {
  assert.equal(csvEscape('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvEscape('Hello, "World"'), '"Hello, ""World"""');
  const rows = parseCsvStudents(
    'Full Name,Email,Student ID,Course,Batch,WhatsApp\nHamza Ali,hamza@smit.edu,SMIT-900,AI,AI Batch 4,+923001112233'
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].fullName, 'Hamza Ali');
  assert.equal(rows[0].studentId, 'SMIT-900');
});

test('computeStudentAnalytics calculates per-student percentages, graded scores, and standing', () => {
  const students: StudentProfile[] = [
    {
      id: 's1', studentId: 'SMIT-101', fullName: 'Ayesha', email: 'a@smit.edu', whatsapp: '12345678',
      course: 'WMA', batchId: 'b1', batchName: 'Batch 5', batchNumber: '5', status: 'active',
      profileCompleted: true, enrolledAt: '2026-10-01T00:00:00Z',
    },
    {
      id: 's2', studentId: 'SMIT-102', fullName: 'Bilal', email: 'b@smit.edu', whatsapp: '12345678',
      course: 'WMA', batchId: 'b1', batchName: 'Batch 5', batchNumber: '5', status: 'active',
      profileCompleted: true, enrolledAt: '2026-10-02T00:00:00Z',
    },
  ];
  const assignments: Assignment[] = [
    {
      id: 'a1', title: 'Task 1', summary: '', instructions: '', requirements: [], course: 'WMA',
      batchId: 'b1', batchName: 'Batch 5', targetStudentIds: [], projectType: 'Web',
      startAt: '2026-12-20T00:00:00Z', deadlineAt: '2027-01-05T00:00:00Z', timezone: 'Asia/Karachi',
      maxMarks: 100, rubric: [], allowedFileTypes: [], maxFileSizeMb: 10, requireGithub: true,
      requireLiveUrl: false, attachments: [], latePolicy: 'allow_late', allowResubmission: true,
      status: 'published', createdBy: 't1', createdAt: '2026-12-20T00:00:00Z',
    },
    {
      id: 'a2', title: 'Task 2', summary: '', instructions: '', requirements: [], course: 'WMA',
      batchId: 'b1', batchName: 'Batch 5', targetStudentIds: [], projectType: 'Web',
      startAt: '2026-12-22T00:00:00Z', deadlineAt: '2027-01-08T00:00:00Z', timezone: 'Asia/Karachi',
      maxMarks: 50, rubric: [], allowedFileTypes: [], maxFileSizeMb: 10, requireGithub: true,
      requireLiveUrl: false, attachments: [], latePolicy: 'allow_late', allowResubmission: true,
      status: 'published', createdBy: 't1', createdAt: '2026-12-22T00:00:00Z',
    },
  ];
  const submissions: Submission[] = [
    {
      id: 'sub1', assignmentId: 'a1', studentId: 's1', studentName: 'Ayesha', projectTitle: 'P1',
      projectDescription: 'Full stack project description', attachments: [], submittedAt: '2026-12-25T10:00:00Z',
      isLate: false, version: 1, versions: [], evaluationStatus: 'approved', marks: 90, checked: true,
    },
    {
      id: 'sub2', assignmentId: 'a2', studentId: 's1', studentName: 'Ayesha', projectTitle: 'P2',
      projectDescription: 'Second project description', attachments: [], submittedAt: '2026-12-26T10:00:00Z',
      isLate: true, version: 1, versions: [], evaluationStatus: 'reviewed', marks: 40,
    },
  ];

  const rows = computeStudentAnalytics(students, assignments, submissions);
  const ayesha = rows.find((r) => r.studentId === 's1')!;
  const bilal = rows.find((r) => r.studentId === 's2')!;
  assert.equal(ayesha.assignedCount, 2);
  assert.equal(ayesha.submittedCount, 2);
  assert.equal(ayesha.completionPct, 100);
  assert.equal(ayesha.avgScorePct, 85); // (90/100=90%, 40/50=80% -> avg 85%)
  assert.equal(ayesha.standing, 'Excellent');
  assert.equal(bilal.submittedCount, 0);
  assert.equal(bilal.completionPct, 0);
  assert.equal(bilal.avgScorePct, null);
  assert.equal(bilal.standing, 'At Risk');
});

test('resolveNotificationTarget routes student and teacher notifications to exact destinations', () => {
  assert.deepEqual(
    resolveNotificationTarget({ type: 'assignment', targetId: 'asgn_1' }, 'student'),
    { portal: 'student', page: 'assignments', targetId: 'asgn_1' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'revision', targetId: 'asgn_2' }, 'student'),
    { portal: 'student', page: 'assignments', targetId: 'asgn_2' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'grade', targetId: 'asgn_1' }, 'student'),
    { portal: 'student', page: 'results', targetId: 'asgn_1' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'form', targetId: 'form_1' }, 'student'),
    { portal: 'student', page: 'forms', targetId: 'form_1', shareFormId: 'form_1' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'announcement', targetId: 'ann_1' }, 'student'),
    { portal: 'student', page: 'dashboard', targetId: 'ann_1' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'session', targetId: 'legacy' }, 'student'),
    { portal: 'student', page: 'dashboard', targetId: 'legacy' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'submission', targetId: 'asgn_1' }, 'teacher'),
    { portal: 'teacher', page: 'submitted_assignments', targetId: 'asgn_1' }
  );
  assert.deepEqual(
    resolveNotificationTarget({ type: 'announcement', targetId: 'ann_1' }, 'teacher'),
    { portal: 'teacher', page: 'announcements', targetId: 'ann_1' }
  );
});
