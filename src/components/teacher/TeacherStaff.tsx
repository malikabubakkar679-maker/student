import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserX,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { formatShortDate } from '../../utils/academicLogic';
import type { StaffAdmin } from '../../types/academic';
import {
  Avatar,
  btnEmeraldClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
  Modal,
  StatusBadge,
} from '../ui/Primitives';

const ROLE_LABELS: Record<StaffAdmin['staffRole'], string> = {
  admin: 'Full Admin',
  co_instructor: 'Co-Instructor',
  assistant: 'Teaching Assistant',
};

export function TeacherStaff() {
  const {
    staffAdmins,
    account,
    mode,
    addStaffAdmin,
    updateStaffAdmin,
    removeStaffAdmin,
    students,
    assignments,
    submissions,
  } = useCampus();

  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('Co-Admin Instructor');
  const [staffRole, setStaffRole] = useState<StaffAdmin['staffRole']>('admin');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const summary = useMemo(() => {
    const active = staffAdmins.filter((s) => s.status === 'active').length;
    const fullAdmins = staffAdmins.filter((s) => s.staffRole === 'admin' && s.status === 'active').length;
    return {
      total: staffAdmins.length,
      active,
      fullAdmins,
    };
  }, [staffAdmins]);

  const openAddModal = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setTitle('Co-Admin Instructor');
    setStaffRole('admin');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await addStaffAdmin({
        fullName,
        email,
        password: password.trim() || undefined,
        title,
        staffRole,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not add staff admin.');
      } else {
        setModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Classic Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7F7]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">
            Staff &amp; Multi-Admin Access
          </h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            Create additional admins and instructors. Every active admin works on the exact same live Batch 5 class data.
          </p>
        </div>

        <button type="button" onClick={openAddModal} className={btnEmeraldClass}>
          <Plus className="w-4 h-4" />
          Add Admin / Staff
        </button>
      </div>

      {/* Shared Class Data Assurance Banner */}
      <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
            <Database className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#0F274A]">
              Unified Shared Workspace · Single Source of Truth
            </div>
            <p className="text-xs text-[#39557D] mt-0.5">
              All {summary.active} active staff admins share live access to {students.length} students, {assignments.length} assignments, and {submissions.length} submissions in real time.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#1D4ED8] shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" /> Synced Across All Admins
        </span>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-3 bg-white border border-[#DCE7F7] rounded-xl divide-x divide-[#E5EEFA] shadow-xs">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Total Staff</div>
          <div className="mt-1 font-display text-xl font-bold text-[#0F274A] tabular-nums">
            {summary.total}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Active Admins</div>
          <div className="mt-1 font-display text-xl font-bold text-[#1D4ED8] tabular-nums">
            {summary.active}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#526F99]">Full Privileges</div>
          <div className="mt-1 font-display text-xl font-bold text-[#0F274A] tabular-nums">
            {summary.fullAdmins}
          </div>
        </div>
      </div>

      {/* Desktop Staff Directory Table */}
      <div className="hidden md:block bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[11px] font-semibold text-[#526F99]">
              <th className="py-3 px-5">Admin / Instructor</th>
              <th className="py-3 px-4">Role &amp; Title</th>
              <th className="py-3 px-4">Added</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-5 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EEFA] text-sm">
            {staffAdmins.map((member) => {
              const isSelf = account?.email.toLowerCase() === member.email.toLowerCase();
              const isLockedOwner = Boolean(member.isOwner);
              return (
                <tr key={member.id} className="hover:bg-[#F8FBFF] transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={member.fullName} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0F274A] truncate">{member.fullName}</span>
                          {isLockedOwner && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-semibold text-[#1D4ED8]">
                              <ShieldCheck className="w-3 h-3" /> Owner
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[10.5px] font-mono text-[#0284C7]">· You</span>
                          )}
                        </div>
                        <div className="text-xs text-[#526F99] truncate">{member.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-semibold text-[#0F274A]">
                      {ROLE_LABELS[member.staffRole]}
                    </div>
                    <div className="text-[11px] text-[#526F99]">{member.title}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#526F99] font-mono whitespace-nowrap">
                    {formatShortDate(member.createdAt)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={member.status} />
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    {isLockedOwner ? (
                      <span className="inline-flex items-center gap-1 text-xs text-[#6B82A3]">
                        <Lock className="w-3.5 h-3.5" /> Protected
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void updateStaffAdmin({
                              ...member,
                              status: member.status === 'active' ? 'inactive' : 'active',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#C7D7EE] text-[#0F274A] hover:bg-[#EFF6FF] cursor-pointer"
                        >
                          {member.status === 'active' ? (
                            <>
                              <UserX className="w-3.5 h-3.5 text-[#D97706]" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5 text-[#15803D]" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => void removeStaffAdmin(member)}
                            aria-label={`Remove ${member.fullName}`}
                            className="p-1.5 rounded-lg text-[#526F99] hover:text-[#DC2626] hover:bg-[#FEE2E2]/60 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Staff Card List */}
      <div className="md:hidden space-y-3">
        {staffAdmins.map((member) => {
          const isSelf = account?.email.toLowerCase() === member.email.toLowerCase();
          const isLockedOwner = Boolean(member.isOwner);
          return (
            <div key={member.id} className="bg-white border border-[#DCE7F7] rounded-xl p-4 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={member.fullName} size="sm" />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#0F274A] truncate">{member.fullName}</div>
                    <div className="text-xs text-[#526F99] truncate">{member.email}</div>
                  </div>
                </div>
                <StatusBadge status={member.status} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5EEFA] text-xs">
                <span className="text-[#39557D] font-medium">
                  {ROLE_LABELS[member.staffRole]} · {member.title}
                </span>
                {!isLockedOwner && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void updateStaffAdmin({
                          ...member,
                          status: member.status === 'active' ? 'inactive' : 'active',
                        })
                      }
                      className="px-2.5 py-1 rounded-md border border-[#C7D7EE] text-[#0F274A] font-semibold cursor-pointer"
                    >
                      {member.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => void removeStaffAdmin(member)}
                        aria-label={`Remove ${member.fullName}`}
                        className="p-1.5 rounded-md text-[#DC2626] bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Admin Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Staff Admin"
        subtitle="New admins share full access to all Batch 5 students, assignments, submissions, and forms."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="stf-name" className={labelClass}>Full Name *</label>
            <input
              id="stf-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Sir Shaheer Hussain"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="stf-email" className={labelClass}>Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="stf-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="co-admin@smit.edu"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="stf-role" className={labelClass}>Staff Role</label>
              <div className="relative">
                <UserCog className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="stf-role"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffAdmin['staffRole'])}
                  className={`${inputClass} pl-9`}
                >
                  <option value="admin">Full Admin</option>
                  <option value="co_instructor">Co-Instructor</option>
                  <option value="assistant">Teaching Assistant</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="stf-title" className={labelClass}>Designation / Title</label>
              <input
                id="stf-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Co-Admin Instructor"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="stf-pass" className={labelClass}>
              Initial Login Password {mode === 'firebase' ? '(Required for new accounts, 6+ chars)' : '(Optional in Preview)'}
            </label>
            <input
              id="stf-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-[#526F99]">
              Your own admin session stays signed in. New accounts receive a verification email before signing into /admin.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5EEFA]">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={btnEmeraldClass}>
              {submitting ? 'Creating Admin…' : 'Create & Grant Access'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
