import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  FileSpreadsheet,
  Megaphone,
  TrendingUp,
  Users,
  Video,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { computeDashboardMetrics, formatCountdown, formatShortDate } from '../../utils/academicLogic';
import type { TeacherNavPage } from '../../types/academic';
import { Avatar, btnSecondaryClass, StatusBadge } from '../ui/Primitives';

interface TeacherDashboardProps {
  onNavigate: (page: TeacherNavPage) => void;
  onOpenCreateAssignment: () => void;
  onOpenCreateAnnouncement: () => void;
  onOpenAddStudent: () => void;
}

export function TeacherDashboard({ onNavigate }: TeacherDashboardProps) {
  const {
    account,
    batches,
    students,
    assignments,
    submissions,
    announcements,
    forms,
    formResponses,
    sessions,
    settings,
    mode,
    seedSampleData,
  } = useCampus();

  const [batchFilter, setBatchFilter] = useState('all');
  const [perfTab, setPerfTab] = useState<'grades' | 'learners' | 'timing'>('grades');
  const [feedTab, setFeedTab] = useState<'deadlines' | 'sessions' | 'notices' | 'students'>('deadlines');

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        students,
        assignments,
        submissions,
        forms,
        formResponses,
        sessions,
        batchFilter
      ),
    [students, assignments, submissions, forms, formResponses, sessions, batchFilter]
  );

  const scopedStudents = useMemo(
    () =>
      batchFilter === 'all'
        ? students
        : students.filter((s) => s.batchName === batchFilter || s.batchId === batchFilter),
    [students, batchFilter]
  );

  const scopedStudentIds = useMemo(() => new Set(scopedStudents.map((s) => s.id)), [scopedStudents]);

  const scopedSubmissions = useMemo(
    () =>
      batchFilter === 'all'
        ? submissions
        : submissions.filter((sub) => scopedStudentIds.has(sub.studentId)),
    [submissions, batchFilter, scopedStudentIds]
  );

  const scopedAssignments = useMemo(
    () =>
      batchFilter === 'all'
        ? assignments
        : assignments.filter((a) => a.batchName === batchFilter || a.batchId === 'all'),
    [assignments, batchFilter]
  );

  const avgScore = useMemo(() => {
    const scored = scopedSubmissions.filter((sub) => typeof sub.marks === 'number');
    if (scored.length === 0) return null;
    const totalPct = scored.reduce((acc, sub) => {
      const asgn = assignments.find((a) => a.id === sub.assignmentId);
      const max = asgn?.maxMarks || 100;
      return acc + Math.min(100, Math.round(((sub.marks ?? 0) / max) * 100));
    }, 0);
    return Math.round(totalPct / scored.length);
  }, [scopedSubmissions, assignments]);

  const scoredCount = useMemo(
    () => scopedSubmissions.filter((s) => typeof s.marks === 'number').length,
    [scopedSubmissions]
  );

  const evaluatedCount = useMemo(
    () => scopedSubmissions.filter((s) => s.evaluationStatus === 'approved' || s.evaluationStatus === 'reviewed').length,
    [scopedSubmissions]
  );

  const totalDonutSlots = useMemo(
    () => metrics.submissionSplit.reduce((acc, item) => acc + item.value, 0),
    [metrics.submissionSplit]
  );

  const monthlyComposedData = useMemo(() => {
    const activeStu = Math.max(1, scopedStudents.length);
    return metrics.monthlyActivity.map((m) => ({
      ...m,
      pacePct:
        m.assignments > 0
          ? Math.min(100, Math.round((m.submissions / (m.assignments * activeStu)) * 100))
          : 0,
    }));
  }, [metrics.monthlyActivity, scopedStudents.length]);

  const gradeBandData = useMemo(() => {
    const bands = [
      { band: '90–100', label: 'Exemplary', count: 0, color: '#1D4ED8' },
      { band: '75–89', label: 'Proficient', count: 0, color: '#0EA5E9' },
      { band: '60–74', label: 'Developing', count: 0, color: '#F59E0B' },
      { band: '< 60', label: 'Needs Work', count: 0, color: '#EF4444' },
    ];
    for (const sub of scopedSubmissions) {
      if (typeof sub.marks !== 'number') continue;
      const asgn = assignments.find((a) => a.id === sub.assignmentId);
      const pct = Math.min(100, Math.round((sub.marks / (asgn?.maxMarks || 100)) * 100));
      if (pct >= 90) bands[0].count += 1;
      else if (pct >= 75) bands[1].count += 1;
      else if (pct >= 60) bands[2].count += 1;
      else bands[3].count += 1;
    }
    return bands;
  }, [scopedSubmissions, assignments]);

  const topLearnersData = useMemo(() => {
    const publishedCount = Math.max(1, scopedAssignments.filter((a) => a.status === 'published').length);
    return scopedStudents
      .map((stu) => {
        const subs = scopedSubmissions.filter((s) => s.studentId === stu.id);
        const pct = Math.min(100, Math.round((subs.length / publishedCount) * 100));
        const graded = subs.filter((s) => typeof s.marks === 'number');
        const scoreAvg =
          graded.length > 0
            ? Math.round(
                graded.reduce((sum, s) => {
                  const asgn = assignments.find((a) => a.id === s.assignmentId);
                  return sum + ((s.marks ?? 0) / (asgn?.maxMarks || 100)) * 100;
                }, 0) / graded.length
              )
            : 0;
        return {
          name: stu.fullName.split(' ').slice(0, 2).join(' '),
          submissions: subs.length,
          pace: pct,
          scoreAvg,
        };
      })
      .sort((a, b) => b.scoreAvg - a.scoreAvg || b.submissions - a.submissions)
      .slice(0, 5);
  }, [scopedStudents, scopedAssignments, scopedSubmissions, assignments]);

  const recentSubmissions = useMemo(
    () =>
      [...scopedSubmissions]
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
        .slice(0, 6),
    [scopedSubmissions]
  );

  const upcomingDeadlines = useMemo(
    () =>
      scopedAssignments
        .filter((a) => a.status === 'published' && new Date(a.deadlineAt).getTime() > Date.now())
        .sort((a, b) => new Date(a.deadlineAt).getTime() - new Date(b.deadlineAt).getTime())
        .slice(0, 5),
    [scopedAssignments]
  );

  const upcomingSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status !== 'completed')
        .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
        .slice(0, 5),
    [sessions]
  );

  const recentAnnouncements = useMemo(
    () =>
      announcements
        .filter((a) => a.status === 'published')
        .sort((a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime())
        .slice(0, 4),
    [announcements]
  );

  const latestStudents = useMemo(
    () =>
      [...scopedStudents]
        .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())
        .slice(0, 5),
    [scopedStudents]
  );

  const axisColor = '#476285';
  const gridColor = '#E5EEFA';
  const tooltipStyle = {
    backgroundColor: '#FFFFFF',
    borderColor: '#C7D7EE',
    borderRadius: '10px',
    fontSize: '11px',
    color: '#0F274A',
    boxShadow: '0 10px 25px -10px rgba(15, 39, 74, 0.22)',
  };

  const activeLearnersCount = scopedStudents.filter((s) => s.status === 'active').length;
  const activeLearnerPct =
    scopedStudents.length > 0 ? Math.round((activeLearnersCount / scopedStudents.length) * 100) : 0;

  const firstName = account?.displayName || 'Sir Tatheer';
  const currentBatchLabel = batchFilter === 'all' ? batches[0]?.name || 'Batch 5' : batchFilter;

  return (
    <div className="space-y-3.5">
      {/* Compact Blue & White Executive Header Bar */}
      <section className="rounded-xl bg-white border border-[#DCE7F7] px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-1.5 h-8 rounded-full bg-[#1D4ED8] shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F274A] truncate">
                Welcome back, {firstName}
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                {currentBatchLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#526F99] truncate">
              {settings.academicTerm} · Live analytics across enrollments, submissions &amp; grades
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            id="dash-batch-filter"
            aria-label="Filter dashboard by batch"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F4F7FC] border border-[#C7D7EE] text-[#0F274A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 cursor-pointer"
          >
            <option value="all">All Batches ({batches.length})</option>
            {batches.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>

          <div className="hidden sm:block px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold shadow-xs">
            2026–2027 · {currentBatchLabel}
          </div>

          {mode === 'firebase' && students.length === 0 && (
            <button
              type="button"
              onClick={() => void seedSampleData()}
              className={btnSecondaryClass}
            >
              <Database className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Seed Sample Data
            </button>
          )}
        </div>
      </section>

      {/* Primary 4 Compact KPI Cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Enrolled Students */}
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#526F99]">
                Enrolled Students
              </div>
              <div className="mt-1 font-display text-2xl font-bold tracking-tight leading-none text-[#0F274A] tabular-nums">
                {metrics.totalStudents}
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10.5px] text-[#526F99] mb-1">
              <span>{activeLearnersCount} active</span>
              <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                {activeLearnerPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#EFF5FF] overflow-hidden">
              <div className="h-full bg-[#1D4ED8] rounded-full" style={{ width: `${activeLearnerPct}%` }} />
            </div>
          </div>
        </div>

        {/* Submission Rate */}
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#526F99]">
                Submission Rate
              </div>
              <div className="mt-1 font-display text-2xl font-bold tracking-tight leading-none text-[#1D4ED8] tabular-nums">
                {metrics.submissionRate}%
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10.5px] text-[#526F99] mb-1">
              <span>{metrics.totalSubmissions} logged</span>
              <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                {evaluatedCount} graded
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#EFF5FF] overflow-hidden">
              <div
                className="h-full bg-[#2563EB] rounded-full"
                style={{ width: `${Math.min(100, metrics.submissionRate)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Pending Reviews */}
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#526F99]">
                Pending Reviews
              </div>
              <div className="mt-1 font-display text-2xl font-bold tracking-tight leading-none text-[#0F274A] tabular-nums">
                {metrics.pendingReviews}
              </div>
            </div>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                metrics.pendingReviews > 0
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-[#EFF6FF] text-[#1D4ED8]'
              }`}
            >
              {metrics.pendingReviews > 0 ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[10.5px]">
            <span className="text-[#526F99]">
              {metrics.pendingReviews > 0 ? 'Awaiting rubric marks' : 'All caught up'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('submitted_assignments')}
              className="font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Review <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Average Score */}
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-3.5 flex flex-col justify-between shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#526F99]">
                Average Score
              </div>
              <div className="mt-1 font-display text-2xl font-bold tracking-tight leading-none text-[#0F274A] tabular-nums">
                {avgScore !== null ? `${avgScore}%` : '—'}
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10.5px] text-[#526F99] mb-1">
              <span>Scored projects</span>
              <span className="font-mono font-semibold text-[#0284C7] tabular-nums">
                {scoredCount} / {metrics.totalSubmissions}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#EFF5FF] overflow-hidden">
              <div
                className="h-full bg-[#0EA5E9] rounded-full"
                style={{ width: `${avgScore ?? 0}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Compact Operational Metrics Strip */}
      <section className="bg-white border border-[#DCE7F7] rounded-xl grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#E5EEFA] shadow-xs">
        {[
          {
            label: 'Active Assignments',
            value: metrics.activeAssignments,
            meta: `${scopedAssignments.length} total briefs`,
            icon: BookOpen,
            tone: 'text-[#0F274A]',
          },
          {
            label: 'Unsubmitted Slots',
            value: metrics.unsubmittedSlots,
            meta: 'Pending turn-ins',
            icon: ClipboardCheck,
            tone: 'text-[#1D4ED8]',
          },
          {
            label: 'Overdue Tasks',
            value: metrics.overdueSlots,
            meta: 'Past deadline',
            icon: AlertTriangle,
            tone: metrics.overdueSlots > 0 ? 'text-[#DC2626]' : 'text-[#1D4ED8]',
          },
          {
            label: 'Form Responses',
            value: metrics.formsResponses,
            meta: `${forms.length} active forms`,
            icon: FileSpreadsheet,
            tone: 'text-[#0284C7]',
          },
          {
            label: 'Upcoming Sessions',
            value: metrics.upcomingPresentations,
            meta: 'Demos & workshops',
            icon: Video,
            tone: 'text-[#4F46E5]',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`px-4 py-2.5 flex items-center justify-between gap-2 ${
                idx === 4 ? 'col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-medium text-[#526F99] truncate">
                  {item.label}
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className={`font-display text-lg font-bold tabular-nums leading-none ${item.tone}`}>
                    {item.value}
                  </span>
                  <span className="text-[10px] text-[#7D95B5] truncate">{item.meta}</span>
                </div>
              </div>
              <Icon className="w-4 h-4 text-[#93B4DF] shrink-0" />
            </div>
          );
        })}
      </section>

      {/* ALL 4 CHARTS VISIBLE TOGETHER IN 2x2 EXECUTIVE GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Chart 1: Velocity AreaChart */}
        <div className="lg:col-span-7 bg-white border border-[#DCE7F7] rounded-xl p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#1D4ED8]">
                Velocity · Area Trend
              </div>
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Submission &amp; Evaluation Momentum
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-[#476285]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" />
                Submitted
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0EA5E9]" />
                Reviewed
              </span>
            </div>
          </div>

          <div className="h-[185px] w-full">
            {metrics.trendSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.trendSeries} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="smitSubGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="smitRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="submissions"
                    name="Submitted"
                    stroke="#1D4ED8"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#smitSubGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="reviewed"
                    name="Reviewed"
                    stroke="#0EA5E9"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#smitRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#526F99]">
                No submission activity recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Submission Breakdown PieChart */}
        <div className="lg:col-span-5 bg-white border border-[#DCE7F7] rounded-xl p-4 flex flex-col shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#1D4ED8]">
                Distribution · Donut
              </div>
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Submission Breakdown
              </h3>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#526F99] tabular-nums">
              {totalDonutSlots} slots
            </span>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
            <div className="sm:col-span-6 relative h-[175px] w-full">
              {metrics.submissionSplit.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={metrics.submissionSplit}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={68}
                        paddingAngle={3}
                        cornerRadius={4}
                      >
                        {metrics.submissionSplit.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-xl font-bold text-[#0F274A] tabular-nums leading-none">
                      {totalDonutSlots}
                    </span>
                    <span className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-[#526F99]">
                      Total
                    </span>
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#526F99]">
                  No data yet.
                </div>
              )}
            </div>

            <div className="sm:col-span-6 space-y-2">
              {metrics.submissionSplit.map((item) => {
                const pct = totalDonutSlots > 0 ? Math.round((item.value / totalDonutSlots) * 100) : 0;
                return (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#1E3A6B] truncate">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#0F274A] font-semibold shrink-0 ml-2">
                      {item.value}{' '}
                      <span className="text-[#7D95B5] font-normal">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chart 3: Monthly ComposedChart */}
        <div className="lg:col-span-6 bg-white border border-[#DCE7F7] rounded-xl p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#1D4ED8]">
                Volume &amp; Pace · Composed
              </div>
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Monthly Activity &amp; Completion %
              </h3>
            </div>
            <div className="flex items-center gap-2.5 text-[10.5px] font-medium text-[#476285]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-[#0F274A]" />
                Tasks
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-[#1D4ED8]" />
                Subs
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-[#F59E0B]" />
                Pace %
              </span>
            </div>
          </div>

          <div className="h-[185px] w-full">
            {monthlyComposedData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthlyComposedData} margin={{ top: 6, right: 2, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    yAxisId="left"
                    dataKey="assignments"
                    name="Assignments"
                    fill="#0F274A"
                    radius={[4, 4, 0, 0]}
                    barSize={18}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="submissions"
                    name="Submissions"
                    fill="#1D4ED8"
                    radius={[4, 4, 0, 0]}
                    barSize={18}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="pacePct"
                    name="Pace %"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#F59E0B' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#526F99]">
                No monthly activity data yet.
              </div>
            )}
          </div>
        </div>

        {/* Chart 4: Grade Bands / Top Learners Horizontal BarChart */}
        <div className="lg:col-span-6 bg-white border border-[#DCE7F7] rounded-xl p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#1D4ED8]">
                Analytics · Horizontal Bar
              </div>
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                {perfTab === 'grades'
                  ? 'Grade Band Distribution'
                  : perfTab === 'learners'
                  ? 'Top Learner Scores (%)'
                  : 'Submission Timing Breakdown'}
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#EFF5FF] border border-[#DCE7F7]">
              <button
                type="button"
                onClick={() => setPerfTab('grades')}
                className={`px-2 py-1 text-[10.5px] font-semibold rounded-md transition-colors cursor-pointer ${
                  perfTab === 'grades'
                    ? 'bg-white text-[#0F274A] shadow-xs'
                    : 'text-[#526F99]'
                }`}
              >
                Grades
              </button>
              <button
                type="button"
                onClick={() => setPerfTab('learners')}
                className={`px-2 py-1 text-[10.5px] font-semibold rounded-md transition-colors cursor-pointer ${
                  perfTab === 'learners'
                    ? 'bg-white text-[#0F274A] shadow-xs'
                    : 'text-[#526F99]'
                }`}
              >
                Learners
              </button>
              <button
                type="button"
                onClick={() => setPerfTab('timing')}
                className={`px-2 py-1 text-[10.5px] font-semibold rounded-md transition-colors cursor-pointer ${
                  perfTab === 'timing'
                    ? 'bg-white text-[#0F274A] shadow-xs'
                    : 'text-[#526F99]'
                }`}
              >
                Timing
              </button>
            </div>
          </div>

          <div className="h-[185px] w-full">
            {perfTab === 'grades' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeBandData} layout="vertical" margin={{ top: 2, right: 16, left: 2, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="band"
                    width={48}
                    tick={{ fill: axisColor, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Students" radius={[0, 6, 6, 0]} barSize={20}>
                    {gradeBandData.map((entry) => (
                      <Cell key={entry.band} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : perfTab === 'learners' ? (
              topLearnersData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topLearnersData} layout="vertical" margin={{ top: 2, right: 16, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={90}
                      tick={{ fill: axisColor, fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="scoreAvg" name="Avg Score %" fill="#1D4ED8" radius={[0, 6, 6, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#526F99]">
                  No graded learner records yet.
                </div>
              )
            ) : metrics.submissionSplit.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.submissionSplit} layout="vertical" margin={{ top: 2, right: 16, left: 6, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={82}
                    tick={{ fill: axisColor, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" name="Slots" radius={[0, 6, 6, 0]} barSize={20}>
                    {metrics.submissionSplit.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#526F99]">
                No timing telemetry available yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Bento: Recent Submissions Queue + Tabbed Campus Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 bg-white border border-[#DCE7F7] rounded-xl overflow-hidden flex flex-col shadow-xs">
          <div className="px-5 py-3.5 border-b border-[#E5EEFA] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Recent Submissions Queue
              </h3>
              <p className="text-[11px] text-[#526F99]">
                Latest project uploads across {currentBatchLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('submitted_assignments')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              Open queue <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="hidden md:block overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[10px] font-mono uppercase tracking-wider text-[#526F99]">
                  <th className="py-2.5 px-5 font-semibold whitespace-nowrap">Learner &amp; Project</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Ver</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Score</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-5 text-right font-semibold whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEFA] text-xs">
                {recentSubmissions.map((sub) => {
                  const stu = students.find((s) => s.id === sub.studentId);
                  return (
                    <tr key={sub.id} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className="py-2.5 px-5">
                        <div className="flex items-center gap-2.5 min-w-0 max-w-[260px]">
                          <Avatar src={stu?.avatarUrl} name={sub.studentName} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0F274A] truncate">
                              {sub.projectTitle}
                            </div>
                            <div className="text-[11px] text-[#526F99] truncate">{sub.studentName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#476285] whitespace-nowrap">
                        v{sub.version}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#0F274A] tabular-nums whitespace-nowrap">
                        {typeof sub.marks === 'number' ? sub.marks : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-[#526F99] whitespace-nowrap">
                        {formatShortDate(sub.submittedAt)}
                      </td>
                      <td className="py-2.5 px-5 text-right whitespace-nowrap">
                        <StatusBadge status={sub.evaluationStatus} />
                      </td>
                    </tr>
                  );
                })}
                {recentSubmissions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 px-5 text-center text-sm text-[#526F99]">
                      No student submissions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-[#E5EEFA]">
            {recentSubmissions.map((sub) => {
              const stu = students.find((s) => s.id === sub.studentId);
              return (
                <div key={sub.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={stu?.avatarUrl} name={sub.studentName} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F274A] truncate">{sub.projectTitle}</div>
                      <div className="text-[11px] text-[#526F99] truncate">
                        {sub.studentName} · v{sub.version} · {formatShortDate(sub.submittedAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={sub.evaluationStatus} />
                    <span className="text-[10.5px] font-mono font-semibold text-[#0F274A]">
                      {typeof sub.marks === 'number' ? `${sub.marks} pts` : 'Pending'}
                    </span>
                  </div>
                </div>
              );
            })}
            {recentSubmissions.length === 0 && (
              <div className="py-8 px-4 text-center text-xs text-[#526F99]">
                No student submissions recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Right Tabbed Operations Panel */}
        <div className="xl:col-span-5 bg-white border border-[#DCE7F7] rounded-xl overflow-hidden flex flex-col shadow-xs">
          <div className="px-5 pt-3.5 pb-2.5 border-b border-[#E5EEFA] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Campus Activity
              </h3>
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    feedTab === 'notices'
                      ? 'announcements'
                      : feedTab === 'students'
                      ? 'students'
                      : 'assignments'
                  )
                }
                className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                Manage <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#EFF5FF] overflow-x-auto">
              {[
                { id: 'deadlines', label: 'Deadlines' },
                { id: 'sessions', label: 'Sessions' },
                { id: 'notices', label: 'Notices' },
                { id: 'students', label: 'Students' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeedTab(t.id as typeof feedTab)}
                  className={`flex-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    feedTab === t.id
                      ? 'bg-white text-[#0F274A] shadow-xs'
                      : 'text-[#526F99]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#E5EEFA]">
            {feedTab === 'deadlines' && (
              <>
                {upcomingDeadlines.map((a) => (
                  <div key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F274A] truncate">{a.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#526F99] truncate">
                        {a.batchName} · Due {formatShortDate(a.deadlineAt)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {formatCountdown(a.deadlineAt)}
                    </span>
                  </div>
                ))}
                {upcomingDeadlines.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#526F99]">No upcoming deadlines.</div>
                )}
              </>
            )}

            {feedTab === 'sessions' && (
              <>
                {upcomingSessions.map((sess) => (
                  <div key={sess.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F274A] truncate">{sess.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#526F99] truncate">
                        {formatShortDate(sess.startAt)} · {sess.type.replace('_', ' ')}
                      </p>
                    </div>
                    <StatusBadge status={sess.status} />
                  </div>
                ))}
                {upcomingSessions.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#526F99]">No scheduled sessions.</div>
                )}
              </>
            )}

            {feedTab === 'notices' && (
              <>
                {recentAnnouncements.map((ann) => (
                  <div key={ann.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F274A] truncate">
                        <Megaphone className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span className="truncate">{ann.title}</span>
                      </span>
                      <span className="text-[10.5px] font-mono text-[#526F99] shrink-0">
                        {formatShortDate(ann.publishedAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#476285] line-clamp-2">{ann.body}</p>
                  </div>
                ))}
                {recentAnnouncements.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#526F99]">No published notices yet.</div>
                )}
              </>
            )}

            {feedTab === 'students' && (
              <>
                {latestStudents.map((s) => (
                  <div key={s.id} className="px-5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={s.avatarUrl} name={s.fullName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F274A] truncate">{s.fullName}</p>
                        <p className="text-[11px] text-[#526F99] font-mono truncate">{s.studentId}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[#526F99] shrink-0">{formatShortDate(s.enrolledAt)}</span>
                  </div>
                ))}
                {latestStudents.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#526F99]">No students enrolled yet.</div>
                )}
              </>
            )}
          </div>

          <div className="mt-auto px-5 py-3 bg-[#F8FBFF] border-t border-[#E5EEFA] grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#526F99]">
                Active Forms
              </div>
              <div className="mt-0.5 font-display text-sm font-bold text-[#0F274A] tabular-nums">
                {forms.filter((f) => f.status === 'published').length} Open · {metrics.formsResponses} replies
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#526F99]">
                Next Demo Session
              </div>
              <div className="mt-0.5 font-semibold text-[#1D4ED8] truncate">
                {upcomingSessions[0] ? formatShortDate(upcomingSessions[0].startAt) : 'None scheduled'}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
