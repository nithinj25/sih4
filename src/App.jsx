// src/App.jsx
import React, { useState, useMemo } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'

// pages
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import DroneOrder from './pages/DroneOrder'
import InfectionAnalysis from './pages/InfectionAnalysis'

// demo data
const EXAMPLE_FARMS = [
  { id:'Farm-1', name:'Green Valley', polygon:[{lat:12.9724,lng:77.5942},{lat:12.9720,lng:77.5949},{lat:12.9714,lng:77.5950}], notes:'Demo field' }
]
const SAMPLE_PLANTS = [
  { id:'A1', pos:{lat:12.9721,lng:77.5945}, severity:78, label:'Leaf Spot', confidence:0.82 },
  { id:'A2', pos:{lat:12.9718,lng:77.5946}, severity:42, label:'Healthy', confidence:0.95 },
  { id:'A3', pos:{lat:12.9715,lng:77.5948}, severity:55, label:'Powdery Mildew', confidence:0.71 }
]

export default function App(){
  const [farms] = useState(EXAMPLE_FARMS)
  const [plants] = useState(SAMPLE_PLANTS)
  const [selectedFarmId, setSelectedFarmId] = useState(farms[0]?.id || null)
  const selectedFarm = useMemo(()=> farms.find(f=>f.id===selectedFarmId) || null, [farms, selectedFarmId])

  const [minSeverity, setMinSeverity] = useState(30)
  const [highlightedIds, setHighlightedIds] = useState(plants.map(p=>p.id))
  const [tankPercent, setTankPercent] = useState(70)

  const sharedProps = {
    farms, plants, selectedFarm, selectedFarmId, setSelectedFarmId,
    minSeverity, setMinSeverity, highlightedIds, setHighlightedIds,
    tankPercent, setTankPercent
  }

  return (
    <div style={{minHeight:'100vh', display:'flex', flexDirection:'column'}}>
      <Navbar />
      <div style={{flex:1}}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/dashboard" element={<Dashboard {...sharedProps} />} />
          <Route path="/analysis" element={<InfectionAnalysis {...sharedProps} />} />
          <Route path="/drone-order" element={<DroneOrder {...sharedProps} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  )
}
