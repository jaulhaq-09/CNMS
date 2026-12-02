import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Image as ImageIcon, Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react'
import settingsService from '../../services/settingsService'
import { photoSrc } from './FormattedBmsitReportDocument'
import { BMS_CAMPUS_PHOTO_DATA_URL } from '../../assets/coverAssets'
import { BACKCOVER_PHOTO_DATA_URL } from '../../assets/backcoverAssets'

const DEFAULT_EDITORIAL_BOARD = [
  { name: 'Dr. Ambika R', role: "Dean (Students' Welfare)" },
  { name: 'Dr. Surekha R Gondkar', role: 'Assoc. Prof., Dept. of ECE' },
  { name: 'Dr. Shanthi D L', role: 'Assoc. Prof., Dept. of CSE' },
  { name: 'Ms. Vishishta Shenoy', role: '1BY22AI123' },
  { name: 'Ms. Varsha B', role: '1BY23CS260' },
  { name: 'Ms. Arpitha Pandit', role: '1BY23CV010' },
  { name: 'Mr. Harsh Kumar', role: '1BY23CB021' },
  { name: 'Mr. K Sujith', role: '1BY23EC053' },
  { name: 'Mr. Nithin Shetty L', role: '1BY24EE402' },
  { name: 'Ms. Jiya Kulkarni', role: '1BY23ET023' },
  { name: 'Ms. Kalpitha Naik', role: '1BY23IS259' },
  { name: 'Ms. Bhoomika K B', role: '1BY22ME008' },
  { name: 'Ms. Krishna Priya R', role: '1BY24BA037' },
  { name: 'Mr. Yogin N C', role: '1BY23MC110' },
]

const DEFAULT_FORM = {
  instituteName: 'BMS Institute of Technology and Management',
  currentVolume: 12,
  currentIssue: 2,
  monthYear: '',
  coverAccent: 'royal-blue',
  coverMode: 'default',
  coverImageUrl: '',
  backCoverMode: 'default',
  backCoverImageUrl: '',
  showEditorialPage: true,
  showBackCover: true,
  principalName: 'Dr. Sanjay H A',
  principalTitle: 'Principal, BMSIT&M',
  vision:
    'To emerge as one of the finest technical institutions of higher learning, to develop engineering professionals who are technically competent, ethical and environment friendly for betterment of the society.',
  mission:
    'Accomplish stimulating learning environment through high quality academic instruction, innovation and industry-institute interface.',
  address: 'Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru - 560119',
  phone: '080 - 2952 1171 / 6873 0444',
  email: 'principal@bmsit.in',
  website: 'https://bmsit.ac.in/',
  socialLinks: {
    twitter: 'https://twitter.com/bmsitm1',
    facebook: 'https://www.facebook.com/bmsit',
    linkedin: 'https://www.linkedin.com/school/bms-institute-of-technology-and-management/',
    youtube: 'https://www.youtube.com/channel/UCZLUwjJYZZvXvfPketkZZMQ',
  },
  editorialBoard: DEFAULT_EDITORIAL_BOARD,
}

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-sm bg-white text-[#1B2340] focus:outline-none focus:ring-2 focus:ring-[#C9962C]/35 focus:border-[#C9962C]'
const LABEL_CLASS = 'block text-xs font-semibold text-[#344054] mb-1'

export default function AdminNewsletterSettingsPanel({ onSaved, embedded = false }) {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingSlot, setUploadingSlot] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const res = await settingsService.get()
        const data = res?.data
        if (!cancelled && data) {
          setForm({
            instituteName: data.instituteName || DEFAULT_FORM.instituteName,
            currentVolume: data.currentVolume ?? DEFAULT_FORM.currentVolume,
            currentIssue: data.currentIssue ?? DEFAULT_FORM.currentIssue,
            monthYear: data.monthYear || '',
            coverAccent: data.coverAccent || 'royal-blue',
            coverMode: data.coverMode || 'default',
            coverImageUrl: data.coverImageUrl || '',
            backCoverMode: data.backCoverMode || 'default',
            backCoverImageUrl: data.backCoverImageUrl || '',
            showEditorialPage: data.showEditorialPage !== false,
            showBackCover: data.showBackCover !== false,
            principalName: data.principalName || DEFAULT_FORM.principalName,
            principalTitle: data.principalTitle || DEFAULT_FORM.principalTitle,
            vision: data.vision || DEFAULT_FORM.vision,
            mission: data.mission || DEFAULT_FORM.mission,
            address: data.address || DEFAULT_FORM.address,
            phone: data.phone || DEFAULT_FORM.phone,
            email: data.email || DEFAULT_FORM.email,
            website: data.website || DEFAULT_FORM.website,
            socialLinks: {
              twitter: data.socialLinks?.twitter ?? DEFAULT_FORM.socialLinks.twitter,
              facebook: data.socialLinks?.facebook ?? DEFAULT_FORM.socialLinks.facebook,
              linkedin: data.socialLinks?.linkedin ?? DEFAULT_FORM.socialLinks.linkedin,
              youtube: data.socialLinks?.youtube ?? DEFAULT_FORM.socialLinks.youtube,
            },
            editorialBoard:
              Array.isArray(data.editorialBoard) && data.editorialBoard.length > 0
                ? data.editorialBoard.map((m) => ({ name: m.name || '', role: m.role || '' }))
                : DEFAULT_EDITORIAL_BOARD,
          })
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err.response?.data?.message || 'Could not load newsletter format settings.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const updateMember = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      editorialBoard: prev.editorialBoard.map((m, i) => (i === idx ? { ...m, [field]: value } : m)),
    }))
  }

  const addMember = () => {
    setForm((prev) => ({
      ...prev,
      editorialBoard: [...prev.editorialBoard, { name: '', role: '' }],
    }))
  }

  const removeMember = (idx) => {
    setForm((prev) => ({
      ...prev,
      editorialBoard: prev.editorialBoard.filter((_, i) => i !== idx),
    }))
  }

  const resetToOfficialDefaults = () => {
    setForm(DEFAULT_FORM)
    toast.success('Official BMSIT&M defaults loaded — click Save Settings to apply.')
  }

  const handlePageImageUpload = async (slot, file) => {
    if (!file) return
    setUploadingSlot(slot)
    try {
      const res = await settingsService.uploadPageImage(file)
      const url = res?.data?.url
      if (!url) throw new Error('No image URL returned')
      setForm((prev) =>
        slot === 'cover'
          ? {
              ...prev,
              coverImageUrl: url,
              coverMode: prev.coverMode === 'default' ? 'custom-hero' : prev.coverMode,
            }
          : {
              ...prev,
              backCoverImageUrl: url,
              backCoverMode: prev.backCoverMode === 'default' ? 'custom-photo' : prev.backCoverMode,
            }
      )
      toast.success(
        `${slot === 'cover' ? 'Front page' : 'Last page'} image uploaded. Click Save Settings to apply.`
      )
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not upload page image.')
    } finally {
      setUploadingSlot(null)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const cleanedBoard = form.editorialBoard
        .map((m) => ({ name: m.name.trim(), role: m.role.trim() }))
        .filter((m) => m.name && m.role)

      const payload = {
        ...form,
        currentVolume: Number(form.currentVolume) || 12,
        currentIssue: Number(form.currentIssue) || 1,
        editorialBoard: cleanedBoard,
      }

      const res = await settingsService.update(payload)
      window.dispatchEvent(new CustomEvent('cnms:settings-updated', { detail: res?.data || payload }))
      toast.success('Newsletter format & edition settings saved.')
      if (onSaved) onSaved(res?.data || payload)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save newsletter settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-8 text-center text-sm text-[#667085]">
        Loading newsletter format settings…
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#1B2340]">
              {embedded ? 'Edition & Layout Settings' : 'Newsletter Format & Edition Settings'}
            </h2>
            {!embedded && (
              <p className="text-xs text-[#667085] mt-0.5">
                Changes saved here automatically update live cluster previews, Admin master previews, and generated newsletters.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetToOfficialDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs font-semibold text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <RotateCcw size={13} /> Reset to Official Defaults
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2340] hover:bg-[#29345A] disabled:opacity-50 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              {saving ? 'Saving…' : <><Save size={13} /> Save Settings</>}
            </button>
          </div>
        </div>

        {/* Edition & Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={LABEL_CLASS}>Volume Number</label>
            <input
              type="number"
              min={1}
              value={form.currentVolume}
              onChange={(e) => setForm((p) => ({ ...p, currentVolume: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Issue Number</label>
            <input
              type="number"
              min={1}
              value={form.currentIssue}
              onChange={(e) => setForm((p) => ({ ...p, currentIssue: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Issue Month / Year (Optional)</label>
            <input
              type="text"
              value={form.monthYear}
              onChange={(e) => setForm((p) => ({ ...p, monthYear: e.target.value }))}
              placeholder="Auto (e.g. December 2026)"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Cover Ribbon Theme</label>
            <select
              value={form.coverAccent}
              onChange={(e) => setForm((p) => ({ ...p, coverAccent: e.target.value }))}
              className={INPUT_CLASS}
            >
              <option value="royal-blue">Royal Blue (Official PDF)</option>
              <option value="navy-gold">Navy &amp; Gold</option>
              <option value="emerald">Emerald &amp; Navy</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-[#344054] cursor-pointer">
            <input
              type="checkbox"
              checked={form.showEditorialPage}
              onChange={(e) => setForm((p) => ({ ...p, showEditorialPage: e.target.checked }))}
              className="rounded border-[#D0D5DD] text-[#1B2340] focus:ring-[#C9962C]"
            />
            <span>Include Page 2 (Editorial, Vision/Mission &amp; Contents Table)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#344054] cursor-pointer">
            <input
              type="checkbox"
              checked={form.showBackCover}
              onChange={(e) => setForm((p) => ({ ...p, showBackCover: e.target.checked }))}
              className="rounded border-[#D0D5DD] text-[#1B2340] focus:ring-[#C9962C]"
            />
            <span>Include Back Cover Page</span>
          </label>
        </div>
      </div>

      {/* Front Page & Last Page Design / Upload */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="border-b border-[#EAECF0] pb-2">
          <h3 className="text-sm font-semibold text-[#1B2340]">
            Front Page (Cover) &amp; Last Page (Back Cover) Format
          </h3>
          <p className="text-xs text-[#667085] mt-0.5">
            Choose the official BMSIT&amp;M layout, swap the cover/back photos, or upload full custom page artwork.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Front Page */}
          <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFD] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#1B2340]">
                Front Page (Page 1)
              </span>
              {form.coverImageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, coverMode: 'default', coverImageUrl: '' }))
                  }
                  className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  Use Default Cover
                </button>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Front Page Mode</label>
              <select
                value={form.coverMode}
                onChange={(e) => setForm((p) => ({ ...p, coverMode: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="default">Official BMSIT Cover Design (Default)</option>
                <option value="custom-hero">BMSIT Header &amp; Ribbon + Custom Cover Image</option>
                <option value="full-page">Full Custom Front Page Image (Replaces Page 1)</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-24 h-32 rounded-lg border border-[#D0D5DD] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                {form.coverImageUrl ? (
                  <img
                    src={photoSrc(form.coverImageUrl)}
                    alt="Front page preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={BMS_CAMPUS_PHOTO_DATA_URL}
                    alt="Default front page"
                    className="w-full h-full object-cover opacity-85"
                  />
                )}
              </div>

              <div className="space-y-2 flex-1 min-w-0">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2340] hover:bg-[#29345A] text-white text-xs font-semibold cursor-pointer">
                  <Upload size={13} />
                  {uploadingSlot === 'cover' ? 'Uploading…' : 'Upload Front Page Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingSlot !== null}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      handlePageImageUpload('cover', f)
                    }}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-[#667085] leading-relaxed">
                  Supports JPG, PNG, or WEBP. Recommended A4 portrait ratio for Full Custom Front Page.
                </p>
              </div>
            </div>
          </div>

          {/* Last Page */}
          <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFD] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#1B2340]">
                Last Page (Back Cover)
              </span>
              {form.backCoverImageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, backCoverMode: 'default', backCoverImageUrl: '' }))
                  }
                  className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  Use Default Back Cover
                </button>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Last Page Mode</label>
              <select
                value={form.backCoverMode}
                onChange={(e) => setForm((p) => ({ ...p, backCoverMode: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="default">Official BMSIT Campus &amp; Contact Footer (Default)</option>
                <option value="custom-photo">Custom Photo + BMSIT Contact &amp; QR Footer</option>
                <option value="full-page">Full Custom Last Page Image (Replaces Back Cover)</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-24 h-32 rounded-lg border border-[#D0D5DD] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                {form.backCoverImageUrl ? (
                  <img
                    src={photoSrc(form.backCoverImageUrl)}
                    alt="Last page preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={BACKCOVER_PHOTO_DATA_URL}
                    alt="Default back cover"
                    className="w-full h-full object-cover opacity-85"
                  />
                )}
              </div>

              <div className="space-y-2 flex-1 min-w-0">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2340] hover:bg-[#29345A] text-white text-xs font-semibold cursor-pointer">
                  <Upload size={13} />
                  {uploadingSlot === 'backcover' ? 'Uploading…' : 'Upload Last Page Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingSlot !== null}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      handlePageImageUpload('backcover', f)
                    }}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-[#667085] leading-relaxed">
                  {form.showBackCover
                    ? 'Displayed at the end of every preview and published newsletter.'
                    : 'Note: "Include Back Cover Page" above is currently unchecked.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Institutional Details, Vision/Mission & Principal */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-semibold text-[#1B2340] border-b border-[#EAECF0] pb-2">
          Institute, Principal &amp; Vision / Mission
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={LABEL_CLASS}>Institute Name</label>
            <input
              type="text"
              required
              value={form.instituteName}
              onChange={(e) => setForm((p) => ({ ...p, instituteName: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Principal Name</label>
            <input
              type="text"
              value={form.principalName}
              onChange={(e) => setForm((p) => ({ ...p, principalName: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Principal Title</label>
            <input
              type="text"
              value={form.principalTitle}
              onChange={(e) => setForm((p) => ({ ...p, principalTitle: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Vision</label>
            <textarea
              rows={3}
              value={form.vision}
              onChange={(e) => setForm((p) => ({ ...p, vision: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Mission</label>
            <textarea
              rows={3}
              value={form.mission}
              onChange={(e) => setForm((p) => ({ ...p, mission: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      {/* Contact & Social */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-semibold text-[#1B2340] border-b border-[#EAECF0] pb-2">
          Contact &amp; Social Media Links
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Campus Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Website</label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Twitter / X</label>
            <input
              type="text"
              value={form.socialLinks.twitter}
              onChange={(e) =>
                setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, twitter: e.target.value } }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Facebook</label>
            <input
              type="text"
              value={form.socialLinks.facebook}
              onChange={(e) =>
                setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, facebook: e.target.value } }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>LinkedIn</label>
            <input
              type="text"
              value={form.socialLinks.linkedin}
              onChange={(e) =>
                setForm((p) => ({ ...p, socialLinks: { ...p.socialLinks, linkedin: e.target.value } }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      {/* Editorial Board */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-2">
          <div>
            <h3 className="text-sm font-semibold text-[#1B2340]">Editorial Board Members</h3>
            <p className="text-xs text-[#667085]">Displayed inside the Editorial Board box on Page 2.</p>
          </div>
          <button
            type="button"
            onClick={addMember}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D0D5DD] text-xs font-semibold text-[#1B2340] hover:bg-[#F9FAFB] cursor-pointer"
          >
            <Plus size={13} /> Add Member
          </button>
        </div>

        <div className="space-y-2">
          {form.editorialBoard.map((member, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
              <input
                type="text"
                placeholder="Name (e.g. Dr. Ambika R)"
                value={member.name}
                onChange={(e) => updateMember(idx, 'name', e.target.value)}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                placeholder="Role / USN (e.g. Dean (Students' Welfare) or 1BY23CS260)"
                value={member.role}
                onChange={(e) => updateMember(idx, 'role', e.target.value)}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => removeMember(idx)}
                title="Remove member"
                className="p-2 rounded-lg border border-[#FECDCA] text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer justify-self-start sm:justify-self-auto"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1B2340] hover:bg-[#29345A] disabled:opacity-50 text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            {saving ? 'Saving…' : <><Check size={14} /> Save Format Settings</>}
          </button>
        </div>
      </div>
    </form>
  )
}
