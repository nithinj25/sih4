// File: src/LandTools.jsx
import React, { useState, useMemo, useRef } from 'react'

/*
  LandTools props:
    - plants: array of plant objects { id, pos:{lat,lng}, severity, label, confidence, img }
    - onHighlightPlants(optional): function(arrayOfPlantIds) -> called when selection changes (useful to highlight on map)
    - defaultDosageMl (optional): number (default 5 ml per plant)
*/
export default function LandTools({ plants = [], onHighlightPlants = ()=>{}, defaultDosageMl = 5 }) {
  const [coordText, setCoordText] = useState('')
  const [geojsonFileName, setGeojsonFileName] = useState(null)
  const [polygon, setPolygon] = useState(null) // array of {lat,lng}
  const [threshold, setThreshold] = useState(50)
  const [selectedPlantIds, setSelectedPlantIds] = useState([])
  const fileInputRef = useRef(null)

  // Utility: parse pasted coords (one pair per line "lat,lng")
  function parseCoords(text){
    const rows = text.split(/\\n|;/).map(r => r.trim()).filter(Boolean)
    const coords = []
    for(const r of rows){
      const parts = r.split(/,|\\s+/).map(s => s.trim()).filter(Boolean)
      if(parts.length >= 2){
        const lat = parseFloat(parts[0]), lng = parseFloat(parts[1])
        if(!Number.isNaN(lat) && !Number.isNaN(lng)) coords.push({ lat, lng })
      }
    }
    return coords
  }

  // Utility: check point in polygon (ray-casting)
  function pointInPolygon(point, vs){
    // point: {lat,lng}, vs: [{lat,lng},...]
    if(!vs || vs.length < 3) return false
    const x = point.lng, y = point.lat
    let inside = false
    for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
      const xi = vs[i].lng, yi = vs[i].lat
      const xj = vs[j].lng, yj = vs[j].lat
      const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 0.0) + xi)
      if (intersect) inside = !inside
    }
    return inside
  }

  // Compute plants inside polygon and above threshold
  const selectedPlants = useMemo(()=>{
    if(!polygon || polygon.length < 3) return []
    return plants.filter(p => {
      const inside = pointInPolygon({ lat: p.pos.lat, lng: p.pos.lng }, polygon)
      return inside && p.severity >= threshold
    })
  }, [plants, polygon, threshold])

  // Callbacks
  function handlePasteCoords(){
    const coords = parseCoords(coordText)
    if(coords.length < 3){ alert('Need at least 3 coordinates to make a polygon.'); return }
    setPolygon(coords)
    onHighlightPlants(coords) // map can choose to draw polygon if provided map handler
  }

  function handleGeojsonUpload(e){
    const f = e.target.files && e.target.files[0]
    if(!f) return
    setGeojsonFileName(f.name)
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const obj = JSON.parse(ev.target.result)
        // Support FeatureCollection or Polygon directly
        let coords = null
        if(obj.type === 'FeatureCollection' && obj.features && obj.features.length){
          // take first polygon feature found
          const feat = obj.features.find(ff => ff.geometry && (ff.geometry.type === 'Polygon' || ff.geometry.type === 'MultiPolygon'))
          if(feat){
            coords = feat.geometry.type === 'Polygon' ? feat.geometry.coordinates[0] : feat.geometry.coordinates[0][0]
          }
        } else if(obj.type === 'Feature' && obj.geometry){
          coords = obj.geometry.type === 'Polygon' ? obj.geometry.coordinates[0] : null
        } else if(obj.type === 'Polygon' && obj.coordinates){
          coords = obj.coordinates[0]
        }
        if(!coords) { alert('Could not find polygon coordinates in GeoJSON'); return }
        // coords are [lng,lat] pairs -> convert to {lat,lng}
        const poly = coords.map(c => ({ lat: c[1], lng: c[0] }))
        setPolygon(poly)
        onHighlightPlants(poly)
      } catch (err){
        console.error(err)
        alert('Failed to parse GeoJSON file')
      }
    }
    reader.readAsText(f)
  }

  function handleClear(){
    setPolygon(null)
    setCoordText('')
    setGeojsonFileName(null)
    setSelectedPlantIds([])
    onHighlightPlants([])
  }

  // Actions
  function exportCSV(){
    const rows = [['id','lat','lng','severity','label','confidence']]
    for(const p of selectedPlants){
      rows.push([p.id, p.pos.lat, p.pos.lng, p.severity, p.label, p.confidence])
    }
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `selected_plants_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function estimatePesticide(){
    // Basic estimate = defaultDosageMl * number of plants
    const count = selectedPlants.length
    return (count * defaultDosageMl)
  }

  function handleGroupSpray(){
    if(selectedPlants.length === 0) return alert('No plants selected for spray')
    const pin = prompt('Enter 4-digit PIN to confirm group spray (demo):')
    if(!pin || String(pin).length < 4) return alert('Invalid PIN')
    // simulate marking them as sprayed
    const ids = selectedPlants.map(p => p.id)
    setSelectedPlantIds(ids)
    alert(`Spray scheduled for ${ids.length} plants (demo).`)
  }

  // Simple severity counts
  const counts = useMemo(()=>{
    const c = { severe:0, moderate:0, mild:0 }
    for(const p of selectedPlants){
      if(p.severity >= 80) c.severe++
      else if(p.severity >= 60) c.moderate++
      else c.mild++
    }
    return c
  }, [selectedPlants])

  return (
    <div style={{maxWidth:960, margin:'12px auto', padding:12, background:'#fff', borderRadius:12, boxShadow:'0 12px 30px rgba(0,0,0,0.06)'}}>
      <h3 style={{marginTop:0}}>Land Selection & Actions</h3>

      <div style={{display:'flex', gap:12, flexWrap:'wrap'}}>
        <div style={{flex:'1 1 360px', minWidth:280}}>
          <label style={{fontWeight:700}}>Paste polygon coords (lat,lng per line):</label>
          <textarea value={coordText} onChange={e=>setCoordText(e.target.value)} rows={6} style={{width:'100%',padding:8,borderRadius:8,border:'1px solid #e6e9ee'}} placeholder={'12.9719,77.5945\\n12.9724,77.5942\\n12.9712,77.5938'} />
          <div style={{display:'flex', gap:8, marginTop:8}}>
            <button className="btn primary" onClick={handlePasteCoords}>Use Pasted Polygon</button>
            <button className="btn ghost" onClick={()=>{ fileInputRef.current.click() }}>Upload GeoJSON</button>
            <input ref={fileInputRef} type="file" accept=".geojson,application/geo+json,application/json" style={{display:'none'}} onChange={handleGeojsonUpload} />
            <button className="btn" onClick={handleClear}>Clear</button>
          </div>
          {geojsonFileName && <div style={{marginTop:8,fontSize:13,color:'#6b7280'}}>Loaded: {geojsonFileName}</div>}
        </div>

        <div style={{width:260, padding:12, borderLeft:'1px solid #f2f4f7'}}>
          <label style={{fontWeight:700}}>Severity threshold: {threshold}%</label>
          <input type="range" min={0} max={100} value={threshold} onChange={e=>setThreshold(Number(e.target.value))} />
          <div style={{marginTop:12}}>
            <div style={{display:'flex', gap:8, marginBottom:8}}>
              <div style={{flex:1, background:'#f3f6f7', padding:10, borderRadius:8}}>
                <div style={{fontSize:12,color:'#6b7280'}}>Plants in land</div>
                <div style={{fontSize:22,fontWeight:800}}>{selectedPlants.length || 0}</div>
              </div>
              <div style={{flex:1, background:'#f3f6f7', padding:10, borderRadius:8}}>
                <div style={{fontSize:12,color:'#6b7280'}}>Pesticide (ml)</div>
                <div style={{fontSize:22,fontWeight:800}}>{estimatePesticide()}</div>
              </div>
            </div>

            <div style={{display:'flex', gap:8}}>
              <button className="btn primary" onClick={handleGroupSpray} disabled={selectedPlants.length===0}>Spray Selected</button>
              <button className="btn" onClick={exportCSV} disabled={selectedPlants.length===0}>Export CSV</button>
            </div>
          </div>
        </div>
      </div>

      <hr style={{margin:'12px 0'}} />

      <div style={{display:'flex', gap:12, alignItems:'flex-start', flexWrap:'wrap'}}>
        <div style={{flex:1, minWidth:320}}>
          <h4 style={{margin:'6px 0'}}>Affected Plants (list)</h4>
          {selectedPlants.length === 0 ? (
            <div style={{color:'#6b7280'}}>No affected plants inside the selected land (or polygon missing).</div>
          ) : (
            <table style={{width:'100%', borderCollapse:'collapse'}}>
              <thead>
                <tr style={{textAlign:'left', borderBottom:'1px solid #eef2f6'}}>
                  <th style={{padding:'8px 6px'}}>ID</th>
                  <th>Severity</th>
                  <th>Label</th>
                  <th>Confidence</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {selectedPlants.map(p => (
                  <tr key={p.id} style={{borderBottom:'1px solid #fbfbfb'}}>
                    <td style={{padding:'8px 6px'}}>{p.id}</td>
                    <td>{p.severity}%</td>
                    <td>{p.label}</td>
                    <td>{(p.confidence*100).toFixed(0)}%</td>
                    <td>
                      <button className="btn" onClick={()=>{
                        // toggle single plant selection for marking actioned
                        setSelectedPlantIds(s => s.includes(p.id) ? s.filter(x=>x!==p.id) : [p.id, ...s])
                      }}>{selectedPlantIds.includes(p.id) ? 'Undo Mark' : 'Mark Actioned'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{width:220}}>
          <h4 style={{margin:'6px 0'}}>Severity Breakdown</h4>
          <div style={{display:'flex', flexDirection:'column', gap:8}}>
            <SeverityBar label="Severe (>=80)" count={counts.severe} color="#ef4444" total={selectedPlants.length} />
            <SeverityBar label="Moderate (60-79)" count={counts.moderate} color="#f97316" total={selectedPlants.length} />
            <SeverityBar label="Mild (&lt;60)" count={counts.mild} color="#f59e0b" total={selectedPlants.length} />
          </div>
          <div style={{marginTop:12, fontSize:13, color:'#6b7280'}}>Last scan: {new Date().toLocaleString()}</div>
        </div>
      </div>
    </div>
  )
}

/* small subcomponent: simple bar visualization */
function SeverityBar({ label, count, color, total }){
  const pct = total === 0 ? 0 : Math.round((count/total)*100)
  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', fontSize:13}}>
        <div>{label}</div>
        <div>{count} ({pct}%)</div>
      </div>
      <div style={{height:10, background:'#f1f5f9', borderRadius:6, marginTop:6}}>
        <div style={{height:10, width:`${pct}%`, background:color, borderRadius:6}} />
      </div>
    </div>
  )
}
