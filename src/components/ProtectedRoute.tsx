import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from './ui';
import { CyberStatusDot } from './ui/CyberBackground';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 animate-fade-in">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
               style={{ background: 'linear-gradient(135deg, #0f1a38, #1b2a57)', border: '1px solid rgba(0,240,255,0.2)' }}>
            <div className="w-8 h-8 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
          </div>
          <div className="absolute -bottom-1 -right-1">
            <CyberStatusDot status="active" />
          </div>
        </div>
        <p className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>Verifying your session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};