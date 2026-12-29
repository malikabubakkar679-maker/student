import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, CheckCircle2, FileText } from 'lucide-react';
import { db } from '../../lib/firebase';
import { makeId, useCampus } from '../../context/CampusContext';
import type { FormDefinition } from '../../types/academic';
import { BrandMark, btnEmeraldClass, btnSecondaryClass, inputClass, labelClass } from '../ui/Primitives';
import { formatShortDate, isSafeExternalUrl } from '../../utils/academicLogic';

export function ShareableFormView({ formId, onExit }: { formId: string; onExit: () => void }) {
  const { forms, submitFormResponse, account, currentStudentProfile } = useCampus();
  const [form, setForm] = useState<FormDefinition | null>(() => forms.find((f) => f.id === formId) || null);
  const [loading, setLoading] = useState(!form);
  const [respondentName, setRespondentName] = useState(
    currentStudentProfile?.fullName || account?.displayName || ''
  );
  const [respondentEmail, setRespondentEmail] = useState(
    currentStudentProfile?.email || account?.email || ''
  );
  const [answers, setAnswers] = useState<Record<string, string | string[] | number>>({});
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const local = forms.find((f) => f.id === formId);
    if (local) {
      setForm(local);
      setLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const snap = await getDoc(doc(db, 'forms', formId));
        if (!cancelled && snap.exists()) {
          setForm(snap.data() as FormDefinition);
        }
      } catch {
        // leave null
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [formId, forms]);

  useEffect(() => {
    if (!respondentName && (currentStudentProfile?.fullName || account?.displayName)) {
      setRespondentName(currentStudentProfile?.fullName || account?.displayName || '');
    }
    if (!respondentEmail && (currentStudentProfile?.email || account?.email)) {
      setRespondentEmail(currentStudentProfile?.email || account?.email || '');
    }
  }, [account, currentStudentProfile, respondentEmail, respondentName]);

  const setAnswer = (qId: string, val: string | string[] | number) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const toggleCheckbox = (qId: string, opt: string) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[qId]) ? (prev[qId] as string[]) : [];
      const next = current.includes(opt) ? current.filter((x) => x !== opt) : [...current, opt];
      return { ...prev, [qId]: next };
    });
  };

  const isRenderableImageUrl = (url?: string): boolean => {
    if (!url || !url.trim()) return false;
    return url.trim().startsWith('/') || isSafeExternalUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!respondentName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!respondentEmail.trim() || !respondentEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    for (const q of form.questions) {
      if (q.type === 'section') continue;
      const val = answers[q.id];
      const missing =
        val === undefined ||
        val === '' ||
        (Array.isArray(val) && val.length === 0);
      if (q.required && missing) {
        setError(`Please answer the required question: "${q.label}".`);
        return;
      }
      if (q.type === 'file_upload' && typeof val === 'string' && val.trim() && !isSafeExternalUrl(val)) {
        setError(`Please enter a valid http:// or https:// link for "${q.label}".`);
        return;
      }
    }

    setError('');
    setSubmitting(true);
    try {
      await submitFormResponse({
        id: makeId('resp'),
        formId: form.id,
        ...(account?.uid ? { respondentUid: account.uid } : {}),
        respondentName: respondentName.trim(),
        respondentEmail: respondentEmail.trim(),
        ...(currentStudentProfile?.studentId ? { studentId: currentStudentProfile.studentId } : {}),
        answers,
        submittedAt: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit form response. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <BrandMark />
          <button type="button" onClick={onExit} className={btnSecondaryClass}>
            <ArrowLeft className="w-4 h-4" />
            Back to Portal
          </button>
        </div>

        {loading ? (
          <div className="bg-white border border-[#DCE7F7] rounded-xl p-10 text-center text-sm text-[#526F99]">
            Loading form…
          </div>
        ) : !form || form.status !== 'published' || (form.closesAt && new Date(form.closesAt).getTime() < Date.now()) ? (
          <div className="bg-white border border-[#DCE7F7] rounded-xl p-10 text-center">
            <FileText className="w-9 h-9 text-[#7D95B5] mx-auto mb-3" />
            <h1 className="font-display text-lg font-semibold text-[#0F274A]">
              {!form ? 'Form unavailable' : form.status !== 'published' ? 'Form is not published' : 'Form submissions closed'}
            </h1>
            <p className="mt-1 text-sm text-[#526F99]">
              {!form
                ? 'This form link may be invalid or removed.'
                : form.status !== 'published'
                ? 'The instructor has not published this form for responses yet.'
                : 'The closing deadline for this form has passed.'}
            </p>
          </div>
        ) : submitted ? (
          <div className="bg-white border border-[#DCE7F7] rounded-xl p-10 text-center shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#DBEAFE] text-[#1D4ED8] mx-auto flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0F274A]">Response submitted</h1>
            <p className="mt-2 text-sm text-[#526F99] max-w-md mx-auto">
              Thank you, {respondentName}. Your response to <strong>{form.title}</strong> has been recorded.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              {form.allowMultipleResponses && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setAnswers({});
                  }}
                  className={btnSecondaryClass}
                >
                  Submit another response
                </button>
              )}
              <button type="button" onClick={onExit} className={btnEmeraldClass}>
                Return to SMIT Edu
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
              <div className="h-2 bg-[#1D4ED8]" />
              {isRenderableImageUrl(form.bannerUrl) && (
                <div className="border-b border-[#E5EEFA] bg-[#F8FBFF]">
                  <img
                    src={form.bannerUrl}
                    alt={`${form.title} banner`}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-60 object-cover"
                  />
                </div>
              )}
              <div className="p-6 sm:p-7">
                <div className="text-xs font-mono text-[#1D4ED8] tabular-nums mb-1.5">
                  {form.batchName}
                  {form.closesAt ? ` · Last Date ${formatShortDate(form.closesAt)}` : ''}
                </div>
                <h1 className="font-display text-2xl font-bold text-[#0F274A]">
                  {form.title}
                </h1>
                {form.description && (
                  <p className="mt-2 text-sm text-[#476285] leading-relaxed">
                    {form.description}
                  </p>
                )}
              </div>
            </div>

            {error && (
              <div className="px-4 py-3 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-sm text-[#991B1B]">
                {error}
              </div>
            )}

            <div className="bg-white border border-[#DCE7F7] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 shadow-xs">
              <div>
                <label htmlFor="rf-name" className={labelClass}>Your Full Name *</label>
                <input id="rf-name" value={respondentName} onChange={(e) => setRespondentName(e.target.value)} className={inputClass} placeholder="Full name" />
              </div>
              <div>
                <label htmlFor="rf-email" className={labelClass}>Email Address *</label>
                <input id="rf-email" type="email" value={respondentEmail} onChange={(e) => setRespondentEmail(e.target.value)} className={inputClass} placeholder="you@students.smit.edu" />
              </div>
            </div>

            {form.questions.map((q) => {
              if (q.type === 'section') {
                return (
                  <div key={q.id} className="pt-3 pb-1 px-1">
                    <h2 className="font-display text-base font-semibold text-[#0F274A]">{q.label}</h2>
                    {q.description && <p className="text-xs text-[#526F99] mt-0.5">{q.description}</p>}
                  </div>
                );
              }

              return (
                <div key={q.id} className="bg-white border border-[#DCE7F7] rounded-xl p-6 shadow-xs">
                  <label className="block text-sm font-semibold text-[#0F274A]">
                    {q.label}
                    {q.required && <span className="text-[#DC2626] ml-1">*</span>}
                  </label>
                  {q.description && <p className="mt-1 text-xs text-[#526F99]">{q.description}</p>}
                  {isRenderableImageUrl(q.imageUrl) && (
                    <div className="mt-3 rounded-lg overflow-hidden border border-[#DCE7F7] bg-[#F8FBFF]">
                      <img src={q.imageUrl} alt={q.label} referrerPolicy="no-referrer" className="w-full max-h-64 object-contain" />
                    </div>
                  )}

                  <div className="mt-3">
                    {(q.type === 'short_answer' || q.type === 'email' || q.type === 'phone' || q.type === 'date') && (
                      <input
                        type={q.type === 'email' ? 'email' : q.type === 'phone' ? 'tel' : q.type === 'date' ? 'date' : 'text'}
                        value={String(answers[q.id] ?? '')}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                        className={inputClass}
                        placeholder="Your answer"
                      />
                    )}
                    {q.type === 'long_answer' && (
                      <textarea
                        rows={4}
                        value={String(answers[q.id] ?? '')}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                        className={inputClass}
                        placeholder="Write your detailed response…"
                      />
                    )}
                    {q.type === 'file_upload' && (
                      <input
                        type="url"
                        value={String(answers[q.id] ?? '')}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                        className={inputClass}
                        placeholder="Paste shareable Drive / file URL (https://...)"
                      />
                    )}
                    {q.type === 'dropdown' && (
                      <select
                        value={String(answers[q.id] ?? '')}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Choose an option</option>
                        {(q.options || []).map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    )}
                    {q.type === 'multiple_choice' && (
                      <div className="space-y-2">
                        {(q.options || []).map((opt) => (
                          <label key={opt} className="flex items-center gap-2.5 text-sm text-[#1E3A6B] cursor-pointer">
                            <input
                              type="radio"
                              name={q.id}
                              checked={answers[q.id] === opt}
                              onChange={() => setAnswer(q.id, opt)}
                              className="accent-[#1D4ED8] w-4 h-4"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                    {q.type === 'checkboxes' && (
                      <div className="space-y-2">
                        {(q.options || []).map((opt) => {
                          const list = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
                          return (
                            <label key={opt} className="flex items-center gap-2.5 text-sm text-[#1E3A6B] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={list.includes(opt)}
                                onChange={() => toggleCheckbox(q.id, opt)}
                                className="accent-[#1D4ED8] w-4 h-4 rounded"
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                    {q.type === 'linear_rating' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {Array.from({ length: q.scaleMax || 5 }, (_, idx) => idx + 1).map((val) => {
                          const active = answers[q.id] === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setAnswer(q.id, val)}
                              className={`w-10 h-10 rounded-lg text-sm font-semibold tabular-nums border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                  : 'bg-white text-[#0F274A] border-[#C7D7EE] hover:border-[#2563EB]'
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#526F99]">SMIT Edu Forms</span>
              <button type="submit" disabled={submitting} className={btnEmeraldClass}>
                {submitting ? 'Submitting…' : 'Submit Response'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
