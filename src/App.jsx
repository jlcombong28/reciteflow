import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider } from '@/lib/AuthContext';
import { ThemeProvider } from '@/lib/ThemeContext';
import ScrollToTop from './components/ScrollToTop';
import Layout from '@/components/Layout';
import { ensureSeed } from '@/lib/seed';

import Dashboard from '@/pages/Dashboard';
import SessionSetup from '@/pages/SessionSetup';
import LiveStage from '@/pages/LiveStage';
import QuestionBank from '@/pages/QuestionBank';
import Trainers from '@/pages/Trainers';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import AppGate from '@/components/AppGate';

ensureSeed();

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AppGate>
            <ScrollToTop />
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/session-setup" element={<SessionSetup />} />
                <Route path="/live" element={<LiveStage />} />
                <Route path="/live/:sessionId" element={<LiveStage />} />
                <Route path="/question-bank" element={<QuestionBank />} />
                <Route path="/trainers" element={<Trainers />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<PageNotFound />} />
              </Routes>
            </Layout>
          </AppGate>
        </Router>
        <Toaster />
        </QueryClientProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App