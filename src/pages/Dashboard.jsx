// src/pages/Dashboard.jsx
import React, { useMemo } from 'react'
import MapPanel from '../components/MapPanel'

function toFixed(n, d=0){ return (Math.round(n * Math.pow(10,d))/Math.pow(10,d)).toFixed(d) }

export default function Dashboard({
  farms, plants, selectedFarm, selectedFarmId, setSelectedFarmId,
  minSeverity, setMinSeverity, highlightedIds, setHighlightedIds,
  tankPercent, setTankPercent
}) {

  const highlightedPlants = useMemo(
    () => plants.filter(p => highlightedIds.includes(p.id)),
    [plants, highlightedIds]
  )

  const analysis = useMemo(() => {
    const total = highlightedPlants.length
    const infectedArr = highlightedPlants.filter(p => p.severity >= minSeverity)
    const infected = infectedArr.length
    const infectedPct = total === 0 ? 0 : Math.round((infected / total) * 100)
    const severe = infectedArr.filter(p => p.severity >= 80).length
    const moderate = infectedArr.filter(p => p.severity >= 60 && p.severity < 80).length
    const mild = infectedArr.filter(p => p.severity < 60).length
    const pesticideMl = infected * 5
    const estCost = Math.round(pesticideMl * 0.8)
    const lastScan = new Date().toLocaleString()
    const ordersPending = 0
    const areaHa = 0.5
    return { total, infected, infectedPct, severe, moderate, mild, pesticideMl, estCost, lastScan, ordersPending, areaHa }
  }, [highlightedPlants, minSeverity])

  // Infection history (demo data)
  const infectionsHistory = useMemo(() => {
    const days = 12
    const base = Math.max(1, analysis.infected || 1)
    const arr = []
    for(let i=days-1;i>=0;i--){
      const date = new Date(Date.now() - i*24*60*60*1000)
      const val = Math.max(0, Math.round(base + (Math.sin(i/2) * 5) + (Math.random()*6 - 3)))
      arr.push({ label: `${date.getMonth()+1}/${date.getDate()}`, value: val })
    }
    return arr
  }, [analysis.infected])

  const maxChartVal = Math.max(1, ...infectionsHistory.map(h => h.value))

  return (
    <div style={{minHeight:'100vh', background:'#ecfdf5', paddingBottom:24}}>
      {/* 🚫 Removed inline navbar — global Navbar.jsx will handle navigation */}

      <main style={{display:'flex', gap:16, padding:18, maxWidth:1300, margin:'18px auto 40px'}}>
        {/* LEFT: controls + KPIs */}
        <aside style={{width:420, display:'flex', flexDirection:'column', gap:12}}>
          {/* Field controls */}
          <div style={{background:'#ffffff', padding:14, borderRadius:12, boxShadow:'0 8px 24px rgba(4, 120, 87, 0.06)'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <div>
                <div style={{fontSize:16, fontWeight:800, color:'#064e3b'}}>Field Controls</div>
                <div style={{fontSize:13, color:'#065f46'}}>{selectedFarm?.notes || ''}</div>
              </div>
              <div style={{textAlign:'right'}}>
                <div style={{fontSize:12, color:'#065f46'}}>Area</div>
                <div style={{fontWeight:800}}>{analysis.areaHa} ha</div>
              </div>
            </div>

            <div style={{marginTop:12}}>
              <label style={{fontWeight:700}}>Select field</label>
              <select
                value={selectedFarmId}
                onChange={e => setSelectedFarmId(e.target.value)}
                style={{width:'100%', padding:8, borderRadius:8, marginTop:8, border:'1px solid #d1fae5'}}
              >
                {farms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>

            <div style={{marginTop:12}}>
              <label style={{fontWeight:700}}>Severity threshold: {minSeverity}%</label>
              <input
                type="range"
                min={0}
                max={100}
                value={minSeverity}
                onChange={e => setMinSeverity(Number(e.target.value))}
                style={{width:'100%'}}
              />
            </div>

            <div style={{display:'flex', gap:8, marginTop:12}}>
              <button className="btn primary" onClick={() => alert('Spray group (demo)')}>Spray Group</button>
              <button className="btn" onClick={() => alert('Go to Drone Order page')}>Order Drone</button>
              <button className="btn" onClick={() => {
                const rows = [['id','lat','lng','severity','label']]
                for(const p of highlightedPlants) rows.push([p.id, p.pos.lat, p.pos.lng, p.severity, p.label])
                const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')
                const blob = new Blob([csv], {type:'text/csv'})
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a'); a.href=url; a.download='selection.csv'; a.click(); URL.revokeObjectURL(url)
              }}>Export</button>
            </div>
          </div>

          {/* KPI cards */}
          <div style={{display:'grid', gap:10}}>
            <KpiCard title="Total plants" value={analysis.total} accent="#064e3b" />
            <KpiCard title="Infected (%)" value={`${analysis.infectedPct}%`} accent="#166534" sub={`Infected: ${analysis.infected}`} />
            <KpiCard title="Pesticide (ml)" value={`${analysis.pesticideMl} ml`} accent="#0f766e" sub={`Est. cost ₹${analysis.estCost}`} />

            <div style={{display:'flex', gap:8}}>
              <div style={{flex:1, background:'#ffffff', padding:12, borderRadius:12}}>
                <div style={{fontSize:12, color:'#065f46'}}>Tank Level</div>
                <div style={{display:'flex', alignItems:'center', gap:8, marginTop:6}}>
                  <div style={{width:120, height:14, background:'#d1fae5', borderRadius:8, overflow:'hidden'}}>
                    <div style={{width:`${tankPercent}%`, height:14, background: tankPercent>50 ? '#10b981' : (tankPercent>20? '#f59e0b' : '#ef4444')}} />
                  </div>
                  <div style={{fontWeight:800}}>{tankPercent}%</div>
                </div>
              </div>

              <div style={{width:160, background:'#ffffff', padding:12, borderRadius:12}}>
                <div style={{fontSize:12, color:'#065f46'}}>Last scan</div>
                <div style={{fontWeight:800, marginTop:6}}>{analysis.lastScan}</div>
              </div>
            </div>
          </div>

          {/* Alerts */}
          <div style={{background:'#ffffff', padding:12, borderRadius:12}}>
            <div style={{fontWeight:800, color:'#064e3b'}}>Alerts</div>
            <ul style={{marginTop:8, paddingLeft:16}}>
              {analysis.infected === 0 ? (
                <li style={{color:'#065f46'}}>No immediate infection detected</li>
              ) : (
                <>
                  <li style={{color:'#b91c1c'}}>High infection count: {analysis.infected} plants</li>
                  {analysis.severe > 0 && <li style={{color:'#b91c1c'}}>Severe hotspots: {analysis.severe}</li>}
                </>
              )}
            </ul>
          </div>
        </aside>

        {/* RIGHT: map + charts */}
        <section style={{flex:1, display:'flex', flexDirection:'column', gap:12}}>
          {/* Map + donut + severity */}
          <div style={{display:'flex', gap:12}}>
            <div style={{flex:1, height:360, borderRadius:12, overflow:'hidden', boxShadow:'0 8px 24px rgba(4, 120, 87, 0.04)'}}>
              <MapPanel plants={plants} polygonCoords={selectedFarm?.polygon} highlightedIds={highlightedIds} onMarkerClick={p => alert(`${p.id} • severity ${p.severity}%`)} />
            </div>

            <div style={{width:360, display:'flex', flexDirection:'column', gap:12}}>
              <div style={{background:'#fff', padding:12, borderRadius:12}}>
                <div style={{fontWeight:800, color:'#064e3b'}}>Infected vs Healthy</div>
                <div style={{display:'flex', gap:12, alignItems:'center', marginTop:12}}>
                  <DonutChart value={analysis.infected} total={Math.max(1, analysis.total)} size={140} />
                  <div>
                    <div style={{fontWeight:800, fontSize:18}}>{analysis.infectedPct}% infected</div>
                    <div style={{color:'#065f46', marginTop:8}}>Infected: {analysis.infected} • Healthy: {Math.max(0, analysis.total - analysis.infected)}</div>
                    <div style={{marginTop:10}}>
                      <button className="btn primary" onClick={() => alert('Recommend treatment (demo)')}>Suggested action</button>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{background:'#fff', padding:12, borderRadius:12}}>
                <div style={{fontWeight:800, color:'#064e3b'}}>Severity breakdown</div>
                <div style={{marginTop:10}}>
                  <SeverityBar severe={analysis.severe} moderate={analysis.moderate} mild={analysis.mild} total={Math.max(1, analysis.infected)} />
                </div>
              </div>
            </div>
          </div>

          {/* Infection history + alerts list */}
          <div style={{display:'flex', gap:12}}>
            <div style={{flex:1, background:'#fff', padding:12, borderRadius:12}}>
              <div style={{fontWeight:800, color:'#064e3b'}}>Infections over time</div>
              <div style={{marginTop:12}}>
                <LineChart data={infectionsHistory} max={maxChartVal} />
              </div>
            </div>

            <div style={{width:360, background:'#fff', padding:12, borderRadius:12}}>
              <div style={{fontWeight:800, color:'#064e3b'}}>Latest Alerts</div>
              <div style={{marginTop:8}}>
                {highlightedPlants.length === 0 ? <div style={{color:'#065f46'}}>No affected plants in selection</div> : (
                  <ul style={{paddingLeft:16}}>
                    {highlightedPlants.slice(0,6).map(p => (
                      <li key={p.id}><strong>{p.id}</strong> — {p.label} • {p.severity}%</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

/* KPI card */
function KpiCard({ title, value, accent='#0f766e', sub }) {
  return (
    <div style={{background:'#fff', padding:12, borderRadius:12, display:'flex', justifyContent:'space-between', alignItems:'center'}}>
      <div>
        <div style={{fontSize:13, color:'#065f46'}}>{title}</div>
        <div style={{fontSize:18, fontWeight:800, color:accent}}>{value}</div>
        {sub && <div style={{fontSize:12, color:'#6b7280'}}>{sub}</div>}
      </div>
    </div>
  )
}

/* Donut chart */
function DonutChart({ value=0, total=1, size=140 }) {
  const pct = Math.round((value / total) * 100)
  const r = (size/2) - 10
  const c = 2 * Math.PI * r
  const dash = (pct/100) * c
  return (
    <svg width={size} height={size}>
      <g transform={`translate(${size/2}, ${size/2})`}>
        <circle r={r} cx="0" cy="0" stroke="#ecfdf5" strokeWidth="14" fill="none" />
        <circle r={r} cx="0" cy="0" stroke="#059669" strokeWidth="14" fill="none" strokeDasharray={`${dash} ${c-dash}`} strokeLinecap="round" transform="rotate(-90)" />
        <text x="0" y="4" textAnchor="middle" fontSize="20" fontWeight="800" fill="#064e3b">{pct}%</text>
        <text x="0" y="24" textAnchor="middle" fontSize="11" fill="#065f46">infected</text>
      </g>
    </svg>
  )
}

/* Severity stacked bar */
function SeverityBar({ severe=0, moderate=0, mild=0, total=1 }) {
  const denom = Math.max(1, severe + moderate + mild)
  const sPct = Math.round((severe/denom)*100)
  const mPct = Math.round((moderate/denom)*100)
  const lPct = Math.round((mild/denom)*100)
  return (
    <div>
      <div style={{display:'flex', gap:8, fontSize:13}}>
        <div style={{flex:1}}>Severe <strong style={{color:'#b91c1c'}}>{severe}</strong></div>
        <div style={{flex:1}}>Moderate <strong style={{color:'#c2410c'}}>{moderate}</strong></div>
        <div style={{flex:1}}>Mild <strong style={{color:'#b45309'}}>{mild}</strong></div>
      </div>
      <div style={{height:12, background:'#ecfdf5', borderRadius:8, marginTop:8, overflow:'hidden'}}>
        <div style={{height:12, width:`${sPct}%`, background:'#ef4444', float:'left'}} />
        <div style={{height:12, width:`${mPct}%`, background:'#f97316', float:'left'}} />
        <div style={{height:12, width:`${lPct}%`, background:'#f59e0b', float:'left'}} />
      </div>
    </div>
  )
}

/* Line chart */
function LineChart({ data=[], max=1, height=120 }) {
  const width = 540
  const pad = 10
  const stepX = (width - pad*2) / Math.max(1, data.length - 1)
  const points = data.map((d, i) => {
    const x = pad + i * stepX
    const y = pad + (1 - (d.value / Math.max(1, max))) * (height - pad*2)
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
      {[0,0.25,0.5,0.75,1].map((t,i)=>(
        <line key={i} x1={pad} x2={width-pad} y1={pad + t*(height-pad*2)} y2={pad + t*(height-pad*2)} stroke="#ecfdf5" />
      ))}
      <polyline fill="none" stroke="#059669" strokeWidth="2.2" points={points} />
      <polygon points={`${pad},${height-pad} ${points} ${width-pad},${height-pad}`} fill="rgba(5,150,105,0.08)" />
      {data.map((d,i)=> {
        const x = pad + i * stepX
        const y = pad + (1 - (d.value / Math.max(1, max))) * (height - pad*2)
        return <circle key={i} cx={x} cy={y} r={3.2} fill="#059669" />
      })}
      {data.map((d,i)=> {
        const x = pad + i * stepX
        return <text key={i} x={x} y={height-2} fontSize="9" fill="#6b7280" textAnchor="middle">{d.label}</text>
      })}
    </svg>
  )
}
