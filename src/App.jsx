import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import Dashboard from './components/Dashboard/Dashboard'
import ResumeVault from './components/ResumeVault/ResumeVault'
import Generator from './components/Generator/Generator'
import Applications from './components/Applications/Applications'
import ApplicationDetail from './components/Applications/ApplicationDetail'
import Settings from './components/Settings/Settings'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="vault" element={<ResumeVault />} />
        <Route path="generate" element={<Generator />} />
        <Route path="applications" element={<Applications />} />
        <Route path="applications/:id" element={<ApplicationDetail />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
