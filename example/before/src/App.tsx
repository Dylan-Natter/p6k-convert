import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, RequireAuth } from './hooks/useAuth'
import AppShell from './components/AppShell'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Jobs from './pages/Jobs'
import JobDetail from './pages/JobDetail'
import Customers from './pages/Customers'
import CustomerDetail from './pages/CustomerDetail'
import Equipment from './pages/Equipment'
import Invoices from './pages/Invoices'
import NotFound from './pages/NotFound'

const queryClient = new QueryClient()

export default function App() {
   return (
      <QueryClientProvider client={queryClient}>
         <AuthProvider>
            <BrowserRouter>
               <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route element={<RequireAuth><AppShell /></RequireAuth>}>
                     <Route index element={<Navigate to="/jobs" replace />} />
                     <Route path="/dashboard" element={<Dashboard />} />
                     <Route path="/jobs" element={<Jobs />} />
                     <Route path="/jobs/:id" element={<JobDetail />} />
                     <Route path="/customers" element={<Customers />} />
                     <Route path="/customers/:id" element={<CustomerDetail />} />
                     <Route path="/equipment" element={<Equipment />} />
                     <Route path="/invoices" element={<Invoices />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
               </Routes>
            </BrowserRouter>
         </AuthProvider>
      </QueryClientProvider>
   )
}
