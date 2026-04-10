import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowRight, PlusCircle, Settings, X, Loader2 } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { Venue } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { useVenue } from '../context/VenueContext';
import { venueService } from '../shared/data/venues';
import type { Venue as DbVenue } from '../shared/domain/types';

function toUiVenue(v: DbVenue): Venue {
  return {
    id: v.id,
    name: v.name,
    location: v.description ?? '',
    status: v.status,
    image: v.imageUrl ?? '',
  };
}

interface CoordForm {
  address: string;
  lat: string;
  lng: string;
}

export const VenueSelection: React.FC = () => {
  const navigate = useNavigate();
  const { setSelectedVenue } = useVenue();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [rawVenues, setRawVenues] = useState<DbVenue[]>([]);
  const [loadingVenues, setLoadingVenues] = useState(true);

  // ── Coord editing modal ──────────────────────────────────────────────────────
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CoordForm>({ address: '', lat: '', lng: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    venueService.list()
      .then((data) => {
        setRawVenues(data);
        setVenues(data.map(toUiVenue));
      })
      .catch(console.error)
      .finally(() => setLoadingVenues(false));
  }, []);

  const handleVenueSelect = (venue: Venue) => {
    if (editingId) return; // non aprire venue se modale aperta
    setSelectedVenue(venue);
    navigate('/dashboard');
  };

  const openEdit = (e: React.MouseEvent, venueId: string) => {
    e.stopPropagation();
    const raw = rawVenues.find((v) => v.id === venueId);
    if (!raw) return;
    setForm({
      address: raw.address ?? '',
      lat:     raw.lat != null ? String(raw.lat) : '',
      lng:     raw.lng != null ? String(raw.lng) : '',
    });
    setSaveError(null);
    setEditingId(venueId);
  };

  const closeEdit = () => {
    if (saving) return;
    setEditingId(null);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!editingId) return;

    const latNum = form.lat.trim() !== '' ? Number(form.lat) : null;
    const lngNum = form.lng.trim() !== '' ? Number(form.lng) : null;

    if (latNum != null && (isNaN(latNum) || latNum < -90 || latNum > 90)) {
      setSaveError('Latitudine non valida (−90 … 90).');
      return;
    }
    if (lngNum != null && (isNaN(lngNum) || lngNum < -180 || lngNum > 180)) {
      setSaveError('Longitudine non valida (−180 … 180).');
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      const updated = await venueService.update(editingId, {
        address: form.address.trim() || null,
        lat:     latNum,
        lng:     lngNum,
      });
      // Aggiorna rawVenues in-place
      setRawVenues((prev) => prev.map((v) => v.id === updated.id ? updated : v));
      setEditingId(null);
    } catch (err) {
      console.error('[VenueSelection] coord save failed', err);
      setSaveError('Salvataggio fallito. Riprova.');
    } finally {
      setSaving(false);
    }
  };

  const editingVenue = rawVenues.find((v) => v.id === editingId);

  return (
    <div className="flex-1 min-h-screen bg-surface">
      <TopBar title="Venue Selection" subtitle="Select a venue to manage operations and insights" />

      <main className="p-8 max-w-7xl mx-auto">
        {loadingVenues && (
          <p className="text-text-muted text-sm">Loading venues…</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {venues.map((venue, index) => (
            <motion.div
              key={venue.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleVenueSelect(venue)}
              className="group cursor-pointer relative overflow-hidden rounded-2xl glass border border-surface-accent hover:border-primary/30 transition-all duration-500"
            >
              <div className="h-48 overflow-hidden relative">
                <img
                  src={venue.image}
                  alt={venue.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent opacity-60" />
                <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-surface-accent text-[10px] font-bold uppercase tracking-widest text-white">
                  {venue.status}
                </div>
                {/* Gear button — edit coordinates */}
                <button
                  onClick={(e) => openEdit(e, venue.id)}
                  title="Modifica coordinate"
                  className="absolute top-4 left-4 w-8 h-8 rounded-full bg-black/40 backdrop-blur-md border border-surface-accent flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/60 active:scale-90"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-text-main group-hover:text-primary transition-colors">{venue.name}</h3>
                    <div className="flex items-center gap-1 text-text-muted text-sm mt-1">
                      <MapPin className="w-3 h-3" />
                      {(() => {
                        const raw = rawVenues.find((v) => v.id === venue.id);
                        return raw?.address ?? venue.location;
                      })()}
                    </div>
                    {(() => {
                      const raw = rawVenues.find((v) => v.id === venue.id);
                      if (raw?.lat == null || raw?.lng == null) return (
                        <p className="text-[10px] text-orange-400 font-semibold mt-1">Coordinate mancanti</p>
                      );
                      return (
                        <p className="text-[10px] text-green-400 font-semibold mt-1">
                          {Number(raw.lat).toFixed(4)}, {Number(raw.lng).toFixed(4)}
                        </p>
                      );
                    })()}
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center group-hover:bg-primary/20 transition-all">
                    <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-primary" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Add New Venue Placeholder */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: venues.length * 0.1 }}
            className="group cursor-pointer border-2 border-dashed border-surface-accent rounded-2xl flex flex-col items-center justify-center p-8 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300"
          >
            <div className="w-16 h-16 rounded-full bg-surface-soft flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-all">
              <PlusCircle className="w-8 h-8 text-text-muted group-hover:text-primary" />
            </div>
            <h3 className="text-lg font-bold text-text-muted group-hover:text-text-main transition-colors">Add New Venue</h3>
            <p className="text-sm text-text-muted/60 text-center mt-2">Expand your portfolio and manage more locations</p>
          </motion.div>
        </div>
      </main>

      {/* ── Coordinate edit modal ────────────────────────────────────────────── */}
      <AnimatePresence>
        {editingId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeEdit}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="relative w-full max-w-md bg-surface rounded-3xl border border-surface-accent shadow-2xl p-8 space-y-6"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-text-main">Coordinate Venue</h2>
                  <p className="text-xs text-text-muted mt-0.5">{editingVenue?.name}</p>
                </div>
                <button
                  onClick={closeEdit}
                  disabled={saving}
                  className="w-8 h-8 rounded-full bg-surface-soft flex items-center justify-center text-text-muted hover:text-text-main transition-colors disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Address */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Indirizzo</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Via Roma 1, Milano"
                  disabled={saving}
                  className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all disabled:opacity-50"
                />
              </div>

              {/* Lat / Lng */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Latitudine</label>
                  <input
                    type="number"
                    step="0.000001"
                    min="-90"
                    max="90"
                    value={form.lat}
                    onChange={(e) => setForm((p) => ({ ...p, lat: e.target.value }))}
                    placeholder="45.4654"
                    disabled={saving}
                    className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Longitudine</label>
                  <input
                    type="number"
                    step="0.000001"
                    min="-180"
                    max="180"
                    value={form.lng}
                    onChange={(e) => setForm((p) => ({ ...p, lng: e.target.value }))}
                    placeholder="9.1866"
                    disabled={saving}
                    className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all disabled:opacity-50"
                  />
                </div>
              </div>

              <p className="text-[10px] text-text-muted">
                Le coordinate aggiornano la mappa in FLOW. Trova le coordinate su{' '}
                <span className="text-primary font-semibold">maps.google.com</span> → tasto destro sul punto → copia lat/lng.
              </p>

              {saveError && (
                <p className="text-xs text-red-400 font-semibold">{saveError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={closeEdit}
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl border border-surface-accent text-xs font-bold text-text-muted hover:text-text-main transition-all disabled:opacity-40"
                >
                  Annulla
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-primary text-white text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {saving ? 'Salvataggio…' : 'Salva'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
