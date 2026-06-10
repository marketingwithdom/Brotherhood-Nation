import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LogOut, User, LayoutDashboard, Users, Shield, Briefcase,
  Menu, X, Home, Cpu, BookOpen
} from 'lucide-react';
import { cn } from '../lib/utils';

const Navbar = () => {
  const { user, signOut, roles } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLeader = roles.some(r => r.role === 'chapter_leader' || r.role === 'affiliate' || r.role === 'platform_admin');
  const isAffiliate = roles.some(r => r.role === 'affiliate' || r.role === 'platform_admin');

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navLinks = user ? [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
    { to: '/directory', label: 'Directory', icon: Users, show: true },
    { to: '/chapters', label: 'Chapters', icon: Home, show: true },
    { to: '/projects', label: 'Projects', icon: Briefcase, show: true },
    { to: '/playbook', label: 'Playbook', icon: BookOpen, show: true },
    { to: '/leader-portal', label: 'Leader Portal', icon: Shield, show: isLeader },
    { to: '/affiliate', label: 'Affiliate Portal', icon: Shield, show: isAffiliate },
  ].filter(l => l.show) : [];

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <nav className="sticky top-0 z-40 border-b border-brand-800/30" style={{ background: 'rgba(11, 17, 32, 0.85)', backdropFilter: 'blur(16px)' }}>
      {/* Top scan line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/30 to-transparent" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-all relative overflow-hidden" 
                 style={{ background: 'linear-gradient(135deg, #0f1a38, #1b2a57)', border: '1px solid rgba(0,240,255,0.2)' }}>
              <Cpu className="w-4 h-4 text-neon-cyan absolute animate-glow-pulse" />
              <span className="text-white font-black text-sm relative z-10">BN</span>
            </div>
            <div className="hidden sm:block">
              <span className="text-lg font-bold text-white">Brotherhood</span>
              <span className="text-lg font-bold text-neon-cyan">Nation</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5',
                  isActive(link.to)
                    ? 'bg-neon-cyan/10 text-neon-cyan'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                )}
              >
                <link.icon className="w-4 h-4" />
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop Right Side */}
          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                       style={{ background: 'rgba(0, 240, 255, 0.1)', border: '1px solid rgba(0,240,255,0.15)' }}>
                    <User className="w-4 h-4 text-neon-cyan" />
                  </div>
                  <span className="text-sm font-medium text-gray-300">Profile</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all"
                  style={{ background: 'rgba(255, 50, 50, 0.1)', border: '1px solid rgba(255, 50, 50, 0.2)', color: '#ff6464' }}
                >
                  <LogOut className="w-3.5 h-3.5 inline mr-1" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-gray-300 hover:text-white px-3 py-2">
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="text-white px-5 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm hover:shadow-md"
                  style={{ background: 'rgba(0, 240, 255, 0.15)', border: '1px solid rgba(0, 240, 255, 0.3)' }}
                >
                  Join Now
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t animate-fade-in" style={{ borderColor: 'rgba(45, 74, 163, 0.2)' }}>
          <div className="max-w-7xl mx-auto px-4 py-4 space-y-1" style={{ background: 'rgba(11, 17, 32, 0.95)' }}>
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all',
                  isActive(link.to)
                    ? 'bg-neon-cyan/10 text-neon-cyan'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                )}
              >
                <link.icon className="w-5 h-5" />
                {link.label}
              </Link>
            ))}
            <div className="pt-3 mt-3 space-y-2" style={{ borderTop: '1px solid rgba(45, 74, 163, 0.15)' }}>
              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5"
                  >
                    <User className="w-5 h-5" />
                    Profile
                  </Link>
                  <button
                    onClick={() => { handleSignOut(); setMobileOpen(false); }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium"
                    style={{ color: '#ff6464' }}
                  >
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex gap-3 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 rounded-xl text-sm font-semibold"
                    style={{ border: '1px solid rgba(255,255,255,0.1)', color: '#ccc' }}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 rounded-xl text-sm font-semibold"
                    style={{ background: 'rgba(0, 240, 255, 0.15)', border: '1px solid rgba(0, 240, 255, 0.3)', color: '#fff' }}
                  >
                    Join Now
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;