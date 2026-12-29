import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImagePlus,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { makeId, useCampus } from '../../context/CampusContext';
import { fileToCompressedDataUrl } from '../../utils/imageUpload';
import type { Assignment, FormDefinition, FormQuestion, FormQuestionType } from '../../types/academic';
import {
  btnEmeraldClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from '../ui/Primitives';

const FIELD_TYPES: Array<{ value: FormQuestionType; label: string }> = [
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'long_answer', label: 'Long Answer' },
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'checkboxes', label: 'Checkboxes' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'file_upload', label: 'Website / GitHub Link' },
  { value: 'date', label: 'Date' },
  { value: 'section', label: 'Section Heading' },
];

export function FormAssignmentBuilder({
  onCancel,
  onPublished,
  onOpenShareForm,
}: {
  onCancel: () => void;
  onPublished: (assignment: Assignment) => void;
  onOpenShareForm: (formId: string) => void;
}) {
  const { batches, settings, account, saveForm, saveAssignment, pushToast } = useCampus();

  const defaultStart = () => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const defaultLast = () => {
    const d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    d.setHours(23, 59, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const [assignmentName, setAssignmentName] = useState('Week 6 Student Choice Web Application');
  const [startDateTime, setStartDateTime] = useState(defaultStart);
  const [lastDateTime, setLastDateTime] = useState(defaultLast);
  const [presentationDate, setPresentationDate] = useState('');
  const [batchId, setBatchId] = useState(batches[0]?.id || 'batch_wma_12');
  const [formDescription, setFormDescription] = useState(
    'Submit the project idea you want to build for this week. Once submitted, complete and submit your GitHub & live links on this assignment before the deadline.'
  );
  const [bannerUrl, setBannerUrl] = useState<string>('');
  const [questions, setQuestions] = useState<FormQuestion[]>([
    { id: makeId('q'), type: 'short_answer', label: 'SMIT Roll Number', required: true },
    { id: makeId('q'), type: 'short_answer', label: 'Selected Project Name', required: true },
    { id: makeId('q'), type: 'long_answer', label: 'Project Features & Idea Description', required: true },
    { id: makeId('q'), type: 'file_upload', label: 'Reference / Wireframe Link (Optional)', required: false },
  ]);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{
    form: FormDefinition;
    assignment: Assignment;
    url: string;
  } | null>(null);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 900, 0.78);
      setBannerUrl(dataUrl);
    } catch {
      pushToast('Could not read that image. Please choose a valid JPG or PNG.', 'error');
    }
    e.target.value = '';
  };

  const handleQuestionImageUpload = async (qId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 720, 0.75);
      updateQuestion(qId, { imageUrl: dataUrl });
    } catch {
      pushToast('Could not attach question image.', 'error');
    }
    e.target.value = '';
  };

  const addQuestion = (type: FormQuestionType = 'short_answer') => {
    setQuestions((prev) => [
      ...prev,
      {
        id: makeId('q'),
        type,
        label: type === 'section' ? 'Section Details' : '',
        required: type !== 'section',
        options:
          type === 'multiple_choice' || type === 'checkboxes' || type === 'dropdown'
            ? ['Option 1', 'Option 2']
            : undefined,
      },
    ]);
  };

  const updateQuestion = (id: string, patch: Partial<FormQuestion>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleGenerateAndPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentName.trim() || assignmentName.trim().length < 2) {
      const msg = 'Assignment Name is required before creating the form.';
      setError(msg);
      pushToast(msg, 'error');
      return;
    }
    if (!startDateTime || !lastDateTime) {
      const msg = 'Both Start Date & Time and Last Date & Time are required.';
      setError(msg);
      pushToast(msg, 'error');
      return;
    }
    const startMs = new Date(startDateTime).getTime();
    const lastMs = new Date(lastDateTime).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(lastMs) || lastMs <= startMs) {
      const msg = 'Last Date & Time must be after Start Date & Time.';
      setError(msg);
      pushToast(msg, 'error');
      return;
    }
    const cleanQuestions = questions.filter((q) => q.label.trim().length > 0);
    if (cleanQuestions.length === 0) {
      const msg = 'Please include at least one form input field with a label.';
      setError(msg);
      pushToast(msg, 'error');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const batch = batches.find((b) => b.id === batchId) || batches[0];
      const formId = makeId('form');
      const assignmentId = makeId('asgn');
      const startIso = new Date(startDateTime).toISOString();
      const deadlineIso = new Date(lastDateTime).toISOString();
      const presentationIso = presentationDate
        ? new Date(`${presentationDate}T14:00:00.000Z`).toISOString()
        : undefined;

      const cleanName = assignmentName.trim().slice(0, 155);
      const cleanDesc = formDescription.trim().slice(0, 1450);

      const formObj: FormDefinition = {
        id: formId,
        title: `${cleanName} — Form`.slice(0, 175),
        description: cleanDesc,
        ...(bannerUrl ? { bannerUrl } : {}),
        status: 'published',
        batchName: batch?.name || 'Batch 5',
        allowMultipleResponses: true,
        restrictToAssigned: false,
        isProjectProposalForm: true,
        linkedAssignmentId: assignmentId,
        opensAt: startIso,
        closesAt: deadlineIso,
        questions: cleanQuestions,
        createdAt: new Date().toISOString(),
        createdBy: account?.uid || 'teacher_root',
      };

      const assignmentObj: Assignment = {
        id: assignmentId,
        title: cleanName,
        summary: cleanDesc.slice(0, 290),
        instructions: cleanDesc,
        requirements: [],
        course: batch?.course || 'Web & Mobile App Development',
        batchId: batch?.id || 'batch_wma_12',
        batchName: batch?.name || 'Batch 5',
        targetStudentIds: [],
        projectType: 'Form Assignment',
        startAt: startIso,
        deadlineAt: deadlineIso,
        ...(presentationIso ? { presentationAt: presentationIso } : {}),
        timezone: settings.timezone,
        maxMarks: 100,
        rubric: [],
        allowedFileTypes: [],
        maxFileSizeMb: settings.defaultMaxFileMb,
        requireGithub: false,
        requireLiveUrl: false,
        attachments: [],
        latePolicy: settings.defaultLatePolicy,
        allowResubmission: true,
        status: 'published',
        assignmentMode: 'form_proposal',
        sourceFormId: formId,
        createdBy: account?.uid || 'teacher_root',
        createdAt: new Date().toISOString(),
      };

      await saveForm(formObj);
      await saveAssignment(assignmentObj, true);

      const url = `${window.location.origin}/?form=${encodeURIComponent(formId)}`;
      setGeneratedResult({ form: formObj, assignment: assignmentObj, url });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not publish form assignment. Please verify your connection and permissions.';
      setError(msg);
      pushToast('Failed to publish form assignment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const copyGeneratedUrl = async () => {
    if (!generatedResult) return;
    try {
      await navigator.clipboard.writeText(generatedResult.url);
      pushToast('Public Form URL copied to clipboard.');
    } catch {
      pushToast(generatedResult.url, 'info');
    }
  };

  if (generatedResult) {
    return (
      <div className="max-w-2xl mx-auto py-6">
        <div className="bg-white border border-[#DCE7F7] rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#DBEAFE] text-[#1D4ED8] mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8]">
              Public Form URL Ready
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#0F274A]">
              {generatedResult.assignment.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#476285]">
              Share this public form URL with Batch 5 students. Students pick their own project in the form and submit the finished project under this assignment.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F7FC] border border-[#C7D7EE] flex flex-col sm:flex-row items-center gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1 w-full text-left">
              <Link2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <input
                type="text"
                readOnly
                value={generatedResult.url}
                aria-label="Generated public form URL"
                className="w-full bg-transparent font-mono text-xs text-[#0F274A] focus:outline-none truncate"
              />
            </div>
            <button type="button" onClick={() => void copyGeneratedUrl()} className={btnEmeraldClass}>
              <Copy className="w-3.5 h-3.5" />
              Copy URL
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenShareForm(generatedResult.form.id)}
              className={btnSecondaryClass}
            >
              <ExternalLink className="w-4 h-4" />
              Open Public Form
            </button>
            <button
              type="button"
              onClick={() => onPublished(generatedResult.assignment)}
              className={btnEmeraldClass}
            >
              Open Assignment Detail
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleGenerateAndPublish} className="space-y-5 max-w-5xl">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onCancel} className={`${btnSecondaryClass} shrink-0`}>
            <ArrowLeft className="w-4 h-4" />
            Assignments
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#0F274A] truncate">
              Assignment by Form — Template Editor
            </h2>
            <p className="text-xs text-[#526F99]">
              Set required assignment dates, design form fields &amp; pictures, and generate a shareable public URL.
            </p>
          </div>
        </div>

        <button type="submit" disabled={saving} className={`${btnEmeraldClass} shrink-0 self-start sm:self-auto`}>
          <Sparkles className="w-4 h-4" />
          {saving ? 'Generating…' : 'Generate & Publish Form URL'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Required Assignment Configuration Card */}
      <div className="bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
        <div className="h-2 bg-[#1D4ED8]" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="fab-name" className={labelClass}>
                Assignment Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="fab-name"
                value={assignmentName}
                onChange={(e) => setAssignmentName(e.target.value)}
                placeholder="e.g., Week 6 Student Choice Web Application"
                className={`${inputClass} text-base font-semibold`}
              />
            </div>

            <div>
              <label htmlFor="fab-start" className={labelClass}>
                Start Date &amp; Time <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="fab-start"
                type="datetime-local"
                value={startDateTime}
                onChange={(e) => setStartDateTime(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="fab-last" className={labelClass}>
                Last Date &amp; Time (Deadline) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="fab-last"
                type="datetime-local"
                value={lastDateTime}
                onChange={(e) => setLastDateTime(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="fab-pres" className={labelClass}>
                Presentation Date (Optional)
              </label>
              <input
                id="fab-pres"
                type="date"
                value={presentationDate}
                onChange={(e) => setPresentationDate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="fab-batch" className={labelClass}>
                Target Batch
              </label>
              <select
                id="fab-batch"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className={inputClass}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="fab-desc" className={labelClass}>
                Form Instructions for Students
              </label>
              <textarea
                id="fab-desc"
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Banner Image Upload */}
          <div className="pt-3 border-t border-[#E5EEFA] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className={`${btnSecondaryClass} cursor-pointer`}>
                <ImagePlus className="w-4 h-4 text-[#1D4ED8]" />
                <span>{bannerUrl ? 'Change Form Picture' : 'Add Form Picture / Banner'}</span>
                <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
              </label>
              {bannerUrl && (
                <button
                  type="button"
                  onClick={() => setBannerUrl('')}
                  className="text-xs font-semibold text-[#DC2626] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Remove picture
                </button>
              )}
            </div>
            <span className="text-[11px] text-[#526F99]">Optional header image shown on the public form</span>
          </div>

          {bannerUrl && (
            <div className="rounded-xl overflow-hidden border border-[#DCE7F7] bg-[#F8FBFF]">
              <img src={bannerUrl} alt="Form banner preview" className="w-full max-h-52 object-cover" />
            </div>
          )}
        </div>
      </div>

      {/* Form Input Fields Builder */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0F274A]">
            Form Input Fields ({questions.length})
          </h3>
          <span className="text-xs text-[#526F99]">Customize questions or attach reference pictures</span>
        </div>

        {questions.map((q, idx) => {
          const needsOptions =
            q.type === 'multiple_choice' || q.type === 'checkboxes' || q.type === 'dropdown';
          return (
            <div
              key={q.id}
              className="bg-white border border-[#DCE7F7] rounded-xl p-4 sm:p-5 space-y-3 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={q.label}
                  onChange={(e) => updateQuestion(q.id, { label: e.target.value })}
                  placeholder={q.type === 'section' ? 'Section heading' : 'Input field label'}
                  className={`${inputClass} flex-1 font-medium`}
                />
                <select
                  aria-label="Field type"
                  value={q.type}
                  onChange={(e) => {
                    const nextType = e.target.value as FormQuestionType;
                    updateQuestion(q.id, {
                      type: nextType,
                      options:
                        nextType === 'multiple_choice' || nextType === 'checkboxes' || nextType === 'dropdown'
                          ? q.options || ['Option 1', 'Option 2']
                          : undefined,
                    });
                  }}
                  className={`${inputClass} sm:w-48`}
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              {q.imageUrl && (
                <div className="relative rounded-lg overflow-hidden border border-[#DCE7F7] bg-[#F8FBFF] p-2">
                  <img src={q.imageUrl} alt={q.label || 'Question visual'} className="max-h-44 rounded object-contain mx-auto" />
                  <button
                    type="button"
                    onClick={() => updateQuestion(q.id, { imageUrl: undefined })}
                    aria-label="Remove question image"
                    className="absolute top-2 right-2 p-1 rounded-full bg-white/90 text-[#DC2626] shadow cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {needsOptions && (
                <div className="space-y-2 pl-2">
                  {(q.options || []).map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        value={opt}
                        onChange={(e) => {
                          const nextOpts = [...(q.options || [])];
                          nextOpts[oi] = e.target.value;
                          updateQuestion(q.id, { options: nextOpts });
                        }}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestion(q.id, { options: (q.options || []).filter((_, i) => i !== oi) })
                        }
                        aria-label="Remove option"
                        className="p-2 text-[#526F99] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateQuestion(q.id, { options: [...(q.options || []), `Option ${(q.options?.length || 0) + 1}`] })
                    }
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    + Add option
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5EEFA]">
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => moveQuestion(idx, -1)} aria-label="Move up" className="p-1.5 text-[#526F99] hover:text-[#0F274A] cursor-pointer">
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => moveQuestion(idx, 1)} aria-label="Move down" className="p-1.5 text-[#526F99] hover:text-[#0F274A] cursor-pointer">
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{q.imageUrl ? 'Replace Pic' : 'Add Pic'}</span>
                    <input type="file" accept="image/*" onChange={(e) => void handleQuestionImageUpload(q.id, e)} className="hidden" />
                  </label>
                </div>

                <div className="flex items-center gap-4">
                  {q.type !== 'section' && (
                    <label className="flex items-center gap-1.5 text-xs text-[#1E3A6B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) => updateQuestion(q.id, { required: e.target.checked })}
                        className="accent-[#1D4ED8]"
                      />
                      Required
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => setQuestions((prev) => prev.filter((item) => item.id !== q.id))}
                    aria-label="Delete field"
                    className="p-1.5 text-[#526F99] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" onClick={() => addQuestion('short_answer')} className={btnSecondaryClass}>
            <Plus className="w-4 h-4" /> Short Input
          </button>
          <button type="button" onClick={() => addQuestion('long_answer')} className={btnSecondaryClass}>
            + Long Description
          </button>
          <button type="button" onClick={() => addQuestion('multiple_choice')} className={btnSecondaryClass}>
            + Multiple Choice
          </button>
          <button type="button" onClick={() => addQuestion('file_upload')} className={btnSecondaryClass}>
            + URL Link Field
          </button>
        </div>
      </div>
    </form>
  );
}
