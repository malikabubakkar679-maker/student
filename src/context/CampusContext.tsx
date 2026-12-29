import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  createStaffAuthUser,
  db,
  getAuthErrorMessage,
  handleFirestoreError,
  OperationType,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_BATCHES,
  INITIAL_FORM_RESPONSES,
  INITIAL_FORMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SESSIONS,
  INITIAL_STUDENTS,
  INITIAL_SUBMISSIONS,
  TEACHER_AVATAR_IMAGE,
} from '../data/seedData';
import { stripUndefined } from '../utils/academicLogic';
import type {
  Announcement,
  Assignment,
  Batch,
  CampusSession,
  FormDefinition,
  FormResponse,
  NotificationItem,
  StaffAdmin,
  StudentProfile,
  Submission,
  UserAccount,
  UserRole,
  WorkspaceSettings,
} from '../types/academic';

const PREVIEW_STORAGE_KEY = 'smit_edu_preview_state_v2';

const DEFAULT_STAFF_OWNER: StaffAdmin = {
  id: 'staff_owner',
  fullName: 'Sir Tatheer',
  email: BOOTSTRAPPED_ADMIN_EMAIL,
  staffRole: 'admin',
  title: 'Lead Instructor & Primary Admin',
  status: 'active',
  isOwner: true,
  addedBy: 'System',
  createdAt: '2026-01-01T00:00:00.000Z',
};

interface PreviewState {
  batches: Batch[];
  students: StudentProfile[];
  assignments: Assignment[];
  submissions: Submission[];
  announcements: Announcement[];
  forms: FormDefinition[];
  formResponses: FormResponse[];
  sessions: CampusSession[];
  notifications: NotificationItem[];
  staffAdmins: StaffAdmin[];
  settings: WorkspaceSettings;
}

function defaultPreviewState(): PreviewState {
  return {
    batches: INITIAL_BATCHES,
    students: INITIAL_STUDENTS,
    assignments: INITIAL_ASSIGNMENTS,
    submissions: INITIAL_SUBMISSIONS,
    announcements: INITIAL_ANNOUNCEMENTS,
    forms: INITIAL_FORMS,
    formResponses: INITIAL_FORM_RESPONSES,
    sessions: INITIAL_SESSIONS,
    notifications: INITIAL_NOTIFICATIONS,
    staffAdmins: [DEFAULT_STAFF_OWNER],
    settings: DEFAULT_SETTINGS,
  };
}

function loadPreviewState(): PreviewState {
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return defaultPreviewState();
    const parsed = JSON.parse(raw) as Partial<PreviewState>;
    return {
      batches: Array.isArray(parsed.batches) && parsed.batches.length > 0 ? parsed.batches : INITIAL_BATCHES,
      students: Array.isArray(parsed.students) && parsed.students.length > 0 ? parsed.students : INITIAL_STUDENTS,
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : INITIAL_ASSIGNMENTS,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : INITIAL_SUBMISSIONS,
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : INITIAL_ANNOUNCEMENTS,
      forms: Array.isArray(parsed.forms) ? parsed.forms : INITIAL_FORMS,
      formResponses: Array.isArray(parsed.formResponses) ? parsed.formResponses : INITIAL_FORM_RESPONSES,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : INITIAL_SESSIONS,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
      staffAdmins:
        Array.isArray(parsed.staffAdmins) && parsed.staffAdmins.length > 0
          ? parsed.staffAdmins
          : [DEFAULT_STAFF_OWNER],
      settings: parsed.settings ? { ...DEFAULT_SETTINGS, ...parsed.settings } : DEFAULT_SETTINGS,
    };
  } catch {
    return defaultPreviewState();
  }
}

export type BrowserPushStatus = 'unsupported' | 'default' | 'granted' | 'denied';

export interface ToastMessage {
  id: string;
  title: string;
  variant: 'success' | 'error' | 'info';
}

interface CampusContextValue {
  // Auth & Mode
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  account: UserAccount | null;
  mode: 'signed_out' | 'firebase' | 'preview';
  loginWithGoogle: () => Promise<void>;
  loginWithEmailPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerStudentWithEmailPassword: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginAdminWithEmailPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginAdminWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  enterPreview: (role: UserRole) => void;
  switchPreviewStudent: (studentId: string) => void;
  logout: () => Promise<void>;

  // Data
  batches: Batch[];
  students: StudentProfile[];
  assignments: Assignment[];
  submissions: Submission[];
  announcements: Announcement[];
  forms: FormDefinition[];
  formResponses: FormResponse[];
  sessions: CampusSession[];
  notifications: NotificationItem[];
  staffAdmins: StaffAdmin[];
  settings: WorkspaceSettings;
  currentStudentProfile: StudentProfile | null;
  dataLoading: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, variant?: ToastMessage['variant']) => void;
  pushAlerts: NotificationItem[];
  dismissPushAlert: (id: string) => void;
  browserPushStatus: BrowserPushStatus;
  requestBrowserPushPermission: () => Promise<BrowserPushStatus>;
  registerNotificationClickHandler: (handler: (n: NotificationItem) => void) => () => void;

  // Actions
  seedSampleData: () => Promise<void>;
  resetPreviewData: () => void;
  completeStudentOnboarding: (updates: Partial<StudentProfile>) => Promise<void>;
  saveStudent: (student: StudentProfile, isNew: boolean) => Promise<void>;
  bulkUpdateStudents: (ids: string[], patch: Partial<StudentProfile>) => Promise<void>;
  bulkDeleteStudents: (ids: string[]) => Promise<void>;
  importStudentsBatch: (list: StudentProfile[]) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  saveBatch: (batch: Batch) => Promise<void>;
  saveAssignment: (assignment: Assignment, notify?: boolean) => Promise<void>;
  updateAssignmentSchedule: (
    assignmentId: string,
    updates: { startAt: string; deadlineAt: string; presentationAt?: string }
  ) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  submitAssignment: (submission: Submission) => Promise<void>;
  toggleSubmissionCheck: (submissionId: string, checked: boolean) => Promise<void>;
  evaluateSubmission: (
    submissionId: string,
    updates: Pick<Submission, 'evaluationStatus' | 'marks' | 'rubricScores' | 'feedback' | 'evaluatedBy'>
  ) => Promise<void>;
  saveAnnouncement: (announcement: Announcement, notify?: boolean) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  saveForm: (form: FormDefinition) => Promise<void>;
  deleteForm: (id: string) => Promise<void>;
  submitFormResponse: (response: FormResponse) => Promise<void>;
  updateFormResponse: (id: string, updates: Partial<FormResponse>) => Promise<void>;
  deleteFormResponse: (id: string) => Promise<void>;
  saveSession: (session: CampusSession, notify?: boolean) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  saveSettings: (next: WorkspaceSettings) => Promise<void>;
  addStaffAdmin: (payload: {
    fullName: string;
    email: string;
    password?: string;
    title: string;
    staffRole: StaffAdmin['staffRole'];
  }) => Promise<{ ok: boolean; error?: string }>;
  updateStaffAdmin: (staff: StaffAdmin) => Promise<void>;
  removeStaffAdmin: (staff: StaffAdmin) => Promise<void>;
}

const CampusContext = createContext<CampusContextValue | null>(null);

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [mode, setMode] = useState<'signed_out' | 'firebase' | 'preview'>('signed_out');
  const [dataLoading, setDataLoading] = useState(false);

  // Local preview store (used only before real Firebase login or in explicit preview mode)
  const [previewStore, setPreviewStore] = useState<PreviewState>(() => loadPreviewState());
  const [previewStudentId, setPreviewStudentId] = useState<string>(INITIAL_STUDENTS[0]?.id || 'stu_01');

  // Live Firestore store
  const [fbBatches, setFbBatches] = useState<Batch[]>([]);
  const [fbStudents, setFbStudents] = useState<StudentProfile[]>([]);
  const [fbAssignments, setFbAssignments] = useState<Assignment[]>([]);
  const [fbSubmissions, setFbSubmissions] = useState<Submission[]>([]);
  const [fbAnnouncements, setFbAnnouncements] = useState<Announcement[]>([]);
  const [fbForms, setFbForms] = useState<FormDefinition[]>([]);
  const [fbFormResponses, setFbFormResponses] = useState<FormResponse[]>([]);
  const [fbSessions, setFbSessions] = useState<CampusSession[]>([]);
  const [fbNotifications, setFbNotifications] = useState<NotificationItem[]>([]);
  const [fbStaffAdmins, setFbStaffAdmins] = useState<StaffAdmin[]>([]);
  const [fbSettings, setFbSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pushAlerts, setPushAlerts] = useState<NotificationItem[]>([]);
  const [browserPushStatus, setBrowserPushStatus] = useState<BrowserPushStatus>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission as BrowserPushStatus;
  });

  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const baselineKeyRef = useRef<string>('');
  const notifClickHandlerRef = useRef<((n: NotificationItem) => void) | null>(null);

  const registerNotificationClickHandler = useCallback((handler: (n: NotificationItem) => void) => {
    notifClickHandlerRef.current = handler;
    return () => {
      if (notifClickHandlerRef.current === handler) {
        notifClickHandlerRef.current = null;
      }
    };
  }, []);

  const dismissPushAlert = useCallback((id: string) => {
    setPushAlerts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const requestBrowserPushPermission = useCallback(async (): Promise<BrowserPushStatus> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPushStatus('unsupported');
      return 'unsupported';
    }
    try {
      const result = (await window.Notification.requestPermission()) as BrowserPushStatus;
      setBrowserPushStatus(result);
      if (result === 'granted') {
        pushToast('Browser push alerts enabled for SMIT Edu.');
      } else if (result === 'denied') {
        pushToast('Browser notifications blocked. In-app push banners remain active.', 'info');
      }
      return result;
    } catch {
      return browserPushStatus;
    }
  }, [browserPushStatus]);

  const pushToast = useCallback((title: string, variant: ToastMessage['variant'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, title, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Lock light theme strictly across all portals & remove any residual dark class
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Persist preview store to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(previewStore));
    } catch {
      // ignore
    }
  }, [previewStore]);

  // Startup Firestore connectivity check
  useEffect(() => {
    void testConnection();
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        const isAdminEmail =
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && user.emailVerified;

        if (snap.exists()) {
          const data = snap.data() as UserAccount;
          setAccount({
            ...data,
            role: isAdminEmail ? 'teacher' : data.role,
          });
        } else {
          const newAccount: UserAccount = stripUndefined({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'Campus User'),
            photoUrl: user.photoURL || (isAdminEmail ? TEACHER_AVATAR_IMAGE : ''),
            role: isAdminEmail ? 'teacher' : 'student',
            profileCompleted: isAdminEmail,
            updatedAt: new Date().toISOString(),
          });
          await setDoc(userRef, newAccount);
          setAccount(newAccount);
        }
        setMode('firebase');
      } catch (err) {
        console.error('Failed to sync user account:', err);
        const isAdminEmail =
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && user.emailVerified;
        setAccount({
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'SMIT User',
          photoUrl: user.photoURL || '',
          role: isAdminEmail ? 'teacher' : 'student',
          profileCompleted: isAdminEmail,
        });
        setMode('firebase');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const firebaseUid = firebaseUser?.uid || '';
  const firebaseEmail = firebaseUser?.email || '';
  const accountRole = account?.role || '';

  // Live Firestore subscriptions when in firebase mode
  useEffect(() => {
    if (mode !== 'firebase' || !firebaseUid || !accountRole) return;
    setDataLoading(true);
    const isTeacherRole = accountRole === 'teacher';
    const uid = firebaseUid;
    const email = firebaseEmail;

    const unsubs: Array<() => void> = [];

    const subscribe = <T,>(
      path: string,
      qRef: ReturnType<typeof query>,
      setter: (items: T[]) => void
    ) => {
      const unsub = onSnapshot(
        qRef,
        (snap) => {
          const items = snap.docs.map((d) => ({ ...(d.data() as T) }));
          setter(items);
          setDataLoading(false);
        },
        (error) => {
          setDataLoading(false);
          try {
            handleFirestoreError(error, OperationType.LIST, path);
          } catch {
            // Keep UI alive if a rule denies a collection before teacher seeds data
          }
        }
      );
      unsubs.push(unsub);
    };

    subscribe<Batch>('batches', query(collection(db, 'batches'), limit(50)), setFbBatches);

    subscribe<StudentProfile>(
      'students',
      isTeacherRole
        ? query(collection(db, 'students'), limit(200))
        : query(collection(db, 'students'), where('email', '==', email), limit(5)),
      setFbStudents
    );

    subscribe<Assignment>(
      'assignments',
      isTeacherRole
        ? query(collection(db, 'assignments'), limit(100))
        : query(collection(db, 'assignments'), where('status', '==', 'published'), limit(100)),
      setFbAssignments
    );

    subscribe<Submission>(
      'submissions',
      isTeacherRole
        ? query(collection(db, 'submissions'), limit(300))
        : query(collection(db, 'submissions'), where('studentUid', '==', uid), limit(100)),
      setFbSubmissions
    );

    subscribe<Announcement>(
      'announcements',
      isTeacherRole
        ? query(collection(db, 'announcements'), limit(100))
        : query(collection(db, 'announcements'), where('status', '==', 'published'), limit(50)),
      setFbAnnouncements
    );

    subscribe<FormDefinition>(
      'forms',
      isTeacherRole
        ? query(collection(db, 'forms'), limit(100))
        : query(collection(db, 'forms'), where('status', '==', 'published'), limit(50)),
      setFbForms
    );

    subscribe<FormResponse>(
      'form_responses',
      isTeacherRole
        ? query(collection(db, 'form_responses'), limit(300))
        : query(collection(db, 'form_responses'), where('respondentUid', '==', uid), limit(100)),
      setFbFormResponses
    );

    subscribe<CampusSession>('sessions', query(collection(db, 'sessions'), limit(100)), setFbSessions);

    if (isTeacherRole) {
      subscribe<NotificationItem>('notifications', query(collection(db, 'notifications'), limit(100)), setFbNotifications);
    } else {
      let allRoleNotifs: NotificationItem[] = [];
      let uidRoleNotifs: NotificationItem[] = [];
      const mergeNotifs = () => {
        const merged = new Map<string, NotificationItem>();
        for (const item of allRoleNotifs) merged.set(item.id, item);
        for (const item of uidRoleNotifs) merged.set(item.id, item);
        setFbNotifications(Array.from(merged.values()));
      };
      const unsubAll = onSnapshot(
        query(collection(db, 'notifications'), where('recipientRole', '==', 'all'), limit(40)),
        (snap) => {
          allRoleNotifs = snap.docs.map((d) => d.data() as NotificationItem);
          mergeNotifs();
          setDataLoading(false);
        },
        () => {
          setDataLoading(false);
        }
      );
      const unsubMine = onSnapshot(
        query(collection(db, 'notifications'), where('recipientUid', '==', uid), limit(40)),
        (snap) => {
          uidRoleNotifs = snap.docs.map((d) => d.data() as NotificationItem);
          mergeNotifs();
          setDataLoading(false);
        },
        () => {
          setDataLoading(false);
        }
      );
      unsubs.push(unsubAll, unsubMine);
    }

    if (isTeacherRole) {
      subscribe<StaffAdmin>('staff_admins', query(collection(db, 'staff_admins'), limit(50)), setFbStaffAdmins);
    }

    const settingsUnsub = onSnapshot(
      doc(db, 'settings', 'campus'),
      (snap) => {
        if (snap.exists()) {
          setFbSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as WorkspaceSettings) });
        }
      },
      () => {
        // ignore missing settings
      }
    );
    unsubs.push(settingsUnsub);

    return () => {
      unsubs.forEach((fn) => {
        try {
          fn();
        } catch {
          // Ignore stream abort errors during teardown
        }
      });
    };
  }, [mode, firebaseUid, firebaseEmail, accountRole]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithGoogle();
      pushToast('Signed in with Google');
    } catch (err) {
      pushToast(getAuthErrorMessage(err), 'error');
    }
  }, [pushToast]);

  const loginWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        await signInWithEmail(email, password);
        pushToast('Signed in to SMIT Edu');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getAuthErrorMessage(err) };
      }
    },
    [pushToast]
  );

  const registerStudentWithEmailPassword = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        await registerWithEmail(fullName, email, password);
        pushToast('Account created! Check your email to verify your address.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getAuthErrorMessage(err) };
      }
    },
    [pushToast]
  );

  const loginAdminWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const cred = await signInWithEmail(email, password);
        const user = cred.user;
        const isBootstrappedAdmin =
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && user.emailVerified;

        let roleFromDb: UserRole | null = null;
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            roleFromDb = (snap.data() as UserAccount).role;
          }
        } catch {
          roleFromDb = null;
        }

        if (!isBootstrappedAdmin && roleFromDb !== 'teacher') {
          await signOutUser();
          setAccount(null);
          setMode('signed_out');
          return {
            ok: false,
            error: 'Access denied. Only authorized admin or instructor accounts can sign in here.',
          };
        }

        pushToast('Welcome to the Admin Portal');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getAuthErrorMessage(err) };
      }
    },
    [pushToast]
  );

  const loginAdminWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const cred = await signInWithGoogle();
      const user = cred.user;
      const isBootstrappedAdmin =
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && user.emailVerified;

      let roleFromDb: UserRole | null = null;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          roleFromDb = (snap.data() as UserAccount).role;
        }
      } catch {
        roleFromDb = null;
      }

      if (!isBootstrappedAdmin && roleFromDb !== 'teacher') {
        await signOutUser();
        setAccount(null);
        setMode('signed_out');
        return {
          ok: false,
          error: 'Access denied. Only authorized admin or instructor accounts can sign in here.',
        };
      }

      pushToast('Welcome to the Admin Portal');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getAuthErrorMessage(err) };
    }
  }, [pushToast]);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        await sendPasswordReset(email);
        pushToast('Password reset email sent');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getAuthErrorMessage(err) };
      }
    },
    [pushToast]
  );

  const enterPreview = useCallback(
    (role: UserRole) => {
      if (role === 'teacher') {
        setAccount({
          uid: 'preview_teacher',
          email: 'tatheer@smit.edu',
          displayName: 'Sir Tatheer',
          photoUrl: TEACHER_AVATAR_IMAGE,
          role: 'teacher',
          profileCompleted: true,
        });
      } else {
        const stu = previewStore.students.find((s) => s.id === previewStudentId) || previewStore.students[0];
        setAccount({
          uid: stu?.id || 'preview_student',
          email: stu?.email || 'student@students.smit.edu',
          displayName: stu?.fullName || 'Student Preview',
          photoUrl: stu?.avatarUrl || '',
          role: 'student',
          profileCompleted: stu?.profileCompleted ?? true,
          studentDocId: stu?.id,
        });
      }
      setMode('preview');
    },
    [previewStore.students, previewStudentId]
  );

  const switchPreviewStudent = useCallback(
    (studentId: string) => {
      setPreviewStudentId(studentId);
      const stu = previewStore.students.find((s) => s.id === studentId);
      if (stu && mode === 'preview') {
        setAccount({
          uid: stu.id,
          email: stu.email,
          displayName: stu.fullName,
          photoUrl: stu.avatarUrl || '',
          role: 'student',
          profileCompleted: stu.profileCompleted,
          studentDocId: stu.id,
        });
      }
    },
    [mode, previewStore.students]
  );

  const logout = useCallback(async () => {
    if (mode === 'firebase') {
      await signOutUser();
    }
    setAccount(null);
    setMode('signed_out');
    pushToast('Signed out of SMIT Edu', 'info');
  }, [mode, pushToast]);

  // Active data slices
  const batches = mode === 'firebase' ? fbBatches : previewStore.batches;
  const students = mode === 'firebase' ? fbStudents : previewStore.students;
  const assignments = mode === 'firebase' ? fbAssignments : previewStore.assignments;
  const submissions = mode === 'firebase' ? fbSubmissions : previewStore.submissions;
  const announcements = mode === 'firebase' ? fbAnnouncements : previewStore.announcements;
  const forms = mode === 'firebase' ? fbForms : previewStore.forms;
  const formResponses = mode === 'firebase' ? fbFormResponses : previewStore.formResponses;
  const sessions = mode === 'firebase' ? fbSessions : previewStore.sessions;
  const notifications = useMemo(() => {
    const raw = mode === 'firebase' ? fbNotifications : previewStore.notifications;
    return [...raw].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [mode, fbNotifications, previewStore.notifications]);
  const staffAdmins = useMemo(() => {
    const raw = mode === 'firebase' ? fbStaffAdmins : previewStore.staffAdmins;
    const hasOwner = raw.some((s) => s.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
    const combined = hasOwner ? raw : [DEFAULT_STAFF_OWNER, ...raw];
    return [...combined].sort((a, b) => (a.isOwner ? -1 : b.isOwner ? 1 : a.fullName.localeCompare(b.fullName)));
  }, [mode, fbStaffAdmins, previewStore.staffAdmins]);
  const settings = mode === 'firebase' ? fbSettings : previewStore.settings;

  const currentStudentProfile = useMemo(() => {
    if (!account || account.role !== 'student') return null;
    if (mode === 'preview') {
      return students.find((s) => s.id === (account.studentDocId || previewStudentId)) || students[0] || null;
    }
    return students.find((s) => s.uid === account.uid || s.email === account.email) || null;
  }, [account, mode, previewStudentId, students]);

  const firePushBanner = useCallback(
    (notif: NotificationItem) => {
      seenNotifIdsRef.current.add(notif.id);
      setPushAlerts((prev) => [notif, ...prev.filter((p) => p.id !== notif.id)].slice(0, 3));
      window.setTimeout(() => {
        setPushAlerts((prev) => prev.filter((p) => p.id !== notif.id));
      }, 9000);

      if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
        try {
          const nativeNotif = new window.Notification(notif.title, {
            body: notif.message,
            tag: notif.id,
          });
          nativeNotif.onclick = () => {
            window.focus();
            notifClickHandlerRef.current?.(notif);
            nativeNotif.close();
          };
        } catch {
          // Ignore environments blocking constructor Notifications
        }
      }
    },
    []
  );

  // Trigger real-time push alerts for brand-new unread notifications arriving for the signed-in user
  useEffect(() => {
    if (mode === 'signed_out' || !account) {
      baselineKeyRef.current = '';
      seenNotifIdsRef.current.clear();
      setPushAlerts([]);
      return;
    }

    const sessionKey = `${mode}:${account.uid}:${account.role}`;
    const relevant = notifications.filter((n) => {
      if (account.role === 'teacher') {
        return n.recipientRole === 'teacher' || (n.recipientRole === 'all' && n.type === 'announcement');
      }
      return (
        n.recipientRole === 'all' ||
        (n.recipientRole === 'student' &&
          ((!n.recipientUid && !n.recipientId) ||
            n.recipientUid === account.uid ||
            (currentStudentProfile?.id && n.recipientId === currentStudentProfile.id)))
      );
    });

    if (baselineKeyRef.current !== sessionKey) {
      baselineKeyRef.current = sessionKey;
      seenNotifIdsRef.current = new Set(relevant.map((n) => n.id));
      return;
    }

    const freshUnread = relevant.filter((n) => !n.read && !seenNotifIdsRef.current.has(n.id));
    for (const item of freshUnread) {
      firePushBanner(item);
    }
    for (const item of relevant) {
      seenNotifIdsRef.current.add(item.id);
    }
  }, [account, currentStudentProfile?.id, firePushBanner, mode, notifications]);

  // Helper to emit a notification
  const emitNotification = useCallback(
    async (payload: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) => {
      const notif: NotificationItem = stripUndefined({
        ...payload,
        ...(account?.uid && account.role !== 'teacher' ? { actorUid: account.uid } : {}),
        id: makeId('notif'),
        read: false,
        createdAt: new Date().toISOString(),
      });
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'notifications', notif.id), notif);
        } catch (err) {
          console.error('Notification write failed:', err);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          notifications: [notif, ...prev.notifications],
        }));
      }
    },
    [account?.role, account?.uid, mode]
  );

  // Seed sample campus data into Firestore
  const seedSampleData = useCallback(async () => {
    if (mode !== 'firebase') {
      setPreviewStore(defaultPreviewState());
      pushToast('Preview campus data restored.');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const b of INITIAL_BATCHES) batch.set(doc(db, 'batches', b.id), stripUndefined(b));
      for (const s of INITIAL_STUDENTS) batch.set(doc(db, 'students', s.id), stripUndefined(s));
      for (const a of INITIAL_ASSIGNMENTS) batch.set(doc(db, 'assignments', a.id), stripUndefined(a));
      for (const sub of INITIAL_SUBMISSIONS) batch.set(doc(db, 'submissions', sub.id), stripUndefined(sub));
      for (const ann of INITIAL_ANNOUNCEMENTS) batch.set(doc(db, 'announcements', ann.id), stripUndefined(ann));
      for (const f of INITIAL_FORMS) batch.set(doc(db, 'forms', f.id), stripUndefined(f));
      for (const r of INITIAL_FORM_RESPONSES) batch.set(doc(db, 'form_responses', r.id), stripUndefined(r));
      for (const sess of INITIAL_SESSIONS) batch.set(doc(db, 'sessions', sess.id), stripUndefined(sess));
      for (const n of INITIAL_NOTIFICATIONS) batch.set(doc(db, 'notifications', n.id), stripUndefined(n));
      batch.set(doc(db, 'settings', 'campus'), stripUndefined({ ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() }));
      await batch.commit();
      pushToast('Sample SMIT Edu campus data loaded into Firestore.');
    } catch (err) {
      pushToast('Could not seed sample data. Ensure you are signed in as verified teacher.', 'error');
      handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
    }
  }, [mode, pushToast]);

  const resetPreviewData = useCallback(() => {
    setPreviewStore(defaultPreviewState());
    pushToast('Demo dataset reset to defaults.', 'info');
  }, [pushToast]);

  const completeStudentOnboarding = useCallback(
    async (updates: Partial<StudentProfile>) => {
      if (!account) return;
      const docId = currentStudentProfile?.id || `stu_${account.uid.slice(0, 18)}`;
      const fullProfile: StudentProfile = {
        id: docId,
        uid: account.uid,
        studentId: updates.studentId || currentStudentProfile?.studentId || '',
        fullName: updates.fullName || account.displayName,
        fatherName: updates.fatherName ?? currentStudentProfile?.fatherName ?? '',
        email: updates.email || account.email,
        whatsapp: updates.whatsapp || '',
        course: updates.course || 'Web & Mobile App Development',
        batchId: updates.batchId || batches[0]?.id || 'batch_wma_12',
        batchName: updates.batchName || batches[0]?.name || 'Batch 5',
        batchNumber: updates.batchNumber || '5',
        gender: updates.gender ?? currentStudentProfile?.gender ?? '',
        city: updates.city ?? currentStudentProfile?.city ?? '',
        address: updates.address ?? currentStudentProfile?.address ?? '',
        bio: updates.bio ?? currentStudentProfile?.bio ?? '',
        avatarUrl: updates.avatarUrl || account.photoUrl || '',
        status: currentStudentProfile?.status || 'active',
        profileCompleted: true,
        enrolledAt: currentStudentProfile?.enrolledAt || new Date().toISOString(),
      };

      const cleanProfile = stripUndefined(fullProfile);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'students', docId), cleanProfile);
          await updateDoc(
            doc(db, 'users', account.uid),
            stripUndefined({
              displayName: cleanProfile.fullName,
              photoUrl: cleanProfile.avatarUrl,
              profileCompleted: true,
              studentDocId: docId,
              updatedAt: new Date().toISOString(),
            })
          );
        } catch (err) {
          pushToast('Could not save student profile. Please check your details and try again.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `students/${docId}`);
        }
      } else {
        setPreviewStore((prev) => {
          const exists = prev.students.some((s) => s.id === docId);
          return {
            ...prev,
            students: exists
              ? prev.students.map((s) => (s.id === docId ? cleanProfile : s))
              : [cleanProfile, ...prev.students],
          };
        });
      }
      setAccount((prev) =>
        prev
          ? {
              ...prev,
              displayName: cleanProfile.fullName,
              photoUrl: cleanProfile.avatarUrl,
              profileCompleted: true,
              studentDocId: docId,
            }
          : null
      );
      pushToast('Student profile saved successfully.');
    },
    [account, batches, currentStudentProfile, mode, pushToast]
  );

  const saveStudent = useCallback(
    async (student: StudentProfile, isNew: boolean) => {
      const cleanStudent = stripUndefined(student);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'students', cleanStudent.id), cleanStudent);
        } catch (err) {
          pushToast('Failed to save student record.', 'error');
          handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `students/${cleanStudent.id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          students: isNew
            ? [cleanStudent, ...prev.students]
            : prev.students.map((s) => (s.id === cleanStudent.id ? cleanStudent : s)),
        }));
      }
      pushToast(isNew ? `Enrolled ${cleanStudent.fullName}.` : `Updated ${cleanStudent.fullName}.`);
    },
    [mode, pushToast]
  );

  const importStudentsBatch = useCallback(
    async (list: StudentProfile[]) => {
      if (list.length === 0) return;
      const cleanList = list.map((item) => stripUndefined(item));
      if (mode === 'firebase') {
        try {
          const batch = writeBatch(db);
          for (const s of cleanList) batch.set(doc(db, 'students', s.id), s);
          await batch.commit();
        } catch (err) {
          pushToast('Batch import failed.', 'error');
          handleFirestoreError(err, OperationType.WRITE, 'students_batch_import');
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          students: [...cleanList, ...prev.students],
        }));
      }
      pushToast(`Imported ${cleanList.length} student records.`);
    },
    [mode, pushToast]
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        try {
          await deleteDoc(doc(db, 'students', id));
        } catch (err) {
          pushToast('Could not remove student.', 'error');
          handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          students: prev.students.filter((s) => s.id !== id),
        }));
      }
      pushToast('Student record removed.', 'info');
    },
    [mode, pushToast]
  );

  const bulkUpdateStudents = useCallback(
    async (ids: string[], patch: Partial<StudentProfile>) => {
      if (ids.length === 0) return;
      const cleanPatch = stripUndefined(patch);
      if (mode === 'firebase') {
        try {
          const batch = writeBatch(db);
          for (const id of ids) {
            batch.update(doc(db, 'students', id), cleanPatch);
          }
          await batch.commit();
        } catch (err) {
          pushToast('Bulk student update failed.', 'error');
          handleFirestoreError(err, OperationType.UPDATE, 'students_bulk_update');
        }
      } else {
        const idSet = new Set(ids);
        setPreviewStore((prev) => ({
          ...prev,
          students: prev.students.map((s) => (idSet.has(s.id) ? { ...s, ...cleanPatch } : s)),
        }));
      }
      pushToast(`Updated ${ids.length} student record${ids.length === 1 ? '' : 's'}.`);
    },
    [mode, pushToast]
  );

  const bulkDeleteStudents = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      if (mode === 'firebase') {
        try {
          const batch = writeBatch(db);
          for (const id of ids) {
            batch.delete(doc(db, 'students', id));
          }
          await batch.commit();
        } catch (err) {
          pushToast('Could not remove selected students.', 'error');
          handleFirestoreError(err, OperationType.DELETE, 'students_bulk_delete');
        }
      } else {
        const idSet = new Set(ids);
        setPreviewStore((prev) => ({
          ...prev,
          students: prev.students.filter((s) => !idSet.has(s.id)),
        }));
      }
      pushToast(`Removed ${ids.length} student record${ids.length === 1 ? '' : 's'}.`, 'info');
    },
    [mode, pushToast]
  );

  const saveBatch = useCallback(
    async (batchItem: Batch) => {
      const cleanBatch = stripUndefined(batchItem);
      if (mode === 'firebase') {
        await setDoc(doc(db, 'batches', cleanBatch.id), cleanBatch);
      } else {
        setPreviewStore((prev) => {
          const exists = prev.batches.some((b) => b.id === cleanBatch.id);
          return {
            ...prev,
            batches: exists
              ? prev.batches.map((b) => (b.id === cleanBatch.id ? cleanBatch : b))
              : [...prev.batches, cleanBatch],
          };
        });
      }
      pushToast(`Saved batch ${cleanBatch.name}.`);
    },
    [mode, pushToast]
  );

  const saveAssignment = useCallback(
    async (assignment: Assignment, notify = false) => {
      const cleanAssignment = stripUndefined(assignment);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'assignments', cleanAssignment.id), cleanAssignment);
        } catch (err) {
          pushToast('Could not publish assignment. Please verify admin permissions.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `assignments/${cleanAssignment.id}`);
        }
      } else {
        setPreviewStore((prev) => {
          const exists = prev.assignments.some((a) => a.id === cleanAssignment.id);
          return {
            ...prev,
            assignments: exists
              ? prev.assignments.map((a) => (a.id === cleanAssignment.id ? cleanAssignment : a))
              : [cleanAssignment, ...prev.assignments],
          };
        });
      }
      if (notify && cleanAssignment.status === 'published') {
        await emitNotification({
          title: `New assignment: ${cleanAssignment.title}`,
          message: `Published for ${cleanAssignment.batchName}. Deadline: ${new Date(cleanAssignment.deadlineAt).toLocaleDateString()}.`,
          type: 'assignment',
          recipientRole: 'all',
          targetId: cleanAssignment.id,
        });
      }
      pushToast(
        cleanAssignment.status === 'draft'
          ? 'Assignment saved as draft.'
          : cleanAssignment.status === 'archived'
          ? 'Assignment moved to history.'
          : `Published "${cleanAssignment.title}".`
      );
    },
    [emitNotification, mode, pushToast]
  );

  const updateAssignmentSchedule = useCallback(
    async (
      assignmentId: string,
      updates: { startAt: string; deadlineAt: string; presentationAt?: string }
    ) => {
      const target = assignments.find((a) => a.id === assignmentId);
      const patched = stripUndefined<Partial<Assignment>>({
        startAt: updates.startAt,
        deadlineAt: updates.deadlineAt,
        presentationAt: updates.presentationAt || undefined,
      });
      if (mode === 'firebase') {
        try {
          await updateDoc(doc(db, 'assignments', assignmentId), patched);
        } catch (err) {
          pushToast('Failed to update assignment schedule.', 'error');
          handleFirestoreError(err, OperationType.UPDATE, `assignments/${assignmentId}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          assignments: prev.assignments.map((a) =>
            a.id === assignmentId ? { ...a, ...patched } : a
          ),
        }));
      }
      pushToast(
        target
          ? `Updated dates & deadline for "${target.title}".`
          : 'Assignment schedule updated.'
      );
    },
    [assignments, mode, pushToast]
  );

  const deleteAssignment = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        try {
          await deleteDoc(doc(db, 'assignments', id));
        } catch (err) {
          pushToast('Could not delete assignment.', 'error');
          handleFirestoreError(err, OperationType.DELETE, `assignments/${id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          assignments: prev.assignments.filter((a) => a.id !== id),
        }));
      }
      pushToast('Assignment deleted.', 'info');
    },
    [mode, pushToast]
  );

  const submitAssignment = useCallback(
    async (submission: Submission) => {
      const cleanSubmission = stripUndefined(submission);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'submissions', cleanSubmission.id), cleanSubmission);
        } catch (err) {
          pushToast('Submission could not be saved. Please try again.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `submissions/${cleanSubmission.id}`);
        }
      } else {
        setPreviewStore((prev) => {
          const exists = prev.submissions.some((s) => s.id === cleanSubmission.id);
          return {
            ...prev,
            submissions: exists
              ? prev.submissions.map((s) => (s.id === cleanSubmission.id ? cleanSubmission : s))
              : [cleanSubmission, ...prev.submissions],
          };
        });
      }
      await emitNotification({
        title: cleanSubmission.version > 1 ? 'Resubmission received' : 'New project submission',
        message: `${cleanSubmission.studentName} submitted "${cleanSubmission.projectTitle}" (v${cleanSubmission.version}).`,
        type: 'submission',
        recipientRole: 'teacher',
        targetId: cleanSubmission.assignmentId,
      });
      pushToast(cleanSubmission.version > 1 ? `Resubmitted version ${cleanSubmission.version}.` : 'Project submitted successfully.');
    },
    [emitNotification, mode, pushToast]
  );

  const toggleSubmissionCheck = useCallback(
    async (submissionId: string, checked: boolean) => {
      const patched = stripUndefined<Partial<Submission>>({
        checked,
        checkedAt: checked ? new Date().toISOString() : '',
        checkedBy: checked ? account?.displayName || 'Sir Tatheer' : '',
      });
      if (mode === 'firebase') {
        try {
          await updateDoc(doc(db, 'submissions', submissionId), patched);
        } catch (err) {
          pushToast('Could not update check status.', 'error');
          handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === submissionId ? { ...s, ...patched } : s
          ),
        }));
      }
      pushToast(checked ? 'Moved to Checked.' : 'Moved back to Submitted.');
    },
    [account?.displayName, mode, pushToast]
  );

  const evaluateSubmission = useCallback(
    async (
      submissionId: string,
      updates: Pick<Submission, 'evaluationStatus' | 'marks' | 'rubricScores' | 'feedback' | 'evaluatedBy'>
    ) => {
      const target = submissions.find((s) => s.id === submissionId);
      const patched = stripUndefined<Partial<Submission>>({
        ...updates,
        evaluatedAt: new Date().toISOString(),
      });
      if (mode === 'firebase') {
        try {
          await updateDoc(doc(db, 'submissions', submissionId), patched);
        } catch (err) {
          pushToast('Could not save evaluation.', 'error');
          handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          submissions: prev.submissions.map((s) => (s.id === submissionId ? { ...s, ...patched } : s)),
        }));
      }
      if (target) {
        const matchedStudent = students.find((s) => s.id === target.studentId);
        const targetUid = target.studentUid || matchedStudent?.uid;
        const label =
          updates.evaluationStatus === 'approved'
            ? 'approved'
            : updates.evaluationStatus === 'revision_requested'
            ? 'needs revision'
            : 'reviewed';
        await emitNotification({
          title: `Submission ${label}${typeof updates.marks === 'number' ? ` — ${updates.marks} marks` : ''}`,
          message: `"${target.projectTitle}" was updated by ${updates.evaluatedBy || 'Instructor'}.`,
          type: updates.evaluationStatus === 'revision_requested' ? 'revision' : 'grade',
          recipientRole: 'student',
          recipientId: target.studentId,
          ...(targetUid ? { recipientUid: targetUid } : {}),
          targetId: target.assignmentId,
        });
      }
      pushToast('Evaluation saved and student notified.');
    },
    [emitNotification, mode, pushToast, students, submissions]
  );

  const saveAnnouncement = useCallback(
    async (announcement: Announcement, notify = false) => {
      const cleanAnnouncement = stripUndefined(announcement);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'announcements', cleanAnnouncement.id), cleanAnnouncement);
        } catch (err) {
          pushToast('Could not save announcement.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `announcements/${cleanAnnouncement.id}`);
        }
      } else {
        setPreviewStore((prev) => {
          const exists = prev.announcements.some((a) => a.id === cleanAnnouncement.id);
          return {
            ...prev,
            announcements: exists
              ? prev.announcements.map((a) => (a.id === cleanAnnouncement.id ? cleanAnnouncement : a))
              : [cleanAnnouncement, ...prev.announcements],
          };
        });
      }
      if (notify && cleanAnnouncement.status === 'published') {
        await emitNotification({
          title: cleanAnnouncement.title,
          message: cleanAnnouncement.body.slice(0, 140),
          type: 'announcement',
          recipientRole: 'all',
        });
      }
      pushToast(cleanAnnouncement.status === 'published' ? 'Announcement published.' : 'Announcement saved.');
    },
    [emitNotification, mode, pushToast]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        try {
          await deleteDoc(doc(db, 'announcements', id));
        } catch (err) {
          pushToast('Could not remove announcement.', 'error');
          handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          announcements: prev.announcements.filter((a) => a.id !== id),
        }));
      }
      pushToast('Announcement removed.', 'info');
    },
    [mode, pushToast]
  );

  const saveForm = useCallback(
    async (form: FormDefinition) => {
      const cleanForm = stripUndefined(form);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'forms', cleanForm.id), cleanForm);
        } catch (err) {
          pushToast('Could not publish form. Please verify permissions and image size.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `forms/${cleanForm.id}`);
        }
      } else {
        setPreviewStore((prev) => {
          const exists = prev.forms.some((f) => f.id === cleanForm.id);
          return {
            ...prev,
            forms: exists ? prev.forms.map((f) => (f.id === cleanForm.id ? cleanForm : f)) : [cleanForm, ...prev.forms],
          };
        });
      }
      if (cleanForm.status === 'published') {
        await emitNotification({
          title: `Form published: ${cleanForm.title}`,
          message: `Open for ${cleanForm.batchName}. Tap to open and submit your response.`,
          type: 'form',
          recipientRole: 'all',
          targetId: cleanForm.id,
        });
      }
      pushToast(cleanForm.status === 'published' ? 'Form published & share link ready.' : 'Form draft saved.');
    },
    [emitNotification, mode, pushToast]
  );

  const deleteForm = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        try {
          await deleteDoc(doc(db, 'forms', id));
        } catch (err) {
          pushToast('Could not delete form.', 'error');
          handleFirestoreError(err, OperationType.DELETE, `forms/${id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          forms: prev.forms.filter((f) => f.id !== id),
        }));
      }
      pushToast('Form deleted.', 'info');
    },
    [mode, pushToast]
  );

  const submitFormResponse = useCallback(
    async (response: FormResponse) => {
      const cleanResponse = stripUndefined(response);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'form_responses', cleanResponse.id), cleanResponse);
        } catch (err) {
          pushToast('Could not submit form response.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `form_responses/${cleanResponse.id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          formResponses: [cleanResponse, ...prev.formResponses],
        }));
      }
      await emitNotification({
        title: 'New form response',
        message: `${cleanResponse.respondentName} submitted a response.`,
        type: 'form',
        recipientRole: 'teacher',
        targetId: cleanResponse.formId,
      });
      pushToast('Form response recorded.');
    },
    [emitNotification, mode, pushToast]
  );

  const updateFormResponse = useCallback(
    async (id: string, updates: Partial<FormResponse>) => {
      const cleanPatch = stripUndefined(updates);
      if (mode === 'firebase') {
        try {
          await updateDoc(doc(db, 'form_responses', id), cleanPatch);
        } catch (err) {
          pushToast('Could not update response row.', 'error');
          handleFirestoreError(err, OperationType.UPDATE, `form_responses/${id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          formResponses: prev.formResponses.map((r) => (r.id === id ? { ...r, ...cleanPatch } : r)),
        }));
      }
      pushToast('Sheet cell updated.');
    },
    [mode, pushToast]
  );

  const deleteFormResponse = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        try {
          await deleteDoc(doc(db, 'form_responses', id));
        } catch (err) {
          pushToast('Could not delete form response.', 'error');
          handleFirestoreError(err, OperationType.DELETE, `form_responses/${id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          formResponses: prev.formResponses.filter((r) => r.id !== id),
        }));
      }
      pushToast('Response row removed.', 'info');
    },
    [mode, pushToast]
  );

  const saveSession = useCallback(
    async (session: CampusSession, notify = false) => {
      const cleanSession = stripUndefined(session);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'sessions', cleanSession.id), cleanSession);
        } catch (err) {
          pushToast('Could not save session.', 'error');
          handleFirestoreError(err, OperationType.WRITE, `sessions/${cleanSession.id}`);
        }
      } else {
        setPreviewStore((prev) => {
          const exists = prev.sessions.some((s) => s.id === cleanSession.id);
          return {
            ...prev,
            sessions: exists
              ? prev.sessions.map((s) => (s.id === cleanSession.id ? cleanSession : s))
              : [cleanSession, ...prev.sessions],
          };
        });
      }
      if (notify) {
        await emitNotification({
          title:
            cleanSession.status === 'live'
              ? `Presentation live: ${cleanSession.title}`
              : `Session scheduled: ${cleanSession.title}`,
          message: cleanSession.presenterStudentName
            ? `${cleanSession.presenterStudentName} is invited to present.`
            : `${cleanSession.batchName} · ${new Date(cleanSession.startAt).toLocaleString()}`,
          type: 'session',
          recipientRole: 'student',
          recipientId: cleanSession.presenterStudentId,
          targetId: cleanSession.id,
        });
      }
      pushToast(
        cleanSession.status === 'live'
          ? 'Presentation session started & student notified.'
          : cleanSession.status === 'completed'
          ? 'Session marked completed.'
          : 'Session saved.'
      );
    },
    [emitNotification, mode, pushToast]
  );

  const deleteSession = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        await deleteDoc(doc(db, 'sessions', id));
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          sessions: prev.sessions.filter((s) => s.id !== id),
        }));
      }
      pushToast('Session removed.', 'info');
    },
    [mode, pushToast]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (mode === 'firebase') {
        await updateDoc(doc(db, 'notifications', id), { read: true });
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        }));
      }
    },
    [mode]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    if (mode === 'firebase') {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      }
      await batch.commit();
    } else {
      setPreviewStore((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
    }
    pushToast('All notifications marked read.', 'info');
  }, [mode, notifications, pushToast]);

  const saveSettings = useCallback(
    async (next: WorkspaceSettings) => {
      const payload = stripUndefined({ ...next, updatedAt: new Date().toISOString() });
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'settings', 'campus'), payload);
        } catch (err) {
          pushToast('Could not save settings.', 'error');
          handleFirestoreError(err, OperationType.WRITE, 'settings/campus');
        }
      } else {
        setPreviewStore((prev) => ({ ...prev, settings: payload }));
      }
      pushToast('Campus settings updated.');
    },
    [mode, pushToast]
  );

  const addStaffAdmin = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password?: string;
      title: string;
      staffRole: StaffAdmin['staffRole'];
    }): Promise<{ ok: boolean; error?: string }> => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      const cleanName = payload.fullName.trim().slice(0, 115);
      const cleanTitle = payload.title.trim().slice(0, 95) || 'Batch 5 Admin';

      if (!cleanName || !normalizedEmail || !normalizedEmail.includes('@')) {
        return { ok: false, error: 'Valid full name and email address are required.' };
      }

      if (staffAdmins.some((s) => s.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'This email is already part of the admin staff team.' };
      }

      if (mode !== 'firebase') {
        const staffDoc: StaffAdmin = stripUndefined({
          id: makeId('staff'),
          fullName: cleanName,
          email: normalizedEmail,
          staffRole: payload.staffRole,
          title: cleanTitle,
          status: 'active',
          addedBy: account?.displayName || 'Sir Tatheer',
          createdAt: new Date().toISOString(),
        });
        setPreviewStore((prev) => ({ ...prev, staffAdmins: [...prev.staffAdmins, staffDoc] }));
        pushToast(`Added ${cleanName} to Admin Staff.`);
        return { ok: true };
      }

      try {
        // Check if this user already has a /users doc in Firestore
        const existingSnap = await getDocs(
          query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(1))
        );
        let staffUid: string | undefined;

        if (!existingSnap.empty) {
          const existingUser = existingSnap.docs[0].data() as UserAccount;
          staffUid = existingUser.uid;
          await setDoc(
            doc(db, 'users', staffUid),
            stripUndefined({
              uid: staffUid,
              email: existingUser.email,
              displayName: cleanName || existingUser.displayName,
              ...(existingUser.photoUrl ? { photoUrl: existingUser.photoUrl } : {}),
              role: 'teacher' as const,
              profileCompleted: true,
              updatedAt: new Date().toISOString(),
            })
          );
        } else {
          if (!payload.password || payload.password.length < 6) {
            return {
              ok: false,
              error: 'No existing account found for this email. Set an initial password (6+ characters) to create their Admin login.',
            };
          }
          const created = await createStaffAuthUser(cleanName, normalizedEmail, payload.password);
          staffUid = created.uid;
          await setDoc(
            doc(db, 'users', staffUid),
            stripUndefined({
              uid: staffUid,
              email: normalizedEmail,
              displayName: cleanName,
              role: 'teacher' as const,
              profileCompleted: true,
              updatedAt: new Date().toISOString(),
            })
          );
        }

        const staffDoc: StaffAdmin = stripUndefined({
          id: makeId('staff'),
          ...(staffUid ? { uid: staffUid } : {}),
          fullName: cleanName,
          email: normalizedEmail,
          staffRole: payload.staffRole,
          title: cleanTitle,
          status: 'active',
          addedBy: account?.displayName || 'Admin',
          createdAt: new Date().toISOString(),
        });
        await setDoc(doc(db, 'staff_admins', staffDoc.id), staffDoc);
        pushToast(`Admin added: ${cleanName}. All class data is shared automatically.`);
        return { ok: true };
      } catch (err) {
        const msg = getAuthErrorMessage(err);
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
    },
    [account?.displayName, mode, pushToast, staffAdmins]
  );

  const updateStaffAdmin = useCallback(
    async (staff: StaffAdmin) => {
      if (staff.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
        pushToast('Primary owner account cannot be deactivated.', 'error');
        return;
      }
      const cleanStaff = stripUndefined(staff);
      if (mode === 'firebase') {
        try {
          await setDoc(doc(db, 'staff_admins', cleanStaff.id), cleanStaff);
          if (cleanStaff.uid) {
            await updateDoc(doc(db, 'users', cleanStaff.uid), {
              role: cleanStaff.status === 'active' ? 'teacher' : 'student',
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (err) {
          pushToast('Could not update staff status.', 'error');
          handleFirestoreError(err, OperationType.UPDATE, `staff_admins/${cleanStaff.id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          staffAdmins: prev.staffAdmins.map((s) => (s.id === cleanStaff.id ? cleanStaff : s)),
        }));
      }
      pushToast(`Updated ${cleanStaff.fullName}.`);
    },
    [mode, pushToast]
  );

  const removeStaffAdmin = useCallback(
    async (staff: StaffAdmin) => {
      if (staff.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() || staff.isOwner) {
        pushToast('Primary owner account cannot be removed.', 'error');
        return;
      }
      if (staff.email.toLowerCase() === account?.email.toLowerCase()) {
        pushToast('You cannot remove your own currently signed-in admin access.', 'error');
        return;
      }
      if (mode === 'firebase') {
        try {
          await deleteDoc(doc(db, 'staff_admins', staff.id));
          if (staff.uid) {
            await updateDoc(doc(db, 'users', staff.uid), {
              role: 'student',
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (err) {
          pushToast('Could not remove staff admin.', 'error');
          handleFirestoreError(err, OperationType.DELETE, `staff_admins/${staff.id}`);
        }
      } else {
        setPreviewStore((prev) => ({
          ...prev,
          staffAdmins: prev.staffAdmins.filter((s) => s.id !== staff.id),
        }));
      }
      pushToast(`Removed ${staff.fullName} from admin staff.`, 'info');
    },
    [account?.email, mode, pushToast]
  );

  const value: CampusContextValue = {
    authReady,
    firebaseUser,
    account,
    mode,
    loginWithGoogle,
    loginWithEmailPassword,
    registerStudentWithEmailPassword,
    loginAdminWithEmailPassword,
    loginAdminWithGoogle,
    requestPasswordReset,
    enterPreview,
    switchPreviewStudent,
    logout,
    batches,
    students,
    assignments,
    submissions,
    announcements,
    forms,
    formResponses,
    sessions,
    notifications,
    staffAdmins,
    settings,
    currentStudentProfile,
    dataLoading,
    toasts,
    dismissToast,
    pushToast,
    pushAlerts,
    dismissPushAlert,
    browserPushStatus,
    requestBrowserPushPermission,
    registerNotificationClickHandler,
    seedSampleData,
    resetPreviewData,
    completeStudentOnboarding,
    saveStudent,
    bulkUpdateStudents,
    bulkDeleteStudents,
    importStudentsBatch,
    deleteStudent,
    saveBatch,
    saveAssignment,
    updateAssignmentSchedule,
    deleteAssignment,
    submitAssignment,
    toggleSubmissionCheck,
    evaluateSubmission,
    saveAnnouncement,
    deleteAnnouncement,
    saveForm,
    deleteForm,
    submitFormResponse,
    updateFormResponse,
    deleteFormResponse,
    saveSession,
    deleteSession,
    markNotificationRead,
    markAllNotificationsRead,
    saveSettings,
    addStaffAdmin,
    updateStaffAdmin,
    removeStaffAdmin,
  };

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
}

export function useCampus(): CampusContextValue {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
