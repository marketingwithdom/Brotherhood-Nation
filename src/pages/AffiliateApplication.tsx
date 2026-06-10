import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Rocket, MapPin, Info, ChevronRight, XCircle, CheckCircle2, Cpu } from 'lucide-react';
import { motion } from 'framer-motion';
import { CyberBackground, CyberStatusDot, CyberScanLine } from '../components/ui/CyberBackground';

const AffiliateApplication = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cityRegion, setCityRegion] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const { error: submitError } = await supabase
        .from('affiliate_applications')
        .insert([
          {
            user_id: user.id,
            city_region: cityRegion,
            status: 'pending'
          }
        ]);

      if (submitError) throw submitError;
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto py-20 text-center space-y-8 relative"
      >
        <CyberBackground variant="grid" className="opacity-20" />
        <div className="bg-neon-cyan/10 border border-neon-cyan/30 p-6 rounded-full w-fit mx-auto relative z-10 shadow-[0_0_30px_rgba(0,240,255,0.2)]">
          <CheckCircle2 className="w-16 h-16 text-neon-cyan" />
        </div>
        <div className="space-y-4 relative z-10">
          <h1 className="text-4xl font-bold text-white">Application Received</h1>
          <p className="text-xl text-white/60 max-w-md mx-auto">
            Your request to expand to <span className="text-neon-cyan font-bold">{cityRegion}</span> has been logged in our system. Our team will review the territory and reach out within 48 hours.
          </p>
        </div>
        <div className="pt-8 relative z-10">
          <button
            onClick={() => navigate('/dashboard')}
            className="px-8 py-3 bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-bold rounded-xl hover:bg-neon-cyan/20 transition-all"
          >
            Return to Command Center
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-12 animate-fade-in relative">
      <CyberBackground variant="grid" className="opacity-10" />
      
      <div className="text-center space-y-4 mb-12 relative z-10">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-neon-cyan/10 border border-neon-cyan/20 p-3 rounded-2xl w-fit mx-auto"
        >
          <Rocket className="w-8 h-8 text-neon-cyan" />
        </motion.div>
        <h1 className="text-4xl font-bold text-white">Launch Your Chapter</h1>
        <p className="text-xl text-white/40">
          Bring the Brotherhood Nation networking model to your city and build a powerful local community.
        </p>
      </div>

      <div className="card-cyber overflow-hidden relative z-10">
        <CyberScanLine />
        <form onSubmit={handleSubmit} className="divide-y divide-white/5 relative z-10">
          <div className="p-8 space-y-8">
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm font-medium flex items-center gap-3">
                <XCircle className="w-5 h-5 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="label-cyber flex items-center gap-2 mb-0">
                  <MapPin className="w-4 h-4 text-neon-cyan" />
                  Target City / Region
                </label>
                <div className="flex items-center gap-2">
                  <CyberStatusDot status="active" />
                  <span className="text-[10px] font-bold text-neon-cyan uppercase tracking-widest">Territory Check</span>
                </div>
              </div>
              <input
                type="text"
                required
                value={cityRegion}
                onChange={(e) => setCityRegion(e.target.value)}
                placeholder="e.g. Austin, TX or North Orange County"
                className="input-cyber text-lg py-4 h-16"
              />
              <p className="text-sm text-white/30 flex items-center gap-2">
                <Info className="w-4 h-4 text-white/20" />
                Tell us where you want to launch. We'll check for territory availability.
              </p>
            </div>

            <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/5 space-y-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-neon-purple" />
                Next Steps in Your Journey
              </h3>
              <div className="grid gap-3">
                {[
                  { step: '1. Review', desc: 'Our team audits your application and local market potential.' },
                  { step: '2. Interview', desc: "We'll schedule a brief call to discuss your vision." },
                  { step: '3. Licensing', desc: 'Secure your territory and get access to the "Chapter-in-a-Box" toolkit.' },
                  { step: '4. Launch', desc: 'Start recruiting members and hosting your first meetings.' }
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 text-sm">
                    <span className="font-bold text-neon-cyan shrink-0">{item.step}</span>
                    <span className="text-white/50">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white/[0.01] p-8">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 text-lg font-bold rounded-xl transition-all relative overflow-hidden group shadow-[0_0_20px_rgba(0,240,255,0.1)] hover:shadow-[0_0_30px_rgba(0,240,255,0.2)]"
              style={{ background: 'linear-gradient(135deg, rgba(0,240,255,0.2) 0%, rgba(45,74,163,0.4) 100%)', border: '1px solid rgba(0,240,255,0.3)', color: '#fff' }}
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {loading ? 'Processing Submission...' : 'Submit Expansion Application'}
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
            <p className="text-center text-[10px] text-white/20 uppercase tracking-widest font-bold mt-4">
              By submitting, you agree to our Affiliate Discovery process.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AffiliateApplication;
