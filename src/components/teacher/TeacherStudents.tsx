import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  Eye,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { makeId, useCampus } from '../../context/CampusContext';
import { downloadCsv, formatShortDate, parseCsvStudents } from '../../utils/academicLogic';
import { fileToCompressedDataUrl } from '../../utils/imageUpload';
import type { StudentProfile } from '../../types/academic';
import {
  Avatar,
  btnEmeraldClass,
  btnSecondaryClass,
  EmptyState,
  ImageLightbox,
  inputClass,
  labelClass,
  Modal,
  SlideDrawer,
  StatusBadge,
} from '../ui/Primitives';

const PAGE_SIZE = 10;

export function TeacherStudents({
  globalSearch,
  openAddStudent,
  onOpenAddStudent,
  onCloseAddStudent,
}: {
  globalSearch: string;
  openAddStudent: boolean;
  onOpenAddStudent: () => void;
  onCloseAddStudent: () => void;
}) {
  const {
    students,
    batches,
    assignments,
    submissions,
    formResponses,
    saveStudent,
    bulkUpdateStudents,
    bulkDeleteStudents,
    importStudentsBatch,
    deleteStudent,
    pushToast,
  } = useCampus();

  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBatchId, setBulkBatchId] = useState(batches[0]?.id || 'batch_wma_12');
  const [bulkStatus, setBulkStatus] = useState<StudentProfile['status']>('active');

  const [editing, setEditing] = useState<StudentProfile | null>(null);
  const [viewing, setViewing] = useState<StudentProfile | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{
    src?: string;
    name: string;
    subtitle?: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Add/Edit Student Form state
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [batchId, setBatchId] = useState(batches[0]?.id || 'batch_wma_12');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [status, setStatus] = useState<StudentProfile['status']>('active');
  const [error, setError] = useState('');

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(
    () =>
      students.filter((s) => {
        if (batchFilter !== 'all' && s.batchId !== batchFilter && s.batchName !== batchFilter) return false;
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        if (effectiveSearch) {
          const hay = `${s.fullName} ${s.fatherName || ''} ${s.email} ${s.studentId} ${s.batchName} ${s.whatsapp}`.toLowerCase();
          if (!hay.includes(effectiveSearch)) return false;
        }
        return true;
      }),
    [students, batchFilter, statusFilter, effectiveSearch]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allOnPageSelected = paged.length > 0 && paged.every((s) => selectedSet.has(s.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectPage = () => {
    if (allOnPageSelected) {
      const pageIds = new Set(paged.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      for (const s of paged) next.add(s.id);
      setSelectedIds(Array.from(next));
    }
  };

  const openModalFor = (stu?: StudentProfile) => {
    setEditing(stu || null);
    setFullName(stu?.fullName || '');
    setFatherName(stu?.fatherName || '');
    setEmail(stu?.email || '');
    setStudentId(stu?.studentId || `SMIT-${Math.floor(1000 + Math.random() * 8999)}`);
    setWhatsapp(stu?.whatsapp || '+92 300 ');
    setBatchId(stu?.batchId || batches[0]?.id || 'batch_wma_12');
    setCity(stu?.city || '');
    setAddress(stu?.address || '');
    setAvatarUrl(stu?.avatarUrl || '');
    setStatus(stu?.status || 'active');
    setError('');
    onOpenAddStudent();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 480, 0.8);
      setAvatarUrl(dataUrl);
    } catch {
      pushToast('Could not read that image.', 'error');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !email.includes('@')) {
      setError('Valid full name and email address are required.');
      return;
    }
    const batch = batches.find((b) => b.id === batchId);
    const next: StudentProfile = {
      id: editing?.id || makeId('stu'),
      uid: editing?.uid,
      studentId: studentId.trim().toUpperCase(),
      fullName: fullName.trim(),
      fatherName: fatherName.trim() || undefined,
      email: email.trim().toLowerCase(),
      whatsapp: whatsapp.trim(),
      course: batch?.course || editing?.course || 'Web & Mobile App Development',
      batchId,
      batchName: batch?.name || 'Batch 5',
      batchNumber: batch?.code.match(/\d+/)?.[0] || '5',
      city: city.trim(),
      address: address.trim(),
      gender: editing?.gender,
      bio: editing?.bio,
      avatarUrl: avatarUrl.trim() || editing?.avatarUrl,
      status,
      profileCompleted: editing?.profileCompleted ?? true,
      enrolledAt: editing?.enrolledAt || new Date().toISOString(),
    };
    await saveStudent(next, !editing);
    onCloseAddStudent();
  };

  const handleExport = (onlySelected = false) => {
    const rowsToExport = onlySelected ? students.filter((s) => selectedSet.has(s.id)) : filtered;
    downloadCsv(
      'smit-edu-students.csv',
      ['Student ID', 'Full Name', 'Father Name', 'Email', 'Course', 'Batch', 'WhatsApp', 'Address', 'City', 'Status'],
      rowsToExport.map((s) => [s.studentId, s.fullName, s.fatherName || '', s.email, s.course, s.batchName, s.whatsapp, s.address || '', s.city || '', s.status])
    );
    pushToast(`Exported ${rowsToExport.length} student records.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvStudents(text);
    if (parsed.length === 0) {
      pushToast('No valid rows found. Include Full Name and Email columns.', 'error');
      e.target.value = '';
      return;
    }
    const records: StudentProfile[] = parsed.map((p) => {
      const matchedBatch = batches.find((b) => b.name.toLowerCase() === p.batchName.toLowerCase()) || batches[0];
      return {
        id: makeId('stu'),
        studentId: p.studentId,
        fullName: p.fullName,
        email: p.email,
        whatsapp: p.whatsapp,
        course: p.course || matchedBatch?.course || 'Web & Mobile App Development',
        batchId: matchedBatch?.id || 'batch_wma_12',
        batchName: matchedBatch?.name || p.batchName,
        batchNumber: p.batchNumber,
        city: p.city,
        status: 'active',
        profileCompleted: true,
        enrolledAt: new Date().toISOString(),
      };
    });
    await importStudentsBatch(records);
    e.target.value = '';
  };

  const studentStats = (stu: StudentProfile) => {
    const stuSubs = submissions.filter((sub) => sub.studentId === stu.id || (stu.uid && sub.studentUid === stu.uid));
    const stuAssigns = assignments.filter(
      (a) =>
        a.status === 'published' &&
        (a.targetStudentIds?.length > 0
          ? a.targetStudentIds.includes(stu.id)
          : a.batchId === 'all' || a.batchId === stu.batchId || a.batchName === stu.batchName)
    );
    const submittedAssignIds = new Set(stuSubs.map((s) => s.assignmentId));
    const rate =
      stuAssigns.length > 0
        ? Math.min(100, Math.round((submittedAssignIds.size / stuAssigns.length) * 100))
        : 0;
    const graded = stuSubs.filter((s) => typeof s.marks === 'number');
    const avgMarksPct =
      graded.length > 0
        ? Math.round(
            graded.reduce((acc, s) => {
              const max = assignments.find((a) => a.id === s.assignmentId)?.maxMarks || 100;
              return acc + Math.min(100, Math.round(((s.marks ?? 0) / max) * 100));
            }, 0) / graded.length
          )
        : null;
    const stuForms = formResponses.filter(
      (r) =>
        r.studentId === stu.id ||
        r.respondentEmail.toLowerCase() === stu.email.toLowerCase() ||
        (stu.uid && r.respondentUid === stu.uid)
    );
    return {
      count: stuSubs.length,
      expected: stuAssigns.length,
      rate,
      avgMarksPct,
      subs: stuSubs,
      assigned: stuAssigns,
      formsCount: stuForms.length,
    };
  };

  const cohortSummary = useMemo(() => {
    const activeCount = students.filter((s) => s.status === 'active').length;
    const graduatedCount = students.filter((s) => s.status === 'graduated').length;
    const totalSubs = submissions.length;
    const publishedCount = Math.max(1, assignments.filter((a) => a.status === 'published').length);
    const avgRate =
      students.length > 0
        ? Math.min(100, Math.round((totalSubs / (students.length * publishedCount)) * 100))
        : 0;
    return {
      total: students.length,
      active: activeCount,
      graduated: graduatedCount,
      avgRate,
    };
  }, [students, submissions, assignments]);

  const handleBulkBatchApply = async () => {
    const b = batches.find((x) => x.id === bulkBatchId);
    if (!b || selectedIds.length === 0) return;
    await bulkUpdateStudents(selectedIds, {
      batchId: b.id,
      batchName: b.name,
      course: b.course,
    });
    setSelectedIds([]);
  };

  const handleBulkStatusApply = async () => {
    if (selectedIds.length === 0) return;
    await bulkUpdateStudents(selectedIds, { status: bulkStatus });
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    await bulkDeleteStudents(selectedIds);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-5">
      {/* Classic Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7F7]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">Student Directory &amp; Management</h2>
          <p className="text-xs text-[#526F99] mt-0.5 tabular-nums">
            {filtered.length} enrolled record{filtered.length === 1 ? '' : 's'} · Full admin control across cohorts, statuses &amp; assignments
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleImportFile} className="hidden" />
          <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondaryClass}>
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button type="button" onClick={() => handleExport(false)} className={btnSecondaryClass}>
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => openModalFor()} className={btnEmeraldClass}>
            <Plus className="w-4 h-4" />
            Add Student
          </button>
        </div>
      </div>

      {/* Cohort Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE7F7] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E5EEFA] shadow-xs">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Enrolled Roster</div>
          <div className="mt-1 font-display text-xl font-bold text-[#0F274A] tabular-nums">
            {cohortSummary.total}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Active Students</div>
          <div className="mt-1 font-display text-xl font-bold text-[#1D4ED8] tabular-nums">
            {cohortSummary.active}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Graduated</div>
          <div className="mt-1 font-display text-xl font-bold text-[#15803D] tabular-nums">
            {cohortSummary.graduated}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Avg Completion Rate</div>
          <div className="mt-1 font-display text-xl font-bold text-[#0284C7] tabular-nums">
            {cohortSummary.avgRate}%
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, father name, email, or roll ID…"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          aria-label="Filter students by batch"
          value={batchFilter}
          onChange={(e) => {
            setBatchFilter(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} w-auto`}
        >
          <option value="all">All Batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter students by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} w-auto`}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="graduated">Graduated</option>
        </select>
      </div>

      {/* Multi-Select Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F274A]">
            <CheckSquare className="w-4 h-4 text-[#1D4ED8]" />
            <span className="tabular-nums">{selectedIds.length} student{selectedIds.length === 1 ? '' : 's'} selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Bulk target batch"
                value={bulkBatchId}
                onChange={(e) => setBulkBatchId(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#C7D7EE] rounded-lg text-[#0F274A]"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleBulkBatchApply()}
                className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#C7D7EE] text-[#0F274A] hover:bg-[#DBEAFE] rounded-lg cursor-pointer"
              >
                Move Batch
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Bulk target status"
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as StudentProfile['status'])}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#C7D7EE] rounded-lg text-[#0F274A]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
              </select>
              <button
                type="button"
                onClick={() => void handleBulkStatusApply()}
                className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#C7D7EE] text-[#0F274A] hover:bg-[#DBEAFE] rounded-lg cursor-pointer"
              >
                Apply Status
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleExport(true)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#C7D7EE] text-[#0F274A] hover:bg-[#DBEAFE] rounded-lg cursor-pointer"
            >
              Export Selected
            </button>
            <button
              type="button"
              onClick={() => void handleBulkDelete()}
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA] rounded-lg cursor-pointer"
            >
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {paged.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="Add a student manually or import a CSV roster to begin managing assignments."
          actionLabel="Add Student"
          onAction={() => openModalFor()}
        />
      ) : (
        <>
          {/* Desktop Table (Zero Horizontal Overflow) */}
          <div className="hidden md:block bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[11px] font-semibold text-[#526F99]">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all students on page"
                      checked={allOnPageSelected}
                      onChange={toggleSelectPage}
                      className="accent-[#1D4ED8] w-3.5 h-3.5 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">ID &amp; Batch</th>
                  <th className="py-3 px-3">WhatsApp</th>
                  <th className="py-3 px-3">Work &amp; Avg</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEFA] text-sm">
                {paged.map((s) => {
                  const st = studentStats(s);
                  const checked = selectedSet.has(s.id);
                  return (
                    <tr
                      key={s.id}
                      className={`transition-colors ${checked ? 'bg-[#EFF6FF]/65' : 'hover:bg-[#F8FBFF]'}`}
                    >
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Select ${s.fullName}`}
                          checked={checked}
                          onChange={() => toggleSelect(s.id)}
                          className="accent-[#1D4ED8] w-3.5 h-3.5 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar
                            src={s.avatarUrl}
                            name={s.fullName}
                            size="sm"
                            onClick={() =>
                              setPreviewPhoto({
                                src: s.avatarUrl,
                                name: s.fullName,
                                subtitle: `${s.studentId} · ${s.batchName}`,
                              })
                            }
                          />
                          <button
                            type="button"
                            onClick={() => setViewing(s)}
                            className="min-w-0 text-left hover:text-[#1D4ED8] cursor-pointer"
                          >
                            <div className="font-semibold text-[#0F274A] truncate">{s.fullName}</div>
                            <div className="text-xs text-[#526F99] truncate">
                              {s.email} {s.fatherName ? `· S/O ${s.fatherName}` : ''}
                            </div>
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <div className="font-mono font-semibold text-[#0F274A]">{s.studentId}</div>
                        <div className="text-[#526F99]">{s.batchName}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#476285] whitespace-nowrap">
                        {s.whatsapp}
                      </td>
                      <td className="py-3 px-3 text-xs font-mono tabular-nums">
                        <div className="text-[#0F274A] font-semibold">
                          {st.count}/{st.expected} ({st.rate}%)
                        </div>
                        <div className="text-[#1D4ED8]">
                          Avg: {st.avgMarksPct !== null ? `${st.avgMarksPct}%` : '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${s.fullName}`}
                          value={s.status}
                          onChange={(e) =>
                            void saveStudent(
                              { ...s, status: e.target.value as StudentProfile['status'] },
                              false
                            )
                          }
                          className="text-xs font-semibold px-2 py-1 rounded-md border border-[#C7D7EE] bg-white text-[#0F274A] cursor-pointer"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="graduated">Graduated</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewing(s)}
                            aria-label={`View ${s.fullName}`}
                            className="p-1.5 rounded-lg text-[#526F99] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openModalFor(s)}
                            aria-label={`Edit ${s.fullName}`}
                            className="p-1.5 rounded-lg text-[#526F99] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteStudent(s.id)}
                            aria-label={`Delete ${s.fullName}`}
                            className="p-1.5 rounded-lg text-[#526F99] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-[#E5EEFA] flex items-center justify-between text-xs text-[#526F99]">
                <span className="tabular-nums">Page {safePage} of {totalPages}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded border border-[#C7D7EE] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded border border-[#C7D7EE] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Responsive Card List */}
          <div className="md:hidden space-y-3">
            {paged.map((s) => {
              const st = studentStats(s);
              return (
                <div key={s.id} className="bg-white border border-[#DCE7F7] rounded-xl p-4 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`Select ${s.fullName}`}
                        checked={selectedSet.has(s.id)}
                        onChange={() => toggleSelect(s.id)}
                        className="accent-[#1D4ED8] w-4 h-4 shrink-0"
                      />
                      <Avatar
                        src={s.avatarUrl}
                        name={s.fullName}
                        size="sm"
                        onClick={() =>
                          setPreviewPhoto({
                            src: s.avatarUrl,
                            name: s.fullName,
                            subtitle: `${s.studentId} · ${s.batchName}`,
                          })
                        }
                      />
                      <button type="button" onClick={() => setViewing(s)} className="min-w-0 text-left">
                        <div className="font-semibold text-sm text-[#0F274A] truncate">{s.fullName}</div>
                        <div className="text-xs font-mono text-[#526F99] truncate">{s.studentId} · {s.batchName}</div>
                      </button>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8FBFF] border border-[#E5EEFA] rounded-lg p-2.5">
                    <div>
                      <span className="text-[#526F99]">Completion:</span>{' '}
                      <strong className="font-mono text-[#0F274A]">{st.rate}%</strong>
                    </div>
                    <div>
                      <span className="text-[#526F99]">Avg Score:</span>{' '}
                      <strong className="font-mono text-[#1D4ED8]">
                        {st.avgMarksPct !== null ? `${st.avgMarksPct}%` : '—'}
                      </strong>
                    </div>
                    <div className="col-span-2 text-[#476285] truncate">
                      {s.email} · {s.whatsapp}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setViewing(s)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] rounded-lg"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => openModalFor(s)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#0F274A] bg-white border border-[#C7D7EE] rounded-lg"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteStudent(s.id)}
                      aria-label={`Delete ${s.fullName}`}
                      className="p-1.5 rounded-lg text-[#DC2626] bg-[#FEF2F2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-[#526F99] pt-1">
                <span>Page {safePage} of {totalPages}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded border border-[#C7D7EE] bg-white disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded border border-[#C7D7EE] bg-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Add / Edit Student Modal */}
      <Modal
        open={openAddStudent}
        onClose={onCloseAddStudent}
        title={editing ? 'Edit Student' : 'Add New Student'}
        subtitle="Update student record, photo, status, and batch enrollment."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-[#FEE2E2] text-sm text-[#991B1B]">{error}</div>}

          <div className="flex items-center gap-4 pb-3 border-b border-[#E5EEFA]">
            <Avatar src={avatarUrl} name={fullName || 'Student'} size="lg" />
            <label className={`${btnSecondaryClass} cursor-pointer`}>
              <ImagePlus className="w-4 h-4 text-[#1D4ED8]" />
              <span>Upload Student Photo</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-name" className={labelClass}>Full Name *</label>
              <input id="st-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="st-fname" className={labelClass}>Father Name</label>
              <input id="st-fname" value={fatherName} onChange={(e) => setFatherName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="st-email" className={labelClass}>Email Address *</label>
              <input id="st-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="st-id" className={labelClass}>Student ID</label>
              <input id="st-id" value={studentId} onChange={(e) => setStudentId(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label htmlFor="st-wa" className={labelClass}>WhatsApp Number</label>
              <input id="st-wa" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="st-batch" className={labelClass}>Assigned Batch</label>
              <select id="st-batch" value={batchId} onChange={(e) => setBatchId(e.target.value)} className={inputClass}>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="st-status" className={labelClass}>Status</label>
              <select id="st-status" value={status} onChange={(e) => setStatus(e.target.value as StudentProfile['status'])} className={inputClass}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
              </select>
            </div>
            <div>
              <label htmlFor="st-city" className={labelClass}>City</label>
              <input id="st-city" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="st-address" className={labelClass}>Address</label>
              <input id="st-address" value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} placeholder="Street, Block, Area" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5EEFA]">
            <button type="button" onClick={onCloseAddStudent} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnEmeraldClass}>{editing ? 'Save Changes' : 'Enroll Student'}</button>
          </div>
        </form>
      </Modal>

      {/* Rich Student Profile & Assignment Checklist Drawer */}
      <SlideDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.fullName || 'Student Profile'}
        subtitle={viewing ? `${viewing.studentId} · ${viewing.batchName}` : ''}
      >
        {viewing && (() => {
          const st = studentStats(viewing);
          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5EEFA]">
                <div className="flex items-center gap-4 min-w-0">
                  <Avatar
                    src={viewing.avatarUrl}
                    name={viewing.fullName}
                    size="xl"
                    onClick={() =>
                      setPreviewPhoto({
                        src: viewing.avatarUrl,
                        name: viewing.fullName,
                        subtitle: `${viewing.studentId} · ${viewing.batchName}`,
                      })
                    }
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-[#0F274A] truncate">{viewing.fullName}</h3>
                      <StatusBadge status={viewing.status} />
                    </div>
                    {viewing.fatherName && (
                      <p className="text-xs text-[#476285]">S/O {viewing.fatherName}</p>
                    )}
                    <p className="text-xs text-[#526F99] mt-0.5">{viewing.email} · {viewing.whatsapp}</p>
                    <p className="text-xs text-[#1D4ED8] font-medium mt-1">{viewing.course}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const stu = viewing;
                      setViewing(null);
                      openModalFor(stu);
                    }}
                    className={btnSecondaryClass}
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                  <div className="font-display text-xl font-bold text-[#0F274A] tabular-nums">{st.count}/{st.expected}</div>
                  <div className="text-[11px] text-[#526F99]">Submitted</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                  <div className="font-display text-xl font-bold text-[#1D4ED8] tabular-nums">{st.rate}%</div>
                  <div className="text-[11px] text-[#526F99]">Completion</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                  <div className="font-display text-xl font-bold text-[#15803D] tabular-nums">
                    {st.avgMarksPct !== null ? `${st.avgMarksPct}%` : '—'}
                  </div>
                  <div className="text-[11px] text-[#526F99]">Avg Score</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F7FC] border border-[#DCE7F7]">
                  <div className="font-display text-xl font-bold text-[#0F274A] tabular-nums">{st.formsCount}</div>
                  <div className="text-[11px] text-[#526F99]">Forms Filled</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#526F99] mb-2.5">Assigned Work Checklist</h4>
                <div className="space-y-2">
                  {st.assigned.map((asgn) => {
                    const sub = st.subs.find((s) => s.assignmentId === asgn.id);
                    const pastDue = new Date(asgn.deadlineAt).getTime() < Date.now();
                    return (
                      <div key={asgn.id} className="p-3 rounded-lg border border-[#DCE7F7] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#0F274A] truncate">{asgn.title}</div>
                          <div className="text-xs text-[#526F99]">
                            Due {formatShortDate(asgn.deadlineAt)}
                            {sub && typeof sub.marks === 'number' ? ` · ${sub.marks}/${asgn.maxMarks}` : ''}
                          </div>
                        </div>
                        <StatusBadge
                          status={sub ? sub.evaluationStatus : pastDue ? 'overdue' : 'pending'}
                          labelOverride={sub ? undefined : pastDue ? 'Missing' : 'Pending'}
                        />
                      </div>
                    );
                  })}
                  {st.assigned.length === 0 && (
                    <p className="text-xs text-[#526F99]">No published assignments scoped to this student yet.</p>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </SlideDrawer>

      {/* Full-size Photo Lightbox */}
      <ImageLightbox
        open={Boolean(previewPhoto)}
        src={previewPhoto?.src}
        title={previewPhoto?.name || ''}
        subtitle={previewPhoto?.subtitle}
        onClose={() => setPreviewPhoto(null)}
      />
    </div>
  );
}
