import { useState } from 'react';
import { 
  BookOpen, Target, Users, Megaphone, ShieldCheck, 
  FileText, ArrowRight, Download, CheckCircle2, ChevronRight,
  GraduationCap, Cpu
} from 'lucide-react';
import { Badge } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { CyberBackground, CyberStatusDot, CyberScanLine } from '../components/ui/CyberBackground';

const Playbook = () => {
  const [activeCategory, setActiveTab] = useState<'leader' | 'affiliate' | 'marketing' | 'referral' | 'professional' | 'legal'>('leader');

  const categories = [
    { id: 'leader', label: 'Chapter Leader', icon: Users, description: 'Core operations for chapter success', color: '#00f0ff' },
    { id: 'affiliate', label: 'Affiliate Onboarding', icon: Target, description: 'Launch and scale your city license', color: '#8b5cf6' },
    { id: 'marketing', label: 'Marketing Kit', icon: Megaphone, description: 'Promote your chapter and brand', color: '#00ff88' },
    { id: 'referral', label: 'Referral Protocols', icon: ArrowRight, description: 'Maximizing business exchange', color: '#facc15' },
    { id: 'professional', label: 'Professional Dev', icon: GraduationCap, description: 'Education and leadership growth', color: '#ff6464' },
    { id: 'legal', label: 'Legal & Compliance', icon: ShieldCheck, description: 'Standard agreements and rules', color: '#94a3b8' },
  ];

  const categoryContent = {
    leader: {
      title: 'Chapter Leader Playbook',
      summary: 'Your operating system for a thriving local brotherhood.',
      items: [
        { title: 'Mission & Values', description: 'Integrity, Brotherhood, Excellence, and Impact.' },
        { title: 'Setting Up Your Chapter', description: 'Finding the right venue and recruitment strategy.' },
        { title: 'Managing Operations', description: 'Roles, responsibilities, and platform usage.' },
        { title: 'Marketing & Growth', description: 'LinkedIn strategy and community involvement.' },
        { title: 'Financial Management', description: 'License fees, member dues, and sponsorships.' }
      ],
      files: [
        { name: 'Chapter Leader Playbook (Full)', size: '1.2 MB', type: 'PDF' },
        { name: 'Weekly Meeting Template', size: '450 KB', type: 'DOCX' },
        { name: 'Monthly Strategy Session', size: '380 KB', type: 'PDF' }
      ]
    },
    affiliate: {
      title: 'Affiliate Onboarding',
      summary: 'Step-by-step guide to launching a licensed city.',
      items: [
        { title: 'Phase 1: Setup', description: 'Sign agreement, setup Stripe, and complete profile.' },
        { title: 'Phase 2: Foundation', description: 'Secure venue and identify the Founding Five.' },
        { title: 'Phase 3: Pre-Launch', description: 'Information Mixer and Social Media setup.' },
        { title: 'Phase 4: Launch', description: 'First meeting and member onboarding.' }
      ],
      files: [
        { name: 'Onboarding Checklist', size: '250 KB', type: 'PDF' },
        { name: 'Affiliate Welcome Guide', size: '1.5 MB', type: 'PDF' }
      ]
    },
    marketing: {
      title: 'Marketing Kit',
      summary: 'Ready-to-use assets for your chapter.',
      items: [
        { title: 'Cyber-Premium Aesthetic', description: 'Deep Black, Electric Cyan, and Slate Gray direction.' },
        { title: 'Instagram Templates', description: 'Announcement and Value Prop post templates.' },
        { title: 'LinkedIn Templates', description: 'Founding Five search and Economic Impact templates.' },
        { title: 'Sales Empowerment', description: 'AI personalization, scripts, and objection handling.' }
      ],
      files: [
        { name: 'Brand Assets Pack', size: '12.5 MB', type: 'ZIP' },
        { name: 'Info Session Slide Deck', size: '4.2 MB', type: 'PPTX' },
        { name: 'Launch Press Release', size: '150 KB', type: 'DOCX' }
      ]
    },
    referral: {
      title: 'Referral Protocols',
      summary: 'Maximizing the economic impact of the network.',
      items: [
        { title: 'Structured Referral Process', description: 'Standardized methods for passing business.' },
        { title: 'Referral Tracking', description: 'Using the dashboard for real-time reporting.' },
        { title: 'Project Collaboration', description: 'Multi-member project workflows.' }
      ],
      files: [
        { name: 'Referral Tracking Guide', size: '850 KB', type: 'PDF' },
        { name: 'Collaboration SOP', size: '620 KB', type: 'PDF' }
      ]
    },
    professional: {
      title: 'Professional Development',
      summary: 'Continuous growth for the high-impact man.',
      items: [
        { title: 'Sales & Recruitment', description: 'Warm intros and pricing objection handling.' },
        { title: 'Leadership & Integrity', description: 'Extreme accountability and leading by example.' },
        { title: 'Operations & Efficiency', description: 'Time blocking and SOPs for business growth.' },
        { title: 'Technology & AI', description: 'AI as a sales co-pilot and data-driven growth.' }
      ],
      files: [
        { name: 'Education Minute Topics', size: '320 KB', type: 'PDF' },
        { name: 'Leadership Excellence Guide', size: '2.1 MB', type: 'PDF' }
      ]
    },
    legal: {
      title: 'Legal & Compliance',
      summary: 'Maintaining the integrity of the organization.',
      items: [
        { title: 'Member Code of Conduct', description: 'Professional integrity, respect, and commitment.' },
        { title: 'Conflict Resolution', description: 'Mediation and private resolution protocols.' },
        { title: 'Non-Competition', description: 'Exclusive seats and poaching protections.' },
        { title: 'Compliance', description: 'Adhering to local laws and licensing terms.' }
      ],
      files: [
        { name: 'License Agreement Draft', size: '1.1 MB', type: 'PDF' },
        { name: 'Privacy Policy Template', size: '240 KB', type: 'PDF' }
      ]
    }
  };

  const current = categoryContent[activeCategory as keyof typeof categoryContent];

  return (
    <div className="space-y-8 pb-12 animate-fade-in relative">
      <CyberBackground variant="grid" className="opacity-20" />
      
      <div className="page-header relative">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <CyberStatusDot status="active" />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00f0ff' }}>Knowledge Base</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Resource Playbook</h1>
          <p className="mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Master the Brotherhood Nation "Chapter-in-a-Box" operating system.</p>
        </motion.div>
        <div className="flex gap-3 relative z-10">
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white">
            <Download className="w-4 h-4" /> Download All
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-8 relative z-10">
        {/* Navigation Sidebar */}
        <div className="space-y-3">
          {categories.map((cat, index) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <motion.button
                key={cat.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                onClick={() => setActiveTab(cat.id as any)}
                className={`w-full text-left p-4 rounded-2xl transition-all border group relative overflow-hidden ${
                  isActive
                    ? 'border-neon-cyan/30 bg-neon-cyan/5 shadow-[0_0_20px_rgba(0,240,255,0.05)]'
                    : 'border-white/5 hover:bg-white/5 text-white/40'
                }`}
              >
                {isActive && <div className="absolute top-0 left-0 bottom-0 w-1 bg-neon-cyan" />}
                <div className="flex items-center gap-3 mb-1">
                  <div className={`p-2 rounded-xl transition-colors ${
                    isActive ? 'bg-neon-cyan/20 text-neon-cyan' : 'bg-white/5 text-white/20 group-hover:bg-white/10'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`font-bold text-sm ${isActive ? 'text-white' : 'group-hover:text-white/60'}`}>
                    {cat.label}
                  </span>
                </div>
                <p className="text-[10px] uppercase tracking-widest pl-11 opacity-60 font-medium">{cat.description}</p>
              </motion.button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3 space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="card-cyber p-8">
                <CyberScanLine />
                <div className="flex justify-between items-start mb-8 relative z-10">
                  <div>
                    <Badge className="badge-cyber mb-3">
                      {activeCategory} Module
                    </Badge>
                    <h2 className="text-3xl font-bold text-white mb-2">{current.title}</h2>
                    <p className="text-white/40 text-lg">{current.summary}</p>
                  </div>
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center border border-neon-cyan/20 bg-neon-cyan/5 text-neon-cyan">
                    <BookOpen className="w-8 h-8" />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-10 relative z-10">
                  {current.items.map((item, i) => (
                    <motion.div 
                      key={i} 
                      whileHover={{ y: -2, backgroundColor: 'rgba(255,255,255,0.03)' }}
                      className="flex gap-4 p-5 rounded-2xl border border-white/5 bg-white/[0.01] transition-all group cursor-pointer"
                    >
                      <div className="mt-1">
                        <CheckCircle2 className="w-5 h-5 text-neon-green" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white group-hover:text-neon-cyan transition-colors">{item.title}</h4>
                        <p className="text-sm text-white/40 mt-1">{item.description}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="border-t border-white/5 pt-8 relative z-10">
                  <h3 className="font-bold text-white mb-6 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-neon-cyan" />
                    Downloadable Assets
                  </h3>
                  <div className="space-y-3">
                    {current.files.map((file, i) => (
                      <motion.div 
                        key={i} 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.1 }}
                        className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/10 bg-white/5 text-[10px] font-black text-white/20 group-hover:border-neon-cyan/30 group-hover:text-neon-cyan transition-all">
                            {file.type}
                          </div>
                          <div>
                            <p className="font-bold text-white text-sm">{file.name}</p>
                            <p className="text-[10px] text-white/20 uppercase tracking-widest font-bold">{file.size}</p>
                          </div>
                        </div>
                        <button className="p-2 text-white/20 hover:text-neon-cyan transition-colors">
                          <Download className="w-5 h-5" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Quick Support Card */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="card-cyber p-8 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-neon-purple/10 to-transparent pointer-events-none" />
            <div className="flex items-center gap-6 text-center md:text-left relative z-10">
              <div className="w-16 h-16 bg-neon-purple/20 border border-neon-purple/30 rounded-2xl flex items-center justify-center">
                <Cpu className="w-8 h-8 text-neon-purple" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-1">Need Implementation Support?</h3>
                <p className="text-white/40 text-sm">Access 1-on-1 operational coaching with our executive team.</p>
              </div>
            </div>
            <button className="relative z-10 flex items-center gap-2 px-6 py-3 rounded-xl font-bold bg-neon-purple/10 border border-neon-purple/30 text-neon-purple hover:bg-neon-purple/20 transition-all group">
              Contact Command <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Playbook;
