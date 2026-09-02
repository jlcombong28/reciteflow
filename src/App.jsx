import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Outlet } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider } from '@/lib/AuthContext';
import { ThemeProvider } from '@/lib/ThemeContext';
import ScrollToTop from './components/ScrollToTop';
import Layout from '@/components/Layout';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { bootstrapCloud } from '@/lib/cloudData';

import Dashboard from '@/pages/Dashboard';
import SessionSetup from '@/pages/SessionSetup';
import LiveStage from '@/pages/LiveStage';
import QuestionBank from '@/pages/QuestionBank';
import Trainers from '@/pages/Trainers';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import AppGate from '@/components/AppGate';
import TestSimulator from '@/pages/TestSimulator';
import PublicTest from '@/pages/test/PublicTest';

function App() {
  const [cloudReady, setCloudReady] = useState(false);
  useEffect(() => {
    let active = true;
    bootstrapCloud().finally(() => { if (active) setCloudReady(true); });
    return () => { active = false; };
  }, []);

  if (!cloudReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Syncing your workspace…</p>
      </div>
    );
  }

  return (
    <AuthProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <Routes>
            {/* Public, no-signup test route — outside the trainer gate & layout */}
            <Route path="/t/:testId" element={<PublicTest />} />
            <Route element={<AppGate><Layout><Outlet /></Layout></AppGate>}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/session-setup" element={<SessionSetup />} />
              <Route path="/live" element={<LiveStage />} />
              <Route path="/live/:sessionId" element={<LiveStage />} />
              <Route path="/question-bank" element={<QuestionBank />} />
              <Route path="/trainers" element={<Trainers />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/test-simulator" element={<TestSimulator />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<PageNotFound />} />
            </Route>
          </Routes>
        </Router>
        <Toaster />
        </QueryClientProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App