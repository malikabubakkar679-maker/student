import React, { useMemo, useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { calculateProfileCompletion } from '../../utils/academicLogic';
import { fileToCompressedDataUrl } from '../../utils/imageUpload';
import { Avatar, btnEmeraldClass, btnSecondaryClass, ImageLightbox, inputClass, labelClass } from '../ui/Primitives';

export function StudentProfilePage() {
  const { currentStudentProfile, account, completeStudentOnboarding, pushToast } = useCampus();

  const [fullName, setFullName] = useState(currentStudentProfile?.fullName || account?.displayName || '');
  const [fatherName, setFatherName] = useState(currentStudentProfile?.fatherName || '');
  const [whatsapp, setWhatsapp] = useState(currentStudentProfile?.whatsapp || '');
  const [address, setAddress] = useState(currentStudentProfile?.address || '');
  const [city, setCity] = useState(currentStudentProfile?.city || '');
  const [gender, setGender] = useState(currentStudentProfile?.gender || '');
  const [bio, setBio] = useState(currentStudentProfile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(currentStudentProfile?.avatarUrl || account?.photoUrl || '');
  const [saving, setSaving] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const progress = useMemo(
    () =>
      calculateProfileCompletion({
        fullName,
        email: currentStudentProfile?.email || account?.email,
        whatsapp,
        course: currentStudentProfile?.course,
        batchName: currentStudentProfile?.batchName,
        batchNumber: currentStudentProfile?.batchNumber,
        studentId: currentStudentProfile?.studentId,
      }),
    [fullName, whatsapp, currentStudentProfile, account]
  );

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
    setSaving(true);
    try {
      await completeStudentOnboarding({
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        whatsapp: whatsapp.trim(),
        address: address.trim(),
        city: city.trim(),
        gender: gender.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        studentId: currentStudentProfile?.studentId,
        course: currentStudentProfile?.course,
        batchId: currentStudentProfile?.batchId,
        batchName: currentStudentProfile?.batchName,
        batchNumber: currentStudentProfile?.batchNumber,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-4 border-b border-[#DCE7F7]">
        <h2 className="font-display text-xl font-bold text-[#0F274A]">My Profile</h2>
        <p className="text-xs text-[#526F99] mt-0.5">
          Update permitted contact details, father name, and profile photo. Assigned cohort fields are managed by SMIT administrators.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#DCE7F7] rounded-2xl p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5EEFA]">
          <div className="flex items-center gap-4">
            <Avatar
              src={avatarUrl}
              name={fullName || 'Student'}
              size="xl"
              onClick={() => setLightboxOpen(true)}
            />
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F274A]">{fullName}</h3>
              <p className="text-xs text-[#526F99]">
                {currentStudentProfile?.studentId} · {currentStudentProfile?.batchName}
              </p>
              <label className={`${btnSecondaryClass} mt-2 px-3 py-1.5 text-xs cursor-pointer`}>
                <ImagePlus className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Upload New Photo</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold font-display text-[#1D4ED8] tabular-nums">{progress.percentage}%</div>
            <div className="text-[11px] text-[#526F99]">Profile Complete</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sp-name" className={labelClass}>Full Name</label>
            <input id="sp-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="sp-fname" className={labelClass}>Father Name</label>
            <input id="sp-fname" value={fatherName} onChange={(e) => setFatherName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="sp-email" className={labelClass}>Registered Email</label>
            <input id="sp-email" value={currentStudentProfile?.email || account?.email || ''} disabled className={`${inputClass} opacity-75`} />
          </div>
          <div>
            <label htmlFor="sp-wa" className={labelClass}>WhatsApp Number</label>
            <input id="sp-wa" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="sp-city" className={labelClass}>City</label>
            <input id="sp-city" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="sp-gender" className={labelClass}>Gender</label>
            <select id="sp-gender" value={gender} onChange={(e) => setGender(e.target.value)} className={inputClass}>
              <option value="">Prefer not to say</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sp-address" className={labelClass}>Complete Address</label>
            <input id="sp-address" value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} placeholder="House / Street / Block / Area / City" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sp-bio" className={labelClass}>Short Biography</label>
            <textarea id="sp-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#E5EEFA]">
          <button type="submit" disabled={saving} className={btnEmeraldClass}>
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>

      <ImageLightbox
        open={lightboxOpen}
        src={avatarUrl}
        title={fullName || 'My Photo'}
        subtitle={currentStudentProfile?.studentId}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
