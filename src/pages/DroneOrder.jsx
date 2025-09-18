// src/pages/DroneOrder.jsx
import React, { useEffect, useState, useMemo } from 'react'
import './drone-order.css' // optional: if you want to add extra CSS, see note below

// Local storage keys
const ORDERS_KEY = 'farmguard.drone.orders'
const DRONES_KEY = 'farmguard.drone.fleet'

// Example drone fleet (can be extended)
const DEFAULT_FLEET = [
  { id: 'DR-100', name: 'AgriMini 100', capacityMl: 2000, speedKmph: 30, nozzle: 'Fine', costPerMin: 6, busyUntil: null },
  { id: 'DR-200', name: 'FieldPro 200', capacityMl: 5000, speedKmph: 40, nozzle: 'Medium', costPerMin: 10, busyUntil: null },
  { id: 'DR-500', name: 'SkySpray 500', capacityMl: 12000, speedKmph: 55, nozzle: 'Coarse', costPerMin: 18, busyUntil: null }
]

// Helper: persist/restore from localStorage
function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)) } catch (e) { /* ignore */ } }

// Very small ETA & cost estimator (demo): distance approximated by number of affected plants
function estimateJobMetrics(affectedCount, drone) {
  const timeMin = Math.max(15, Math.round(15 + affectedCount * 0.5))
  const cost = Math.round(timeMin * drone.costPerMin)
  const pesticideMl = affectedCount * 5
  return { timeMin, cost, pesticideMl }
}

export default function DroneOrder({ farms = [], plants = [], selectedFarm = null, highlightedIds = [], setTankPercent = null }) {
  // persisted orders and fleet
  const [orders, setOrders] = useState(() => loadJSON(ORDERS_KEY, []))
  const [fleet, setFleet] = useState(() => loadJSON(DRONES_KEY, DEFAULT_FLEET))

  // form state
  const [selectedDroneId, setSelectedDroneId] = useState(fleet[0]?.id || null)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [priority, setPriority] = useState('normal') // normal | urgent
  const [notes, setNotes] = useState('')

  // derived values
  const highlightedPlants = useMemo(() => plants.filter(p => highlightedIds.includes(p.id)), [plants, highlightedIds])
  const affectedCount = highlightedPlants.length
  const selectedDrone = fleet.find(d => d.id === selectedDroneId) || null
  const metrics = selectedDrone ? estimateJobMetrics(affectedCount, selectedDrone) : { timeMin: 0, cost: 0, pesticideMl: 0 }

  // persist changes
  useEffect(() => saveJSON(ORDERS_KEY, orders), [orders])
  useEffect(() => saveJSON(DRONES_KEY, fleet), [fleet])

  // clear expired busyUntil on mount
  useEffect(() => {
    const now = Date.now()
    setFleet(prev => prev.map(d => {
      if (!d.busyUntil) return d
      try {
        const t = new Date(d.busyUntil).getTime()
        if (t <= now) return { ...d, busyUntil: null }
      } catch {}
      return d
    }))
  }, [])

  function isDroneAvailable(drone) {
    if (!drone) return false
    if (!drone.busyUntil) return true
    try { return new Date(drone.busyUntil).getTime() <= Date.now() } catch { return true }
  }

  function placeOrder() {
    if (!selectedFarm) return alert('Please select a field in Dashboard first.')
    if (!date || !time) return alert('Select date and time for the drone.')
    if (!selectedDrone) return alert('Select a drone to proceed.')
    if (!isDroneAvailable(selectedDrone)) return alert('Selected drone is currently busy. Choose another or wait.')

    const scheduledAt = `${date} ${time}`
    const order = {
      id: 'ORD-' + Date.now(),
      droneId: selectedDrone.id,
      droneName: selectedDrone.name,
      field: selectedFarm.name,
      scheduledAt,
      priority,
      notes,
      affectedCount,
      timeMin: metrics.timeMin,
      estCost: metrics.cost,
      pesticideMl: metrics.pesticideMl,
      createdAt: new Date().toISOString(),
      status: 'Scheduled'
    }

    setOrders(prev => [order, ...prev])

    // mark drone busy for job duration (simulate)
    const busyMs = metrics.timeMin * 60 * 1000
    const busyUntil = new Date(Date.now() + busyMs).toISOString()
    setFleet(prev => prev.map(d => d.id === selectedDrone.id ? { ...d, busyUntil } : d))

    // reduce tank percent using demo formula
    const usedPercent = Math.min(20, Math.round((metrics.pesticideMl / 1000) * 100))
    if (typeof setTankPercent === 'function') setTankPercent(p => Math.max(0, p - usedPercent))

    // feedback
    alert(`Order placed: ${selectedDrone.name}. Estimated cost ₹${metrics.cost}. ETA ${metrics.timeMin} min (demo).`)

    // reset form
    setDate(''); setTime(''); setPriority('normal'); setNotes('')
  }

  function cancelOrder(orderId) {
    const order = orders.find(o => o.id === orderId)
    if (!order) return
    if (!confirm(`Cancel order ${orderId}? This will free the drone (demo).`)) return
    setOrders(prev => prev.filter(o => o.id !== orderId))
    setFleet(prev => prev.map(d => d.id === order.droneId ? { ...d, busyUntil: null } : d))
  }

  function formatMinutes(mins) {
    if (mins < 60) return `${mins} min`
    const h = Math.floor(mins / 60); const m = mins % 60
    return `${h}h ${m}m`
  }

  // --- UI ---
  return (
    <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '420px 1fr', gap: 18, alignItems: 'start' }}>
      {/* LEFT COLUMN: Order form + Orders log */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Card>
          <h3 style={{ margin: 0 }}>Schedule Drone Spray</h3>
          <p style={{ marginTop: 8, color: '#475569' }}>Create an order to spray only the affected plants in the selected field.</p>

          <Field label="Selected field">
            <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8 }}>
              {selectedFarm?.name || 'Select a field from Dashboard'}
            </div>
          </Field>

          <Field label="Choose drone">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {fleet.map(d => {
                const available = isDroneAvailable(d)
                const selected = d.id === selectedDroneId
                return (
                  <div key={d.id} className="drone-card" style={{
                    border: selected ? '2px solid #10b981' : '1px solid #e6eef0',
                    background: available ? '#fff' : '#fffaf8',
                    padding: 10, borderRadius: 8, width: 180
                  }}>
                    <div style={{ fontWeight: 700 }}>{d.name}</div>
                    <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>{d.nozzle} nozzle • {d.capacityMl} ml</div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
                      <div style={{ fontSize: 13 }}>₹{d.costPerMin}/min</div>
                      <div style={{ fontSize: 12, color: available ? '#10b981' : '#ef4444' }}>{available ? 'Available' : 'Busy'}</div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                      <button
                        className="btn"
                        onClick={() => setSelectedDroneId(d.id)}
                        aria-pressed={selected}
                        disabled={!available}
                      >
                        {selected ? 'Selected' : 'Select'}
                      </button>
                      <button className="btn" onClick={() => alert(`Specs\n\nID: ${d.id}\nSpeed: ${d.speedKmph} km/h\nCapacity: ${d.capacityMl} ml\nCost/min: ₹${d.costPerMin}`)}>Specs</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </Field>

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
            </div>
            <div style={{ width: 140 }}>
              <label style={labelStyle}>Time</label>
              <input type="time" value={time} onChange={e => setTime(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} style={inputStyle}>
                <option value="normal">Normal (2 hrs)</option>
                <option value="urgent">Urgent (30 mins)</option>
              </select>
            </div>

            <div style={{ width: 140 }}>
              <label style={labelStyle}>Affected plants</label>
              <div style={{ padding: 8, background: '#f3f6f8', borderRadius: 8, textAlign: 'center' }}>{affectedCount}</div>
            </div>
          </div>

          <Field label="Notes (optional)">
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ ...inputStyle, height: 74 }} />
          </Field>

          <div style={{ display: 'flex', gap: 12, marginTop: 14, justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Estimated time</div>
              <div style={{ fontWeight: 800 }}>{formatMinutes(metrics.timeMin)}</div>
            </div>

            <div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Estimated cost</div>
              <div style={{ fontWeight: 800 }}>₹{metrics.cost}</div>
            </div>

            <div>
              <button
                className="btn primary"
                onClick={placeOrder}
                disabled={!selectedDrone || affectedCount === 0}
                title={!selectedDrone ? 'Select a drone' : (affectedCount === 0 ? 'No affected plants selected' : 'Place order')}
              >
                Place Order
              </button>
            </div>
          </div>
        </Card>

        {/* Orders log */}
        <Card>
          <h4 style={{ marginTop: 0 }}>Orders</h4>
          {orders.length === 0 ? (
            <div style={{ color: '#64748b' }}>No orders yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {orders.map(o => (
                <div key={o.id} style={{ padding: 10, borderRadius: 8, background: '#fff', border: '1px solid #eef2f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 800 }}>{o.id} — {o.droneName}</div>
                    <div style={{ fontSize: 13, color: '#64748b' }}>{o.field} • {o.scheduledAt} • {o.affectedCount} plants</div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ fontWeight: 800 }}>₹{o.estCost}</div>
                    <button className="btn" onClick={() => alert(`Order details:\n\n${JSON.stringify(o, null, 2)}`)}>View</button>
                    <button className="btn" onClick={() => cancelOrder(o.id)}>Cancel</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* RIGHT COLUMN: Fleet overview + map + quick actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0 }}>Fleet Overview</h4>
            <div style={{ fontSize: 13, color: '#64748b' }}>Status at a glance</div>
          </div>

          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            {fleet.map(d => {
              const available = isDroneAvailable(d)
              return (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 8, border: '1px solid #eef2f6', background: '#fff' }}>
                  <div>
                    <div style={{ fontWeight: 800 }}>{d.name}</div>
                    <div style={{ fontSize: 13, color: '#64748b' }}>{d.nozzle} • {d.capacityMl} ml • {d.speedKmph} km/h</div>
                    {d.busyUntil && <div style={{ marginTop: 6, fontSize: 12, color: '#64748b' }}>Busy until: {new Date(d.busyUntil).toLocaleString()}</div>}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                    <div style={{ fontSize: 13, color: available ? '#059669' : '#dc2626' }}>{available ? 'Available' : 'Busy'}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn" onClick={() => alert(`ID: ${d.id}\nName: ${d.name}\nCapacity: ${d.capacityMl} ml\nSpeed: ${d.speedKmph} km/h\nCost/min: ₹${d.costPerMin}`)}>Details</button>
                      <button className="btn" onClick={() => {
                        if (!confirm(`Free drone ${d.name} now? (demo)`)) return
                        setFleet(prev => prev.map(dd => dd.id === d.id ? { ...dd, busyUntil: null } : dd))
                      }}>Free now</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card>
          <h4 style={{ marginTop: 0 }}>Quick Fleet Actions</h4>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn" onClick={() => {
              if (!confirm('Reset fleet to default demo configuration?')) return
              setFleet(DEFAULT_FLEET.map(d => ({ ...d, busyUntil: null })))
            }}>Reset Fleet</button>
            <button className="btn" onClick={() => {
              const id = 'DR-' + Math.floor(Math.random() * 900 + 100)
              const newDrone = { id, name: `NewDrone ${id}`, capacityMl: 3000, speedKmph: 35, nozzle: 'Medium', costPerMin: 8, busyUntil: null }
              setFleet(prev => [newDrone, ...prev])
            }}>Add Demo Drone</button>
            <button className="btn" onClick={() => {
              // export fleet to CSV
              const rows = [['id','name','capacityMl','speedKmph','nozzle','costPerMin','busyUntil']]
              fleet.forEach(f => rows.push([f.id,f.name,f.capacityMl,f.speedKmph,f.nozzle,f.costPerMin,f.busyUntil||'']))
              const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')
              const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'fleet.csv'; a.click(); URL.revokeObjectURL(url)
            }}>Export Fleet</button>
          </div>
        </Card>

        <Card>
          <h4 style={{ marginTop: 0 }}>Map Preview</h4>
          <div style={{ height: 260, background: '#f1f5f9', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}>
            Use Dashboard map for full map view
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ----------------- small UI helpers ----------------- */

function Card({ children }) {
  return <div style={{ background: '#fff', padding: 14, borderRadius: 10, boxShadow: '0 8px 24px rgba(2,6,23,0.04)' }}>{children}</div>
}

function Field({ label, children }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f5132', marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: 13, fontWeight: 700, color: '#0f5132', marginBottom: 6 }
const inputStyle = { width: '100%', padding: 8, borderRadius: 8, border: '1px solid #e6eef0', boxSizing: 'border-box' }

