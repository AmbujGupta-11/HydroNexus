import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import type { LeakRecord } from '../../../shared/types';
import { apiFetch } from '../../api';
import { StatusChip } from '../SharedPanels';

interface ReportLeakSectionProps {
  hostels: string[];
  defaultHostel?: string | null;
  leaks: LeakRecord[];
  onLeakSubmitted: () => void;
}

export const ReportLeakSection: React.FC<ReportLeakSectionProps> = ({
  hostels,
  defaultHostel,
  leaks,
  onLeakSubmitted,
}) => {
  const [hostel, setHostel] = useState(defaultHostel || hostels[0] || '');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<{
    hostel?: string;
    location?: string;
    description?: string;
    photo?: string;
  }>({});
  const [serverMessage, setServerMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setPhoto(null);
      setErrors((prev) => ({ ...prev, photo: undefined }));
      return;
    }
    if (!file.type.startsWith('image/')) {
      setPhoto(null);
      setErrors((prev) => ({ ...prev, photo: 'Only image files (JPG, PNG, WEBP, GIF) are allowed.' }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhoto(null);
      setErrors((prev) => ({ ...prev, photo: 'Photo must be 2 MB or smaller.' }));
      return;
    }
    setPhoto(file);
    setErrors((prev) => ({ ...prev, photo: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerMessage(null);
    const nextErrors: typeof errors = {};

    if (!hostel) {
      nextErrors.hostel = 'Please select a hostel or block.';
    }
    if (!location.trim() || location.trim().length < 4) {
      nextErrors.location = 'Exact location (block, floor, room or area) is required (min 4 chars).';
    }
    if (!description.trim() || description.trim().length < 15) {
      nextErrors.description = 'Description must be at least 15 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('hostel', hostel);
      formData.append('location', location.trim());
      formData.append('description', description.trim());
      if (photo) {
        formData.append('photo', photo);
      }
      const res = await apiFetch<{ message: string; pointsEarned: number }>('/api/leaks', {
        method: 'POST',
        body: formData,
      });
      setLocation('');
      setDescription('');
      setPhoto(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setServerMessage({
        type: 'ok',
        text: `${res.message}${res.pointsEarned > 0 ? ` (+${res.pointsEarned} points)` : ''}`,
      });
      onLeakSubmitted();
    } catch (err) {
      setServerMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit leak report.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <h2 className="font-display text-lg font-bold text-[#0B2545]">
          Report a Visible Water Leak
        </h2>
        <p className="text-sm text-[#3B5A7A] mt-1">
          Reports start as <span className="font-semibold text-[#A2462C]">Pending</span> and go
          directly to the hostel warden for repair assignment.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {serverMessage && (
            <div
              role="status"
              className={`p-3.5 rounded-lg text-sm ${
                serverMessage.type === 'ok'
                  ? 'bg-[#DDF2EA] text-[#1C6B51]'
                  : 'bg-[#FCE6DF] text-[#A2462C]'
              }`}
            >
              {serverMessage.text}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="leak-hostel"
                className="block text-sm font-medium text-[#0B2545] mb-1.5"
              >
                Hostel / Campus Block
              </label>
              <select
                id="leak-hostel"
                value={hostel}
                onChange={(e) => setHostel(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
              >
                <option value="">Select hostel...</option>
                {hostels.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              {errors.hostel && (
                <p className="text-xs text-[#A2462C] mt-1">{errors.hostel}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="leak-location"
                className="block text-sm font-medium text-[#0B2545] mb-1.5"
              >
                Location (Block, Floor, Room or Area)
              </label>
              <input
                id="leak-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Block A, 2nd Floor, Basin #4"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
              />
              {errors.location && (
                <p className="text-xs text-[#A2462C] mt-1">{errors.location}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="leak-description"
              className="block text-sm font-medium text-[#0B2545] mb-1.5"
            >
              Description of the Leak
            </label>
            <textarea
              id="leak-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what is leaking, how fast it drips, and whether a valve is jammed..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
            />
            {errors.description && (
              <p className="text-xs text-[#A2462C] mt-1">{errors.description}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="leak-photo"
              className="block text-sm font-medium text-[#0B2545] mb-1.5"
            >
              Optional Photo (Image files only, max 2 MB)
            </label>
            <label
              htmlFor="leak-photo"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B2545] bg-[#E3F4F7] hover:bg-[#8EE3EF]/40 border border-[rgba(11,37,69,0.14)] rounded-lg cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#1D9FB8]" aria-hidden="true" />
              <span>{photo ? photo.name : 'Choose leak image...'}</span>
            </label>
            <input
              ref={fileInputRef}
              id="leak-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="sr-only"
            />
            {errors.photo && (
              <p className="text-xs text-[#A2462C] mt-1">{errors.photo}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting report...' : 'Submit Leak Report'}
          </button>
        </form>
      </div>

      {/* Reporter's Own Leak Reports */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <h3 className="font-display text-base font-bold text-[#0B2545]">
          Your Reported Leaks ({leaks.length})
        </h3>
        {leaks.length === 0 ? (
          <p className="text-sm text-[#5C7893] mt-3">
            You have not submitted any leak reports yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {leaks.map((leak) => (
              <div
                key={leak.id}
                className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-[#E3F4F7]/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-[#5C7893]">
                    <span className="font-mono font-semibold text-[#0B2545]">
                      #{leak.id}
                    </span>{' '}
                    · <span>{leak.hostel}</span> ·{' '}
                    <span className="font-mono tabular-nums">{leak.created_at}</span>
                  </div>
                  <StatusChip label={leak.status} />
                </div>
                <h4 className="font-display text-sm font-bold text-[#0B2545] mt-1.5">
                  {leak.location}
                </h4>
                <p className="text-sm text-[#3B5A7A] mt-1">{leak.description}</p>
                {leak.assigned_to_name && (
                  <p className="text-xs text-[#5C7893] mt-2">
                    Assigned to: <span className="font-semibold text-[#0B2545]">{leak.assigned_to_name}</span>
                  </p>
                )}
                {leak.repair_notes && (
                  <p className="text-xs text-[#3B5A7A] mt-1">
                    Repair notes: {leak.repair_notes}
                  </p>
                )}
                {(leak.photo_path || leak.after_photo_path) && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {leak.photo_path && (
                      <div>
                        <p className="text-[11px] text-[#5C7893] mb-1">Reported photo</p>
                        <img
                          src={leak.photo_path}
                          alt={`Reported leak at ${leak.location}`}
                          className="w-28 h-20 object-cover rounded border border-[rgba(11,37,69,0.14)]"
                        />
                      </div>
                    )}
                    {leak.after_photo_path && (
                      <div>
                        <p className="text-[11px] text-[#1C6B51] mb-1">After-repair photo</p>
                        <img
                          src={leak.after_photo_path}
                          alt={`Resolved repair at ${leak.location}`}
                          className="w-28 h-20 object-cover rounded border border-[#1C6B51]/30"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
