import { useEffect, useRef, useState } from 'react';
import api from '../services/api';

/* Debounced (600ms) climate-zone lookup from a free-text location string.
   Calls GET /api/climate?location=... and returns the latest result.
   Detection only *suggests* a zone — callers decide whether to apply it,
   so a manual pick by the user is never silently overwritten. */
export default function useClimateDetect(location) {
  const [detecting, setDetecting] = useState(false);
  const [detected, setDetected] = useState(null); // { latitude, longitude, climateZone }
  const [error, setError] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    clearTimeout(timerRef.current);
    setError('');

    if (!location || location.trim().length < 2) {
      setDetected(null);
      return;
    }

    timerRef.current = setTimeout(async () => {
      setDetecting(true);
      try {
        const { data } = await api.get('/climate', { params: { location } });
        setDetected(data);
      } catch (err) {
        setDetected(null);
        setError(err.response?.data?.message || 'Could not detect climate zone — please pick one manually');
      } finally {
        setDetecting(false);
      }
    }, 600);

    return () => clearTimeout(timerRef.current);
  }, [location]);

  return { detecting, detected, error };
}
