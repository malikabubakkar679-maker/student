import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Hash,
  ImagePlus,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { fileToCompressedDataUrl } from '../../utils/imageUpload';
import { Avatar, BrandMark } from '../ui/Primitives';
import { STUDENT_AVATAR_F1, STUDENT_AVATAR_M1, STUDENT_AVATAR_M2 } from '../../data/seedData';

const PRESET_AVATARS = [STUDENT_AVATAR_M1, STUDENT_AVATAR_F1, STUDENT_AVATAR_M2];

const SMIT_COURSES = [
  'Web & Mobile App Development',
  'Modern Web & App Development (Batch 5)',
  'Generative AI & Chatbot Development',
  'Flutter Mobile App Development',
  'Python & Data Science',
  'Graphic Design & UI/UX',
  'Cloud & DevOps Engineering',
  'Other',
];

export function StudentOnboarding() {
  const { account, batches, completeStudentOnboarding, logout, pushToast } = useCampus();

  const initialCourse = batches[0]?.course || 'Web & Mobile App Development';
  const [fullName, setFullName] = useState(account?.displayName || '');
  const [fatherName, setFatherName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email] = useState(account?.email || '');
  const [courseOption, setCourseOption] = useState(
    SMIT_COURSES.includes(initialCourse) ? initialCourse : 'Other'
  );
  const [customCourse, setCustomCourse] = useState(
    SMIT_COURSES.includes(initialCourse) ? '' : initialCourse
  );
  const [address, setAddress] = useState('');

  // Optional extra fields
  const [showOptional, setShowOptional] = useState(false);
  const [batchId, setBatchId] = useState(batches[0]?.id || 'batch_wma_12');
  const [batchNumber, setBatchNumber] = useState('5');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(account?.photoUrl || STUDENT_AVATAR_M1);

  const [errors, setErrors] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedBatch = batches.find((b) => b.id === batchId);
  const resolvedCourse = courseOption === 'Other' ? customCourse.trim() : courseOption;

  const requiredChecks = useMemo(() => {
    const items = [
      { key: 'fullName', label: 'Full Name', ok: fullName.trim().length >= 2 },
      { key: 'fatherName', label: 'Father Name', ok: fatherName.trim().length >= 2 },
      { key: 'studentId', label: 'SMIT Roll Number', ok: studentId.trim().length >= 3 },
      { key: 'whatsapp', label: 'WhatsApp Number', ok: whatsapp.replace(/\D/g, '').length >= 8 },
      {
        key: 'email',
        label: 'Email Address',
        ok: email.trim().includes('@') && email.trim().includes('.'),
      },
      { key: 'course', label: 'Course Name', ok: resolvedCourse.length >= 2 },
      { key: 'address', label: 'Complete Address', ok: address.trim().length >= 5 },
    ];
    const completedCount = items.filter((i) => i.ok).length;
    const missingFields = items.filter((i) => !i.ok).map((i) => i.label);
    const percentage = Math.round((completedCount / items.length) * 100);
    return { items, completedCount, totalRequired: items.length, missingFields, percentage };
  }, [fullName, fatherName, studentId, whatsapp, email, resolvedCourse, address]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 480, 0.8);
      setAvatarUrl(dataUrl);
    } catch {
      pushToast('Could not read that image. Please choose JPG or PNG.', 'error');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (requiredChecks.missingFields.length > 0) {
      setErrors(requiredChecks.missingFields.map((f) => `${f} is required.`));
      return;
    }

    if (address.trim().length > 250) {
      setErrors(['Address must be 250 characters or fewer.']);
      return;
    }

    setErrors([]);
    setSaving(true);
    try {
      await completeStudentOnboarding({
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        studentId: studentId.trim().toUpperCase(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        course: resolvedCourse,
        address: address.trim(),
        batchId,
        batchName: selectedBatch?.name || 'Batch 5',
        batchNumber: batchNumber.trim() || '5',
        gender: gender.trim(),
        city: city.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission')) {
        setSubmitError(
          'Could not save yet. If you registered with Email & Password, please verify your email link first, then click Submit again.'
        );
      } else {
        setSubmitError('Could not save your student information right now. Please check your connection and try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-[#F4F7FC] border border-[#C7D7EE] text-[#0F274A] placeholder:text-[#7D95B5] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-colors';

  const plainInputCls =
    'w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F4F7FC] border border-[#C7D7EE] text-[#0F274A] placeholder:text-[#7D95B5] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#2563EB]/20 outline-none transition-colors';

  const labelCls = 'block text-xs font-semibold text-[#1E3A6B] mb-1.5';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7FC]">
      {/* Left Deep Sapphire Academic Identity & Live ID Card Preview */}
      <aside className="lg:w-[44%] xl:w-[40%] bg-gradient-to-br from-[#0B1F47] via-[#13357B] to-[#1D4ED8] text-white flex flex-col justify-between p-6 sm:p-8 lg:p-10 xl:p-12 lg:sticky lg:top-0 lg:h-screen overflow-y-auto">
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <BrandMark inverted />
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#BFDBFE]">
              Batch 5 · Intake
            </span>
          </div>

          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#93C5FD]">
              Student Information Form
            </div>
            <h1 className="mt-2.5 font-display text-[28px] sm:text-[34px] font-bold leading-[1.12] tracking-tight text-white">
              Submit your info{' '}
              <span className="font-serif-editorial italic font-normal text-[#DBEAFE]">
                before you enter.
              </span>
            </h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-white/80 max-w-md">
              Complete this one-time registration with your name, father name, SMIT roll number, WhatsApp, course, and profile photo to activate your Batch 5 Student Portal.
            </p>
          </div>

          {/* 3-Step Registration Indicator */}
          <div className="space-y-3 border-l border-white/20 pl-4">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-white text-[#1D4ED8] flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" />
              </span>
              <div>
                <div className="text-xs font-semibold text-white">Account Signed In</div>
                <div className="text-[11px] text-white/70 truncate max-w-[260px]">{email}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-[#60A5FA] text-[#08142B] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <div className="text-xs font-semibold text-white">Submit Student Information</div>
                <div className="text-[11px] text-[#BFDBFE]">
                  {requiredChecks.completedCount} of {requiredChecks.totalRequired} required fields completed
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 opacity-70">
              <span className="w-6 h-6 rounded-full border border-white/35 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <div className="text-xs font-semibold text-white">Open Student Portal</div>
                <div className="text-[11px] text-white/70">Assignments, forms &amp; results</div>
              </div>
            </div>
          </div>

          {/* Live Digital Student ID Preview */}
          <div className="rounded-xl bg-white/10 border border-white/20 backdrop-blur-xs overflow-hidden">
            <div className="px-4 py-2.5 bg-white/10 border-b border-white/15 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-[#93C5FD]" />
                Live Student ID Preview
              </span>
              <span className="font-mono text-[10px] text-[#DBEAFE]">
                {selectedBatch?.name || 'Batch 5'}
              </span>
            </div>

            <div className="p-4 flex items-start gap-3.5">
              <Avatar src={avatarUrl} name={fullName || 'Student'} size="lg" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="font-display text-[15px] font-bold text-white truncate">
                  {fullName.trim() || 'Your Full Name'}
                </div>
                <div className="text-[11.5px] text-white/80 truncate">
                  S/O {fatherName.trim() || 'Father Name'}
                </div>
                <div className="font-mono text-[11px] text-[#93C5FD] uppercase truncate">
                  {studentId.trim() || 'SMIT ROLL NUMBER'}
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 space-y-1.5 text-[11px] text-white/80 border-t border-white/15 pt-3">
              <div className="flex items-center gap-2 truncate">
                <BookOpen className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                <span className="truncate">{resolvedCourse || 'Course Name'}</span>
              </div>
              <div className="flex items-center gap-2 truncate">
                <Phone className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                <span className="font-mono truncate">{whatsapp.trim() || '+92 300 0000000'}</span>
              </div>
              <div className="flex items-center gap-2 truncate">
                <Mail className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                <span className="truncate">{email || 'student@example.com'}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#93C5FD] shrink-0 mt-0.5" />
                <span className="line-clamp-2">{address.trim() || 'Your street address, block & city'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
          <span>Batch 5 · Sir Tatheer &amp; Sir Shaheer Hussain</span>
          <span>SMIT Edu</span>
        </div>
      </aside>

      {/* Right Information Submission Form */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-5 sm:px-8 lg:px-10 bg-white border-b border-[#DCE7F7] flex items-center justify-between gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-semibold text-[#0F274A] truncate">
              Required Registration
            </span>
            <span className="hidden sm:inline-block h-3.5 w-px bg-[#DCE7F7]" />
            <span className="hidden sm:inline-block font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
              {requiredChecks.percentage}% Complete
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F274A] border border-[#C7D7EE] hover:bg-[#EFF6FF] rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <div className="flex-1 flex items-start justify-center px-5 sm:px-8 lg:px-10 py-6 sm:py-7">
          <div className="w-full max-w-2xl">
            <div className="bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
              <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-[#E5EEFA]">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-[22px] font-bold tracking-tight text-[#0F274A]">
                      Student Information Form
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[#526F99]">
                      Enter your official SMIT enrollment details and upload your photo. Visible to Batch 5 faculty only.
                    </p>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-display text-xl font-bold leading-none text-[#1D4ED8]">
                      {requiredChecks.percentage}%
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#526F99]">
                      {requiredChecks.completedCount}/{requiredChecks.totalRequired} Done
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#EFF5FF] overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] transition-all duration-300"
                    style={{ width: `${requiredChecks.percentage}%` }}
                  />
                </div>
              </div>

              <form noValidate onSubmit={handleSubmit} className="px-6 sm:px-8 py-5 space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs leading-relaxed text-[#991B1B]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {errors.length > 0 && (
                  <div
                    role="alert"
                    className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
                  >
                    <p className="font-semibold mb-1">Please fill in all required details:</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Profile Photo Upload */}
                <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-[#E5EEFA]">
                  <Avatar src={avatarUrl} name={fullName || 'Student'} size="lg" />
                  <div className="flex-1 min-w-[210px]">
                    <div className="text-xs font-semibold text-[#0F274A]">
                      Student Photo (Upload from device or pick portrait)
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                      {PRESET_AVATARS.map((url, idx) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => setAvatarUrl(url)}
                          aria-label={`Choose portrait option ${idx + 1}`}
                          className={`p-0.5 rounded-lg border-2 transition-colors cursor-pointer ${
                            avatarUrl === url
                              ? 'border-[#1D4ED8]'
                              : 'border-transparent hover:border-[#C7D7EE]'
                          }`}
                        >
                          <Avatar src={url} name={`Portrait ${idx + 1}`} size="sm" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Primary Required Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="onb-name" className={labelCls}>
                      Full Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#526F99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="onb-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Muhammad Bilal Ahmed"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="onb-fname" className={labelCls}>
                      Father Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-[#526F99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="onb-fname"
                        type="text"
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value)}
                        placeholder="e.g., Ahmed Raza"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="onb-sid" className={labelCls}>
                      SMIT Roll Number <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-[#526F99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="onb-sid"
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="e.g., WMA-50124"
                        className={`${inputCls} font-mono uppercase placeholder:normal-case`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="onb-wa" className={labelCls}>
                      WhatsApp Number <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#526F99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="onb-wa"
                        type="tel"
                        autoComplete="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="+92 300 1234567"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="onb-email" className={labelCls}>
                      Email Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#526F99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="onb-email"
                        type="email"
                        value={email}
                        readOnly
                        disabled
                        className={`${inputCls} opacity-75 cursor-not-allowed`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="onb-course-select" className={labelCls}>
                      Course Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <BookOpen className="w-4 h-4 text-[#526F99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        id="onb-course-select"
                        value={courseOption}
                        onChange={(e) => setCourseOption(e.target.value)}
                        className={inputCls}
                      >
                        {SMIT_COURSES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    {courseOption === 'Other' && (
                      <input
                        id="onb-course-custom"
                        type="text"
                        value={customCourse}
                        onChange={(e) => setCustomCourse(e.target.value)}
                        placeholder="Type your exact SMIT course name"
                        className={`${plainInputCls} mt-2.5`}
                      />
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="onb-address" className={labelCls}>
                      Complete Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#526F99] absolute left-3.5 top-3.5 pointer-events-none" />
                      <textarea
                        id="onb-address"
                        rows={2}
                        maxLength={250}
                        autoComplete="street-address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House / Flat #, Street, Block, Area, City"
                        className={`${inputCls} resize-none`}
                      />
                    </div>
                    <div className="mt-1 flex justify-end font-mono text-[10px] text-[#7D95B5] tabular-nums">
                      {address.length} / 250
                    </div>
                  </div>
                </div>

                {/* Optional Additional Details */}
                <div className="border border-[#DCE7F7] rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowOptional((v) => !v)}
                    className="w-full px-4 py-3 bg-[#F8FBFF] flex items-center justify-between text-xs font-semibold text-[#1E3A6B] cursor-pointer"
                  >
                    <span>Additional Details (Batch, City, Gender &amp; Bio — Optional)</span>
                    {showOptional ? (
                      <ChevronUp className="w-4 h-4 text-[#526F99]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#526F99]" />
                    )}
                  </button>
                  {showOptional && (
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white">
                      <div>
                        <label htmlFor="onb-batch" className={labelCls}>
                          Assigned Batch
                        </label>
                        <select
                          id="onb-batch"
                          value={batchId}
                          onChange={(e) => {
                            setBatchId(e.target.value);
                            const b = batches.find((x) => x.id === e.target.value);
                            const num = b?.code.match(/\d+/)?.[0];
                            if (num) setBatchNumber(num);
                          }}
                          className={plainInputCls}
                        >
                          {batches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="onb-city" className={labelCls}>
                          City
                        </label>
                        <input
                          id="onb-city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g., Karachi"
                          className={plainInputCls}
                        />
                      </div>
                      <div>
                        <label htmlFor="onb-gender" className={labelCls}>
                          Gender
                        </label>
                        <select
                          id="onb-gender"
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className={plainInputCls}
                        >
                          <option value="">Prefer not to say</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="onb-bnum" className={labelCls}>
                          Batch Number
                        </label>
                        <input
                          id="onb-bnum"
                          type="text"
                          value={batchNumber}
                          onChange={(e) => setBatchNumber(e.target.value)}
                          placeholder="5"
                          className={`${plainInputCls} font-mono`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="onb-bio" className={labelCls}>
                          Short Biography
                        </label>
                        <textarea
                          id="onb-bio"
                          rows={2}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder="Share your skills, goals, or tech stack interests."
                          className={plainInputCls}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Submit Footer */}
                <div className="pt-4 border-t border-[#E5EEFA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-[#526F99]">
                    {requiredChecks.missingFields.length === 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
                        <CheckCircle2 className="w-4 h-4" /> All {requiredChecks.totalRequired} required fields ready to submit
                      </span>
                    ) : (
                      <span>Remaining: {requiredChecks.missingFields.join(', ')}</span>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <span>{saving ? 'Submitting Information…' : 'Submit & Enter Portal'}</span>
                    {!saving && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
