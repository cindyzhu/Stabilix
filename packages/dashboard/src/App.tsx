import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Overview from './pages/Overview';
import ErrorDetail from './pages/ErrorDetail';
import Performance from './pages/Performance';
import Alerts from './pages/Alerts';
import Investigation from './pages/Investigation';
import Stability from './pages/Stability';
import PostmortemPage from './pages/Postmortem';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/errors/:fingerprint" element={<ErrorDetail />} />
        <Route path="/investigation/:fingerprint" element={<Investigation />} />
        <Route path="/performance" element={<Performance />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/stability" element={<Stability />} />
        <Route path="/postmortem" element={<PostmortemPage />} />
      </Routes>
    </Layout>
  );
}
