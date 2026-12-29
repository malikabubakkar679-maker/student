import React, { useCallback, useEffect, useState } from 'react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { LandingWebsite } from './components/marketing/LandingWebsite';
import { SignInScreen } from './components/auth/SignInScreen';
import { AdminLoginScreen } from './components/auth/AdminLoginScreen';
import { StudentOnboarding } from './components/auth/StudentOnboarding';
import { PortalShell } from './components/layout/PortalShell';
import { ShareableFormView } from './components/forms/ShareableFormView';
import { CreateAssignmentModal } from './components/teacher/CreateAssignmentModal';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { TeacherAssignments } from './components/teacher/TeacherAssignments';
import { TeacherSubmittedAssignments } from './components/teacher/TeacherSubmittedAssignments';
import { TeacherAnnouncements } from './components/teacher/TeacherAnnouncements';
import { TeacherForms } from './components/teacher/TeacherForms';
import { TeacherStudents } from './components/teacher/TeacherStudents';
import { TeacherReports } from './components/teacher/TeacherReports';
import { TeacherStaff } from './components/teacher/TeacherStaff';
import { TeacherSettings } from './components/teacher/TeacherSettings';
import { StudentDashboard } from './components/student/StudentDashboard';
import { StudentAssignments } from './components/student/StudentAssignments';
import { StudentForms } from './components/student/StudentForms';
import { StudentResults } from './components/student/StudentResults';
import { StudentProfilePage } from './components/student/StudentProfilePage';
import { PushNotificationStack, ToastContainer } from './components/ui/Primitives';
import { resolveNotificationTarget } from './utils/academicLogic';
import type {
  Assignment,
  NotificationItem,
  StudentNavPage,
  TeacherNavPage,
} from './types/academic';

type PublicRoute = 'website' | 'signin' | 'admin';

function resolveRouteFromLocation(): PublicRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  if (path === '/admin' || params.get('view') === 'admin') {
    return 'admin';
  }
  if (path === '/signin' || path === '/login' || params.get('view') === 'signin') {
    return 'signin';
  }
  return 'website';
}

const TEACHER_TITLES: Record<TeacherNavPage, string> = {
  dashboard: 'Dashboard',
  assignments: 'Assignments',
  submitted_assignments: 'Submitted Assignments',
  forms: 'Forms',
  announcements: 'Announcements',
  students: 'Students',
  sessions: 'Sessions',
  notifications: 'Notifications',
  reports: 'Analytics',
  staff: 'Staff & Admins',
  settings: 'Settings',
};

const STUDENT_TITLES: Record<StudentNavPage, string> = {
  dashboard: 'Dashboard',
  assignments: 'Assignments',
  forms: 'Forms',
  results: 'Results',
  profile: 'Profile',
};

export interface FocusedNotificationTarget {
  type: NotificationItem['type'];
  targetId?: string;
  nonce: number;
}

function CampusAppInner() {
  const {
    authReady,
    account,
    mode,
    toasts,
    dismissToast,
    pushAlerts,
    dismissPushAlert,
    markNotificationRead,
    registerNotificationClickHandler,
  } = useCampus();
  const [teacherPage, setTeacherPage] = useState<TeacherNavPage>('dashboard');
  const [studentPage, setStudentPage] = useState<StudentNavPage>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [route, setRoute] = useState<PublicRoute>(() => resolveRouteFromLocation());
  const [focusedTarget, setFocusedTarget] = useState<FocusedNotificationTarget | null>(null);

  // Shareable form route (?form=<id>)
  const [activeShareFormId, setActiveShareFormId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('form');
  });

  // Shared teacher modals
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [proposalPreset, setProposalPreset] = useState<{
    title: string;
    studentIds: string[];
    sourceFormId: string;
    sourceResponseId: string;
  } | null>(null);
  const [createAnnOpen, setCreateAnnOpen] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);

  // Sync browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setActiveShareFormId(params.get('form'));
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateRoute = (nextRoute: PublicRoute) => {
    const targetPath = nextRoute === 'admin' ? '/admin' : nextRoute === 'signin' ? '/signin' : '/';
    window.history.pushState({}, '', targetPath);
    setActiveShareFormId(null);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openShareForm = useCallback((formId: string) => {
    const nextUrl = `/?form=${encodeURIComponent(formId)}`;
    window.history.pushState({}, '', nextUrl);
    setActiveShareFormId(formId);
  }, []);

  const exitShareForm = () => {
    window.history.pushState({}, '', '/');
    setActiveShareFormId(null);
    setRoute('website');
  };

  const handleOpenNotification = useCallback(
    (notif: NotificationItem) => {
      void markNotificationRead(notif.id);
      dismissPushAlert(notif.id);
      if (!account) return;

      const resolved = resolveNotificationTarget(notif, account.role);
      if (account.role === 'student') {
        if (resolved.shareFormId) {
          setStudentPage('forms');
          openShareForm(resolved.shareFormId);
          return;
        }
        setStudentPage(resolved.page as StudentNavPage);
        setFocusedTarget({
          type: notif.type,
          targetId: resolved.targetId,
          nonce: Date.now(),
        });
      } else {
        setTeacherPage(resolved.page as TeacherNavPage);
        setFocusedTarget({
          type: notif.type,
          targetId: resolved.targetId,
          nonce: Date.now(),
        });
      }
    },
    [account, dismissPushAlert, markNotificationRead, openShareForm]
  );

  useEffect(() => {
    return registerNotificationClickHandler(handleOpenNotification);
  }, [handleOpenNotification, registerNotificationClickHandler]);

  if (activeShareFormId) {
    return (
      <>
        <ShareableFormView formId={activeShareFormId} onExit={exitShareForm} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FC] text-sm text-[#476285]">
        Loading SMIT Edu…
      </div>
    );
  }

  // Dedicated /admin guard: non-admin users NEVER enter the Teacher/Admin Portal
  if (route === 'admin' && (mode === 'signed_out' || !account || account.role !== 'teacher')) {
    return (
      <>
        <AdminLoginScreen onBackToWebsite={() => navigateRoute('website')} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (mode === 'signed_out' || !account) {
    return (
      <>
        {route === 'signin' ? (
          <SignInScreen
            onBackToWebsite={() => navigateRoute('website')}
            onOpenAdminLogin={() => navigateRoute('admin')}
          />
        ) : (
          <LandingWebsite
            onOpenSignIn={() => navigateRoute('signin')}
            onOpenAdminLogin={() => navigateRoute('admin')}
            onOpenShareForm={openShareForm}
          />
        )}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Mandatory Student Onboarding gate after first login
  if (account.role === 'student' && !account.profileCompleted) {
    return (
      <>
        <StudentOnboarding />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (account.role === 'teacher') {
    const openNewAssignment = () => {
      setEditingAssignment(null);
      setProposalPreset(null);
      setAssignmentModalOpen(true);
    };

    const openEditAssignment = (asgn: Assignment) => {
      setProposalPreset(null);
      setEditingAssignment(asgn);
      setAssignmentModalOpen(true);
    };

    const openConvertProposal = (preset: {
      title: string;
      studentIds: string[];
      sourceFormId: string;
      sourceResponseId: string;
    }) => {
      setEditingAssignment(null);
      setProposalPreset(preset);
      setAssignmentModalOpen(true);
    };

    const safeTeacherPage: TeacherNavPage =
      teacherPage === 'dashboard' ||
      teacherPage === 'assignments' ||
      teacherPage === 'submitted_assignments' ||
      teacherPage === 'forms' ||
      teacherPage === 'announcements' ||
      teacherPage === 'students' ||
      teacherPage === 'reports' ||
      teacherPage === 'staff' ||
      teacherPage === 'settings'
        ? teacherPage
        : 'dashboard';

    return (
      <>
        <PortalShell
          role="teacher"
          activePage={safeTeacherPage}
          onNavigate={(p) => setTeacherPage(p as TeacherNavPage)}
          onNotificationClick={handleOpenNotification}
          pageTitle={TEACHER_TITLES[safeTeacherPage]}
          breadcrumbs={['SMIT Edu', 'Admin Portal', TEACHER_TITLES[safeTeacherPage]]}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
        >
          {safeTeacherPage === 'dashboard' && (
            <TeacherDashboard
              onNavigate={setTeacherPage}
              onOpenCreateAssignment={openNewAssignment}
              onOpenCreateAnnouncement={() => {
                setTeacherPage('announcements');
                setCreateAnnOpen(true);
              }}
              onOpenAddStudent={() => {
                setTeacherPage('students');
                setAddStudentOpen(true);
              }}
            />
          )}
          {safeTeacherPage === 'assignments' && (
            <TeacherAssignments
              globalSearch={globalSearch}
              onOpenCreateAssignment={openNewAssignment}
              onEditAssignment={openEditAssignment}
              onConvertProposal={openConvertProposal}
              onNavigate={setTeacherPage}
              onOpenShareForm={openShareForm}
            />
          )}
          {safeTeacherPage === 'submitted_assignments' && (
            <TeacherSubmittedAssignments globalSearch={globalSearch} />
          )}
          {safeTeacherPage === 'forms' && (
            <TeacherForms
              onOpenShareForm={openShareForm}
              onConvertProposal={openConvertProposal}
            />
          )}
          {safeTeacherPage === 'announcements' && (
            <TeacherAnnouncements
              openCreateAnn={createAnnOpen}
              onOpenCreateAnn={() => setCreateAnnOpen(true)}
              onCloseCreateAnn={() => setCreateAnnOpen(false)}
            />
          )}
          {safeTeacherPage === 'students' && (
            <TeacherStudents
              globalSearch={globalSearch}
              openAddStudent={addStudentOpen}
              onOpenAddStudent={() => setAddStudentOpen(true)}
              onCloseAddStudent={() => setAddStudentOpen(false)}
            />
          )}
          {safeTeacherPage === 'reports' && <TeacherReports />}
          {safeTeacherPage === 'staff' && <TeacherStaff />}
          {safeTeacherPage === 'settings' && <TeacherSettings />}
        </PortalShell>

        <CreateAssignmentModal
          key={
            editingAssignment?.id ||
            proposalPreset?.sourceResponseId ||
            (assignmentModalOpen ? 'new' : 'closed')
          }
          open={assignmentModalOpen}
          onClose={() => {
            setAssignmentModalOpen(false);
            setEditingAssignment(null);
            setProposalPreset(null);
          }}
          initialAssignment={editingAssignment}
          presetStudentIds={proposalPreset?.studentIds}
          presetTitle={proposalPreset?.title}
          sourceFormId={proposalPreset?.sourceFormId}
          sourceResponseId={proposalPreset?.sourceResponseId}
        />
        <PushNotificationStack
          alerts={pushAlerts}
          onOpen={handleOpenNotification}
          onDismiss={dismissPushAlert}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <PortalShell
        role="student"
        activePage={studentPage}
        onNavigate={(p) => setStudentPage(p as StudentNavPage)}
        onNotificationClick={handleOpenNotification}
        pageTitle={STUDENT_TITLES[studentPage]}
        breadcrumbs={['SMIT Edu', 'Student Portal', STUDENT_TITLES[studentPage]]}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
      >
        {studentPage === 'dashboard' && <StudentDashboard onNavigate={setStudentPage} />}
        {studentPage === 'assignments' && (
          <StudentAssignments focusTarget={focusedTarget} searchQuery={globalSearch} />
        )}
        {studentPage === 'forms' && <StudentForms onOpenShareForm={openShareForm} />}
        {studentPage === 'results' && <StudentResults focusTarget={focusedTarget} />}
        {studentPage === 'profile' && <StudentProfilePage />}
      </PortalShell>
      <PushNotificationStack
        alerts={pushAlerts}
        onOpen={handleOpenNotification}
        onDismiss={dismissPushAlert}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <CampusProvider>
      <CampusAppInner />
    </CampusProvider>
  );
}
