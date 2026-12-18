import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sprout, Loader2, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import useClimateDetect from '../../hooks/useClimateDetect';

const CLIMATE_ZONES = [
  { value: 'tropical', label: '🌴 Tropical', desc: 'Hot & humid' },
  { value: 'arid', label: '🏜️ Arid', desc: 'Dry & hot' },
  { value: 'temperate', label: '🌿 Temperate', desc: 'Mild seasons' },
  { value: 'continental', label: '❄️ Continental', desc: 'Cold winters' },
  { value: 'polar', label: '🌨️ Polar', desc: 'Very cold' },
];

export default function Register() {
  const navigate = useNavigate();
  const { register, loading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    location: '',
    climateZone: 'temperate',
  });
  const [errors, setErrors] = useState({});

  // Auto-detect climate zone from location, unless the user already picked one by hand.
  const [zoneTouched, setZoneTouched] = useState(false);
  const { detecting, detected, error: detectError } = useClimateDetect(form.location);

  useEffect(() => {
    if (detected && !zoneTouched) {
      setForm((f) => ({ ...f, climateZone: detected.climateZone }));
    }
  }, [detected, zoneTouched]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.email) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      await register(form);
      toast.success('Account created! Welcome to Lawn Designer.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  const set = (field) => (e) => {
    if (field === 'climateZone') setZoneTouched(true);
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ animation: 'fadeIn 0.4s ease-out' }}
    >
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-2/5 bg-gradient-to-br from-emerald-800 via-green-700 to-green-600 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-80 h-80 bg-white/5 rounded-full" />
          <div className="absolute bottom-10 -right-16 w-56 h-56 bg-white/5 rounded-full" />
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-white/5" />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Sprout size={20} className="text-white" />
          </div>
          <p className="text-white font-bold text-lg">Lawn Designer</p>
        </div>

        <div className="relative">
          <h2 className="text-white font-bold text-3xl leading-snug mb-4">
            Start designing<br />your dream lawn
          </h2>
          <p className="text-green-200 text-sm leading-relaxed">
            Join homeowners who use Lawn Designer to plan, visualise, and estimate their perfect outdoor space.
          </p>
        </div>

        <div className="relative grid grid-cols-2 gap-3">
          {[
            { num: '35+', label: 'Plants in catalog' },
            { num: '∞', label: 'Design elements' },
            { num: '5', label: 'Climate zones' },
            { num: 'Free', label: 'Always' },
          ].map((s) => (
            <div key={s.label} className="bg-white/10 rounded-xl p-3">
              <p className="text-white font-bold text-xl">{s.num}</p>
              <p className="text-green-200 text-xs">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50 overflow-y-auto">
        <div className="w-full max-w-sm py-4">
          <div className="flex items-center gap-2.5 mb-7 lg:hidden">
            <div className="w-9 h-9 bg-green-600 rounded-xl flex items-center justify-center">
              <Sprout size={17} className="text-white" />
            </div>
            <p className="font-bold text-slate-800">Lawn Designer</p>
          </div>

          <h1 className="text-2xl font-bold text-slate-800 mb-1">Create account</h1>
          <p className="text-slate-500 text-sm mb-6">Set up your account to get started</p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Full name <span className="text-red-500">*</span>
              </label>
              <input
                value={form.name}
                onChange={set('name')}
                className={`input ${errors.name ? 'border-red-400 focus:ring-red-400' : ''}`}
                placeholder="John Smith"
                autoComplete="name"
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                className={`input ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={set('password')}
                  className={`input pr-11 ${errors.password ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Location <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                value={form.location}
                onChange={set('location')}
                className="input"
                placeholder="e.g. London, UK"
              />
            </div>

            {/* Climate zone */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-semibold text-slate-700">
                  Climate zone
                </label>
                {detecting && (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Loader2 size={11} className="animate-spin" /> Detecting…
                  </span>
                )}
                {!detecting && detected && !zoneTouched && (
                  <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                    <MapPin size={11} /> Detected from location
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mb-2">
                {detectError || 'Used for personalised plant recommendations'}
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {CLIMATE_ZONES.map((z) => (
                  <label
                    key={z.value}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                      form.climateZone === z.value
                        ? 'border-green-500 bg-green-50 text-green-800'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="climateZone"
                      value={z.value}
                      checked={form.climateZone === z.value}
                      onChange={set('climateZone')}
                      className="sr-only"
                    />
                    <span className="text-sm font-medium">{z.label}</span>
                    <span className="text-xs text-slate-400 ml-auto">{z.desc}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Creating account…
                </>
              ) : (
                'Create account'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-green-600 font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
