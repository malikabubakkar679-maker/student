import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Search } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import {
  computeDashboardMetrics,
  computeStudentAnalytics,
  downloadCsv,
} from '../../utils/academicLogic';
import { btnEmeraldClass, inputClass, StatusBadge } from '../ui/Primitives';

export function TeacherReports() {
  const { students, assignments, submissions, forms, formResponses, sessions, batches, pushToast } =
    useCampus();

  const [batchFilter, setBatchFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [standingFilter, setStandingFilter] = useState('all');

  const metrics = useMemo(
    () => computeDashboardMetrics(students, assignments, submissions, forms, formResponses, sessions, batchFilter),
    [students, assignments, submissions, forms, formResponses, sessions, batchFilter]
  );

  const studentRows = useMemo(() => {
    const scopedStudents =
      batchFilter === 'all'
        ? students
        : students.filter((s) => s.batchId === batchFilter || s.batchName === batchFilter);
    const computed = computeStudentAnalytics(scopedStudents, assignments, submissions);
    return computed
      .filter((row) => {
        if (standingFilter !== 'all' && row.standing !== standingFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return `${row.fullName} ${row.rollNo} ${row.email} ${row.batchName}`.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => b.completionPct - a.completionPct || (b.avgScorePct ?? -1) - (a.avgScorePct ?? -1));
  }, [students, assignments, submissions, batchFilter, standingFilter, search]);

  const cohortSummary = useMemo(() => {
    const scoredRows = studentRows.filter((r) => r.avgScorePct !== null);
    const avgCohortScore =
      scoredRows.length > 0
        ? Math.round(scoredRows.reduce((acc, r) => acc + (r.avgScorePct ?? 0), 0) / scoredRows.length)
        : null;
    const totalOnTime = studentRows.reduce((acc, r) => acc + r.onTimeCount, 0);
    const totalSub = studentRows.reduce((acc, r) => acc + r.submittedCount, 0);
    const onTimeRate = totalSub > 0 ? Math.min(100, Math.round((totalOnTime / totalSub) * 100)) : 0;
    const avgCompletion =
      studentRows.length > 0
        ? Math.round(studentRows.reduce((acc, r) => acc + r.completionPct, 0) / studentRows.length)
        : 0;
    return {
      avgCohortScore,
      onTimeRate,
      avgCompletion,
      activeCount: studentRows.filter((r) => r.status === 'active').length,
    };
  }, [studentRows]);

  const axisColor = '#476285';
  const gridColor = '#E5EEFA';
  const tooltipStyle = {
    backgroundColor: '#FFFFFF',
    borderColor: '#C7D7EE',
    borderRadius: '10px',
    fontSize: '12px',
    color: '#0F274A',
  };

  const exportReport = () => {
    downloadCsv(
      'smit-edu-student-analytics.csv',
      [
        'Roll ID',
        'Student Name',
        'Batch',
        'Assigned',
        'Submitted',
        'On Time',
        'Late',
        'Checked',
        'Completion %',
        'Avg Score %',
        'Standing',
      ],
      studentRows.map((r) => [
        r.rollNo,
        r.fullName,
        r.batchName,
        r.assignedCount,
        r.submittedCount,
        r.onTimeCount,
        r.lateCount,
        r.checkedCount,
        `${r.completionPct}%`,
        r.avgScorePct !== null ? `${r.avgScorePct}%` : '—',
        r.standing,
      ])
    );
    pushToast('Exported student performance analytics CSV.');
  };

  const standingTone = (standing: string) => {
    if (standing === 'Excellent') return 'approved';
    if (standing === 'On Track') return 'submitted';
    if (standing === 'Needs Attention') return 'pending';
    return 'overdue';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7F7]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">
            Student &amp; Assignment Analytics
          </h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            Track every student’s assignment completion percentage, average score, punctuality, and cohort metrics.
          </p>
        </div>
        <button type="button" onClick={exportReport} className={btnEmeraldClass}>
          <Download className="w-4 h-4" />
          Export Analytics CSV
        </button>
      </div>

      {/* 4 Classic White & Royal Blue KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-[#526F99]">Avg Assignment Completion</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#1D4ED8] tabular-nums">
            {cohortSummary.avgCompletion}%
          </div>
          <div className="mt-1 text-xs text-[#526F99]">Across {studentRows.length} students</div>
        </div>
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-[#526F99]">Cohort Average Score</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0F274A] tabular-nums">
            {cohortSummary.avgCohortScore !== null ? `${cohortSummary.avgCohortScore}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#526F99]">From graded projects</div>
        </div>
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-[#526F99]">On-Time Submission Rate</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#15803D] tabular-nums">
            {cohortSummary.onTimeRate}%
          </div>
          <div className="mt-1 text-xs text-[#526F99]">Before deadline close</div>
        </div>
        <div className="bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-[#526F99]">Active Learners</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0284C7] tabular-nums">
            {cohortSummary.activeCount}
          </div>
          <div className="mt-1 text-xs text-[#526F99]">{metrics.formsResponses} form responses</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name or roll ID…"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          aria-label="Filter analytics by batch"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          className={`${inputClass} w-auto`}
        >
          <option value="all">All Batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.name}>{b.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter analytics by standing"
          value={standingFilter}
          onChange={(e) => setStandingFilter(e.target.value)}
          className={`${inputClass} w-auto`}
        >
          <option value="all">All Standings</option>
          <option value="Excellent">Excellent</option>
          <option value="On Track">On Track</option>
          <option value="Needs Attention">Needs Attention</option>
          <option value="At Risk">At Risk</option>
        </select>
      </div>

      {/* Per-Student Analytics Desktop Table */}
      <div className="hidden md:block bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-[#E5EEFA] flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0F274A]">
            Per-Student Progress &amp; Marks Breakdown
          </h3>
          <span className="font-mono text-xs text-[#526F99] tabular-nums">
            {studentRows.length} learner{studentRows.length === 1 ? '' : 's'}
          </span>
        </div>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[11px] font-semibold text-[#526F99]">
              <th className="py-3 px-5">Student</th>
              <th className="py-3 px-4">Roll &amp; Batch</th>
              <th className="py-3 px-4">Submitted</th>
              <th className="py-3 px-4">On Time / Late</th>
              <th className="py-3 px-4">Completion %</th>
              <th className="py-3 px-4">Avg Score</th>
              <th className="py-3 px-5 text-right">Standing</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EEFA] text-xs">
            {studentRows.map((row) => (
              <tr key={row.studentId} className="hover:bg-[#F8FBFF] transition-colors">
                <td className="py-3 px-5">
                  <div className="font-semibold text-[#0F274A]">{row.fullName}</div>
                  <div className="text-[11px] text-[#526F99]">{row.email}</div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-mono font-semibold text-[#0F274A]">{row.rollNo}</div>
                  <div className="text-[11px] text-[#526F99]">{row.batchName}</div>
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-[#0F274A] font-semibold">
                  {row.submittedCount} / {row.assignedCount}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums">
                  <span className="text-[#15803D] font-semibold">{row.onTimeCount}</span>
                  <span className="text-[#94A3B8] mx-1">/</span>
                  <span className={row.lateCount > 0 ? 'text-[#C2410C] font-semibold' : 'text-[#64748B]'}>
                    {row.lateCount}
                  </span>
                </td>
                <td className="py-3 px-4 min-w-[140px]">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[#EFF6FF] overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${row.completionPct}%` }}
                      />
                    </div>
                    <span className="font-mono font-bold text-[#0F274A] tabular-nums w-9 text-right">
                      {row.completionPct}%
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono font-bold text-[#1D4ED8] tabular-nums">
                  {row.avgScorePct !== null ? `${row.avgScorePct}%` : '—'}
                </td>
                <td className="py-3 px-5 text-right">
                  <StatusBadge status={standingTone(row.standing)} labelOverride={row.standing} />
                </td>
              </tr>
            ))}
            {studentRows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-[#526F99]">
                  No students match the selected analytics filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Student Analytics Cards */}
      <div className="md:hidden space-y-3">
        {studentRows.map((row) => (
          <div key={row.studentId} className="bg-white border border-[#DCE7F7] rounded-xl p-4 space-y-2.5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-sm text-[#0F274A] truncate">{row.fullName}</div>
                <div className="text-xs font-mono text-[#526F99]">{row.rollNo} · {row.batchName}</div>
              </div>
              <StatusBadge status={standingTone(row.standing)} labelOverride={row.standing} />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-[#EFF6FF] overflow-hidden">
                <div className="h-full bg-[#1D4ED8] rounded-full" style={{ width: `${row.completionPct}%` }} />
              </div>
              <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">{row.completionPct}%</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-[#476285]">
              <div>Work: <strong className="text-[#0F274A]">{row.submittedCount}/{row.assignedCount}</strong></div>
              <div>Avg: <strong className="text-[#1D4ED8]">{row.avgScorePct !== null ? `${row.avgScorePct}%` : '—'}</strong></div>
              <div>Late: <strong className="text-[#0F274A]">{row.lateCount}</strong></div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs">
          <h3 className="font-display text-sm font-bold text-[#0F274A] mb-4">
            Batch Comparison — Average Score vs. Submission Rate
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.batchPerformance} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="batch" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="avgScore" name="Avg Score %" fill="#0F274A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="submissionRate" name="Submission Rate %" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs">
          <h3 className="font-display text-sm font-bold text-[#0F274A] mb-4">
            Submission Status Breakdown
          </h3>
          <div className="h-56 w-full">
            {metrics.submissionSplit.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.submissionSplit}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {metrics.submissionSplit.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#526F99]">
                No submission breakdown data available yet.
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            {metrics.submissionSplit.map((item) => (
              <div key={item.name} className="flex items-center justify-between bg-[#F8FBFF] px-2.5 py-1.5 rounded-lg">
                <span className="inline-flex items-center gap-1.5 text-[#0F274A]">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <span className="font-mono font-bold text-[#0F274A] tabular-nums">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
