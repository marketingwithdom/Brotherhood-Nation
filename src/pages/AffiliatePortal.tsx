import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getAffiliateStats, manageChapter, type AffiliateStats } from '../lib/api';
import {
  Users, Building2, TrendingUp, MapPin, Plus, LayoutDashboard,
  Search, BarChart3, Settings, UserCheck, History, Activity, DollarSign, Clock, XCircle, Target, FileText
} from 'lucide-react';
import { Navigate, Link } from 'react-router-dom';
import { Button, LoadingSpinner } from '../components/ui';
import { CyberBackground, CyberStatusDot } from '../components/ui/CyberBackground';

type Tab = 'overview' | 'chapters' | 'activity' | 'settings';

const AffiliatePortal = () => {
  const { roles, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showChapterModal, setShowChapterModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState<any>(null);
  const [chapterForm, setChapterForm] = useState({
    name: '', city: '', state: '', region: '', description: '',
    visibility: 'public_apply', meeting_frequency: 'monthly', meeting_day: '', meeting_time: ''
  });
  const [assignLeaderForm, setAssignLeaderForm] = useState({ chapter_id: '', leader_user_id: '' });

  const isAffiliate = roles.some(r => r.role === 'affiliate' || r.role === 'platform_admin');

  useEffect(() => {
    if (isAffiliate) fetchData();
    else if (!authLoading) setLoading(false);
  }, [isAffiliate, authLoading]);

  const fetchData = async () => {
    try { setLoading(true); const data = await getAffiliateStats(); setStats(data); }
    catch (err) { console.error('Error fetching affiliate stats:', err); }
    finally { setLoading(false); }
  };

  const handleCreateOrUpdateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const orgId = roles.find(r => r.role === 'affiliate')?.org_id;
      if (!orgId && !roles.some(r => r.role === 'platform_admin')) throw new Error('No organization found');
      const action = selectedChapter ? 'update' : 'create';
      await manageChapter({ action, ...chapterForm, org_id: orgId || undefined, chapter_id: selectedChapter?.id });
      await fetchData();
      setShowChapterModal(false);
      resetForm();
    } catch (err: any) { alert('Error: ' + err.message); }
    finally { setIsSubmitting(false); }
  };

  const handleAssignLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      await manageChapter({ action: 'assign_leader', chapter_id: assignLeaderForm.chapter_id, leader_user_id: assignLeaderForm.leader_user_id });
      alert('Leader assigned successfully');
      await fetchData();
      setAssignLeaderForm({ chapter_id: '', leader_user_id: '' });
    } catch (err: any) { alert('Error: ' + err.message); }
    finally { setIsSubmitting(false); }
  };

  const resetForm = () => {
    setChapterForm({ name: '', city: '', state: '', region: '', description: '', visibility: 'public_apply', meeting_frequency: 'monthly', meeting_day: '', meeting_time: '' });
    setSelectedChapter(null);
  };

  const openEditModal = (chapter: any) => {
    setSelectedChapter(chapter);
    setChapterForm({
      name: chapter.name, city: chapter.city || '', state: chapter.state || '', region: chapter.region || '',
      description: chapter.description || '', visibility: chapter.visibility || 'public_apply',
      meeting_frequency: chapter.meeting_frequency || 'monthly', meeting_day: chapter.meeting_day || '', meeting_time: chapter.meeting_time || ''
    });
    setShowChapterModal(true);
  };

  if (authLoading || loading) return <LoadingSpinner text="Loading affiliate portal..." />;
  if (!isAffiliate) return <Navigate to="/dashboard" />;

  const tabs: Tab[] = ['overview', 'chapters', 'activity', 'settings'];

  return (
    <div className="space-y-8 pb-12 animate-fade-in relative">
      <CyberBackground variant="dots" className="opacity-30" />

      <div className="page-header relative">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <CyberStatusDot status="active" />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00f0ff' }}>Affiliate Command Center</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Affiliate Portal</h1>
          <p className="mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Manage your chapters and monitor organization performance</p>
        </div>
        <div className="flex gap-3 relative z-10">
          <Link to="/playbook">
            <Button variant="secondary" className="gap-2">
              <FileText className="w-4 h-4" />
              Affiliate Playbook
            </Button>
          </Link>
          <Button onClick={() => { resetForm(); setShowChapterModal(true); }}>+ New Chapter</Button>
        </div>
      </div>

      <div className="tab-bar-cyber max-w-fit relative">
        {tabs.map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={activeTab === tab ? 'tab-btn-cyber-active' : 'tab-btn-cyber-inactive'}>
            {activeTab === tab && <CyberStatusDot status="active" className="mr-1.5" />}
            <span className="capitalize">{tab}</span>
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { title: 'Total Chapters', value: stats?.stats.total_chapters || 0, icon: Building2, trend: `${stats?.stats.active_chapters} active`, color: '#00f0ff' },
                { title: 'Total Members', value: stats?.stats.total_members || 0, icon: Users, trend: `${stats?.stats.avg_members_per_chapter} avg/chapter`, color: '#8b5cf6' },
                { title: 'Referrals', value: stats?.stats.total_referrals || 0, icon: TrendingUp, trend: `${stats?.stats.win_rate}% win rate`, color: '#00ff88' },
                { title: 'Economic Value', value: `$${(stats?.stats.total_estimated_value || 0).toLocaleString()}`, icon: DollarSign, trend: 'Total estimated', color: '#facc15' },
              ].map((stat, i) => (
                <div key={stat.title} className="stat-card-cyber group animate-fade-in-up" style={{ animationDelay: `${i * 80}ms` }}>
                  <div className="absolute top-0 left-0 right-0 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity"
                       style={{ background: `linear-gradient(90deg, transparent, ${stat.color}, transparent)` }} />
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2.5 rounded-xl border" style={{ background: `${stat.color}10`, borderColor: `${stat.color}20` }}>
                      <stat.icon className="w-6 h-6" style={{ color: stat.color }} />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>{stat.title}</span>
                  </div>
                  <div className="text-3xl font-black text-white">{stat.value}</div>
                  <div className="mt-2 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>{stat.trend}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 card-cyber p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-neon-cyan" /> Network Activity
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 rounded-xl" style={{ background: 'rgba(0,240,255,0.05)', border: '1px solid rgba(0,240,255,0.08)' }}>
                    <p className="text-sm font-medium mb-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Meetings Completed</p>
                    <p className="text-2xl font-bold text-white">{stats?.stats.completed_meetings}</p>
                    <div className="mt-2 rounded-full h-1.5 overflow-hidden" style={{ background: 'rgba(0,240,255,0.1)' }}>
                      <div className="h-1.5 rounded-full transition-all" style={{ width: `${stats?.stats.total_meetings ? (stats.stats.completed_meetings / stats.stats.total_meetings) * 100 : 0}%`, background: 'rgba(0,240,255,0.5)', boxShadow: '0 0 8px rgba(0,240,255,0.2)' }} />
                    </div>
                  </div>
                  <div className="p-4 rounded-xl" style={{ background: 'rgba(139,92,246,0.05)', border: '1px solid rgba(139,92,246,0.08)' }}>
                    <p className="text-sm font-medium mb-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Pending Requests</p>
                    <p className="text-2xl font-bold text-white">{stats?.stats.pending_member_requests}</p>
                    <p className="text-xs mt-1 font-medium flex items-center gap-1" style={{ color: '#facc15' }}>
                      <Clock className="w-3 h-3" /> Needs Attention
                    </p>
                  </div>
                </div>
              </div>

              <div className="card-cyber p-6">
                <h3 className="font-bold text-white mb-6 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-neon-cyan" /> Quick Actions
                </h3>
                <form onSubmit={handleAssignLeader} className="space-y-4">
                  <div>
                    <label className="label-cyber">Assign Chapter Leader</label>
                    <select required value={assignLeaderForm.chapter_id}
                      onChange={(e) => setAssignLeaderForm({ ...assignLeaderForm, chapter_id: e.target.value })}
                      className="select-cyber">
                      <option value="">Select Chapter...</option>
                      {stats?.chapters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <input required type="text" placeholder="Leader User UUID..."
                      value={assignLeaderForm.leader_user_id}
                      onChange={(e) => setAssignLeaderForm({ ...assignLeaderForm, leader_user_id: e.target.value })}
                      className="input-cyber" />
                    <p className="text-[10px] mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>Use member's ID from Directory</p>
                  </div>
                  <button type="submit" disabled={isSubmitting}
                    className="w-full py-2.5 rounded-xl font-bold text-sm transition-all disabled:opacity-50"
                    style={{ background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.2)', color: '#00f0ff' }}>
                    {isSubmitting ? 'Processing...' : 'Assign Role'}
                  </button>
                </form>
              </div>
            </div>
          </>
        )}

        {activeTab === 'chapters' && (
          <div className="card-cyber overflow-hidden" style={{ padding: 0 }}>
            <div className="p-6 border-b flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
              <h3 className="font-bold text-white">Your Chapters</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.2)' }} size={16} />
                <input type="text" placeholder="Filter chapters..." className="input-cyber pl-9 md:w-64 text-xs" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr style={{ background: 'rgba(45,74,163,0.08)' }}>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Chapter</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Location</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Status</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Members</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-right" style={{ color: 'rgba(255,255,255,0.3)' }}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.1)' }}>
                  {stats?.chapters.map((chapter) => (
                    <tr key={chapter.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white text-sm">{chapter.name}</div>
                        <div className="text-xs font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>/{chapter.id.slice(0, 8)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
                          <MapPin className="w-3.5 h-3.5" /> {chapter.city}, {chapter.state}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={chapter.status === 'active' ? 'badge-cyber-green' : 'badge-cyber-red'}>{chapter.status}</span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-white">{chapter.member_count}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => openEditModal(chapter)} className="text-xs font-bold hover:underline" style={{ color: '#00f0ff' }}>Edit Settings</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="card-cyber p-6">
            <div className="flex items-center gap-2 mb-6">
              <History className="w-5 h-5 text-neon-cyan" />
              <h3 className="font-bold text-white">Affiliate Activity Log</h3>
            </div>
            <div className="space-y-6">
              {stats?.recent_activity.length ? stats.recent_activity.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className="mt-1">
                    <div className={`p-2 rounded-full ${
                      item.activity_type.includes('created') ? 'bg-green-500/10 text-green-400' :
                      item.activity_type.includes('suspended') ? 'bg-red-500/10 text-red-400' : 'bg-cyan-500/10 text-cyan-400'
                    }`}>
                      <Activity className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">{item.description}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      {new Date(item.created_at).toLocaleString()} • {item.activity_type.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
              )) : (
                <div className="text-center py-12 italic" style={{ color: 'rgba(255,255,255,0.2)' }}>No recent activity logged.</div>
              )}
            </div>
          </div>
        )}
      </div>

      {showChapterModal && (
        <div className="modal-cyber-overlay">
          <div className="modal-cyber-content max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="modal-cyber-header">
              <div>
                <h3 className="text-xl font-bold text-white">{selectedChapter ? 'Edit Chapter' : 'Create New Chapter'}</h3>
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>Configure your local networking hub</p>
              </div>
              <button onClick={() => setShowChapterModal(false)} className="p-2 rounded-xl transition-colors" style={{ color: 'rgba(255,255,255,0.3)' }}>
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleCreateOrUpdateChapter} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="label-cyber">Chapter Name</label>
                  <input required type="text" className="input-cyber" placeholder="e.g. Dallas Downtown"
                    value={chapterForm.name} onChange={(e) => setChapterForm({ ...chapterForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="label-cyber">City</label>
                  <input required type="text" className="input-cyber" value={chapterForm.city}
                    onChange={(e) => setChapterForm({ ...chapterForm, city: e.target.value })} />
                </div>
                <div>
                  <label className="label-cyber">State</label>
                  <input required type="text" className="input-cyber" value={chapterForm.state}
                    onChange={(e) => setChapterForm({ ...chapterForm, state: e.target.value })} />
                </div>
                <div>
                  <label className="label-cyber">Meeting Frequency</label>
                  <select className="select-cyber" value={chapterForm.meeting_frequency}
                    onChange={(e) => setChapterForm({ ...chapterForm, meeting_frequency: e.target.value })}>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Bi-Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="label-cyber">Visibility</label>
                  <select className="select-cyber" value={chapterForm.visibility}
                    onChange={(e) => setChapterForm({ ...chapterForm, visibility: e.target.value })}>
                    <option value="public_apply">Public - Allow Applications</option>
                    <option value="private_invite">Private - Invite Only</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="label-cyber">Description</label>
                  <textarea rows={3} className="textarea-cyber" placeholder="Describe the focus of this chapter..."
                    value={chapterForm.description} onChange={(e) => setChapterForm({ ...chapterForm, description: e.target.value })} />
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowChapterModal(false)}
                  className="flex-1 py-3 rounded-xl font-bold text-sm transition-all"
                  style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="flex-1 py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-50"
                  style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid rgba(0,240,255,0.25)', color: '#fff' }}>
                  {isSubmitting ? 'Saving...' : selectedChapter ? 'Update Chapter' : 'Launch Chapter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AffiliatePortal;