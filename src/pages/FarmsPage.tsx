import { useState, type FormEvent } from 'react';
import { MapPin, Plus, Trash2, Ruler, X, AlertTriangle, Loader2 } from 'lucide-react';
import type { Farm } from '../types/agrovana';
import { FarmMap } from '../components/maps/FarmMap';

interface FarmsPageProps {
  farms: Farm[];
  onAddFarm: (farm: Omit<Farm, 'id'>) => Promise<void> | void;
  onDeleteFarm: (id: string) => Promise<void>;
}

export function FarmsPage({ farms, onAddFarm, onDeleteFarm }: FarmsPageProps) {
  const [name, setName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [area, setArea] = useState('0.5');
  const [latitude, setLatitude] = useState('-6.3227');
  const [longitude, setLongitude] = useState('107.3376');
  const [soilNotes, setSoilNotes] = useState('');
  const [farmToDelete, setFarmToDelete] = useState<Farm | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const confirmDeleteFarm = async () => {
    if (!farmToDelete || isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await onDeleteFarm(farmToDelete.id);
      setFarmToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Lahan gagal dihapus. Coba lagi.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const parseDecimal = (val: string) => Number(val.trim().replace(',', '.'));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isAdding) return;
    const parsedArea = parseDecimal(area);
    const parsedLat = parseDecimal(latitude);
    const parsedLng = parseDecimal(longitude);
    if (
      !name.trim() ||
      !locationName.trim() ||
      Number.isNaN(parsedArea) ||
      parsedArea <= 0
    ) {
      return;
    }

    setIsAdding(true);
    try {
      await onAddFarm({
        name: name.trim(),
        location_name: locationName.trim(),
        area_hectares: parsedArea,
        latitude: Number.isFinite(parsedLat) ? parsedLat : -6.3227,
        longitude: Number.isFinite(parsedLng) ? parsedLng : 107.3376,
        soil_notes: soilNotes.trim() || 'Belum ada catatan kondisi tanah.',
      });

      setName('');
      setLocationName('');
      setArea('0.5');
      setSoilNotes('');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#101318]">Manajemen Lahan</h1>
        <p className="text-sm text-[#64758c] mt-0.5">
          Kelola lokasi, luas lahan, dan koordinat sawah untuk pengambilan data cuaca BMKG
        </p>
      </div>

      <FarmMap
        farms={farms}
        draftLat={parseDecimal(latitude)}
        draftLng={parseDecimal(longitude)}
        onPickCoordinates={(lat, lng) => {
          setLatitude(String(lat));
          setLongitude(String(lng));
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Tambah Lahan */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-semibold text-[#101318]">Tambah Lahan Baru</h2>

          <div>
            <label className="block text-xs font-medium text-[#101318] mb-1">Nama Lahan</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Sawah Blok C"
              className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">
                Lokasi (Kecamatan/Kab)
              </label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Karawang, Jawa Barat"
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">
                Luas Lahan (ha)
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">Latitude</label>
              <input
                type="text"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">Longitude</label>
              <input
                type="text"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#101318] mb-1">
              Catatan Kondisi Lahan
            </label>
            <textarea
              rows={2}
              value={soilNotes}
              onChange={(e) => setSoilNotes(e.target.value)}
              placeholder="Contoh: Irigasi teknis, tanah lempung..."
              className="w-full p-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
            />
          </div>

          <button
            type="submit"
            disabled={isAdding}
            className="w-full inline-flex items-center justify-center gap-2 h-10 bg-[#16a34a] text-white text-sm font-medium rounded-lg hover:bg-[#15803d] transition-colors disabled:opacity-60"
          >
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>{isAdding ? 'Menyimpan...' : 'Simpan Lahan'}</span>
          </button>
        </form>

        {/* Daftar Lahan */}
        <div className="lg:col-span-7 space-y-4">
          {farms.map((farm) => (
            <div
              key={farm.id}
              className="bg-white rounded-xl border border-[#e0e8f0] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#edfdf4] text-[#16a34a] flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <h3 className="text-sm font-semibold text-[#101318]">{farm.name}</h3>
                </div>
                <p className="text-xs text-[#64758c]">
                  {farm.location_name} · Koordinat: {farm.latitude.toFixed(4)},{' '}
                  {farm.longitude.toFixed(4)}
                </p>
                <p className="text-xs text-[#586c85]">{farm.soil_notes}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f8fafc] border border-[#e0e8f0] text-xs font-semibold text-[#101318]">
                  <Ruler className="w-3.5 h-3.5 text-[#16a34a]" />
                  {farm.area_hectares} ha
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setFarmToDelete(farm);
                  }}
                  className="p-2 rounded-lg text-[#64758c] hover:bg-red-50 hover:text-red-600 transition-colors"
                  title="Hapus lahan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {farmToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 animate-fade-in"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setFarmToDelete(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-farm-title"
            aria-describedby="delete-farm-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-scale-in"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="delete-farm-title" className="text-base font-semibold text-[#101318]">
                    Hapus lahan?
                  </h2>
                  <p className="mt-1 text-sm text-[#64758c]">
                    Lahan <span className="font-semibold text-[#101318]">{farmToDelete.name}</span> akan dihapus permanen.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                disabled={isDeleting}
                onClick={() => setFarmToDelete(null)}
                className="rounded-lg p-1.5 text-[#64758c] hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p id="delete-farm-description" className="mt-4 text-sm leading-6 text-[#475569]">
              Siklus budidaya, jadwal kegiatan, anggaran, data cuaca, proposal, dan keputusan terkait lahan ini juga akan terhapus. Riwayat proses AI tetap tersimpan tanpa tautan ke lahan.
            </p>

            {deleteError && (
              <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setFarmToDelete(null)}
                className="h-10 rounded-lg border border-[#cfdbe7] px-4 text-sm font-medium text-[#334155] hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void confirmDeleteFarm()}
                className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeleting ? 'Menghapus…' : 'Ya, hapus lahan'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
