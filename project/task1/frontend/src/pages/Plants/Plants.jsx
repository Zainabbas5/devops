import { useEffect, useRef, useState } from 'react';
import { Search, X, Send, Bot, ChevronRight } from 'lucide-react';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';
import PlantCard from './PlantCard';

const CATEGORIES = ['all', 'tree', 'shrub', 'flower', 'grass', 'groundcover', 'climber', 'water-plant'];
const SUN_OPTIONS = [
  { value: 'full-sun',      label: '☀️ Full Sun' },
  { value: 'partial-shade', label: '⛅ Partial Shade' },
  { value: 'full-shade',    label: '🌥️ Full Shade' },
];
const WATER_OPTIONS = [
  { value: 'low',      label: '💧 Low' },
  { value: 'moderate', label: '💧 Moderate' },
  { value: 'high',     label: '💧 High' },
];

const CHAT_SUGGESTIONS = [
  'What plants grow well in tropical climate?',
  'How do I care for roses?',
  'Which plants need low water?',
  'Best ground cover for shady areas?',
];

/* ─── Main page ──────────────────────────────────────────────────── */

export default function Plants() {
  const { user } = useAuthStore();
  const [plants, setPlants] = useState([]);
  const [recommendedPlants, setRecommendedPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sun, setSun] = useState('');
  const [water, setWater] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

  const hasFilters = category !== 'all' || sun || water || search;

  const fetchPlants = async () => {
    setLoading(true);
    try {
      const params = {};
      if (category !== 'all') params.category = category;
      if (sun) params.sunRequirement = sun;
      if (water) params.waterNeeds = water;
      if (search) params.search = search;
      const { data } = await api.get('/plants', { params });
      setPlants(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.climateZone) return;
    api.get('/plants').then(({ data }) => {
      const recs = data
        .filter((p) => (p.climateZones || []).includes(user.climateZone))
        .slice(0, 4);
      setRecommendedPlants(recs);
    }).catch(() => {});
  }, [user?.climateZone]);

  useEffect(() => { fetchPlants(); }, [category, sun, water]);

  const clearFilters = () => {
    setSun(''); setWater(''); setCategory('all'); setSearch('');
  };

  const handleSearch = (e) => { e.preventDefault(); fetchPlants(); };

  return (
    /* Outer flex: catalogue on left, chat panel slides in on right */
    <div className="flex gap-4 items-start">

      {/* ── Main catalogue content ──────────────────────────────────── */}
      <div className="flex-1 min-w-0 space-y-5">

        {/* Page header + AI toggle */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="font-bold text-slate-800 text-lg">Plant Catalog</h1>
            <p className="text-xs text-slate-500 mt-0.5">Browse and filter plants for your lawn</p>
          </div>
          <button
            onClick={() => setChatOpen((c) => !c)}
            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition-all ${
              chatOpen
                ? 'bg-green-600 text-white shadow-sm'
                : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
            }`}
          >
            <Bot size={15} />
            {chatOpen ? 'Close AI' : 'Ask Plant AI 🤖'}
            {!chatOpen && <ChevronRight size={13} />}
          </button>
        </div>

        {/* Recommended for you */}
        {!hasFilters && recommendedPlants.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">🌿</span>
              <h2 className="font-bold text-slate-800">
                Recommended for{' '}
                <span className="text-green-600 capitalize">{user?.climateZone}</span>{' '}
                climate
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recommendedPlants.map((plant) => (
                <PlantCard key={plant._id} plant={plant} />
              ))}
            </div>
            <hr className="mt-5 border-slate-200" />
          </div>
        )}

        {/* Filters */}
        <div className="card p-4 space-y-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search plants by name..."
                className="input pl-9"
              />
            </div>
            <button type="submit" className="btn-primary px-4 py-2 text-sm">Search</button>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-secondary px-3 py-2 text-sm flex items-center gap-1.5 text-slate-500"
              >
                <X size={13} /> Clear
              </button>
            )}
          </form>

          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide mr-1">Type:</span>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all capitalize ${
                  category === c ? 'bg-green-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c === 'all' ? 'All' : c}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide mr-1">Sun:</span>
            {SUN_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setSun(sun === value ? '' : value)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  sun === value ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                }`}
              >
                {label}
              </button>
            ))}
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide ml-3 mr-1">Water:</span>
            {WATER_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setWater(water === value ? '' : value)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  water === value ? 'bg-sky-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Results count */}
        <p className="text-sm text-slate-500">
          {loading ? 'Loading…' : `${plants.length} plant${plants.length !== 1 ? 's' : ''} found`}
        </p>

        {/* Plant grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="card overflow-hidden">
                <div className="h-16 bg-slate-100 animate-pulse" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
                  <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2" />
                  <div className="h-8 bg-slate-100 rounded animate-pulse mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : plants.length === 0 ? (
          <div className="card p-14 text-center">
            <div className="text-5xl mb-4">🔍</div>
            <p className="font-semibold text-slate-600 mb-1">No plants found</p>
            <p className="text-slate-400 text-sm mb-4">Try adjusting your search or filters</p>
            <button onClick={clearFilters} className="btn-secondary text-sm px-4 py-2">
              Clear filters
            </button>
          </div>
        ) : (
          <div className={`grid gap-4 ${
            chatOpen
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}>
            {plants.map((plant) => (
              <PlantCard key={plant._id} plant={plant} />
            ))}
          </div>
        )}
      </div>

      {/* ── Plant AI chat panel ─────────────────────────────────────── */}
      {chatOpen && (
        <PlantChatPanel onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
}

/* ─── Plant AI Chat Panel ────────────────────────────────────────── */

function PlantChatPanel({ onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  /* Auto-scroll to bottom on new messages or typing indicator */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typing]);

  /* Focus input on open */
  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 80);
  }, []);

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed || typing) return;

    const userMsg = { role: 'user', content: trimmed, id: Date.now() };
    setMessages((prev) => [...prev, userMsg].slice(-10));
    setInput('');
    setTyping(true);

    try {
      const history = messages
        .slice(-8)
        .map(({ role, content }) => ({ role, content }));

      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        history,
      });

      const aiMsg = { role: 'assistant', content: data.reply, id: Date.now() + 1 };
      setMessages((prev) => [...prev, aiMsg].slice(-10));
    } catch (err) {
      const errText = err.response?.data?.message || 'Something went wrong. Please try again.';
      const errMsg = { role: 'assistant', content: errText, id: Date.now() + 1, isError: true };
      setMessages((prev) => [...prev, errMsg].slice(-10));
    } finally {
      setTyping(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(); };

  return (
    <div
      className="w-80 flex-shrink-0 flex flex-col rounded-2xl border border-slate-200 shadow-xl bg-white overflow-hidden sticky top-0"
      style={{ height: 'calc(100vh - 112px)', minHeight: '480px' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-700 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center text-lg">
            🌿
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">Plant Care AI</p>
            <p className="text-green-200 text-xs">Ask anything about plants</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-white/70 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/15"
          aria-label="Close chat"
        >
          <X size={15} />
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/50">

        {messages.length === 0 ? (
          /* Starter suggestions */
          <div className="space-y-2 pt-1">
            <div className="text-center mb-4">
              <div className="text-3xl mb-2">🌱</div>
              <p className="text-xs font-semibold text-slate-600">Plant Care Assistant</p>
              <p className="text-xs text-slate-400 mt-0.5">Ask me anything about plants, lawn care, or landscaping!</p>
            </div>
            <p className="text-xs text-slate-400 font-medium mb-2">Try asking:</p>
            {CHAT_SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="w-full text-left text-xs bg-white hover:bg-green-50 text-slate-700 hover:text-green-700 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-green-200 transition-all leading-snug shadow-sm"
              >
                {s}
              </button>
            ))}
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* AI avatar */}
              {msg.role === 'assistant' && (
                <div className="w-6 h-6 rounded-full bg-green-100 border border-green-200 flex items-center justify-center text-sm flex-shrink-0 mb-0.5">
                  🌿
                </div>
              )}
              {/* Bubble */}
              <div
                className={`max-w-[82%] px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-green-600 text-white rounded-2xl rounded-br-sm shadow-sm'
                    : msg.isError
                      ? 'bg-red-50 text-red-700 border border-red-200 rounded-2xl rounded-bl-sm'
                      : 'bg-white text-slate-700 border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {/* Typing indicator */}
        {typing && (
          <div className="flex items-end gap-2">
            <div className="w-6 h-6 rounded-full bg-green-100 border border-green-200 flex items-center justify-center text-sm flex-shrink-0">
              🌿
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-sm flex gap-1.5 items-center">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.18}s`, animationDuration: '0.7s' }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Scroll anchor — always at bottom */}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 px-3 py-3 border-t border-slate-200 bg-white">
        {/* Quick suggestion chips after first exchange */}
        {messages.length > 0 && messages.length < 4 && (
          <div className="flex gap-1.5 mb-2 flex-wrap">
            {['Care tips', 'Water needs', 'Companion plants'].map((chip) => (
              <button
                key={chip}
                onClick={() => sendMessage(chip)}
                disabled={typing}
                className="text-[10px] px-2 py-1 bg-green-50 hover:bg-green-100 text-green-700 border border-green-100 rounded-full transition-colors disabled:opacity-40 font-medium"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about plant care…"
            disabled={typing}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-green-400 focus:bg-white transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || typing}
            className="w-9 h-9 bg-green-600 hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0 shadow-sm"
            aria-label="Send message"
          >
            <Send size={14} />
          </button>
        </form>
        <p className="text-center text-[10px] text-slate-300 mt-1.5">
          Powered by Groq AI · Lawn Designer
        </p>
      </div>
    </div>
  );
}
