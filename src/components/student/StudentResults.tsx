import React, { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { formatShortDate } from '../../utils/academicLogic';
import type { NotificationItem } from '../../types/academic';
import { EmptyState, StatusBadge } from '../ui/Primitives';

interface FocusedTarget {
  type: NotificationItem['type'];
  targetId?: string;
  nonce: number;
}

export function StudentResults({ focusTarget }: { focusTarget?: FocusedTarget | null }) {
  const { currentStudentProfile, account, submissions, assignments } = useCampus();
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const mine = submissions.filter(
    (s) => s.studentId === currentStudentProfile?.id || s.studentUid === account?.uid
  );

  const graded = mine.filter((s) => typeof s.marks === 'number');
  const avgPct =
    graded.length > 0
      ? Math.round(
          graded.reduce((acc, s) => {
            const max = assignments.find((a) => a.id === s.assignmentId)?.maxMarks || 100;
            return acc + ((s.marks ?? 0) / max) * 100;
          }, 0) / graded.length
        )
      : 0;

  useEffect(() => {
    if (!focusTarget?.targetId || focusTarget.type !== 'grade') return;
    setHighlightedId(focusTarget.targetId);
    const timer = window.setTimeout(() => setHighlightedId(null), 5000);
    return () => window.clearTimeout(timer);
  }, [focusTarget]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DCE7F7]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">My Results</h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            Track grades, instructor evaluations, and revision feedback across your submitted projects.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-[#DCE7F7] text-right shadow-xs">
            <div className="text-[11px] text-[#526F99]">Submitted</div>
            <div className="font-display text-lg font-bold text-[#0F274A] tabular-nums">{mine.length}</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white border border-[#DCE7F7] text-right shadow-xs">
            <div className="text-[11px] text-[#526F99]">Graded</div>
            <div className="font-display text-lg font-bold text-[#1D4ED8] tabular-nums">{graded.length}</div>
          </div>
          {graded.length > 0 && (
            <div className="px-4 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-right shadow-xs">
              <div className="text-[11px] text-[#1D4ED8]">Average Score</div>
              <div className="font-display text-lg font-bold text-[#1D4ED8] tabular-nums">{avgPct}%</div>
            </div>
          )}
        </div>
      </div>

      {mine.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No graded projects yet"
          description="Submit an assignment to see your evaluation status, marks, and teacher feedback here."
        />
      ) : (
        <>
          <div className="hidden md:block bg-white border border-[#DCE7F7] rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[11px] font-semibold text-[#526F99]">
                  <th className="py-3 px-5">Assignment</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5">Teacher Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEFA]">
                {mine.map((sub) => {
                  const asgn = assignments.find((a) => a.id === sub.assignmentId);
                  const isHighlighted =
                    highlightedId === sub.assignmentId || highlightedId === sub.id;
                  return (
                    <tr
                      key={sub.id}
                      className={isHighlighted ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#2563EB]/40' : 'hover:bg-[#F8FBFF]'}
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#0F274A]">{asgn?.title || 'Assignment'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#1E3A6B]">{sub.projectTitle}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#526F99] whitespace-nowrap">{formatShortDate(sub.submittedAt)}</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-[#0F274A] whitespace-nowrap">
                        {typeof sub.marks === 'number' ? `${sub.marks} / ${asgn?.maxMarks || 100}` : '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={sub.evaluationStatus} />
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#476285] max-w-xs">
                        {sub.feedback || 'Awaiting instructor comments.'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {mine.map((sub) => {
              const asgn = assignments.find((a) => a.id === sub.assignmentId);
              const isHighlighted =
                highlightedId === sub.assignmentId || highlightedId === sub.id;
              return (
                <div
                  key={sub.id}
                  className={`bg-white border rounded-2xl p-4 space-y-2.5 shadow-xs ${
                    isHighlighted ? 'border-[#1D4ED8] ring-2 ring-[#2563EB]/25' : 'border-[#DCE7F7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#0F274A] truncate">{asgn?.title || 'Assignment'}</div>
                      <div className="text-xs text-[#526F99] truncate">{sub.projectTitle}</div>
                    </div>
                    <StatusBadge status={sub.evaluationStatus} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#526F99]">
                    <span>Submitted {formatShortDate(sub.submittedAt)}</span>
                    <strong className="text-[#0F274A]">
                      {typeof sub.marks === 'number' ? `${sub.marks}/${asgn?.maxMarks || 100}` : 'Pending'}
                    </strong>
                  </div>
                  <div className="text-xs text-[#476285] pt-2 border-t border-[#E5EEFA]">
                    {sub.feedback || 'Awaiting instructor comments.'}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
