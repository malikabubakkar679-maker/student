import React, { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ArrowRight, CalendarClock, CheckCircle2, ClipboardList, FileSpreadsheet, Megaphone } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import {
  formatCountdown,
  formatShortDate,
  getStudentSubmissionStatus,
  sortAssignmentsNewestFirst,
} from '../../utils/academicLogic';
import type { StudentNavPage } from '../../types/academic';
import { Avatar, btnEmeraldClass, btnSecondaryClass, ImageLightbox, StatusBadge } from '../ui/Primitives';

export function StudentDashboard({ onNavigate }: { onNavigate: (page: StudentNavPage) => void }) {
  const { account, currentStudentProfile, assignments, submissions, announcements, forms, formResponses } = useCampus();
  const [photoLightboxOpen, setPhotoLightboxOpen] = useState(false);

  const myAssignments = useMemo(() => {
    const stuId = currentStudentProfile?.id;
    const batchId = currentStudentProfile?.batchId;
    const filtered = assignments.filter((a) => {
      if (a.status !== 'published') return false;
      if (a.targetStudentIds?.length > 0 && stuId) return a.targetStudentIds.includes(stuId);
      return a.batchId === 'all' || !batchId || a.batchId === batchId;
    });
    return sortAssignmentsNewestFirst(filtered);
  }, [assignments, currentStudentProfile]);

  const mySubmissions = useMemo(
    () => submissions.filter((s) => s.studentId === currentStudentProfile?.id || s.studentUid === account?.uid),
    [submissions, currentStudentProfile, account]
  );

  const stats = useMemo(() => {
    let submitted = 0;
    let pending = 0;
    let overdue = 0;
    for (const a of myAssignments) {
      const sub = mySubmissions.find((s) => s.assignmentId === a.id);
      if (sub) {
        submitted += 1;
      } else {
        const st = getStudentSubmissionStatus(a, undefined);
        if (st === 'overdue') overdue += 1;
        else pending += 1;
      }
    }
    return { total: myAssignments.length, submitted, pending, overdue };
  }, [myAssignments, mySubmissions]);

  const chartData = [
    { name: 'Submitted', value: stats.submitted, color: '#1D4ED8' },
    { name: 'Pending', value: stats.pending, color: '#F59E0B' },
    { name: 'Overdue', value: stats.overdue, color: '#EF4444' },
  ].filter((d) => d.value > 0);

  const availableForms = useMemo(() => {
    return forms.filter(
      (f) =>
        f.status === 'published' &&
        (f.batchName === 'All Batches' || !currentStudentProfile || f.batchName === currentStudentProfile.batchName)
    );
  }, [forms, currentStudentProfile]);

  const recentGrades = mySubmissions
    .filter((s) => typeof s.marks === 'number' || s.feedback)
    .slice(0, 3);

  const latestAnnouncements = announcements.filter((a) => a.status === 'published').slice(0, 3);
  const avatarSrc = currentStudentProfile?.avatarUrl || account?.photoUrl;
  const studentDisplayName = currentStudentProfile?.fullName || account?.displayName || 'Student';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar
            src={avatarSrc}
            name={studentDisplayName}
            size="lg"
            onClick={() => setPhotoLightboxOpen(true)}
          />
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[#0F274A] truncate">
              Welcome back, {studentDisplayName.split(' ')[0]}
            </h2>
            <p className="text-xs text-[#526F99] mt-0.5 truncate">
              {currentStudentProfile?.course || 'SMIT Edu Program'} · {currentStudentProfile?.batchName || 'Batch 5'}
              {currentStudentProfile?.studentId ? ` · ${currentStudentProfile.studentId}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={() => onNavigate('forms')} className={btnSecondaryClass}>
            <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
            Open Forms
          </button>
          <button type="button" onClick={() => onNavigate('assignments')} className={btnEmeraldClass}>
            <ClipboardList className="w-4 h-4" />
            My Assignments
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Assigned Tasks', value: stats.total, sub: 'Active & published', tone: 'text-[#0F274A]' },
          { label: 'Pending', value: stats.pending, sub: 'Awaiting submission', tone: 'text-[#B45309]' },
          { label: 'Submitted', value: stats.submitted, sub: 'Projects turned in', tone: 'text-[#1D4ED8]' },
          { label: 'Overdue', value: stats.overdue, sub: 'Past due date', tone: 'text-[#DC2626]' },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-[#DCE7F7] rounded-2xl p-5 shadow-xs">
            <div className="text-xs font-semibold text-[#526F99]">{k.label}</div>
            <div className={`mt-2 font-display text-2xl font-bold tabular-nums ${k.tone}`}>{k.value}</div>
            <div className="mt-1 text-xs text-[#526F99]">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Progress Chart & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#DCE7F7] rounded-2xl p-5 shadow-xs">
          <h3 className="font-display text-base font-bold text-[#0F274A]">Assignment Progress</h3>
          <div className="h-44 w-full mt-2">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={46} outerRadius={70} paddingAngle={2}>
                    {chartData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#526F99]">No assigned tasks yet.</div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-[#1E3A6B] mt-1">
            {chartData.map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                {d.name}: <strong className="font-mono tabular-nums">{d.value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-[#DCE7F7] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-[#E5EEFA] flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0F274A]">Upcoming Deadlines</h3>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#E5EEFA]">
            {myAssignments.slice(0, 4).map((a) => {
              const sub = mySubmissions.find((s) => s.assignmentId === a.id);
              const status = getStudentSubmissionStatus(a, sub);
              return (
                <div key={a.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FBFF] transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F274A] truncate">{a.title}</p>
                    <p className="text-xs text-[#526F99] inline-flex items-center gap-1.5 mt-0.5">
                      <CalendarClock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      {formatCountdown(a.deadlineAt)} · {a.maxMarks} marks
                    </p>
                  </div>
                  <StatusBadge status={status} />
                </div>
              );
            })}
            {myAssignments.length === 0 && (
              <div className="p-8 text-center text-sm text-[#526F99]">No assignments assigned to your batch yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Announcements, Open Forms, Recent Grades */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#DCE7F7] rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0F274A]">Latest Announcements</h3>
            <Megaphone className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          {latestAnnouncements.map((ann) => (
            <div key={ann.id} className="pb-3 border-b last:border-b-0 last:pb-0 border-[#E5EEFA]">
              <p className="text-sm font-semibold text-[#0F274A]">{ann.title}</p>
              <p className="mt-1 text-xs text-[#476285] line-clamp-2">{ann.body}</p>
              <p className="mt-1 text-[11px] font-mono text-[#526F99]">{formatShortDate(ann.publishedAt)}</p>
            </div>
          ))}
          {latestAnnouncements.length === 0 && (
            <p className="text-xs text-[#526F99]">No announcements posted yet.</p>
          )}
        </div>

        <div className="bg-white border border-[#DCE7F7] rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0F274A]">Open Campus Forms</h3>
            <button
              type="button"
              onClick={() => onNavigate('forms')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          {availableForms.slice(0, 3).map((f) => {
            const done = formResponses.some(
              (r) =>
                r.formId === f.id &&
                (r.respondentUid === account?.uid ||
                  r.respondentEmail === (currentStudentProfile?.email || account?.email))
            );
            return (
              <div key={f.id} className="pb-3 border-b last:border-b-0 last:pb-0 border-[#E5EEFA]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F274A] truncate">{f.title}</p>
                  <StatusBadge status={done ? 'submitted' : 'pending'} labelOverride={done ? 'Completed' : 'Open'} />
                </div>
                <p className="mt-1 text-xs text-[#476285] line-clamp-1">{f.description || f.batchName}</p>
              </div>
            );
          })}
          {availableForms.length === 0 && (
            <p className="text-xs text-[#526F99]">No published forms assigned right now.</p>
          )}
        </div>

        <div className="bg-white border border-[#DCE7F7] rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0F274A]">Recent Grades</h3>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Results
            </button>
          </div>
          {recentGrades.map((g) => (
            <div key={g.id} className="pb-3 border-b last:border-b-0 last:pb-0 border-[#E5EEFA]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#0F274A] truncate">{g.projectTitle}</p>
                {typeof g.marks === 'number' && (
                  <span className="text-xs font-mono font-semibold text-[#1D4ED8] tabular-nums">{g.marks} pts</span>
                )}
              </div>
              {g.feedback && <p className="mt-1 text-xs text-[#476285] line-clamp-2">{g.feedback}</p>}
            </div>
          ))}
          {recentGrades.length === 0 && (
            <p className="text-xs text-[#526F99]">Grades and feedback will appear once evaluated.</p>
          )}
        </div>
      </div>

      <ImageLightbox
        open={photoLightboxOpen}
        src={avatarSrc}
        title={studentDisplayName}
        subtitle={currentStudentProfile?.studentId}
        onClose={() => setPhotoLightboxOpen(false)}
      />
    </div>
  );
}
