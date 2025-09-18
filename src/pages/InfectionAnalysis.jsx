// src/pages/InfectionAnalysis.jsx
import React, { useMemo, useState, useEffect, useRef } from 'react';

const STORAGE_KEY = 'farmguard.analysis.actioned';
const SNAPSHOT_KEY = 'farmguard.analysis.snapshots';
const pageSize = 10;

/**
 * InfectionAnalysis — now with embedded Google Map.
 *
 * Map configuration:
 * - Provide your Google Maps API key in VITE_GOOGLE_MAPS_API_KEY (Vite)
 *   or REACT_APP_GOOGLE_MAPS_API_KEY (Create React App).
 * - For quick testing you may set window.__GMAPS_KEY_OVERRIDE__ = 'YOUR_KEY' in the console.
 */

export default function InfectionAnalysis({
  farms = [],
  plants = [],
  selectedFarm = null,
  minSeverity = 0,
  setHighlightedIds = () => {}
}) {
  // Local UI state
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('severity');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [confidenceMin, setConfidenceMin] = useState(0);
  const [severityMin, setSeverityMin] = useState(minSeverity || 0);
  const [labelFilter, setLabelFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [actioned, setActioned] = useState(() => {
    try { return JSON.parse(localStorage?.getItem(STORAGE_KEY) || '[]') } catch { return [] }
  });
  const [snapshots, setSnapshots] = useState(() => {
    try { return JSON.parse(localStorage?.getItem(SNAPSHOT_KEY) || '[]') } catch { return [] }
  });

  // Map refs
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);
  const markersRef = useRef({}); // id -> google.maps.Marker
  const infoWindowRef = useRef(null);

  // Animation states
  const [animateCards, setAnimateCards] = useState(false);

  // Persist actioned & snapshots
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(actioned)) }, [actioned]);
  useEffect(() => { localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots)) }, [snapshots]);

  // Derived filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plants?.filter(p => {
      if (severityMin && p.severity < severityMin) return false;
      if (confidenceMin && (p.confidence || 0) * 100 < confidenceMin) return false;
      if (labelFilter && !p.label.toLowerCase().includes(labelFilter.toLowerCase())) return false;
      if (q && !(String(p.id).toLowerCase().includes(q) || (p.label || '').toLowerCase().includes(q))) return false;
      return true;
    }) || [];
  }, [plants, search, severityMin, confidenceMin, labelFilter]);

  // Trigger animate cards when filtered length changes
  useEffect(() => {
    setAnimateCards(true);
    const timer = setTimeout(() => setAnimateCards(false), 600);
    return () => clearTimeout(timer);
  }, [filtered.length]);

  // Sorting
  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let v = 0;
      if (sortBy === 'severity') v = a.severity - b.severity;
      else if (sortBy === 'confidence') v = (a.confidence || 0) - (b.confidence || 0);
      else v = String(a.id).localeCompare(String(b.id));
      return sortDir === 'asc' ? v : -v;
    });
    return arr;
  }, [filtered, sortBy, sortDir]);

  // Pagination helpers
  const totalPagesCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  useEffect(() => { if (page > totalPagesCount) setPage(1); }, [totalPagesCount]);
  const pageItems = sorted.slice((page - 1) * pageSize, page * pageSize);

  // Analytics
  const analytics = useMemo(() => {
    const total = plants?.length || 0;
    const selected = sorted.length;
    const infected = sorted.filter(p => p.severity >= (minSeverity || 0)).length;
    const severe = sorted.filter(p => p.severity >= 80).length;
    const moderate = sorted.filter(p => p.severity >= 60 && p.severity < 80).length;
    const mild = sorted.filter(p => p.severity < 60).length;
    const pesticideMl = infected * 5;
    const estCost = Math.round(pesticideMl * 0.8);
    const topWorst = [...sorted].slice(0, 3);
    return { total, selected, infected, severe, moderate, mild, pesticideMl, estCost, topWorst };
  }, [plants, sorted, minSeverity]);

  // Actions with loading states
  async function toggleActioned(id) {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 200)); // Simulate processing
    setActioned(prev => prev.includes(id) ? prev.filter(x => x !== id) : [id, ...prev]);
    setIsLoading(false);
  }

  async function bulkMark(checked = true) {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 300));
    const ids = sorted.map(p => p.id);
    setActioned(prev => checked ? Array.from(new Set([...ids, ...prev])) : prev.filter(x => !ids.includes(x)));
    setIsLoading(false);
  }

  function exportCSV() {
    const rows = [['id','lat','lng','severity','label','confidence','actioned']];
    for (const p of sorted) rows.push([p.id, p.pos?.lat || '', p.pos?.lng || '', p.severity, p.label, p.confidence || '', actioned.includes(p.id) ? 'yes' : 'no']);
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis_export_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function highlightOnMap() {
    // highlight all sorted items
    const ids = sorted.map(p => p.id);
    setHighlightedMarkers(ids);
    setHighlightedIds(ids);
    showNotification(`Highlighted ${ids.length} plants on map`, 'success');
  }

  function saveSnapshot(name = `snapshot-${new Date().toLocaleString()}`) {
    const snap = { id: Date.now(), name, createdAt: new Date().toISOString(), items: sorted.map(p => p.id) };
    setSnapshots(s => [snap, ...s]);
    showNotification(`Saved snapshot "${name}" (${snap.items.length} items)`, 'success');
  }

  function applySnapshot(snap) {
    setHighlightedMarkers(snap.items);
    setHighlightedIds(snap.items);
    showNotification(`Applied snapshot "${snap.name}" (${snap.items.length} items)`, 'success');
  }

  function deleteSnapshot(snapId) {
    setSnapshots(s => s.filter(snap => snap.id !== snapId));
    showNotification('Snapshot deleted', 'info');
  }

  // Notification system
  const [notification, setNotification] = useState(null);
  function showNotification(message, type = 'info') {
    setNotification({ message, type, id: Date.now() });
    setTimeout(() => setNotification(null), 3000);
  }

  // Simple print implementation
  function printReport() {
    const w = window.open('', '_blank');
    if (!w) return showNotification('Unable to open print window', 'error');
    const html = `<html><head><title>FarmGuard - Analysis Report</title>
      <style>body{font-family:Arial,Helvetica,sans-serif;padding:20px;color:#06372b}table{width:100%;border-collapse:collapse}th,td{border:1px solid #e5e7eb;padding:8px;text-align:left}</style>
      </head><body><h2>FarmGuard - Analysis Report</h2><p>Field: ${selectedFarm?.name || '—'}</p><table><thead><tr><th>ID</th><th>Label</th><th>Severity</th><th>Confidence</th></tr></thead><tbody>${
        sorted.map(p => `<tr><td>${p.id}</td><td>${p.label}</td><td>${p.severity}%</td><td>${Math.round((p.confidence||0)*100)}%</td></tr>`).join('')
    }</tbody></table></body></html>`;
    w.document.write(html);
    w.document.close();
    w.print();
  }

  // ----------------- Map integration -----------------

  // Determine API key:
  function getGmapsKey() {
    // Vite: VITE_GOOGLE_MAPS_API_KEY
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
      return import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    }
    if (process && process.env && (process.env.REACT_APP_GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY)) {
      return process.env.REACT_APP_GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    }
    if (window && window.__GMAPS_KEY_OVERRIDE__) return window.__GMAPS_KEY_OVERRIDE__;
    return null;
  }

  // Load Google Maps script dynamically if needed
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.google && window.google.maps) {
      initMapIfNeeded();
      return;
    }
    const key = getGmapsKey();
    if (!key) {
      // no key — bail quietly (map area will show placeholder)
      console.warn('Google Maps API key not found. Set VITE_GOOGLE_MAPS_API_KEY or REACT_APP_GOOGLE_MAPS_API_KEY or window.__GMAPS_KEY_OVERRIDE__');
      return;
    }
    // avoid loading twice
    if (document.querySelector('script[data-farmguard-gmaps]')) {
      const check = setInterval(() => { if (window.google && window.google.maps) { clearInterval(check); initMapIfNeeded(); } }, 300);
      return;
    }

    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly`;
    s.defer = true;
    s.async = true;
    s.setAttribute('data-farmguard-gmaps', '1');
    s.onload = () => initMapIfNeeded();
    s.onerror = () => console.error('Failed to load Google Maps SDK');
    document.head.appendChild(s);

    // cleanup not necessary — keep script
  }, []); // eslint-disable-line

  // Initialize map instance if container present and google available
  function initMapIfNeeded() {
    if (!mapContainerRef.current) return;
    if (!window.google || !window.google.maps) return;
    if (mapRef.current) return; // already initialized

    // Center map to selectedFarm or to average of plants
    let center = { lat: 20.5937, lng: 78.9629 }; // india fallback
    if (selectedFarm?.polygon && selectedFarm.polygon.length) {
      const first = selectedFarm.polygon[0];
      center = { lat: first.lat, lng: first.lng };
    } else if (plants?.length) {
      // compute average
      const pts = plants.filter(p => p.pos && p.pos.lat && p.pos.lng);
      if (pts.length) {
        const avgLat = pts.reduce((s, x) => s + x.pos.lat, 0) / pts.length;
        const avgLng = pts.reduce((s, x) => s + x.pos.lng, 0) / pts.length;
        center = { lat: avgLat, lng: avgLng };
      }
    }

    mapRef.current = new window.google.maps.Map(mapContainerRef.current, {
      center,
      zoom: 16,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false
    });

    infoWindowRef.current = new window.google.maps.InfoWindow();
    // create markers for all plants
    createOrUpdateMarkers(plants);
  }

  // Create or update markers when plants change
  useEffect(() => {
    if (!mapRef.current || !window.google || !window.google.maps) return;
    createOrUpdateMarkers(plants);
  }, [plants]); // eslint-disable-line

  // Update markers when sorted/highlighted change (we use actioned + snapshots)
  useEffect(() => {
    // update icons based on actioned or severity
    updateAllMarkerIcons();
  }, [actioned, sorted]); // eslint-disable-line

  // Helper: create/update markers for given plant list
  function createOrUpdateMarkers(list = []) {
    if (!window.google || !window.google.maps || !mapRef.current) return;
    const gmaps = window.google.maps;
    const existing = markersRef.current;

    // build lookup for current plant IDs
    const ids = new Set(list.map(p => p.id));

    // remove markers for plants no longer present
    Object.keys(existing).forEach(id => {
      if (!ids.has(id)) {
        existing[id].setMap(null);
        delete existing[id];
      }
    });

    // add/update markers
    for (const p of list) {
      const id = p.id;
      const pos = p.pos && p.pos.lat && p.pos.lng ? { lat: p.pos.lat, lng: p.pos.lng } : null;
      if (!pos) continue;
      if (existing[id]) {
        existing[id].setPosition(pos);
        existing[id].plant = p;
        continue;
      }
      // new marker
      const marker = new gmaps.Marker({
        position: pos,
        map: mapRef.current,
        title: `${p.id} • ${p.label} • ${p.severity}%`,
        clickable: true,
        optimized: true,
        zIndex: 1
      });
      marker.plant = p;
      marker.addListener('click', () => {
        const html = `<div style="min-width:160px"><strong>${p.id}</strong><div style="font-size:13px;color:#555">${p.label}</div><div style="margin-top:6px"><strong>${p.severity}%</strong></div></div>`;
        infoWindowRef.current.setContent(html);
        infoWindowRef.current.open(mapRef.current, marker);
        // also highlight row visually by setting highlighted markers
        setHighlightedMarkers([p.id]);
        setHighlightedIds([p.id]);
      });
      existing[id] = marker;
    }

    updateAllMarkerIcons();
  }

  // Helper: update all marker icons based on severity and selection
  function updateAllMarkerIcons() {
    if (!markersRef.current) return;
    const mapMarkers = markersRef.current;
    const highlightedSet = new Set(actioned || []); // we'll show actioned as visually distinct; snapshots use highlighted markers setter

    for (const id in mapMarkers) {
      const marker = mapMarkers[id];
      const p = marker.plant || {};
      const severity = Number(p.severity || 0);
      const base = getColorForSeverity(severity); // returns fill color
      // if the marker id in the current highlightedIds passed via setHighlightedIds (we manage via attribute on marker)
      const isHighlighted = marker.__highlighted === true;
      const icon = makeMarkerIcon(base, isHighlighted);
      marker.setIcon(icon);
      marker.setZIndex(isHighlighted ? 1000 : 1);
    }
  }

  // Set specific markers highlighted (array of ids)
  function setHighlightedMarkers(ids = []) {
    const ref = markersRef.current || {};
    const idSet = new Set(ids || []);
    for (const id in ref) {
      const m = ref[id];
      const should = idSet.has(id);
      m.__highlighted = should;
    }
    // optionally pan to first highlighted
    const first = ids && ids.length ? ids[0] : null;
    if (first && ref[first]) {
      mapRef.current && mapRef.current.panTo(ref[first].getPosition());
      mapRef.current && mapRef.current.setZoom(Math.max(mapRef.current.getZoom(), 18));
    }
    updateAllMarkerIcons();
  }

  // Utility: severity -> color
  function getColorForSeverity(sev = 0) {
    if (sev >= 80) return '#ef4444'; // red
    if (sev >= 60) return '#f97316'; // orange
    if (sev >= 40) return '#f59e0b'; // amber
    return '#10b981'; // green
  }

  // Utility: generate a simple SVG marker data URL with fill and stroke; highlighted makes it bigger
  function makeMarkerIcon(fill = '#10b981', highlighted = false) {
    const size = highlighted ? 46 : 28;
    const stroke = '#064e3b';
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">
        <path d="M12 2C8 2 5 5.2 5 8.8 5 13.8 12 22 12 22s7-8.2 7-13.2C19 5.2 16 2 12 2z" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
        <circle cx="12" cy="9" r="${highlighted ? 3.3 : 2.2}" fill="${stroke}" />
      </svg>`;
    return {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
      scaledSize: new window.google.maps.Size(size, size),
      anchor: new window.google.maps.Point(size/2, size)
    };
  }

  // Helper: go to plant on click row
  function focusPlantOnMap(plantId) {
    const m = markersRef.current && markersRef.current[plantId];
    if (!m) return showNotification('Location not available on map', 'info');
    setHighlightedMarkers([plantId]);
    setHighlightedIds([plantId]);
    mapRef.current && mapRef.current.panTo(m.getPosition());
    mapRef.current && mapRef.current.setZoom(Math.max(mapRef.current.getZoom(), 18));
    // open info window
    if (m && infoWindowRef.current) {
      const p = m.plant;
      const html = `<div style="min-width:160px"><strong>${p.id}</strong><div style="font-size:13px;color:#555">${p.label}</div><div style="margin-top:6px"><strong>${p.severity}%</strong></div></div>`;
      infoWindowRef.current.setContent(html);
      infoWindowRef.current.open(mapRef.current, m);
    }
  }

  // Simple helper for total pages
  function calcTotalPages(totalItems, perPage) {
    return Math.max(1, Math.ceil(totalItems / perPage));
  }

  // Helper: keyboard shortcuts (H highlight, S save snapshot)
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'h' || e.key === 'H') highlightOnMap();
      if (e.key === 's' || e.key === 'S') saveSnapshot();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sorted]); // eslint-disable-line

  // Unique labels for filter
  const uniqueLabels = useMemo(() => {
    const s = new Set(plants?.map(p => p.label || 'Unknown') || []);
    return [...s].slice(0, 50);
  }, [plants]);

  return (
    <div style={{
      display: 'flex',
      gap: 16,
      padding: 16,
      minHeight: '100vh',
      background: 'linear-gradient(135deg,#f0fdf4 0%,#ecfdf5 100%)',
      position: 'relative'
    }}>
      {/* Notification */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          zIndex: 1000,
          padding: '12px 20px',
          borderRadius: 12,
          background: notification.type === 'success' ? '#10b981' : notification.type === 'error' ? '#ef4444' : '#3b82f6',
          color: '#fff',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          animation: 'slideInRight 0.3s ease-out',
          fontWeight: 600
        }}>{notification.message}</div>
      )}

      {/* LEFT column (controls & KPIs) */}
      <aside style={{ width: 440, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Search & filters */}
        <AnimatedCard delay={0}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#10b981 0%,#059669 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>F</div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#064e3b' }}>Infection Analysis</h3>
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <input placeholder="Search ID or label..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} style={{ flex: 1, padding: '12px 16px', border: '2px solid #e5e7eb', borderRadius: 12, fontSize: 14, background: '#fff' }} />
            <AnimatedButton onClick={() => { setSearch(''); setPage(1); }} variant="secondary">Clear</AnimatedButton>
          </div>

          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Severity ≥ {severityMin}%</label>
              <input type="range" min={0} max={100} value={severityMin} onChange={e => { setSeverityMin(Number(e.target.value)); setPage(1); }} style={{ width: '100%', height: 6, borderRadius: 3, background: '#e5e7eb' }} />
            </div>
            <div style={{ width: 120 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Conf ≥ {confidenceMin}%</label>
              <input type="range" min={0} max={100} value={confidenceMin} onChange={e => { setConfidenceMin(Number(e.target.value)); setPage(1); }} style={{ width: '100%', height: 6, borderRadius: 3, background: '#e5e7eb' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <select value={labelFilter} onChange={e => { setLabelFilter(e.target.value); setPage(1); }} style={{ flex: 1, padding: '10px 12px', border: '2px solid #e5e7eb', borderRadius: 10, fontSize: 14, background: '#fff' }}>
              <option value=''>All labels</option>
              {uniqueLabels.map(lbl => <option key={lbl} value={lbl}>{lbl}</option>)}
            </select>

            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: '10px 12px', border: '2px solid #e5e7eb', borderRadius: 10, fontSize: 14, background: '#fff' }}>
              <option value="severity">Sort: Severity</option>
              <option value="confidence">Sort: Confidence</option>
              <option value="id">Sort: ID</option>
            </select>

            <AnimatedButton onClick={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')} variant="secondary">{sortDir === 'asc' ? '↑' : '↓'}</AnimatedButton>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <AnimatedButton onClick={highlightOnMap} variant="primary">Highlight on map</AnimatedButton>
            <AnimatedButton onClick={exportCSV} disabled={!sorted.length} variant="secondary">Export CSV</AnimatedButton>
            <AnimatedButton onClick={() => printReport()} disabled={!sorted.length} variant="secondary">Print</AnimatedButton>
          </div>
        </AnimatedCard>

        {/* KPIs */}
        <AnimatedCard delay={0.1}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: 16, fontWeight: 700, color: '#064e3b' }}>Analytics Dashboard</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <KPICard label="Selected" value={analytics.selected} color="#3b82f6" />
            <KPICard label="Infected" value={analytics.infected} color="#ef4444" />
            <KPICard label="Pesticide" value={`${analytics.pesticideMl} ml`} color="#f59e0b" />
            <KPICard label="Est. Cost" value={`₹${analytics.estCost}`} color="#10b981" />
          </div>

          <div style={{ background: 'linear-gradient(135deg,#f8fafc 0%,#f1f5f9 100%)', padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b', marginBottom: 10 }}>Top 3 Critical Cases</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {analytics.topWorst.map((p, i) => (
                <div key={p.id} style={{ background: '#fff', padding: 10, borderRadius: 8, border: '1px solid #e5e7eb', transition: 'all .18s ease', cursor: 'pointer' }} onClick={() => focusPlantOnMap(p.id)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#374151' }}>#{i + 1} {p.id}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{p.label}</div>
                    </div>
                    <div style={{ padding: '4px 8px', borderRadius: 6, background: p.severity >= 80 ? '#fca5a5' : p.severity >= 60 ? '#fdba74' : '#fde68a', color: '#374151', fontWeight: 600 }}>{p.severity}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AnimatedCard>

        {/* Snapshots */}
        <AnimatedCard delay={0.2}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#064e3b' }}>Saved Snapshots</h4>
            <div style={{ display: 'flex', gap: 8 }}>
              <AnimatedButton onClick={() => { const name = prompt('Snapshot name', `snapshot-${new Date().toLocaleString()}`) || `snapshot-${Date.now()}`; saveSnapshot(name); }} variant="primary" size="sm">Save</AnimatedButton>
              <AnimatedButton onClick={() => { if (confirm('Clear all snapshots?')) { setSnapshots([]); localStorage.removeItem(SNAPSHOT_KEY); } }} variant="danger" size="sm">Clear</AnimatedButton>
            </div>
          </div>

          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {snapshots.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#6b7280', background: '#f8fafc', borderRadius: 8, border: '2px dashed #d1d5db' }}>No snapshots saved yet</div>
            ) : (
              snapshots.map((snap, i) => <SnapshotCard key={snap.id} snapshot={snap} onApply={() => applySnapshot(snap)} onDelete={() => deleteSnapshot(snap.id)} delay={i * 0.05} />)
            )}
          </div>
        </AnimatedCard>
      </aside>

      {/* RIGHT: Map + Results */}
      <section style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Map */}
        <AnimatedCard delay={0.25} style={{ padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontWeight: 800, color: '#064e3b' }}>Field map</div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>{selectedFarm?.name || 'Map view'}</div>
          </div>
          <div ref={mapContainerRef} style={{ height: 360, borderRadius: 12, overflow: 'hidden', border: '1px solid #e6eef0' }}>
            {/* Map will render here; if API key missing, show placeholder */}
            {!window.google && !document.querySelector('script[data-farmguard-gmaps]') && (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
                Map not available — please set VITE_GOOGLE_MAPS_API_KEY (or REACT_APP_GOOGLE_MAPS_API_KEY) to enable map.
              </div>
            )}
          </div>
        </AnimatedCard>

        {/* Results header + stats */}
        <div style={{ display: 'flex', gap: 12 }}>
          <AnimatedCard delay={0.3} style={{ flex: 1 }}>
            <SeverityChart severe={analytics.severe} moderate={analytics.moderate} mild={analytics.mild} total={analytics.selected} />
          </AnimatedCard>

          <AnimatedCard delay={0.35} style={{ width: 320 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#064e3b' }}>Results ({sorted.length})</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <AnimatedButton onClick={() => bulkMark(true)} disabled={isLoading} size="sm">Mark all</AnimatedButton>
                <AnimatedButton onClick={() => bulkMark(false)} disabled={isLoading} size="sm">Unmark all</AnimatedButton>
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Page {page} / {calcTotalPages(sorted.length, pageSize)}</div>
          </AnimatedCard>
        </div>

        {/* Table with rows linking to map */}
        <AnimatedCard delay={0.4} style={{ flex: 1 }}>
          <div style={{ borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: 'linear-gradient(135deg,#f8fafc 0%,#f1f5f9 100%)', borderBottom: '2px solid #e5e7eb' }}>
                <tr>
                  {['Action', 'ID', 'Label', 'Severity', 'Confidence', 'Location'].map(h => (
                    <th key={h} style={{ padding: '12px', textAlign: 'left', fontWeight: 700, color: '#374151', fontSize: 13 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((p, i) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f3f4f6', transition: 'all 0.18s ease', animation: animateCards ? `fadeInUp 0.36s ease-out ${i * 0.04}s both` : 'none' }}>
                    <td style={{ padding: '12px' }}>
                      <AnimatedButton onClick={() => toggleActioned(p.id)} disabled={isLoading} variant={actioned.includes(p.id) ? 'danger' : 'primary'} size="sm">
                        {actioned.includes(p.id) ? 'Undo' : 'Mark'}
                      </AnimatedButton>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: '#374151' }}>{p.id}</td>
                    <td style={{ padding: '12px', color: '#6b7280' }}>{p.label}</td>
                    <td style={{ padding: '12px' }}><SeverityBadge severity={p.severity} /></td>
                    <td style={{ padding: '12px', color: '#6b7280' }}>{Math.round((p.confidence || 0) * 100)}%</td>
                    <td style={{ padding: '12px' }}>
                      <button className="btn" onClick={() => focusPlantOnMap(p.id)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e6eef0', background: '#fff' }}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderTop: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <AnimatedButton onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} variant="secondary" size="sm">← Prev</AnimatedButton>
                <AnimatedButton onClick={() => setPage(p => Math.min(calcTotalPages(sorted.length, pageSize), p + 1))} disabled={page === calcTotalPages(sorted.length, pageSize)} variant="secondary" size="sm">Next →</AnimatedButton>
              </div>
              <div style={{ fontSize: 13, color: '#6b7280' }}>Showing {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, sorted.length)} of {sorted.length}</div>
            </div>
          </div>
        </AnimatedCard>
      </section>

      {/* Inline global styles for animations and range thumb */}
      <style>{`
        @keyframes slideInRight { from{opacity:0;transform:translateX(100px)}to{opacity:1;transform:translateX(0)} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)} }
        @keyframes slideIn { from{opacity:0;transform:translateY(30px) scale(0.95)} to{opacity:1;transform:translateY(0) scale(1)} }
        input[type="range"]::-webkit-slider-thumb { appearance:none; width:16px; height:16px; border-radius:50%; background:#10b981; cursor:pointer; box-shadow:0 2px 6px rgba(16,185,129,0.4); }
        input[type="range"]::-moz-range-thumb { width:16px; height:16px; border-radius:50%; background:#10b981; cursor:pointer; box-shadow:0 2px 6px rgba(16,185,129,0.4); }
        .btn { padding:6px 10px; border-radius:8px; border:1px solid #e6eef0; background:#fff; cursor:pointer; font-weight:700; color:#064e3b; }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(0,0,0,0.06); }
      `}</style>
    </div>
  );
}

/* ---------- small helpers & components (copied from earlier) ---------- */

function AnimatedCard({ children, delay = 0, style = {} }) {
  return (
    <div style={{
      background: '#fff',
      padding: 20,
      borderRadius: 16,
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      border: '1px solid rgba(226,232,240,0.8)',
      transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
      animation: `slideIn 0.52s ease-out ${delay}s both`,
      ...style
    }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.12)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.08)'; }}
    >
      {children}
    </div>
  );
}

function AnimatedButton({ children, onClick = () => {}, variant = 'primary', size = 'md', disabled = false, ...props }) {
  const variants = {
    primary: { background: 'linear-gradient(135deg,#10b981 0%,#059669 100%)', color: '#fff', border: 'none', boxShadow: '0 2px 8px rgba(16,185,129,0.3)' },
    secondary: { background: '#f8fafc', color: '#374151', border: '1px solid #d1d5db', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
    danger: { background: 'linear-gradient(135deg,#ef4444 0%,#dc2626 100%)', color: '#fff', border: 'none', boxShadow: '0 2px 8px rgba(239,68,68,0.3)' }
  };
  const sizes = { sm: { padding: '6px 12px', fontSize: '12px' }, md: { padding: '10px 16px', fontSize: '14px' }, lg: { padding: '12px 20px', fontSize: '16px' } };

  function onEnter(e) {
    if (!disabled) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)'; }
  }
  function onLeave(e) {
    if (!disabled) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = variants[variant].boxShadow; }
  }

  return (
    <button onClick={onClick} disabled={disabled}
      style={{ ...(variants[variant] || variants.primary), ...(sizes[size] || sizes.md), borderRadius: 8, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', transition: 'all 0.18s ease' }}
      onMouseEnter={onEnter} onMouseLeave={onLeave} {...props}
    >
      {children}
    </button>
  );
}

function KPICard({ label, value, color = '#10b981' }) {
  return (
    <div style={{ background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #eef2f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <div style={{ fontSize: 13, color: '#6b7280' }}>{label}</div>
        <div style={{ fontWeight: 800, fontSize: 18, color }}>{value}</div>
      </div>
      <div style={{ width: 44, height: 44, borderRadius: 8, background: color, opacity: 0.12 }} />
    </div>
  );
}

function SeverityChart({ severe = 0, moderate = 0, mild = 0, total = 1 }) {
  const denom = Math.max(1, severe + moderate + mild);
  const sPct = Math.round((severe/denom)*100);
  const mPct = Math.round((moderate/denom)*100);
  const lPct = Math.round((mild/denom)*100);
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <svg width={120} height={120} viewBox="0 0 120 120">
        <g transform="translate(60,60)">
          <circle r={44} stroke="#ecfdf5" strokeWidth={16} fill="none" />
          <circle r={44} stroke="#ef4444" strokeWidth={16} strokeDasharray={`${(sPct/100)*2*Math.PI*44} ${2*Math.PI*44}`} fill="none" strokeLinecap="round" transform="rotate(-90)" />
          <circle r={44} stroke="#f97316" strokeWidth={16} strokeDasharray={`${(mPct/100)*2*Math.PI*44} ${2*Math.PI*44}`} fill="none" strokeLinecap="round" transform={`rotate(${-(sPct/100)*360 - 90})`} />
          <circle r={44} stroke="#f59e0b" strokeWidth={16} strokeDasharray={`${(lPct/100)*2*Math.PI*44} ${2*Math.PI*44}`} fill="none" strokeLinecap="round" transform={`rotate(${-(sPct+mPct)/100*360 - 90})`} />
          <text x="0" y="4" textAnchor="middle" fontSize="16" fontWeight="800" fill="#064e3b">{Math.round((severe+moderate+mild)/Math.max(1,total)*100)}%</text>
        </g>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ width: 12, height: 12, background: '#ef4444', borderRadius: 3 }} /> Severe: {severe}</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ width: 12, height: 12, background: '#f97316', borderRadius: 3 }} /> Moderate: {moderate}</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ width: 12, height: 12, background: '#f59e0b', borderRadius: 3 }} /> Mild: {mild}</div>
      </div>
    </div>
  );
}

function SeverityBadge({ severity = 0 }) {
  const color = severity >= 80 ? '#b91c1c' : severity >= 60 ? '#c2410c' : '#9a7a00';
  const bg = severity >= 80 ? '#fecaca' : severity >= 60 ? '#fed7aa' : '#fef3c7';
  return <div style={{ padding: '6px 10px', borderRadius: 8, background: bg, color: color, fontWeight: 700 }}>{severity}%</div>;
}

function SnapshotCard({ snapshot = {}, onApply = () => {}, onDelete = () => {}, delay = 0 }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', marginBottom: 8, animation: `fadeInUp 0.45s ease ${delay}s both` }}>
      <div>
        <div style={{ fontWeight: 700, color: '#374151' }}>{snapshot.name}</div>
        <div style={{ fontSize: 12, color: '#6b7280' }}>{new Date(snapshot.createdAt).toLocaleString()} • {snapshot.items?.length || 0} items</div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <AnimatedButton onClick={onApply} variant="secondary" size="sm">Apply</AnimatedButton>
        <AnimatedButton onClick={onDelete} variant="danger" size="sm">Delete</AnimatedButton>
      </div>
    </div>
  );
}
