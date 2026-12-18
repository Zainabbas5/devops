import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import api from '../../services/api';
import PlantCard from './PlantCard';

export default function RecommendationsPanel({ climateZone, onClose }) {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/plants/recommendations', { params: { climateZone } })
      .then(({ data }) => { setPlants(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [climateZone]);

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-emerald-900">Recommended for Your Lawn</h3>
          <p className="text-sm text-emerald-700">
            Based on your climate zone:{' '}
            <span className="font-semibold capitalize">{climateZone || 'temperate'}</span>
          </p>
        </div>
        <button onClick={onClose} className="text-emerald-600 hover:text-emerald-900">
          <X size={18} />
        </button>
      </div>

      {loading ? (
        <p className="text-emerald-600 text-sm">Finding recommendations...</p>
      ) : plants.length === 0 ? (
        <p className="text-emerald-600 text-sm">No recommendations found for your zone.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {plants.slice(0, 8).map((plant) => (
            <PlantCard key={plant._id} plant={plant} />
          ))}
        </div>
      )}
    </div>
  );
}
