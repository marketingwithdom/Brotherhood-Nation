import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import MemberProfile from './pages/MemberProfile';
import Directory from './pages/Directory';
import Chapters from './pages/Chapters';
import Dashboard from './pages/Dashboard';
import LeaderPortal from './pages/LeaderPortal';
import AffiliatePortal from './pages/AffiliatePortal';
import AffiliateApplication from './pages/AffiliateApplication';
import Admin from './pages/Admin';
import Playbook from './pages/Playbook';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen" style={{ background: '#0b1120' }}>
          <Navbar />
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route 
                path="/profile" 
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/profile/:id" 
                element={
                  <ProtectedRoute>
                    <MemberProfile />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/directory" 
                element={
                  <ProtectedRoute>
                    <Directory />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/chapters" 
                element={
                  <ProtectedRoute>
                    <Chapters />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/projects" 
                element={
                  <ProtectedRoute>
                    <Projects />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/projects/:id" 
                element={
                  <ProtectedRoute>
                    <ProjectDetails />
                  </ProtectedRoute>
                } 
              />
              <Route
                path="/apply-affiliate"
                element={
                  <ProtectedRoute>
                    <AffiliateApplication />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/playbook"
                element={
                  <ProtectedRoute>
                    <Playbook />
                  </ProtectedRoute>
                }
              />
              <Route 
                path="/dashboard/*" 
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/leader-portal" 
                element={
                  <ProtectedRoute>
                    <LeaderPortal />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/affiliate" 
                element={
                  <ProtectedRoute>
                    <AffiliatePortal />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute>
                    <Admin />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/playbook" 
                element={
                  <ProtectedRoute>
                    <Playbook />
                  </ProtectedRoute>
                } 
              />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;