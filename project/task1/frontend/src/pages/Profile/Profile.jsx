import { useState, useEffect } from 'react';
import { User, MapPin, Thermometer, Lock, AlertTriangle, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import useProjectStore from '../../store/projectStore';
import useClimateDetect from '../../hooks/useClimateDetect';
import api from '../../services/api';

const CLIMATE_ZONES = ['tropical', 'arid', 'temperate', 'continental', 'polar'];
const CLIMATE_INFO = {
  tropical: { icon: '🌴', desc: 'Hot & humid year-round' },
  arid: { icon: '🏜️', desc: 'Dry, low rainfall, hot days' },
  temperate: { icon: '🌿', desc: 'Mild seasons, moderate rainfall' },
  continental: { icon: '❄️', desc: 'Cold winters, hot summers' },
  polar: { icon: '🌨️', desc: 'Very cold, limited growing season' },
};
const DESIGN_STYLES = ['cottage', 'modern', 'tropical', 'minimal'];

export default function Profile() {
  const { user, updateProfile, logout } = useAuthStore();
  const { stats, fetchProjects, fetchStats } = useProjectStore();

  const [form, setForm] = useState({
    name: '',
    location: '',
    climateZone: 'temperate',
    designStyle: 'modern',
  });
  const [saving, setSaving] = useState(false);

  /* Change password */
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  /* Danger zone */
  const [deleteInput, setDeleteInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    fetchProjects();
    fetchStats();
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        location: user.location || '',
        climateZone: user.climateZone || 'temperate',
        designStyle: user.designStyle || 'modern',
      });
    }
  }, [user]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Auto-detect climate zone from location — but only once the user actually
  // edits the location field here, since this form loads pre-filled with the
  // user's existing saved values and shouldn't silently override them on open.
  const [zoneTouched, setZoneTouched] = useState(false);
  const [locationTouched, setLocationTouched] = useState(false);
  const { detecting, detected, error: detectError } = useClimateDetect(form.location);

  useEffect(() => {
    if (detected && locationTouched && !zoneTouched) {
      setForm((f) => ({ ...f, climateZone: detected.climateZone }));
    }
  }, [detected, locationTouched, zoneTouched]);

  const setLocation = (e) => {
    setLocationTouched(true);
    set('location')(e);
  };

  const setClimateZone = (e) => {
    setZoneTouched(true);
    set('climateZone')(e);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const validatePw = () => {
    const e = {};
    if (!pwForm.oldPassword) e.oldPassword = 'Current password is required';
    if (!pwForm.newPassword) e.newPassword = 'New password is required';
    else if (pwForm.newPassword.length < 8) e.newPassword = 'Min. 8 characters';
    if (pwForm.newPassword !== pwForm.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setPwErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!validatePw()) return;
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', {
        oldPassword: pwForm.oldPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password changed successfully!');
      setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteInput !== 'DELETE') {
      toast.error('Type DELETE to confirm');
      return;
    }
    setDeletingAccount(true);
    try {
      await api.delete('/auth/account');
      toast.success('Account deleted');
      logout();
    } catch {
      toast.error('Failed to delete account. Please try again.');
      setDeletingAccount(false);
    }
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  const completedCount = stats?.byStatus?.find((s) => s._id === 'completed')?.count ?? 0;
  const inProgressCount = stats?.byStatus?.find((s) => s._id === 'in-progress')?.count ?? 0;
  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="max-w-2xl space-y-6">

      {/* Profile header */}
      <div className="card p-6">
        <div className="flex items-center gap-5 mb-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-slate-800 truncate">{user?.name}</h2>
            <p className="text-sm text-slate-400 truncate">{user?.email}</p>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {joinDate && (
                <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                  Joined {joinDate}
                </span>
              )}
              <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full capitalize font-medium">
                {CLIMATE_INFO[form.climateZone]?.icon} {form.climateZone} zone
              </span>
            </div>
          </div>
        </div>

        {/* Mini project stats */}
        <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl">
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-800">{stats?.total ?? 0}</p>
            <p className="text-xs text-slate-400 mt-0.5">Total</p>
          </div>
          <div className="text-center border-x border-slate-200">
            <p className="text-2xl font-bold text-blue-600">{inProgressCount}</p>
            <p className="text-xs text-slate-400 mt-0.5">In Progress</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">{completedCount}</p>
            <p className="text-xs text-slate-400 mt-0.5">Completed</p>
          </div>
        </div>
      </div>

      {/* Edit profile */}
      <div className="card p-6">
        <h3 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
          <User size={16} className="text-green-600" /> Profile Details
        </h3>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Display name
            </label>
            <input
              required
              value={form.name}
              onChange={set('name')}
              className="input"
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              <MapPin size={13} className="inline mr-1" />
              Location
            </label>
            <input
              value={form.location}
              onChange={setLocation}
              className="input"
              placeholder="e.g. London, UK"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-slate-700">
                <Thermometer size={13} className="inline mr-1" />
                Climate Zone
              </label>
              {detecting && (
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Loader2 size={11} className="animate-spin" /> Detecting…
                </span>
              )}
              {!detecting && detected && locationTouched && !zoneTouched && (
                <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                  <MapPin size={11} /> Detected from location
                </span>
              )}
              {!detecting && detectError && locationTouched && (
                <span className="text-xs text-amber-600">{detectError}</span>
              )}
            </div>
            <select value={form.climateZone} onChange={setClimateZone} className="input">
              {CLIMATE_ZONES.map((z) => (
                <option key={z} value={z}>
                  {CLIMATE_INFO[z]?.icon} {z.charAt(0).toUpperCase() + z.slice(1)} — {CLIMATE_INFO[z]?.desc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Preferred Design Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {DESIGN_STYLES.map((style) => (
                <label
                  key={style}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-all capitalize text-sm ${
                    form.designStyle === style
                      ? 'border-green-500 bg-green-50 text-green-800 font-medium'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="designStyle"
                    value={style}
                    checked={form.designStyle === style}
                    onChange={set('designStyle')}
                    className="sr-only"
                  />
                  {style === 'cottage' && '🌸'}
                  {style === 'modern' && '🏗️'}
                  {style === 'tropical' && '🌴'}
                  {style === 'minimal' && '⬜'}
                  {' '}{style}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Saving…
              </>
            ) : (
              <>
                <CheckCircle size={14} /> Save Changes
              </>
            )}
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="card p-6">
        <h3 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
          <Lock size={16} className="text-green-600" /> Change Password
        </h3>

        <form onSubmit={handleChangePassword} className="space-y-4" noValidate>
          {[
            { field: 'oldPassword', label: 'Current password', show: showOld, toggle: () => setShowOld((v) => !v) },
            { field: 'newPassword', label: 'New password', show: showNew, toggle: () => setShowNew((v) => !v) },
            { field: 'confirmPassword', label: 'Confirm new password', show: showNew, toggle: () => setShowNew((v) => !v) },
          ].map(({ field, label, show, toggle }) => (
            <div key={field}>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={pwForm[field]}
                  onChange={(e) => {
                    setPwForm((f) => ({ ...f, [field]: e.target.value }));
                    if (pwErrors[field]) setPwErrors((er) => ({ ...er, [field]: undefined }));
                  }}
                  className={`input pr-11 ${pwErrors[field] ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={toggle}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {show ? '🙈' : '👁️'}
                </button>
              </div>
              {pwErrors[field] && (
                <p className="text-xs text-red-500 mt-1">{pwErrors[field]}</p>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={savingPw}
            className="btn-primary flex items-center gap-2 disabled:opacity-60"
          >
            {savingPw ? (
              <><Loader2 size={14} className="animate-spin" /> Changing…</>
            ) : (
              'Change Password'
            )}
          </button>
        </form>
      </div>

      {/* Danger zone */}
      <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-6">
        <h3 className="font-bold text-red-700 mb-1 flex items-center gap-2">
          <AlertTriangle size={16} /> Danger Zone
        </h3>
        <p className="text-sm text-red-600 mb-4">
          Permanently delete your account and all associated projects. This action cannot be undone.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <input
            value={deleteInput}
            onChange={(e) => setDeleteInput(e.target.value)}
            className="input border-red-300 focus:ring-red-400 w-40 text-sm"
            placeholder='Type "DELETE"'
          />
          <button
            onClick={handleDeleteAccount}
            disabled={deleteInput !== 'DELETE' || deletingAccount}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {deletingAccount ? (
              <><Loader2 size={13} className="animate-spin" /> Deleting…</>
            ) : (
              'Delete Account'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
