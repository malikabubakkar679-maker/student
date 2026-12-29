import React from 'react';
import {
  Award,
  Bell,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  GitBranch,
  LayoutDashboard,
  MapPin,
  Phone,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import type { Assignment, FormDefinition, StudentProfile, Submission } from '../../types/academic';
import { STUDENT_AVATAR_M1 } from '../../data/seedData';
import { formatShortDate } from '../../utils/academicLogic';
import { Avatar } from '../ui/Primitives';

interface PortalStepPreviewProps {
  stepKey: string;
  batchName: string;
  instructorName: string;
  students: StudentProfile[];
  publishedAssignments: Assignment[];
  submissions: Submission[];
  publishedForms: FormDefinition[];
  submissionRate: number;
}

export function PortalStepPreview({
  stepKey,
  batchName,
  instructorName,
  students,
  publishedAssignments,
  submissions,
  publishedForms,
  submissionRate,
}: PortalStepPreviewProps) {
  const sampleStudent = students[0];
  const sampleGraded = submissions.find((s) => typeof s.marks === 'number') || submissions[0];
  const sampleForm = publishedForms[0];

  const windowTitle =
    {
      dashboard: 'smit-edu.portal / student / dashboard',
      assignments: 'smit-edu.portal / student / assignments',
      forms: 'smit-edu.portal / student / forms',
      results: 'smit-edu.portal / student / results',
      profile: 'smit-edu.portal / student / profile',
    }[stepKey] || 'smit-edu.portal / student';

  return (
    <div className="bg-[#EFF6FF] border-b border-[#DCE7F7]">
      {/* Crisp Sapphire Browser Chrome */}
      <div className="h-9 px-4 bg-[#0F274A] text-white/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#60A5FA]" />
        </div>
        <span className="font-mono text-[10.5px] tracking-wide truncate">{windowTitle}</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#93C5FD] shrink-0">
          {batchName}
        </span>
      </div>

      {/* Screen Content by Step */}
      <div className="p-4 sm:p-5 min-h-[290px] flex flex-col justify-center">
        {stepKey === 'dashboard' && (
          <div className="rounded-xl bg-white border border-[#DCE7F7] overflow-hidden shadow-xs">
            <div className="grid grid-cols-12">
              <div className="hidden sm:flex col-span-4 flex-col gap-1 p-3 bg-[#0F274A] text-white/75 text-[10.5px]">
                <div className="font-display font-bold text-white text-[11px] mb-2">SMIT Edu</div>
                <div className="px-2 py-1.5 rounded-md bg-[#1D4ED8] text-white font-semibold flex items-center gap-1.5">
                  <LayoutDashboard className="w-3 h-3" /> Dashboard
                </div>
                <div className="px-2 py-1.5 flex items-center gap-1.5">
                  <ClipboardList className="w-3 h-3" /> Assignments
                </div>
                <div className="px-2 py-1.5 flex items-center gap-1.5">
                  <FileText className="w-3 h-3" /> Forms
                </div>
                <div className="px-2 py-1.5 flex items-center gap-1.5">
                  <Award className="w-3 h-3" /> Results
                </div>
                <div className="px-2 py-1.5 flex items-center gap-1.5">
                  <UserCircle2 className="w-3 h-3" /> Profile
                </div>
              </div>
              <div className="col-span-12 sm:col-span-8 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                      Welcome Back · {batchName}
                    </div>
                    <div className="font-display text-[14px] font-bold text-[#0F274A]">
                      {sampleStudent?.fullName || 'Batch 5 Student'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative w-7 h-7 rounded-lg border border-[#DCE7F7] bg-[#F8FBFF] flex items-center justify-center text-[#1D4ED8]">
                      <Bell className="w-3.5 h-3.5" />
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#1D4ED8] text-white text-[9px] font-bold flex items-center justify-center">
                        2
                      </span>
                    </div>
                    <Avatar
                      src={sampleStudent?.avatarUrl || STUDENT_AVATAR_M1}
                      name={sampleStudent?.fullName || 'Student'}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                    <div className="font-mono text-[9.5px] text-[#526F99]">Assigned</div>
                    <div className="font-display text-[16px] font-bold text-[#0F274A] tabular-nums">
                      {publishedAssignments.length}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                    <div className="font-mono text-[9.5px] text-[#526F99]">Class Subs</div>
                    <div className="font-display text-[16px] font-bold text-[#1D4ED8] tabular-nums">
                      {submissions.length}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                    <div className="font-mono text-[9.5px] text-[#526F99]">Class Pace</div>
                    <div className="font-display text-[16px] font-bold text-[#0F274A] tabular-nums">
                      {submissionRate}%
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#1E40AF] truncate">
                    Push Alert: {publishedAssignments[0]?.title || 'Capstone Project'} due soon
                  </span>
                  <span className="font-mono text-[10px] text-[#1D4ED8] shrink-0">
                    Open →
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {stepKey === 'assignments' && (
          <div className="rounded-xl bg-white border border-[#DCE7F7] overflow-hidden shadow-xs">
            <div className="px-4 py-2.5 bg-[#F8FBFF] border-b border-[#E5EEFA] flex items-center justify-between">
              <span className="text-[12px] font-bold text-[#0F274A]">
                My Assignments ({publishedAssignments.length})
              </span>
              <span className="font-mono text-[10px] text-[#1D4ED8]">
                GitHub + Live Website
              </span>
            </div>
            <div className="divide-y divide-[#E5EEFA]">
              {publishedAssignments.slice(0, 3).map((asgn, i) => (
                <div key={asgn.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[#0F274A] truncate">
                      {asgn.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#526F99] flex items-center gap-2">
                      <span>Due {formatShortDate(asgn.deadlineAt)}</span>
                      <span>·</span>
                      <span>{asgn.maxMarks} marks</span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold shrink-0 ${
                      i === 0
                        ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    {i === 0 ? 'Submitted v2' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-4 py-2.5 bg-[#F8FBFF] border-t border-[#E5EEFA] flex items-center justify-between text-[11px] text-[#476285]">
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-[#1D4ED8]" /> Repository link verified
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8]">
                Submit Update <ExternalLink className="w-3 h-3" />
              </span>
            </div>
          </div>
        )}

        {stepKey === 'forms' && (
          <div className="rounded-xl bg-white border border-[#DCE7F7] overflow-hidden shadow-xs">
            <div className="h-2 bg-[#1D4ED8]" />
            <div className="p-4 space-y-3.5">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#1D4ED8]">
                  Active Class Form · {batchName}
                </div>
                <div className="mt-0.5 font-display text-[14px] font-bold text-[#0F274A]">
                  {sampleForm?.title || 'Curriculum & Mentorship Feedback'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                <div className="text-[11.5px] font-semibold text-[#0F274A] mb-2">
                  How clear are the assignment instructions and rubrics?
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className={`h-7 rounded-md flex items-center justify-center font-mono text-[11px] font-semibold border ${
                        n === 5
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'bg-white text-[#476285] border-[#C7D7EE]'
                      }`}
                    >
                      {n}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-[10.5px] text-[#526F99]">
                  Linked to your Student ID
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-[11px] font-semibold">
                  Submit Response
                </span>
              </div>
            </div>
          </div>
        )}

        {stepKey === 'results' && (
          <div className="rounded-xl bg-white border border-[#DCE7F7] p-4 space-y-3.5 shadow-xs">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5EEFA]">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#1D4ED8]">
                  Evaluated by {instructorName}
                </div>
                <div className="mt-0.5 text-[14px] font-bold text-[#0F274A]">
                  {sampleGraded?.projectTitle || 'CampusFlow Portal'}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-[24px] font-bold leading-none text-[#1D4ED8] tabular-nums">
                  {sampleGraded?.marks ?? 94}
                  <span className="text-[12px] text-[#526F99] font-medium"> / 100</span>
                </div>
                <div className="mt-1 text-[10px] font-semibold text-[#1E40AF]">
                  Approved
                </div>
              </div>
            </div>

            <div className="space-y-2 text-[11px]">
              {(() => {
                const total = Math.max(0, Math.min(100, sampleGraded?.marks ?? 94));
                const arch = Math.min(40, Math.round(total * 0.4));
                const ui = Math.min(35, Math.round(total * 0.35));
                const core = Math.max(0, Math.min(25, total - arch - ui));
                return [
                  { label: 'Architecture & Code Quality', score: `${arch} / 40`, pct: `${Math.round((arch / 40) * 100)}%` },
                  { label: 'UI Craft & Accessibility', score: `${ui} / 35`, pct: `${Math.round((ui / 35) * 100)}%` },
                  { label: 'Core Workflows & Validation', score: `${core} / 25`, pct: `${Math.round((core / 25) * 100)}%` },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between font-medium text-[#1E3A6B] mb-1">
                      <span>{row.label}</span>
                      <span className="font-mono tabular-nums">{row.score}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#EFF6FF] overflow-hidden">
                      <div className="h-full bg-[#1D4ED8] rounded-full" style={{ width: row.pct }} />
                    </div>
                  </div>
                ));
              })()}
            </div>

            <div className="p-3 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7] text-[11.5px] leading-relaxed text-[#476285]">
              <span className="font-semibold text-[#0F274A]">{instructorName}:</span>{' '}
              “{sampleGraded?.feedback || 'Exceptional polish and clear architecture. Ready for the final demo.'}”
            </div>
          </div>
        )}

        {stepKey === 'profile' && (
          <div className="rounded-xl bg-white border border-[#DCE7F7] overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-[#0F274A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#93C5FD]" />
                SMIT Edu · Digital Student ID
              </div>
              <span className="font-mono text-[10px] text-[#BFDBFE]">{batchName}</span>
            </div>

            <div className="p-4 flex items-center gap-4">
              <Avatar
                src={sampleStudent?.avatarUrl || STUDENT_AVATAR_M1}
                name={sampleStudent?.fullName || 'Batch 5 Student'}
                size="xl"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="font-display text-[15px] font-bold text-[#0F274A] truncate">
                  {sampleStudent?.fullName || 'Muhammad Bilal Ahmed'}
                </div>
                <div className="font-mono text-[11px] text-[#1D4ED8]">
                  {sampleStudent?.studentId || 'SMIT-B5-001'}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px] text-[#526F99]">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {sampleStudent?.whatsapp || '+92 300 4182290'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {sampleStudent?.city || 'Karachi'}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 bg-[#F8FBFF] border-t border-[#E5EEFA]">
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="font-semibold text-[#0F274A] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8]" /> Profile Completion
                </span>
                <span className="font-mono font-semibold text-[#1D4ED8]">100%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#EFF6FF] overflow-hidden">
                <div className="h-full w-full bg-[#1D4ED8] rounded-full" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
