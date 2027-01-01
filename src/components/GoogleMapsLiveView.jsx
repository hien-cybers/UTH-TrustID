// src/components/GoogleMapsLiveView.jsx - Bản đồ Google Maps Vệ tinh & Đường phố Thời gian thực (Light Academic Style)
import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Globe,
  Map as MapIcon,
  MapPin,
  Crosshair,
  Search,
  Building2,
  ExternalLink,
  Layers
} from 'lucide-react';

export default function GoogleMapsLiveView({
  sessionConfig,
  attendees = [],
  focusedStudentId = null,
  onSelectStudent,
  onSyncLaptopGps
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markerMapRef = useRef(new Map());

  const [viewMode, setViewMode] = useState('MULTI_PIN'); // 'MULTI_PIN' | 'GOOGLE_IFRAME'
  const [mapStyle, setMapStyle] = useState('SATELLITE'); // 'SATELLITE' | 'ROADMAP'

  const roomLabel = sessionConfig?.room || 'A2-301';
  const centerLat = Number(sessionConfig?.centerCoords?.lat || 10.7992);
  const centerLon = Number(sessionConfig?.centerCoords?.lon || 106.7056);
  const maxRadiusMeters = Number(sessionConfig?.maxRadiusMeters || 35);

  const focusedStudent = attendees.find((s) => s.studentId === focusedStudentId) || null;
  const iframeTargetLat = focusedStudent ? Number(focusedStudent.coords?.lat || centerLat) : centerLat;
  const iframeTargetLon = focusedStudent ? Number(focusedStudent.coords?.lon || centerLon) : centerLon;
  const iframeTargetLabel = focusedStudent
    ? `${focusedStudent.name} (${focusedStudent.studentId}) – Cách phòng ${focusedStudent.distance}m`
    : `Tâm phòng học ${roomLabel}`;

  // Khởi tạo bản đồ Leaflet với lớp Google Maps chính thức
  useEffect(() => {
    if (viewMode !== 'MULTI_PIN' || !mapContainerRef.current) return undefined;

    let sizeTimer = null;
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [centerLat, centerLon],
        zoom: 19,
        zoomControl: true,
        attributionControl: false
      });

      const lyrs = mapStyle === 'SATELLITE' ? 'y' : 'm';
      const tileLayer = L.tileLayer(`https://mt1.google.com/vt/lyrs=${lyrs}&hl=vi&x={x}&y={y}&z={z}`, {
        maxZoom: 21,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
      }).addTo(map);

      const markersLayer = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      tileLayerRef.current = tileLayer;
      markersLayerRef.current = markersLayer;

      // Ép Leaflet đo lại kích thước container để bản đồ phủ kín 100% chiều cao khung
      sizeTimer = setTimeout(() => {
        try {
          map.invalidateSize();
        } catch {}
      }, 120);
    }

    return () => {
      if (sizeTimer) clearTimeout(sizeTimer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, [viewMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Đổi lớp bản đồ Vệ tinh (Hybrid) <-> Đường phố (Roadmap)
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    const lyrs = mapStyle === 'SATELLITE' ? 'y' : 'm';
    tileLayerRef.current.setUrl(`https://mt1.google.com/vt/lyrs=${lyrs}&hl=vi&x={x}&y={y}&z={z}`);
  }, [mapStyle]);

  // Vẽ lại Tâm phòng học, Vòng tròn Geofencing (R mét), và toàn bộ vị trí Sinh viên
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer || viewMode !== 'MULTI_PIN') return;

    layer.clearLayers();
    markerMapRef.current.clear();

    // 1. Vòng tròn bán kính Geofencing cho phép (R mét)
    L.circle([centerLat, centerLon], {
      radius: maxRadiusMeters,
      color: '#2563EB',
      weight: 2.5,
      opacity: 0.92,
      fillColor: '#2563EB',
      fillOpacity: 0.14,
      dashArray: '6, 6'
    })
      .bindTooltip(
        `Vùng Geofencing hợp lệ: R ≤ ${maxRadiusMeters}m (${roomLabel})`,
        { direction: 'top', sticky: true }
      )
      .addTo(layer);

    // 2. Marker Tâm phòng học (Máy chiếu Giảng viên)
    const roomIcon = L.divIcon({
      className: 'uth-room-center-pin',
      html: `
        <div style="
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          transform: translate(-50%, -50%);
        ">
          <div style="
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: #1E3A5F;
            border: 3px solid #FFFFFF;
            box-shadow: 0 6px 18px rgba(30, 58, 95, 0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            color: #FFFFFF;
          ">🏫</div>
          <div style="
            margin-top: 4px;
            padding: 2.5px 8px;
            border-radius: 8px;
            background: rgba(255, 255, 255, 0.96);
            border: 1.5px solid #2563EB;
            color: #1E3A5F;
            font-family: Inter, system-ui, sans-serif;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
          ">TÂM ${roomLabel} (0m)</div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0]
    });

    L.marker([centerLat, centerLon], { icon: roomIcon })
      .bindPopup(`
        <div style="font-family: Inter, system-ui, sans-serif; min-width: 220px; color: #0f172a;">
          <div style="font-weight: 700; font-size: 14px; color: #1E3A5F; margin-bottom: 6px;">
            🏫 Tâm Phòng Học: ${roomLabel}
          </div>
          <div style="font-size: 12px; color: #334155; line-height: 1.6;">
            <div><b>Học phần:</b> ${sessionConfig?.courseName || 'Trí tuệ nhân tạo'}</div>
            <div><b>Tọa độ tâm:</b> ${centerLat.toFixed(6)}, ${centerLon.toFixed(6)}</div>
            <div><b>Bán kính cho phép:</b> R ≤ ${maxRadiusMeters}m</div>
          </div>
        </div>
      `)
      .addTo(layer);

    // 3. Vẽ từng Sinh viên lên bản đồ kèm đường nối tới tâm phòng
    attendees.forEach((s) => {
      const sLat = Number(s.coords?.lat || centerLat);
      const sLon = Number(s.coords?.lon || centerLon);
      const isOutside = Number(s.distance || 0) > maxRadiusMeters;
      const isFocused = s.studentId === focusedStudentId;
      const badgeColor = isOutside ? '#E11D48' : '#059669';
      const borderColor = isFocused ? '#2563EB' : badgeColor;
      const shortName = (s.name || 'SV').split(' ').slice(-2).join(' ');

      L.polyline(
        [
          [centerLat, centerLon],
          [sLat, sLon]
        ],
        {
          color: badgeColor,
          weight: isFocused ? 3 : 2,
          opacity: 0.85,
          dashArray: isOutside ? '4, 6' : null
        }
      ).addTo(layer);

      const studentIcon = L.divIcon({
        className: 'uth-student-map-pin',
        html: `
          <div style="
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            transform: translate(-50%, -50%);
            cursor: pointer;
            z-index: ${isFocused ? 999 : 500};
          ">
            <div style="
              width: ${isFocused ? '44px' : '38px'};
              height: ${isFocused ? '44px' : '38px'};
              border-radius: 50%;
              border: 3px solid ${borderColor};
              box-shadow: 0 4px 14px rgba(15, 23, 42, 0.35);
              overflow: hidden;
              background: #FFFFFF;
            ">
              <img
                src="${s.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'}"
                style="width: 100%; height: 100%; object-fit: cover;"
                alt="${s.name}"
              />
            </div>
            <div style="
              margin-top: 3px;
              padding: 2px 8px;
              border-radius: 8px;
              background: ${isOutside ? '#FFF1F2' : '#ECFDF5'};
              border: 1.5px solid ${badgeColor};
              color: ${isOutside ? '#BE123C' : '#047857'};
              font-family: Inter, system-ui, sans-serif;
              font-size: 11px;
              font-weight: 700;
              white-space: nowrap;
              box-shadow: 0 3px 10px rgba(15, 23, 42, 0.16);
            ">
              ${shortName} (${s.distance}m)
            </div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([sLat, sLon], { icon: studentIcon })
        .bindPopup(`
          <div style="font-family: Inter, system-ui, sans-serif; min-width: 230px; color: #0f172a;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
              <img src="${s.avatar}" style="width: 40px; height: 40px; border-radius: 10px; object-fit: cover;" />
              <div>
                <div style="font-weight: 700; font-size: 13.5px; color: #0f172a;">${s.name}</div>
                <div style="font-family: monospace; font-size: 11.5px; color: #2563EB; font-weight: 700;">MSSV: ${s.studentId}</div>
              </div>
            </div>
            <div style="font-size: 12px; color: #334155; line-height: 1.65; border-top: 1px solid #e2e8f0; padding-top: 6px;">
              <div><b>Trạng thái:</b> <span style="color: ${isOutside ? '#e11d48' : '#059669'}; font-weight: 700;">
                ${isOutside ? `Ngoài phòng học (${s.distance}m > ${maxRadiusMeters}m)` : `Trong phòng hợp lệ (${s.distance}m ≤ ${maxRadiusMeters}m)`}
              </span></div>
              <div><b>Tọa độ GPS:</b> ${sLat.toFixed(6)}, ${sLon.toFixed(6)}</div>
              <div><b>Mạng &amp; Thiết bị:</b> ${s.network || '4G/Wi-Fi'} • ${s.deviceId || 'EIP-191'}</div>
              <div><b>Giờ điểm danh:</b> ${s.checkInTime}</div>
            </div>
            <div style="margin-top: 10px;">
              <a
                href="https://www.google.com/maps?q=${sLat},${sLon}"
                target="_blank"
                rel="noreferrer"
                style="
                  display: block;
                  text-align: center;
                  padding: 7px 10px;
                  border-radius: 8px;
                  background: #1E3A5F;
                  color: #ffffff;
                  font-size: 12px;
                  font-weight: 600;
                  text-decoration: none;
                "
              >
                Mở trên Google Maps
              </a>
            </div>
          </div>
        `)
        .on('click', () => {
          if (onSelectStudent) onSelectStudent(s.studentId);
        })
        .addTo(layer);

      markerMapRef.current.set(s.studentId, { marker, lat: sLat, lon: sLon });
    });
  }, [attendees, centerLat, centerLon, maxRadiusMeters, focusedStudentId, viewMode, sessionConfig, roomLabel, onSelectStudent]);

  // Khi bấm chọn 1 Sinh viên cụ thể -> Bay (flyTo) tới đúng vị trí sinh viên đó và bật Popup
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || viewMode !== 'MULTI_PIN') return;

    if (focusedStudentId && markerMapRef.current.has(focusedStudentId)) {
      const target = markerMapRef.current.get(focusedStudentId);
      map.flyTo([target.lat, target.lon], 19, { duration: 0.7 });
      setTimeout(() => {
        try {
          target.marker.openPopup();
        } catch {}
      }, 400);
    } else {
      map.flyTo([centerLat, centerLon], 18, { duration: 0.6 });
    }
  }, [focusedStudentId, centerLat, centerLon, viewMode]);

  const handleFitAllBounds = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const points = [
      [centerLat, centerLon],
      ...attendees.map((s) => [Number(s.coords?.lat || centerLat), Number(s.coords?.lon || centerLon)])
    ];
    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: 19 });
    } else {
      map.flyTo([centerLat, centerLon], 19);
    }
    if (onSelectStudent) onSelectStudent(null);
  };

  return (
    <div className="w-full rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-5 sm:p-6 flex flex-col gap-4 shadow-2xs">
      {/* Thanh tiêu đề & Bộ công cụ điều khiển sáng đồng bộ */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-[#1E3A5F] m-0 flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#2563EB] shrink-0" />
            <span>Bản đồ định vị Google Maps thời gian thực</span>
          </h3>
          <p className="text-sm text-slate-600 m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              Tâm phòng: <strong className="text-[#1E3A5F]">{roomLabel}</strong>{' '}
              <span className="font-mono text-xs text-slate-500">
                ({centerLat.toFixed(5)}, {centerLon.toFixed(5)})
              </span>
            </span>
            <span className="text-slate-300">•</span>
            <span>
              Bán kính Geofencing:{' '}
              <strong className="text-[#0D9488] font-mono">R ≤ {maxRadiusMeters}m</strong>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chế độ hiển thị */}
          <div className="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs gap-1">
            <button
              type="button"
              onClick={() => setViewMode('MULTI_PIN')}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-all cursor-pointer border-none inline-flex items-center gap-1.5 ${
                viewMode === 'MULTI_PIN'
                  ? 'bg-[#1E3A5F] text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Bản đồ đa điểm ({attendees.length} SV)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('GOOGLE_IFRAME')}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-all cursor-pointer border-none inline-flex items-center gap-1.5 ${
                viewMode === 'GOOGLE_IFRAME'
                  ? 'bg-[#0D9488] text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Google Maps Embed</span>
            </button>
          </div>

          {/* Lớp bản đồ */}
          <div className="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs gap-1">
            <button
              type="button"
              onClick={() => setMapStyle('SATELLITE')}
              className={`px-3 py-2 rounded-lg text-[13px] font-semibold cursor-pointer border-none inline-flex items-center gap-1.5 transition-colors ${
                mapStyle === 'SATELLITE'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Vệ tinh</span>
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('ROADMAP')}
              className={`px-3 py-2 rounded-lg text-[13px] font-semibold cursor-pointer border-none transition-colors ${
                mapStyle === 'ROADMAP'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              Đường phố
            </button>
          </div>

          <button
            type="button"
            onClick={onSyncLaptopGps}
            className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1D4ED8] text-[13px] font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors"
            title="Lấy tọa độ GPS thực tế hiện tại của Laptop làm tâm phòng học"
          >
            <Crosshair className="w-4 h-4" />
            <span>Lấy GPS Laptop làm tâm</span>
          </button>
        </div>
      </div>

      {/* Khung hiển thị Bản đồ chính lớn phủ kín 100% */}
      <div className="w-full h-[520px] lg:h-[580px] xl:h-[640px] rounded-2xl overflow-hidden border border-slate-200 relative bg-slate-100 shadow-xs">
        {viewMode === 'MULTI_PIN' ? (
          <>
            <div ref={mapContainerRef} className="w-full h-full" style={{ zIndex: 1 }} />

            {/* Nút điều khiển nhanh nổi trên bản đồ */}
            <div className="absolute top-3.5 right-3.5 z-[400] flex flex-col gap-2">
              <button
                type="button"
                onClick={handleFitAllBounds}
                className="px-3.5 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 text-[#1E3A5F] hover:bg-blue-50 text-[13px] font-semibold shadow-md cursor-pointer inline-flex items-center gap-1.5 transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Bao quát tất cả ({attendees.length} SV)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onSelectStudent) onSelectStudent(null);
                  mapInstanceRef.current?.flyTo([centerLat, centerLon], 19, { duration: 0.6 });
                }}
                className="px-3.5 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 text-[#1E3A5F] hover:bg-blue-50 text-[13px] font-semibold shadow-md cursor-pointer inline-flex items-center gap-1.5 transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 text-[#1E3A5F]" />
                <span>Về tâm phòng {roomLabel}</span>
              </button>
            </div>

            {/* Chú giải trực quan sáng góc dưới trái */}
            <div className="absolute bottom-3.5 left-3.5 z-[400] text-xs font-medium text-slate-700 bg-white/95 backdrop-blur-md px-4 py-3 rounded-xl border border-slate-200 shadow-md space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#1E3A5F]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] ring-2 ring-blue-200 shrink-0" />
                <span>
                  Tâm phòng ({roomLabel}) • Vòng xanh R ≤ {maxRadiusMeters}m
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
                <span>Sinh viên trong phòng (≤ {maxRadiusMeters}m)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48] shrink-0" />
                <span>Sinh viên ngoài bán kính (&gt; {maxRadiusMeters}m)</span>
              </div>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col">
            <div className="bg-white/95 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-700">
              <span className="font-medium">
                Đang định vị:{' '}
                <strong className="text-[#1E3A5F]">{iframeTargetLabel}</strong>{' '}
                <span className="font-mono text-xs text-slate-500">
                  ({iframeTargetLat.toFixed(6)}, {iframeTargetLon.toFixed(6)})
                </span>
              </span>
              <a
                href={`https://www.google.com/maps?q=${iframeTargetLat},${iframeTargetLon}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1D4ED8] text-xs font-semibold no-underline inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Mở Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <iframe
              title="Google Maps Student Live Locator"
              width="100%"
              height="100%"
              style={{ border: 0, flex: 1 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${iframeTargetLat},${iframeTargetLon}&hl=vi&z=19&t=${
                mapStyle === 'SATELLITE' ? 'k' : 'm'
              }&output=embed`}
            />
          </div>
        )}
      </div>

      {/* Thanh định vị nhanh từng Sinh viên */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        <span className="text-[13px] font-semibold text-slate-600 whitespace-nowrap inline-flex items-center gap-1.5">
          <Crosshair className="w-4 h-4 text-[#2563EB]" />
          <span>Định vị nhanh SV:</span>
        </span>
        <button
          type="button"
          onClick={() => onSelectStudent && onSelectStudent(null)}
          className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer border inline-flex items-center gap-1.5 ${
            !focusedStudentId
              ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Tâm {roomLabel} (0m)</span>
        </button>

        {attendees.map((s) => {
          const isOutside = Number(s.distance || 0) > maxRadiusMeters;
          const isSelected = focusedStudentId === s.studentId;
          return (
            <button
              key={s.studentId}
              type="button"
              onClick={() => onSelectStudent && onSelectStudent(s.studentId)}
              className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer border inline-flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                  : isOutside
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isSelected ? 'bg-white' : isOutside ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
              <span>{s.name}</span>
              <span className="font-mono text-xs opacity-80">({s.distance}m)</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
