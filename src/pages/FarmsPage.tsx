import { useState, type FormEvent } from 'react';
import { MapPin, Plus, Trash2, Ruler } from 'lucide-react';
import type { Farm } from '../types/agrovana';

interface FarmsPageProps {
  farms: Farm[];
  onAddFarm: (farm: Omit<Farm, 'id'>) => void;
  onDeleteFarm: (id: string) => void;
}

export function FarmsPage({ farms, onAddFarm, onDeleteFarm }: FarmsPageProps) {
  const [name, setName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [area, setArea] = useState('0.5');
  const [latitude, setLatitude] = useState('-6.3227');
  const [longitude, setLongitude] = useState('107.3376');
  const [soilNotes, setSoilNotes] = useState('');

  const parseDecimal = (val: string) => Number(val.trim().replace(',', '.'));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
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

    onAddFarm({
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
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#101318]">Manajemen Lahan</h1>
        <p className="text-sm text-[#64758c] mt-0.5">
          Kelola lokasi, luas lahan, dan koordinat sawah untuk pengambilan data cuaca BMKG
        </p>
      </div>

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
            className="w-full inline-flex items-center justify-center gap-2 h-10 bg-[#16a34a] text-white text-sm font-medium rounded-lg hover:bg-[#15803d] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Lahan</span>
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
                  onClick={() => onDeleteFarm(farm.id)}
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
    </div>
  );
}
