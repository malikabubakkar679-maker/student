import React, { useState } from 'react';
import { Database, Plus, RotateCcw } from 'lucide-react';
import { makeId, useCampus } from '../../context/CampusContext';
import type { LatePolicy } from '../../types/academic';
import { btnEmeraldClass, btnSecondaryClass, inputClass, labelClass } from '../ui/Primitives';

export function TeacherSettings() {
  const { settings, saveSettings, batches, saveBatch, mode, seedSampleData, resetPreviewData, account } = useCampus();
  const [campusName, setCampusName] = useState(settings.campusName);
  const [academicTerm, setAcademicTerm] = useState(settings.academicTerm);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [defaultLatePolicy, setDefaultLatePolicy] = useState<LatePolicy>(settings.defaultLatePolicy);
  const [defaultMaxFileMb, setDefaultMaxFileMb] = useState(settings.defaultMaxFileMb);
  const [autoNotifyStudents, setAutoNotifyStudents] = useState(settings.autoNotifyStudents ?? true);
  const [defaultAllowResubmission, setDefaultAllowResubmission] = useState(
    settings.defaultAllowResubmission ?? true
  );
  const [portalNotice, setPortalNotice] = useState(settings.portalNotice || '');
  const [saving, setSaving] = useState(false);

  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchCode, setNewBatchCode] = useState('');
  const [newBatchCourse, setNewBatchCourse] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings({
        campusName: campusName.trim() || settings.campusName,
        academicTerm: academicTerm.trim() || settings.academicTerm,
        timezone,
        defaultLatePolicy,
        defaultMaxFileMb: Number(defaultMaxFileMb) || 25,
        autoNotifyStudents,
        defaultAllowResubmission,
        portalNotice: portalNotice.trim().slice(0, 450),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchName.trim() || !newBatchCode.trim()) return;
    await saveBatch({
      id: makeId('batch'),
      name: newBatchName.trim(),
      code: newBatchCode.trim().toUpperCase(),
      course: newBatchCourse.trim() || 'Web & Mobile App Development',
      instructorName: account?.displayName || 'Sir Tatheer',
      term: academicTerm,
      status: 'active',
    });
    setNewBatchName('');
    setNewBatchCode('');
    setNewBatchCourse('');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-4 border-b border-[#DCE7F7]">
        <h2 className="font-display text-xl font-bold text-[#0F274A]">Portal Settings</h2>
        <p className="text-xs text-[#526F99] mt-0.5">
          Configure institute details, timezone, assignment defaults, cohorts, and workspace controls.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#DCE7F7] rounded-xl p-6 space-y-5 shadow-xs">
        <h3 className="font-display text-base font-bold text-[#0F274A]">Academic &amp; Submission Policies</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cfg-name" className={labelClass}>Campus / Institute Name</label>
            <input id="cfg-name" value={campusName} onChange={(e) => setCampusName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="cfg-term" className={labelClass}>Active Academic Term</label>
            <input id="cfg-term" value={academicTerm} onChange={(e) => setAcademicTerm(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="cfg-tz" className={labelClass}>Configured Timezone</label>
            <select id="cfg-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClass}>
              <option value="Asia/Karachi">Asia/Karachi (PKT, UTC+5)</option>
              <option value="UTC">UTC</option>
              <option value="Asia/Dubai">Asia/Dubai (UTC+4)</option>
              <option value="Europe/London">Europe/London</option>
              <option value="America/New_York">America/New_York</option>
            </select>
          </div>
          <div>
            <label htmlFor="cfg-late" className={labelClass}>Default Late Submission Policy</label>
            <select id="cfg-late" value={defaultLatePolicy} onChange={(e) => setDefaultLatePolicy(e.target.value as LatePolicy)} className={inputClass}>
              <option value="allow_late">Accept &amp; mark Late</option>
              <option value="reject_late">Reject past deadline</option>
            </select>
          </div>
          <div>
            <label htmlFor="cfg-mb" className={labelClass}>Default Max Attachment Size (MB)</label>
            <input id="cfg-mb" type="number" min={1} max={250} value={defaultMaxFileMb} onChange={(e) => setDefaultMaxFileMb(Number(e.target.value))} className={`${inputClass} tabular-nums`} />
          </div>
          <div>
            <label htmlFor="cfg-notice" className={labelClass}>Portal Banner Note (Optional)</label>
            <input
              id="cfg-notice"
              value={portalNotice}
              onChange={(e) => setPortalNotice(e.target.value)}
              placeholder="e.g., Batch 5 Demo Week begins Monday"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#E5EEFA] text-sm text-[#0F274A]">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoNotifyStudents}
              onChange={(e) => setAutoNotifyStudents(e.target.checked)}
              className="accent-[#1D4ED8] w-4 h-4"
            />
            <span>Automatically notify students when new assignments or announcements publish</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={defaultAllowResubmission}
              onChange={(e) => setDefaultAllowResubmission(e.target.checked)}
              className="accent-[#1D4ED8] w-4 h-4"
            />
            <span>Allow students to update project submissions before deadline closes</span>
          </label>
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" disabled={saving} className={btnEmeraldClass}>
            {saving ? 'Saving…' : 'Save Portal Settings'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#DCE7F7] rounded-xl p-6 space-y-4 shadow-xs">
        <h3 className="font-display text-base font-bold text-[#0F274A]">Manage Batches &amp; Cohorts</h3>
        <div className="divide-y divide-[#E5EEFA]">
          {batches.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-medium text-[#0F274A]">{b.name}</span>
                <span className="ml-2 text-xs text-[#526F99]">· {b.course}</span>
              </div>
              <span className="font-mono text-xs text-[#1D4ED8]">{b.code}</span>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddBatch} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2">
          <input value={newBatchName} onChange={(e) => setNewBatchName(e.target.value)} placeholder="Batch Name" className={inputClass} />
          <input value={newBatchCode} onChange={(e) => setNewBatchCode(e.target.value)} placeholder="Code (WMA-13)" className={inputClass} />
          <input value={newBatchCourse} onChange={(e) => setNewBatchCourse(e.target.value)} placeholder="Course" className={inputClass} />
          <button type="submit" className={btnSecondaryClass}>
            <Plus className="w-4 h-4" /> Add Batch
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#DCE7F7] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h3 className="font-display text-base font-bold text-[#0F274A]">Sample Campus Data</h3>
          <p className="text-xs text-[#526F99] mt-0.5">
            {mode === 'firebase'
              ? 'Populate your Firestore database with sample SMIT batches, students, assignments, and forms.'
              : 'Reset the local preview workspace back to the initial demonstration cohort.'}
          </p>
        </div>
        {mode === 'firebase' ? (
          <button type="button" onClick={() => void seedSampleData()} className={btnSecondaryClass}>
            <Database className="w-4 h-4" />
            Seed Sample Data
          </button>
        ) : (
          <button type="button" onClick={resetPreviewData} className={btnSecondaryClass}>
            <RotateCcw className="w-4 h-4" />
            Reset Preview Data
          </button>
        )}
      </div>
    </div>
  );
}
