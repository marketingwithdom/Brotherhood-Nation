import { Link } from 'react-router-dom';
import { Users, Briefcase, Rocket, ShieldCheck, ArrowRight, Cpu } from 'lucide-react';
import { CyberBackground, CyberStatusDot } from '../components/ui/CyberBackground';

const Home = () => {
  const features = [
    {
      icon: Users,
      title: 'Local Chapters',
      description: 'Join a community of like-minded men in your city or region.',
      color: 'cyan',
    },
    {
      icon: Briefcase,
      title: 'Referral Network',
      description: 'Track and manage business referrals with structured networking.',
      color: 'green',
    },
    {
      icon: Rocket,
      title: 'Startup Hub',
      description: 'Collaborate on new business ideas and project ventures.',
      color: 'purple',
    },
    {
      icon: ShieldCheck,
      title: 'Affiliate Model',
      description: 'License our proven model and launch your own local chapter.',
      color: 'gold',
    },
  ];

  return (
    <div className="space-y-24 pb-20 relative">
      {/* ===== Cyber Hero Section ===== */}
      <section className="relative pt-12 sm:pt-20 pb-8 overflow-hidden rounded-b-3xl">
        {/* Animated background */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #0b1120 0%, #0f1a38 50%, #182234 100%)' }}>
          <CyberBackground variant="grid" />
          <CyberBackground variant="particles" className="opacity-60" />
        </div>
        
        {/* Gradient orbs */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-blue-600/10 blur-[120px] animate-float-slow pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-cyan-500/8 blur-[100px] animate-float-slow pointer-events-none" style={{ animationDelay: '-4s' }} />

        {/* Content */}
        <div className="relative text-center space-y-8 max-w-4xl mx-auto">
          {/* Cyber badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium animate-fade-in"
               style={{ background: 'rgba(0, 240, 255, 0.08)', border: '1px solid rgba(0, 240, 255, 0.2)', color: '#00f0ff' }}>
            <CyberStatusDot status="active" />
            AI-Powered Business Network
            <Cpu className="w-3.5 h-3.5 animate-glow-pulse" />
          </div>
          
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.1] tracking-tight text-balance">
            <span className="text-white">Strengthening Local Communities Through{' '}</span>
            <span className="text-holographic">
              Men's Business Networking
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl leading-relaxed max-w-2xl mx-auto" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Brotherhood Nation is a chapter-based platform designed to help men connect, grow their businesses, and build lasting local relationships.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
            <Link
              to="/signup"
              className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl text-lg font-bold transition-all hover:-translate-y-0.5 relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, rgba(0,240,255,0.15), rgba(0,240,255,0.05))', border: '1px solid rgba(0,240,255,0.3)' }}
            >
              <span className="relative z-10 text-white flex items-center gap-2">
                Join a Chapter
                <ArrowRight className="w-5 h-5 text-neon-cyan group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
            <Link
              to="/apply-affiliate"
              className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl text-lg font-bold transition-all hover:-translate-y-0.5"
              style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }}
            >
              <ShieldCheck className="w-5 h-5 text-gold-400" />
              License for Your City
            </Link>
          </div>

          {/* Social Proof — cyber style */}
          <div className="flex items-center justify-center gap-8 pt-8 text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold border-2"
                       style={{ background: 'rgba(0, 240, 255, 0.1)', borderColor: 'rgba(0, 240, 255, 0.2)', color: '#00f0ff' }}>
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
              </div>
              <span className="font-medium text-gray-400">1,000+ Members</span>
            </div>
            <div className="h-4 w-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
            <div className="font-medium"><span className="text-white">15+</span> <span className="text-gray-500">Chapters</span></div>
            <div className="h-4 w-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
            <div className="font-medium"><span className="text-white">$2M+</span> <span className="text-gray-500">Referrals</span></div>
          </div>
        </div>
      </section>

      {/* ===== Features Grid ===== */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4"
               style={{ background: 'rgba(45,74,163,0.1)', border: '1px solid rgba(45,74,163,0.2)', color: '#5c7cd4' }}>
            <Cpu className="w-3 h-3" /> Platform Capabilities
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Everything you need to network</h2>
          <p className="text-gray-500 mt-2 max-w-xl mx-auto">Built for modern professionals who want real business connections.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => {
            const neonColors: Record<string, string> = {
              cyan: 'rgba(0,240,255,0.1)',
              green: 'rgba(0,255,136,0.1)',
              purple: 'rgba(139,92,246,0.1)',
              gold: 'rgba(255,215,0,0.1)',
            };
            const borderColors: Record<string, string> = {
              cyan: 'rgba(0,240,255,0.15)',
              green: 'rgba(0,255,136,0.15)',
              purple: 'rgba(139,92,246,0.15)',
              gold: 'rgba(255,215,0,0.15)',
            };
            const textColors: Record<string, string> = {
              cyan: '#00f0ff',
              green: '#00ff88',
              purple: '#8b5cf6',
              gold: '#facc15',
            };

            return (
              <div
                key={feature.title}
                className="bg-white p-8 rounded-2xl border border-gray-100 shadow-premium hover:shadow-premium-lg transition-all duration-300 group animate-fade-in-up relative overflow-hidden"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                {/* Top glow line on hover */}
                <div className="absolute top-0 left-0 right-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                     style={{ background: `linear-gradient(90deg, transparent, ${textColors[feature.color]}, transparent)` }} />
                
                <div className="p-3.5 rounded-xl w-fit mb-5 group-hover:scale-110 transition-transform duration-300"
                     style={{ background: neonColors[feature.color], border: `1px solid ${borderColors[feature.color]}` }}>
                  <feature.icon className="w-6 h-6" style={{ color: textColors[feature.color] }} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===== Cyber CTA ===== */}
      <section className="relative overflow-hidden rounded-3xl shadow-premium-xl max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl p-12 sm:p-16 text-center"
             style={{ background: 'linear-gradient(135deg, #0b1120 0%, #0f1a38 50%, #182234 100%)' }}>
          <CyberBackground variant="orb" />
          <CyberBackground variant="particles" className="opacity-40" />
          
          {/* Scan line */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/20 to-transparent" />
          
          <div className="relative">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4"
                 style={{ background: 'rgba(0,240,255,0.08)', border: '1px solid rgba(0,240,255,0.15)', color: '#00f0ff' }}>
              <CyberStatusDot status="active" /> Network Status: Growing
            </div>
            <h2 className="text-4xl sm:text-5xl font-extrabold mb-4 tracking-tight text-white">
              Ready to grow your network?
            </h2>
            <p className="text-lg sm:text-xl mb-10 max-w-xl mx-auto" style={{ color: 'rgba(255,255,255,0.5)' }}>
              Join thousands of men building business and brotherhood nationwide.
            </p>
            <Link
              to="/signup"
              className="group inline-flex items-center gap-2 px-10 py-4 rounded-2xl text-lg font-bold transition-all hover:-translate-y-0.5"
              style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid rgba(0,240,255,0.3)', color: '#fff' }}
            >
              Get Started Today
              <ArrowRight className="w-5 h-5 text-neon-cyan group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;