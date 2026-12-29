import React from 'react';
import { ExternalLink, FileSpreadsheet } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { formatShortDate } from '../../utils/academicLogic';
import { btnEmeraldClass, EmptyState, StatusBadge } from '../ui/Primitives';

export function StudentForms({ onOpenShareForm }: { onOpenShareForm: (formId: string) => void }) {
  const { forms, formResponses, currentStudentProfile, account } = useCampus();
  const availableForms = forms.filter(
    (f) =>
      f.status === 'published' &&
      (f.batchName === 'All Batches' || !currentStudentProfile || f.batchName === currentStudentProfile.batchName)
  );

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCE7F7]">
        <h2 className="font-display text-xl font-bold text-[#0F274A]">Campus Forms</h2>
        <p className="text-xs text-[#526F99] mt-0.5">
          Surveys, project proposal forms, and registration sheets assigned to your batch.
        </p>
      </div>

      {availableForms.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No open forms"
          description="Published feedback forms and registration sheets will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {availableForms.map((f) => {
            const alreadyResponded = formResponses.some(
              (r) =>
                r.formId === f.id &&
                (r.respondentEmail === (currentStudentProfile?.email || account?.email) ||
                  r.respondentUid === account?.uid)
            );
            return (
              <div
                key={f.id}
                className="bg-white border border-[#DCE7F7] rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-[#93C5FD] transition-colors"
              >
                {f.bannerUrl && (
                  <img
                    src={f.bannerUrl}
                    alt={f.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover border-b border-[#E5EEFA]"
                  />
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[#1D4ED8]">{f.batchName}</span>
                      <StatusBadge
                        status={alreadyResponded ? 'submitted' : 'pending'}
                        labelOverride={alreadyResponded ? 'Completed' : 'Open'}
                      />
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-[#0F274A]">{f.title}</h3>
                    <p className="mt-1.5 text-xs text-[#476285] leading-relaxed">{f.description}</p>
                    {f.closesAt && (
                      <p className="mt-2 text-[11px] font-mono text-[#526F99]">Closes {formatShortDate(f.closesAt)}</p>
                    )}
                  </div>
                  <div>
                    <button type="button" onClick={() => onOpenShareForm(f.id)} className={btnEmeraldClass}>
                      {alreadyResponded && !f.allowMultipleResponses ? 'View Form' : 'Open Form'}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
