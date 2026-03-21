/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import CreatorsPage from './pages/CreatorsPage';
import DashboardPage from './pages/DashboardPage';
import CreatorDashboardPage from './pages/CreatorDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ApplyPage from './pages/ApplyPage';
import MessagesPage from './pages/MessagesPage';
import CreatorMarketplace from './pages/CreatorMarketplace';
import DashboardRedirect from './components/DashboardRedirect';
import { testConnection } from './firebaseService';

export default function App() {
  useEffect(() => {
    testConnection();
  }, []);

  return (
    <Router>
      <div className="min-h-screen selection:bg-emerald-500 selection:text-white flex flex-col">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/creators" element={<CreatorsPage />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/creator-dashboard" element={<CreatorDashboardPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/marketplace" element={<CreatorMarketplace />} />
            <Route path="/dashboard-redirect" element={<DashboardRedirect />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}


