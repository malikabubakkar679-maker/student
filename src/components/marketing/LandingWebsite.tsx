import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  BellRing,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  GraduationCap,
  History,
  IdCard,
  LayoutDashboard,
  Lock,
  Menu,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import {
  BATCH5_HERO_BG_IMAGE,
  FACULTY_WORKSPACE_IMAGE,
  PRESENTATION_HALL_IMAGE,
  SHAHEER_AVATAR_IMAGE,
  STUDENT_AVATAR_F1,
  STUDENT_AVATAR_M1,
  STUDENT_AVATAR_M2,
  STUDENT_LAB_IMAGE,
  TEACHER_AVATAR_IMAGE,
} from '../../data/seedData';
import { useCampus } from '../../context/CampusContext';
import { computeDashboardMetrics, formatShortDate } from '../../utils/academicLogic';
import { Avatar, BrandMark } from '../ui/Primitives';
import { PortalStepPreview } from './PortalStepPreview';

gsap.registerPlugin(ScrollTrigger);

interface LandingWebsiteProps {
  onOpenSignIn: () => void;
  onOpenAdminLogin: () => void;
  onOpenShareForm: (formId: string) => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Student Portal', href: '#portals' },
  { label: 'Features', href: '#features' },
  { label: 'Updates', href: '#updates' },
  { label: 'Faculty', href: '#faculty' },
];

const EXTRA_FEATURES = [
  {
    num: '05',
    title: 'Real-Time Push Alerts',
    detail: 'Receive instant header bell and browser notifications whenever new tasks, forms, or grades arrive.',
    icon: BellRing,
  },
  {
    num: '06',
    title: 'Versioned Project History',
    detail: 'Every updated GitHub repository or deployment URL keeps its timestamped version trail intact.',
    icon: History,
  },
  {
    num: '07',
    title: 'Role-Verified Security',
    detail: 'Separate student login and protected /admin workspace enforced through Firebase Auth & Firestore rules.',
    icon: Lock,
  },
  {
    num: '08',
    title: 'Mobile-First Navigation',
    detail: 'Dedicated 5-tab mobile navigation bar lets students submit work and check grades from any screen.',
    icon: Smartphone,
  },
];

const FACULTY_MEMBERS = [
  {
    name: 'Sir Tatheer',
    role: 'Class Instructor · Batch 5',
    department: 'Web & Mobile App Development',
    image: TEACHER_AVATAR_IMAGE,
    bio: 'Leads full-stack architecture instruction, weekly code reviews, rubric evaluations, and capstone grading for Batch 5.',
    focus: 'Full-Stack Architecture · Code Reviews · Grading',
  },
  {
    name: 'Sir Shaheer Hussain',
    role: 'Management Class Lead · Batch 5',
    department: 'Academic Operations & Student Success',
    image: SHAHEER_AVATAR_IMAGE,
    bio: 'Oversees Batch 5 class management, student onboarding, attendance tracking, cohort surveys, and academic coordination.',
    focus: 'Class Management · Forms · Student Support',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Receive Brief & Push Alert',
    description: 'Get an instant header notification when Sir Tatheer publishes a Batch 5 assignment or class form.',
  },
  {
    num: '02',
    title: 'Build & Engineer Clean Code',
    description: 'Collaborate in the SMIT engineering lab with structured requirements, milestones, and technical standards.',
  },
  {
    num: '03',
    title: 'Submit Repository & Live URL',
    description: 'Upload your project name, summary, GitHub repository link, and live deployment directly inside the portal.',
  },
  {
    num: '04',
    title: 'Review Marks & Grow',
    description: 'Click any grade notification to open your evaluation breakdown, instructor remarks, and final score.',
  },
];

const STUDENT_VOICES = [
  {
    quote:
      'Having one clean Batch 5 portal keeps every project brief, deadline reminder, and evaluation note from Sir Tatheer organized in one place.',
    name: 'Muhammad Bilal Ahmed',
    role: 'Batch 5 · Web & Mobile App Development',
    avatar: STUDENT_AVATAR_M1,
  },
  {
    quote:
      'Whenever an assignment is posted or graded, clicking the notification bell takes me straight to that task without hunting through menus.',
    name: 'Ayesha Siddiqui',
    role: 'Batch 5 · Web & Mobile App Development',
    avatar: STUDENT_AVATAR_F1,
  },
  {
    quote:
      'The mobile bottom bar and class forms load fast on phone and desktop, making project submissions predictable every single week.',
    name: 'Usman Farooq',
    role: 'Batch 5 · Web & Mobile App Development',
    avatar: STUDENT_AVATAR_M2,
  },
];

interface PortalLineItem {
  num: string;
  key: string;
  title: string;
  subtitle: string;
  description: string;
  points: string[];
  metricLabel: string;
  metricValue: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function LandingWebsite({
  onOpenSignIn,
  onOpenAdminLogin,
  onOpenShareForm,
}: LandingWebsiteProps) {
  const {
    mode,
    batches,
    students,
    assignments,
    submissions,
    announcements,
    forms,
    formResponses,
    sessions,
  } = useCampus();

  const rootRef = useRef<HTMLDivElement>(null);
  const modulePreviewRef = useRef<HTMLDivElement>(null);
  const hasSwitchedModuleRef = useRef(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolledHeader, setScrolledHeader] = useState(false);
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);

  const activeBatch = batches[0];
  const batchName = activeBatch?.name || 'Batch 5';
  const instructorName = activeBatch?.instructorName || 'Sir Tatheer';
  const courseName = activeBatch?.course || 'Web & Mobile App Development';

  const metrics = useMemo(
    () => computeDashboardMetrics(students, assignments, submissions, forms, formResponses, sessions, 'all'),
    [students, assignments, submissions, forms, formResponses, sessions]
  );

  const publishedAssignments = useMemo(
    () => assignments.filter((a) => a.status === 'published'),
    [assignments]
  );

  const publishedForms = useMemo(
    () => forms.filter((f) => f.status === 'published'),
    [forms]
  );

  const publishedAnnouncements = useMemo(
    () => announcements.filter((a) => a.status === 'published').slice(0, 3),
    [announcements]
  );

  const gradedCount = useMemo(
    () => submissions.filter((s) => typeof s.marks === 'number').length,
    [submissions]
  );

  // Strictly the 5 Student Portal Tabs (Dashboard, Assignments, Forms, Results, Profile)
  const studentPortalItems: PortalLineItem[] = useMemo(
    () => [
      {
        num: '01',
        key: 'dashboard',
        title: 'Dashboard & Push Notifications',
        subtitle: 'Class overview with instant header bell alerts',
        description:
          'Start every day with your Batch 5 progress ring, upcoming deadlines, open forms, and real-time push alerts in the header bell—click any alert to jump straight to work.',
        points: [
          'Live KPI overview of pending, submitted, and graded work',
          'Header bell notifications with real-time push banners',
          'Direct click-through navigation to any new brief or notice',
        ],
        metricLabel: 'Published Notices',
        metricValue: String(publishedAnnouncements.length),
        icon: LayoutDashboard,
      },
      {
        num: '02',
        key: 'assignments',
        title: 'Assignments & Project Submissions',
        subtitle: 'Structured briefs, GitHub URLs & version tracking',
        description:
          'Read weekly project briefs published by Sir Tatheer, track closing dates clearly, and submit your project title, summary, GitHub repository link, and live website URL.',
        points: [
          'Clear Start, Last Date & Presentation milestone dates',
          '4-field submission workflow with GitHub & Live Website URL',
          'Preserved version history across every resubmission',
        ],
        metricLabel: 'Active Assignments',
        metricValue: String(publishedAssignments.length),
        icon: ClipboardList,
      },
      {
        num: '03',
        key: 'forms',
        title: 'Campus Forms & Surveys',
        subtitle: 'Project proposals, feedback & intake sheets',
        description:
          'Fill Batch 5 surveys, project proposal registrations, and check-in forms inside your Student Portal or from any shareable direct form link.',
        points: [
          'Crisp Google-Form-style questions with instant validation',
          'Multiple choice, rating scales, dropdowns & file links',
          'Automatic completion status linked to your Roll Number',
        ],
        metricLabel: 'Open Class Forms',
        metricValue: String(publishedForms.length),
        icon: FileText,
      },
      {
        num: '04',
        key: 'results',
        title: 'Results, Grades & Feedback',
        subtitle: 'Transparent marks & coaching from Sir Tatheer',
        description:
          'Review every evaluated project with your exact marks, approval status, average score percentage, and written engineering feedback from your instructor.',
        points: [
          'Live score summaries, graded count & average percentage',
          'Clear Approved, Reviewed, or Revision Required badges',
          'Complete evaluation history preserved across Batch 5',
        ],
        metricLabel: 'Evaluated Work',
        metricValue: String(gradedCount),
        icon: Award,
      },
      {
        num: '05',
        key: 'profile',
        title: 'Verified Student Profile & Batch 5 ID',
        subtitle: 'Official class registration and contact record',
        description:
          'Maintain your verified Batch 5 profile including SMIT Roll Number, father name, WhatsApp contact, profile photo, and completion progress.',
        points: [
          'Guided onboarding verification on first student sign-in',
          'Protected student ID, batch assignment & email identity',
          'Self-service profile photo & contact updates anytime',
        ],
        metricLabel: 'Registered Learners',
        metricValue: String(students.length),
        icon: IdCard,
      },
    ],
    [
      gradedCount,
      publishedAnnouncements.length,
      publishedAssignments.length,
      publishedForms.length,
      students.length,
    ]
  );

  const selectedModule = studentPortalItems[activeModuleIndex];

  const liveTelemetry = useMemo(
    () => [
      {
        value: students.length,
        suffix: '',
        label: 'Registered Students',
        detail: `Active roster in ${batchName}`,
      },
      {
        value: submissions.length,
        suffix: '',
        label: 'Total Submissions',
        detail: 'Projects & revisions logged',
      },
      {
        value: publishedAssignments.length,
        suffix: '',
        label: 'Active Assignments',
        detail: `Assigned by ${instructorName}`,
      },
      {
        value: metrics.submissionRate,
        suffix: '%',
        label: 'Submission Rate',
        detail: 'Across published work',
      },
    ],
    [batchName, instructorName, metrics.submissionRate, publishedAssignments.length, students.length, submissions.length]
  );

  useEffect(() => {
    const onScroll = () => setScrolledHeader(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.fromTo(
        '.hero-bg-img',
        { scale: 1.06 },
        { scale: 1, duration: 1.25, ease: 'power2.out', clearProps: 'transform' }
      );

      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.from(el, {
          y: 20,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
            fastScrollEnd: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('.live-counter').forEach((el) => {
        const target = Number(el.dataset.target || '0');
        const suffix = el.dataset.suffix || '';
        const counter = { val: 0 };

        gsap.to(counter, {
          val: target,
          duration: 1.0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 95%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${Math.round(counter.val)}${suffix}`;
          },
          onComplete: () => {
            el.textContent = `${target}${suffix}`;
          },
        });
      });

      gsap.fromTo(
        '.workflow-progress',
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: 'left center',
          ease: 'none',
          scrollTrigger: {
            trigger: '#workflow',
            start: 'top 80%',
            end: 'center 50%',
            scrub: 0.5,
          },
        }
      );

      gsap.from('.live-activity-bar', {
        scaleY: 0,
        transformOrigin: 'bottom center',
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.live-activity-chart',
          start: 'top 88%',
          once: true,
        },
      });
    }, rootRef);

    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 140);
    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    if (!hasSwitchedModuleRef.current) {
      hasSwitchedModuleRef.current = true;
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !modulePreviewRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        modulePreviewRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }, modulePreviewRef);

    return () => ctx.revert();
  }, [activeModuleIndex]);

  const handleNavClick = (href: string) => {
    setMobileMenuOpen(false);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const maxMonthlyCount = useMemo(
    () => Math.max(1, ...metrics.monthlyActivity.map((m) => m.submissions + m.assignments)),
    [metrics.monthlyActivity]
  );

  const totalSplitCount = useMemo(
    () => Math.max(1, metrics.submissionSplit.reduce((acc, s) => acc + s.value, 0)),
    [metrics.submissionSplit]
  );

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-[#FFFFFF] text-[#0F274A] selection:bg-[#2563EB]/20 selection:text-[#0F274A]"
    >
      {/* Top Bar — Clean 3-Zone Blue & White Header */}
      <header
        className={`fixed top-0 inset-x-0 z-40 h-16 lg:h-[70px] transition-all duration-300 ${
          scrolledHeader
            ? 'bg-white/95 backdrop-blur-md border-b border-[#DCE7F7] shadow-[0_2px_12px_rgba(15,39,74,0.06)]'
            : 'bg-[#0B1F47]/65 backdrop-blur-md border-b border-white/15'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('#home');
            }}
            className="shrink-0 focus:outline-none"
          >
            {scrolledHeader ? (
              <BrandMark />
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0 shadow-xs">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4.5 h-4.5 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3L3 8l9 5 9-5-9-5z" />
                    <path d="M6 10.5v5.2c0 .6.4 1.2 1 1.5 3.1 1.7 6.9 1.7 10 0 .6-.3 1-.9 1-1.5v-5.2" />
                  </svg>
                </div>
                <span className="font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap">
                  SMIT Edu
                </span>
              </div>
            )}
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 lg:gap-9">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className={`text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  scrolledHeader
                    ? 'text-[#39557D] hover:text-[#1D4ED8]'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSignIn}
              className={`hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scrolledHeader
                  ? 'text-white bg-[#1D4ED8] hover:bg-[#1E40AF] shadow-xs'
                  : 'text-[#0F274A] bg-white hover:bg-[#EFF6FF] shadow-xs'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border cursor-pointer ${
                scrolledHeader
                  ? 'border-[#DCE7F7] text-[#0F274A] bg-white'
                  : 'border-white/30 text-white bg-white/10'
              }`}
            >
              {mobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-[#DCE7F7] px-5 py-4 space-y-1 shadow-lg">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className="block py-2.5 text-sm font-semibold text-[#0F274A] border-b border-[#E5EEFA] last:border-b-0"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-3 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSignIn();
                }}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Student Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdminLogin();
                }}
                className="py-2.5 px-4 text-sm font-semibold text-[#0F274A] border border-[#C7D7EE] rounded-lg cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section — Royal Blue & Crisp White Architectural Identity */}
      <section
        id="home"
        className="relative min-h-[600px] lg:min-h-[660px] flex flex-col justify-between overflow-hidden bg-[#0B1F47] text-white"
      >
        <img
          src={BATCH5_HERO_BG_IMAGE}
          alt="SMIT Edu modern bright white and royal blue architectural atrium"
          referrerPolicy="no-referrer"
          className="hero-bg-img absolute inset-0 w-full h-full object-cover object-center will-change-transform"
        />
        <div className="absolute inset-0 bg-[#081A45]/40 lg:bg-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081A45]/92 via-[#0F2D6B]/80 to-[#1D4ED8]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081A45]/88 via-transparent to-[#0B1F47]/45" />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 pt-24 sm:pt-28 pb-24 sm:pb-28 flex-1 flex flex-col justify-center">
          <div className="max-w-3xl">
            <div className="hero-stagger flex items-center gap-3 text-[11.5px] sm:text-[12px] font-mono uppercase tracking-[0.16em] text-[#93C5FD]">
              <span className="inline-block w-8 h-px bg-[#93C5FD]" />
              <span>Saylani Mass IT Training · {batchName} · {instructorName}</span>
            </div>

            <h1
              className="hero-stagger mt-6 font-display font-bold tracking-[-0.028em] leading-[1.06] text-white text-balance"
              style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.95rem)' }}
            >
              Build Real Software Inside the{' '}
              <span className="font-serif-editorial italic font-normal text-[#DBEAFE]">
                Batch 5 Academic Portal.
              </span>
            </h1>

            <p className="hero-stagger mt-6 text-[16px] sm:text-[17.5px] leading-[1.68] text-white/88 max-w-2xl">
              The official digital classroom for <strong className="font-semibold text-white">{batchName}</strong>, guided by <strong className="font-semibold text-white">{instructorName}</strong>. View assignments, submit GitHub &amp; live project links, fill class forms, receive push alerts, and track results in one unified academic workspace.
            </p>

            <div className="hero-stagger mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onOpenSignIn}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-[14px] font-semibold text-[#0F274A] bg-white hover:bg-[#EFF6FF] rounded-lg transition-colors shadow-sm cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                Open Student Portal
                <ArrowRight className="w-4 h-4 text-[#1D4ED8]" />
              </button>
              <a
                href="#portals"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#portals');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-[14px] font-semibold text-white border border-white/35 bg-white/10 hover:bg-white/20 backdrop-blur-xs rounded-lg transition-colors"
              >
                Explore Student Portal
              </a>
            </div>

            <div className="hero-stagger mt-11 pt-6 border-t border-white/20 grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-2xl text-[13px]">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#BFDBFE]">
                  Class Cohort
                </div>
                <div className="mt-1 font-semibold text-white">
                  {batchName} · {activeBatch?.code || 'SMIT-B5'}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#BFDBFE]">
                  Class Instructor
                </div>
                <div className="mt-1 font-semibold text-white">{instructorName}</div>
              </div>
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#BFDBFE]">
                  Program Track
                </div>
                <div className="mt-1 font-semibold text-white truncate">{courseName}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Telemetry Strip — White & Royal Blue */}
      <section aria-label="Live Batch 5 portal numbers" className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 -mt-14 sm:-mt-16">
        <div className="bg-white rounded-2xl border border-[#DCE7F7] shadow-[0_16px_44px_rgba(29,78,216,0.10)] overflow-hidden">
          <div className="px-6 sm:px-8 py-3 bg-[#EFF6FF] border-b border-[#DCE7F7] flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono text-[#476285]">
            <span className="uppercase tracking-[0.12em] text-[#1D4ED8] font-semibold">
              {batchName} · Live Portal Figures
            </span>
            <span>
              {mode === 'firebase' ? 'Synced live from Firestore' : 'Synced directly from registered portal data'}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-[#E5EEFA]">
            {liveTelemetry.map((stat, idx) => (
              <div
                key={stat.label}
                className={`px-6 sm:px-8 py-6 sm:py-7 ${
                  idx % 2 === 1 ? 'border-l border-[#E5EEFA]' : ''
                } ${idx >= 2 ? 'lg:border-l lg:border-[#E5EEFA]' : ''}`}
              >
                <div
                  data-target={stat.value}
                  data-suffix={stat.suffix}
                  className="live-counter font-display font-bold text-[36px] sm:text-[42px] leading-none tracking-tight text-[#0F274A] tabular-nums"
                >
                  {stat.value}
                  {stat.suffix}
                </div>
                <div className="mt-2.5 text-[14px] font-bold text-[#0F274A]">{stat.label}</div>
                <div className="mt-0.5 text-[12px] text-[#526F99]">{stat.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Batch 5 & Sir Tatheer — Uses Blue Mentorship Workspace Asset */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="gsap-reveal grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden bg-[#F4F7FC] border border-[#DCE7F7] p-3 shadow-xs">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0F274A]">
                <img
                  src={FACULTY_WORKSPACE_IMAGE}
                  alt="Sir Tatheer mentoring Batch 5 developers inside the modern blue and white workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="px-2 pt-4 pb-2 flex items-center gap-3.5">
                <Avatar src={TEACHER_AVATAR_IMAGE} name={instructorName} size="lg" />
                <div className="min-w-0">
                  <div className="font-display text-[15px] font-bold text-[#0F274A] truncate">
                    {instructorName}
                  </div>
                  <div className="text-[12.5px] text-[#526F99]">
                    Class Instructor · {batchName} ({activeBatch?.code || 'SMIT-B5'})
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
              About This Class Portal
            </p>
            <h2
              className="mt-3 font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#0F274A] text-balance"
              style={{ fontSize: 'clamp(1.9rem, 3.1vw, 2.6rem)' }}
            >
              One disciplined home for every task, form, and{' '}
              <span className="font-serif-editorial italic font-normal text-[#1D4ED8]">
                student milestone.
              </span>
            </h2>
            <p className="mt-5 font-serif-editorial text-[19px] sm:text-[21px] leading-[1.58] text-[#1E3A6B]">
              “This portal was built specifically for our Batch 5 students so nobody misses an assignment brief, deadline alert, class form, or evaluation grade—and every learner tracks real progress clearly.”
            </p>
            <p className="mt-4 text-[14.5px] leading-[1.7] text-[#476285] max-w-2xl">
              Every project upload, rubric score, announcement, and survey inside {batchName} stays secured under {instructorName}’s schedule so students spend their energy engineering real software.
            </p>

            <div className="mt-8 pt-6 border-t border-[#DCE7F7] grid grid-cols-2 sm:grid-cols-4 gap-5 text-[13px]">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#526F99]">Class</div>
                <div className="mt-1 font-bold text-[#0F274A]">{batchName}</div>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#526F99]">Instructor</div>
                <div className="mt-1 font-bold text-[#0F274A]">{instructorName}</div>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#526F99]">Academic Term</div>
                <div className="mt-1 font-bold text-[#0F274A]">{activeBatch?.term || '2026–2027'}</div>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#526F99]">Registered</div>
                <div className="mt-1 font-bold text-[#1D4ED8] tabular-nums">{students.length} Students</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STUDENT PORTAL DIRECTORY — 5 Clean Blue & White Interactive Tabs */}
      <section id="portals" className="border-t border-[#DCE7F7] bg-[#F4F7FC] scroll-mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-24">
          <div className="gsap-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-[#DCE7F7]">
            <div className="max-w-2xl">
              <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                Student Portal Directory · {batchName}
              </p>
              <h2
                className="mt-2.5 font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#0F274A] text-balance"
                style={{ fontSize: 'clamp(1.9rem, 3.1vw, 2.6rem)' }}
              >
                Five focused workspaces,{' '}
                <span className="font-serif-editorial italic font-normal text-[#1D4ED8]">
                  zero clutter.
                </span>
              </h2>
            </div>

            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[13.5px] font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors self-start lg:self-auto shrink-0 cursor-pointer shadow-xs"
            >
              Sign In to Portal
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: 5 Numbered Student Portal Tabs (Dashboard, Assignments, Forms, Results, Profile) */}
            <div
              role="tablist"
              aria-label="Student Portal sections"
              className="lg:col-span-6 divide-y divide-[#DCE7F7] border border-[#DCE7F7] rounded-2xl overflow-hidden bg-white shadow-xs"
            >
              {studentPortalItems.map((item, idx) => {
                const isSelected = idx === activeModuleIndex;
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => setActiveModuleIndex(idx)}
                    className={`w-full text-left px-5 py-5 flex items-center justify-between gap-4 transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-white hover:bg-[#EFF6FF] text-[#0F274A]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`font-mono text-[13px] font-semibold tabular-nums shrink-0 ${
                          isSelected ? 'text-[#BFDBFE]' : 'text-[#1D4ED8]'
                        }`}
                      >
                        {item.num}.
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-[16px] font-bold tracking-tight truncate">
                          {item.title}
                        </div>
                        <div
                          className={`mt-0.5 text-[12.5px] truncate ${
                            isSelected ? 'text-white/80' : 'text-[#526F99]'
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <Icon
                        className={`w-4 h-4 hidden sm:block ${
                          isSelected ? 'text-[#BFDBFE]' : 'text-[#526F99]'
                        }`}
                      />
                      <ArrowRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected ? 'text-white translate-x-0.5' : 'text-[#93C5FD]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Live Preview Card */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <div
                ref={modulePreviewRef}
                className="rounded-2xl overflow-hidden bg-white border border-[#DCE7F7] shadow-md shadow-[#1D4ED8]/8"
              >
                <PortalStepPreview
                  stepKey={selectedModule.key}
                  batchName={batchName}
                  instructorName={instructorName}
                  students={students}
                  publishedAssignments={publishedAssignments}
                  submissions={submissions}
                  publishedForms={publishedForms}
                  submissionRate={metrics.submissionRate}
                />

                <div className="p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                        Step {selectedModule.num} · Student Portal
                      </span>
                      <h3 className="mt-1 font-display text-[21px] font-bold tracking-tight text-[#0F274A] leading-snug">
                        {selectedModule.title}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-display text-[26px] font-bold leading-none text-[#1D4ED8] tabular-nums">
                        {selectedModule.metricValue}
                      </div>
                      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#526F99]">
                        {selectedModule.metricLabel}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[14.5px] leading-[1.68] text-[#476285]">
                    {selectedModule.description}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {selectedModule.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-[13.5px] text-[#0F274A]">
                        <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 pt-5 border-t border-[#E5EEFA] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={onOpenSignIn}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-[13.5px] font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                    >
                      Open Student Portal
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-[11.5px] text-[#526F99]">
                      Exclusive to {batchName}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Sapphire Architectural Capabilities Band */}
      <section id="features" className="scroll-mt-20">
        <div className="bg-[#0F274A] text-white border-t border-[#1E3A6B]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-18 lg:pt-24 pb-14 lg:pb-18">
            <div className="gsap-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#93C5FD]">
                  Platform Capabilities · {batchName}
                </p>
                <h2
                  className="mt-2.5 font-display font-bold tracking-[-0.025em] leading-[1.12] text-white text-balance"
                  style={{ fontSize: 'clamp(1.9rem, 3.1vw, 2.65rem)' }}
                >
                  Engineered for clarity, speed, and{' '}
                  <span className="font-serif-editorial italic font-normal text-[#DBEAFE]">
                    academic rigor.
                  </span>
                </h2>
              </div>
              <p className="text-[14.5px] leading-relaxed text-white/80 max-w-md">
                Every live panel below reads directly from Batch 5 assignments, student submissions, class forms, and demo showcases.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 01 · Live Published Assignments */}
              <div className="gsap-reveal lg:col-span-7 rounded-2xl bg-white text-[#0F274A] border border-[#DCE7F7] overflow-hidden flex flex-col shadow-sm">
                <div className="px-6 py-5 border-b border-[#E5EEFA] flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-[11.5px] font-semibold text-[#1D4ED8]">
                      01 · ASSIGNMENTS &amp; SUBMISSIONS
                    </span>
                    <h3 className="mt-1 font-display text-[21px] font-bold tracking-tight">
                      Active Batch 5 Coursework
                    </h3>
                  </div>
                  <span className="font-mono text-[12px] text-[#526F99] shrink-0 tabular-nums">
                    {publishedAssignments.length} published
                  </span>
                </div>

                <div className="divide-y divide-[#E5EEFA] flex-1">
                  {publishedAssignments.length === 0 ? (
                    <div className="px-6 py-10 text-sm text-[#526F99]">
                      No published assignments yet. Check back after {instructorName} posts the next brief.
                    </div>
                  ) : (
                    publishedAssignments.slice(0, 4).map((asgn) => {
                      const subCount = submissions.filter((s) => s.assignmentId === asgn.id).length;
                      return (
                        <div
                          key={asgn.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFF] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-semibold text-[#0F274A] truncate">
                              {asgn.title}
                            </p>
                            <p className="mt-0.5 font-mono text-[11.5px] text-[#526F99]">
                              Due {formatShortDate(asgn.deadlineAt)} · {asgn.maxMarks} marks · {asgn.projectType}
                            </p>
                          </div>
                          <span className="font-mono text-[12px] font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                            {subCount} / {students.length} submitted
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-6 py-3.5 bg-[#F8FBFF] border-t border-[#E5EEFA] flex items-center justify-between">
                  <span className="text-[12px] text-[#526F99]">
                    Supports GitHub URLs, live demos &amp; revisions
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    View all
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 02 · Live Cohort Submission Analytics */}
              <div className="gsap-reveal lg:col-span-5 rounded-2xl bg-white text-[#0F274A] border border-[#DCE7F7] p-6 flex flex-col justify-between shadow-sm">
                <div>
                  <span className="font-mono text-[11.5px] font-semibold text-[#1D4ED8]">
                    02 · REAL COHORT ANALYTICS
                  </span>
                  <div className="mt-2 flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-[21px] font-bold tracking-tight">
                      Live Submission Pace
                    </h3>
                    <span className="font-display text-[28px] font-bold text-[#1D4ED8] tabular-nums">
                      {metrics.submissionRate}%
                    </span>
                  </div>

                  <div className="mt-4 h-2.5 w-full rounded-full overflow-hidden bg-[#EFF6FF] flex">
                    {metrics.submissionSplit.map((seg) => (
                      <div
                        key={seg.name}
                        title={`${seg.name}: ${seg.value}`}
                        style={{
                          width: `${(seg.value / totalSplitCount) * 100}%`,
                          backgroundColor: seg.color,
                        }}
                        className="h-full transition-all"
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-mono text-[#526F99]">
                    {metrics.submissionSplit.map((seg) => (
                      <span key={seg.name} className="inline-flex items-center gap-1.5 tabular-nums">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                        {seg.name}: {seg.value}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="live-activity-chart mt-7 pt-5 border-t border-[#E5EEFA]">
                  <div className="h-28 grid grid-cols-6 gap-2.5 items-end">
                    {metrics.monthlyActivity.map((m) => {
                      const totalH = Math.max(8, Math.round(((m.submissions + m.assignments) / maxMonthlyCount) * 100));
                      const subH = Math.max(m.submissions > 0 ? 10 : 0, Math.round((m.submissions / maxMonthlyCount) * 100));
                      return (
                        <div key={m.month} className="flex flex-col items-center justify-end h-full">
                          <div className="w-full max-w-[30px] h-full flex items-end justify-center gap-1">
                            <div
                              title={`${m.month}: ${m.assignments} assigned`}
                              className="live-activity-bar w-2.5 rounded-t-xs bg-[#0F274A]"
                              style={{ height: `${totalH}%` }}
                            />
                            <div
                              title={`${m.month}: ${m.submissions} submitted`}
                              className="live-activity-bar w-2.5 rounded-t-xs bg-[#2563EB]"
                              style={{ height: `${subH}%` }}
                            />
                          </div>
                          <span className="mt-2 font-mono text-[10.5px] text-[#526F99]">
                            {m.month.slice(0, 3)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 03 · Live Class Forms & Surveys */}
              <div className="gsap-reveal lg:col-span-5 rounded-2xl bg-[#163670] border border-[#2C5299] p-6 flex flex-col justify-between text-white">
                <div>
                  <span className="font-mono text-[11.5px] font-semibold text-[#93C5FD]">
                    03 · CLASS FORMS &amp; SURVEYS
                  </span>
                  <h3 className="mt-2 font-display text-[21px] font-bold tracking-tight">
                    Open {batchName} Forms
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-white/80">
                    Submit project proposals, feedback surveys, and cohort check-ins using instant shareable URLs.
                  </p>

                  <div className="mt-5 space-y-2.5">
                    {publishedForms.length === 0 ? (
                      <p className="text-xs text-white/70">No open forms right now.</p>
                    ) : (
                      publishedForms.map((form) => {
                        const respCount = formResponses.filter((r) => r.formId === form.id).length;
                        return (
                          <button
                            key={form.id}
                            type="button"
                            onClick={() => onOpenShareForm(form.id)}
                            className="w-full text-left p-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold text-white truncate">
                                {form.title}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-[#BFDBFE] tabular-nums">
                                {form.questions.length} {form.questions.length === 1 ? 'item' : 'items'} · {respCount}{' '}
                                {respCount === 1 ? 'response' : 'responses'}
                              </div>
                            </div>
                            <ArrowUpRight className="w-4 h-4 text-[#93C5FD] shrink-0" />
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/15 text-[12px] text-[#BFDBFE] font-mono flex items-center justify-between">
                  <span>{metrics.formsResponses} total responses recorded</span>
                  <Download className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* 04 · Project Demo Showcase */}
              <div className="gsap-reveal lg:col-span-7 rounded-2xl overflow-hidden bg-white text-[#0F274A] border border-[#DCE7F7] grid grid-cols-1 md:grid-cols-12 shadow-sm">
                <div className="md:col-span-6 relative min-h-[220px] bg-[#0F274A]">
                  <img
                    src={PRESENTATION_HALL_IMAGE}
                    alt="SMIT Edu bright blue and white auditorium for Batch 5 capstone project demos"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                </div>
                <div className="md:col-span-6 p-6 flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-[11.5px] font-semibold text-[#1D4ED8]">
                      04 · PROJECT DEMO SHOWCASE
                    </span>
                    <h3 className="mt-2 font-display text-[21px] font-bold tracking-tight">
                      Live Capstone Reviews
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#476285]">
                      Weekly architecture walkthroughs, live deployments, and personalized feedback led by {instructorName}.
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#E5EEFA] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0F274A]">
                      <span>Evaluated Submissions</span>
                      <span className="font-mono text-[#1D4ED8] tabular-nums">{gradedCount} Graded</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#526F99]">
                      <span>Instructor Rubric Marks</span>
                      <span className="font-mono">0–100 Points</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Extra Built-In Platform Capabilities Row (05–08) */}
            <div className="gsap-reveal mt-10 pt-10 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {EXTRA_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.num} className="flex flex-col">
                    <div className="flex items-center justify-between text-[#93C5FD] mb-3">
                      <span className="font-mono text-[11.5px] font-semibold">{feat.num}.</span>
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display text-[16px] font-bold text-white tracking-tight">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">
                      {feat.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Official Notice Board */}
      <section id="updates" className="max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-24 scroll-mt-20 bg-white">
        <div className="gsap-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#DCE7F7]">
          <div>
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
              Official Notice Board
            </p>
            <h2
              className="mt-2.5 font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#0F274A] text-balance"
              style={{ fontSize: 'clamp(1.85rem, 3vw, 2.45rem)' }}
            >
              Latest updates from {batchName}.
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#526F99]">
            <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Posted by {instructorName} &amp; Academic Office
          </span>
        </div>

        <div
          className={`mt-10 grid grid-cols-1 gap-6 ${
            publishedAnnouncements.length === 2
              ? 'md:grid-cols-2'
              : publishedAnnouncements.length === 1
                ? 'md:grid-cols-1 max-w-2xl'
                : 'md:grid-cols-3'
          }`}
        >
          {publishedAnnouncements.length === 0 ? (
            <div className="md:col-span-3 p-8 rounded-2xl bg-[#F4F7FC] border border-[#DCE7F7] text-sm text-[#526F99]">
              No published announcements right now.
            </div>
          ) : (
            publishedAnnouncements.map((ann) => (
              <article
                key={ann.id}
                className="gsap-reveal rounded-2xl bg-[#F8FBFF] border border-[#DCE7F7] p-6 flex flex-col justify-between hover:border-[#2563EB]/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11.5px] font-mono text-[#1D4ED8] uppercase tracking-[0.1em]">
                    <span>{ann.category}</span>
                    <span className="text-[#526F99]">
                      {ann.publishedAt ? formatShortDate(ann.publishedAt) : 'Notice'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-[17.5px] font-bold leading-snug text-[#0F274A]">
                    {ann.title}
                  </h3>
                  <p className="mt-2.5 text-[13.5px] leading-[1.64] text-[#476285]">
                    {ann.body}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#DCE7F7] text-[12px] font-semibold text-[#526F99]">
                  {ann.authorName} · {ann.batchName}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Connected Academic Workflow */}
      <section id="workflow" className="border-t border-[#DCE7F7] bg-[#EFF6FF] scroll-mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-24">
          <div className="gsap-reveal max-w-xl">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
              Student Learning Cycle
            </p>
            <h2
              className="mt-2.5 font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#0F274A] text-balance"
              style={{ fontSize: 'clamp(1.85rem, 3vw, 2.45rem)' }}
            >
              How every {batchName} assignment moves forward.
            </h2>
          </div>

          <div className="mt-14 relative">
            <div className="hidden lg:block absolute top-[20px] left-0 right-0 h-px bg-[#BFDBFE]" />
            <div className="workflow-progress hidden lg:block absolute top-[20px] left-0 right-0 h-[2px] bg-[#1D4ED8]" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
              {WORKFLOW_STEPS.map((step) => (
                <div key={step.num} className="gsap-reveal relative">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-[#93C5FD] font-mono text-[12px] font-bold text-[#1D4ED8] relative z-10 shadow-xs">
                    {step.num}
                  </div>
                  <h3 className="mt-5 font-display text-[19px] font-bold tracking-tight text-[#0F274A]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.64] text-[#476285]">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Campus Lab & Student Voices — Uses Blue Coding Lab & Demo Showcase Assets */}
      <section id="campus" className="border-t border-[#DCE7F7] bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-24">
          <div className="gsap-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-[#DCE7F7]">
            <div>
              <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                Campus &amp; Class Voices
              </p>
              <h2
                className="mt-2.5 font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#0F274A] text-balance"
                style={{ fontSize: 'clamp(1.85rem, 3vw, 2.45rem)' }}
              >
                Built for serious builders in {batchName}.
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#476285]">
              <Users className="w-4 h-4 text-[#1D4ED8]" />
              <span className="tabular-nums">{students.length} registered learners</span>
            </div>
          </div>

          <div className="gsap-reveal mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            <figure className="rounded-2xl overflow-hidden bg-[#F4F7FC] border border-[#DCE7F7]">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={STUDENT_LAB_IMAGE}
                  alt="Batch 5 students coding together inside the bright blue and white SMIT computer lab"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <figcaption className="px-5 py-3.5 text-[12.5px] font-medium text-[#476285] border-t border-[#DCE7F7]">
                Engineering Lab · Guided sprint reviews with {instructorName}
              </figcaption>
            </figure>

            <figure className="rounded-2xl overflow-hidden bg-[#F4F7FC] border border-[#DCE7F7]">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={PRESENTATION_HALL_IMAGE}
                  alt="SMIT Edu auditorium prepared for Batch 5 capstone demos in white and blue"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <figcaption className="px-5 py-3.5 text-[12.5px] font-medium text-[#476285] border-t border-[#DCE7F7]">
                Project Showcase Hall · Saylani Mass IT Training
              </figcaption>
            </figure>
          </div>

          <div className="mt-16 pt-12 border-t border-[#DCE7F7] grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {STUDENT_VOICES.map((voice) => (
              <blockquote key={voice.name} className="gsap-reveal flex flex-col justify-between">
                <p className="font-serif-editorial text-[17.5px] leading-[1.6] text-[#1E3A6B]">
                  “{voice.quote}”
                </p>
                <footer className="mt-6 flex items-center gap-3">
                  <Avatar src={voice.avatar} name={voice.name} size="md" />
                  <div>
                    <div className="text-[13.5px] font-bold text-[#0F274A]">{voice.name}</div>
                    <div className="text-[12px] text-[#526F99]">{voice.role}</div>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Faculty Section */}
      <section id="faculty" className="border-t border-[#DCE7F7] bg-[#F4F7FC] scroll-mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-24">
          <div className="gsap-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-[#DCE7F7]">
            <div>
              <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
                Batch 5 Leadership &amp; Faculty
              </p>
              <h2
                className="mt-2.5 font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#0F274A] text-balance"
                style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)' }}
              >
                Meet the educators guiding{' '}
                <span className="font-serif-editorial italic font-normal text-[#1D4ED8]">
                  Batch 5.
                </span>
              </h2>
            </div>
            <p className="text-[13.5px] text-[#476285] max-w-xs">
              Dedicated technical instruction and class management supporting every learner through graduation.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
            {FACULTY_MEMBERS.map((member) => (
              <article
                key={member.name}
                className="gsap-reveal rounded-2xl bg-white border border-[#DCE7F7] overflow-hidden grid grid-cols-1 sm:grid-cols-12 shadow-xs"
              >
                <div className="sm:col-span-5 aspect-square sm:aspect-auto relative bg-[#EFF6FF] overflow-hidden">
                  <img
                    src={member.image}
                    alt={`${member.name} — ${member.role}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1D4ED8] font-semibold">
                      {member.role}
                    </div>
                    <h3 className="mt-2 font-display text-[22px] font-bold tracking-tight text-[#0F274A]">
                      {member.name}
                    </h3>
                    <p className="mt-0.5 text-[13px] font-semibold text-[#526F99]">{member.department}</p>
                    <p className="mt-4 text-[14px] leading-[1.66] text-[#476285]">{member.bio}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#E5EEFA] font-mono text-[11px] text-[#526F99]">
                    {member.focus}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Sapphire Blue Closing Band */}
      <section className="bg-gradient-to-br from-[#0F274A] via-[#15397A] to-[#1D4ED8] text-white border-t border-[#2563EB]/30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-22 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="gsap-reveal max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#BFDBFE]">
              <GraduationCap className="w-4 h-4" />
              <span>{batchName} · {instructorName}</span>
            </div>
            <h2
              className="mt-3 font-display font-bold tracking-[-0.025em] leading-[1.12] text-white text-balance"
              style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.7rem)' }}
            >
              Your {batchName} classroom,{' '}
              <span className="font-serif-editorial italic font-normal text-[#DBEAFE]">
                organized with clarity.
              </span>
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-white/85 max-w-lg">
              Sign in with Google or your registered email and password to access your assignments, forms, push alerts, and evaluation results.
            </p>
          </div>

          <div className="gsap-reveal flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-2 px-6 py-3 text-[14px] font-semibold text-[#0F274A] bg-white hover:bg-[#EFF6FF] rounded-lg transition-colors cursor-pointer shadow-sm"
            >
              Student Sign In
              <ArrowRight className="w-4 h-4 text-[#1D4ED8]" />
            </button>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="px-6 py-3 text-[14px] font-semibold text-white border border-white/30 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
            >
              Admin Login
            </button>
          </div>
        </div>
      </section>

      {/* Institutional White & Blue Footer */}
      <footer className="bg-white border-t border-[#DCE7F7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
            <BrandMark />
            <span className="text-[12.5px] text-[#526F99]">
              Official {batchName} Student Portal · {instructorName} &amp; Sir Shaheer Hussain
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-[#476285]">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className="hover:text-[#1D4ED8] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>

        <div className="border-t border-[#E5EEFA]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#526F99]">
            <span>© 2026 SMIT Edu · Saylani Mass IT Training · {batchName}</span>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer font-medium"
            >
              Admin Access (/admin)
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
