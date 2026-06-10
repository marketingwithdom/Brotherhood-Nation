import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { getChapterStats, approveMember, createEvent, approveOpportunity } from '../lib/api';
import {
  Users, Calendar, Target, BarChart3, CheckCircle, XCircle,
  UserMinus, Plus, Clock, MapPin, FileText, DollarSign, Cpu
} from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { Badge, Button, LoadingSpinner } from '../components/ui';
import { CyberBackground, CyberStatusDot, CyberScanLine } from '../components/ui/CyberBackground';

type Tab = 'dashboard' | 'roster' | 'events' | 'opportunities';

const LeaderPortal = () => {
  const { roles, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '', description: '', start_time: '', location: '', type: 'meeting'
  });
  const [chapter, setChapter] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const leaderRole = roles.find(r => r.role === 'chapter_leader' || r.role === 'affiliate');
  const chapterId = leaderRole?.chapter_id;

  useEffect(() => {
    if (chapterId) fetchChapterData();
    else if (!authLoading) setLoading(false);
  }, [chapterId, authLoading]);

  const fetchChapterData = async () => {
    try {
      setLoading(true);
      const { data: chapterData } = await supabase.from('chapters').select('*').eq('id', chapterId).single();
      setChapter(chapterData);
      const statsData = await getChapterStats(chapterId as string);
      setStats(statsData);
      const { data: membersData } = await supabase
        .from('chapter_members').select('*, profiles (id, full_name, business_name, job_title, profile_photo_url)')
        .eq('chapter_id', chapterId).order('created_at', { ascending: false });
      setMembers(membersData || []);
      const { data: eventsData } = await supabase.from('events').select('*').eq('chapter_id', chapterId).order('start_time', { ascending: true });
      setEvents(eventsData || []);
      const { data: oppsData } = await supabase
        .from('opportunities').select('*, profiles!opportunities_author_id_fkey (full_name, business_name)')
        .eq('chapter_id', chapterId).order('created_at', { ascending: false });
      setOpportunities(oppsData || []);
    } catch (err: any) { console.error('Error fetching chapter data:', err); }
    finally { setLoading(false); }
  };

  const handleApprove = async (membershipId: string) => {
    await approveMember(membershipId, 'approved');
    setMembers(members.map(m => m.id === membershipId ? { ...m, membership_status: 'approved' } : m));
  };
  const handleReject = async (membershipId: string) => {
    await approveMember(membershipId, 'rejected');
    setMembers(members.filter(m => m.id !== membershipId));
  };
  const handleToggleOpportunity = async (oppId: string, approved: boolean) => {
    await approveOpportunity({ opportunity_id: oppId, action: approved ? 'approved' : 'rejected' });
    setOpportunities(opportunities.map(o => o.id === oppId ? { ...o, is_approved: approved, status: approved ? 'active' : 'pending' } : o));
  };
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await createEvent({ chapter_id: chapterId as string, title: newEvent.title, description: newEvent.description, start_time: newEvent.start_time, category: newEvent.type, address_line1: newEvent.location });
    setEvents([...events, data]);
    setShowEventModal(false);
    setNewEvent({ title: '', description: '', start_time: '', location: '', type: 'meeting' });
  };

  if (authLoading || loading) return <LoadingSpinner text="Loading leader portal..." />;
  if (!chapterId) return <Navigate to="/dashboard" />;

  const tabs: Tab[] = ['dashboard', 'roster', 'events', 'opportunities'];

  return (
    <div className="space-y-8 pb-12 animate-fade-in relative">
      <CyberBackground variant="grid" className="opacity-30" />

      {/* Header */}
      <div className="page-header relative">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <CyberStatusDot status="active" />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00f0ff' }}>Leader Command Center</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Chapter Leader Portal</h1>
          <p className="mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Managing {chapter?.name}</p>
        </div>
        <div className="tab-bar-cyber">
          {tabs.map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={activeTab === tab ? 'tab-btn-cyber-active' : 'tab-btn-cyber-inactive'}>
              {tab}
            </button>
          ))}
          <Link to="/playbook" className="ml-auto">
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all hover:bg-white/5 border border-white/10"
                    style={{ color: 'rgba(255,255,255,0.6)' }}>
              <FileText className="w-4 h-4" />
              Resource Playbook
            </button>
          </Link>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="space-y-8 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Members', value: stats?.member_count || 0, icon: Users, trend: 'Active participants', color: '#00f0ff' },
              { title: 'Meetings', value: stats?.meeting_stats?.total_meetings || 0, icon: Calendar, trend: 'Scheduled 1-on-1s', color: '#00ff88' },
              { title: 'Referrals', value: stats?.referral_stats?.total_referrals || 0, icon: Target, trend: 'Opportunities shared', color: '#8b5cf6' },
              { title: 'Value', value: `$${(stats?.referral_stats?.total_closed_value || 0).toLocaleString()}`, icon: DollarSign, trend: 'Total business closed', color: '#facc15' },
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

          <div className="grid lg:grid-cols-2 gap-8">
            <div className="card-cyber p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-white">Membership Requests</h3>
                <button onClick={() => setActiveTab('roster')} className="text-xs font-bold hover:underline" style={{ color: '#00f0ff' }}>View All</button>
              </div>
              <div className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
                {members.filter(m => m.membership_status === 'pending').length > 0 ? (
                  members.filter(m => m.membership_status === 'pending').map((member) => (
                    <div key={member.id} className="p-4 flex items-center justify-between hover:bg-white/[0.02]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
                             style={{ background: 'rgba(0,240,255,0.08)', border: '1px solid rgba(0,240,255,0.1)', color: '#00f0ff' }}>
                          {member.profiles?.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{member.profiles?.full_name}</p>
                          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{member.profiles?.business_name}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleApprove(member.id)}
                          className="p-2 rounded-lg" style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.2)', color: '#00ff88' }}>
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button onClick={() => handleReject(member.id)}
                          className="p-2 rounded-lg" style={{ background: 'rgba(255,50,50,0.1)', border: '1px solid rgba(255,50,50,0.2)', color: '#ff6464' }}>
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-sm" style={{ color: 'rgba(255,255,255,0.2)' }}>No pending requests</div>
                )}
              </div>
            </div>

            <div className="card-cyber p-6">
              <h3 className="text-xl font-bold text-white mb-6">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setShowEventModal(true)}
                  className="p-4 rounded-xl border text-left transition-all hover:-translate-y-0.5"
                  style={{ background: 'rgba(0,240,255,0.05)', borderColor: 'rgba(0,240,255,0.1)' }}>
                  <Plus className="w-6 h-6 mb-2 text-neon-cyan" />
                  <p className="font-bold text-sm text-white">New Event</p>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Schedule chapter meeting</p>
                </button>
                <button onClick={() => setActiveTab('opportunities')}
                  className="p-4 rounded-xl border text-left transition-all hover:-translate-y-0.5"
                  style={{ background: 'rgba(139,92,246,0.05)', borderColor: 'rgba(139,92,246,0.1)' }}>
                  <Target className="w-6 h-6 mb-2 text-neon-purple" />
                  <p className="font-bold text-sm text-white">Review</p>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Approve opportunities</p>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'roster' && (
        <div className="card-cyber overflow-hidden animate-fade-in" style={{ padding: 0 }}>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr style={{ background: 'rgba(45,74,163,0.08)' }}>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Member</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Business</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Status</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Joined</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-right" style={{ color: 'rgba(255,255,255,0.3)' }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.1)' }}>
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
                             style={{ background: 'rgba(0,240,255,0.08)', color: '#00f0ff' }}>
                          {member.profiles?.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm">{member.profiles?.full_name}</p>
                          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{member.profiles?.job_title}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>{member.profiles?.business_name}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        member.membership_status === 'approved' ? 'badge-cyber-green' : 'badge-cyber'
                      }`}>{member.membership_status}</span>
                    </td>
                    <td className="px-6 py-4 text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>{new Date(member.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 rounded-lg transition-colors" style={{ color: 'rgba(255,255,255,0.2)' }}>
                        <UserMinus className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-white">Chapter Events</h3>
            <Button onClick={() => setShowEventModal(true)}>+ Create Event</Button>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {events.length > 0 ? events.map((event) => (
              <div key={event.id} className="card-cyber p-6 group hover:-translate-y-0.5 transition-transform">
                <CyberScanLine />
                <div className="flex justify-between items-start mb-4">
                  <span className="badge-cyber">{event.type}</span>
                  <div className="flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-medium">{new Date(event.start_time).toLocaleDateString()}</span>
                  </div>
                </div>
                <h4 className="font-bold text-lg text-white mb-2">{event.title}</h4>
                <div className="flex items-center gap-2 mb-4" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">{event.location}</span>
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                    style={{ background: 'rgba(0,240,255,0.08)', border: '1px solid rgba(0,240,255,0.15)', color: '#00f0ff' }}>Edit</button>
                  <button className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                    style={{ background: 'rgba(255,50,50,0.08)', border: '1px solid rgba(255,50,50,0.15)', color: '#ff6464' }}>Cancel</button>
                </div>
              </div>
            )) : (
              <div className="col-span-full py-16 text-center rounded-2xl border border-dashed"
                   style={{ borderColor: 'rgba(45,74,163,0.2)', color: 'rgba(255,255,255,0.2)' }}>
                <Calendar className="w-10 h-10 mx-auto mb-3" style={{ color: 'rgba(255,255,255,0.1)' }} />
                <p className="text-sm font-bold text-white/30">No events scheduled</p>
                <button onClick={() => setShowEventModal(true)} className="text-xs mt-2" style={{ color: '#00f0ff' }}>Create your first event</button>
              </div>
            )}
          </div>

          {showEventModal && (
            <div className="modal-cyber-overlay">
              <div className="modal-cyber-content max-w-md">
                <div className="modal-cyber-header">
                  <h3 className="text-xl font-bold text-white">Create Chapter Event</h3>
                  <button onClick={() => setShowEventModal(false)} style={{ color: 'rgba(255,255,255,0.3)' }}>
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
                <div className="p-6 space-y-5">
                  <form onSubmit={handleCreateEvent}>
                    <div className="space-y-5">
                      <div>
                        <label className="label-cyber">Event Title</label>
                        <input required type="text" value={newEvent.title}
                          onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                          placeholder="e.g. Monthly Networking Breakfast" className="input-cyber" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="label-cyber">Start Date & Time</label>
                          <input required type="datetime-local" value={newEvent.start_time}
                            onChange={(e) => setNewEvent({...newEvent, start_time: e.target.value})} className="input-cyber" />
                        </div>
                        <div>
                          <label className="label-cyber">Type</label>
                          <select value={newEvent.type}
                            onChange={(e) => setNewEvent({...newEvent, type: e.target.value})} className="select-cyber">
                            <option value="meeting">Meeting</option>
                            <option value="workshop">Workshop</option>
                            <option value="social">Social</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="label-cyber">Location</label>
                        <input required type="text" value={newEvent.location}
                          onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
                          placeholder="Venue name or address" className="input-cyber" />
                      </div>
                      <div>
                        <label className="label-cyber">Description</label>
                        <textarea value={newEvent.description}
                          onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                          placeholder="What's the agenda?" className="textarea-cyber" rows={3} />
                      </div>
                      <div className="flex gap-3 pt-4">
                        <button type="button" onClick={() => setShowEventModal(false)}
                          className="flex-1 py-3 rounded-xl font-bold text-sm transition-all"
                          style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>Cancel</button>
                        <button type="submit"
                          className="flex-1 py-3 rounded-xl font-bold text-sm transition-all"
                          style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid rgba(0,240,255,0.25)', color: '#fff' }}>Publish Event</button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'opportunities' && (
        <div className="card-cyber overflow-hidden animate-fade-in" style={{ padding: 0 }}>
          <div className="px-6 py-4 border-b" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
            <h3 className="font-bold text-white">Member Opportunities</h3>
          </div>
          <div className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.1)' }}>
            {opportunities.length > 0 ? opportunities.map((opp) => (
              <div key={opp.id} className="p-6 hover:bg-white/[0.02]">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl" style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.15)' }}>
                      <Target className="w-5 h-5 text-neon-purple" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm">Submitted by {opp.profiles?.full_name}</h4>
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{opp.profiles?.business_name} • {new Date(opp.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={opp.is_approved ? 'badge-cyber-green' : 'badge-cyber'}>{opp.status}</span>
                </div>
                <div className="p-4 rounded-xl mb-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <p className="text-sm flex gap-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                    <FileText className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'rgba(255,255,255,0.2)' }} />
                    {opp.description}
                  </p>
                </div>
                <div className="flex gap-3">
                  {!opp.is_approved ? (
                    <button onClick={() => handleToggleOpportunity(opp.id, true)}
                      className="flex-1 py-2 rounded-lg text-sm font-bold transition-all"
                      style={{ background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.2)', color: '#00f0ff' }}>Approve</button>
                  ) : (
                    <button onClick={() => handleToggleOpportunity(opp.id, false)}
                      className="flex-1 py-2 rounded-lg text-sm font-bold transition-all"
                      style={{ border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>Revoke</button>
                  )}
                  <button className="px-4 py-2 rounded-lg text-sm font-bold transition-all"
                    style={{ background: 'rgba(255,50,50,0.08)', border: '1px solid rgba(255,50,50,0.15)', color: '#ff6464' }}>Delete</button>
                </div>
              </div>
            )) : (
              <div className="p-12 text-center text-sm" style={{ color: 'rgba(255,255,255,0.2)' }}>No member opportunities submitted.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaderPortal;