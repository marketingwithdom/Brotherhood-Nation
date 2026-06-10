import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, Plus, Clock, CheckCircle2, XCircle, Target, Users, TrendingUp, DollarSign, Cpu, Activity
} from 'lucide-react';
import { getChapterStats, updateMeetingStatus, updateReferralStatus } from '../lib/api';
import type { MeetingData, ReferralData } from '../lib/api';
import { Badge, getStatusBadge, Button, Card, LoadingSpinner } from '../components/ui';
import { CyberBackground, CyberStatusDot, DataStreamBar } from '../components/ui/CyberBackground';

const Dashboard = () => {
  const { user, roles } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<MeetingData[]>([]);
  const [referrals, setReferrals] = useState<ReferralData[]>([]);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();
      setProfile(profileData);

      const { data: meetingsData } = await supabase
        .from('meetings')
        .select(`
          *,
          requester:requester_id (full_name, business_name),
          receiver:receiver_id (full_name, business_name)
        `)
        .or(`requester_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });
      setMeetings(meetingsData || []);

      const { data: referralsData } = await supabase
        .from('referrals')
        .select(`
          *,
          requester:requester_id (full_name, business_name),
          receiver:receiver_id (full_name, business_name)
        `)
        .or(`requester_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });
      setReferrals(referralsData || []);

      const primaryChapterId = roles.find(r => r.chapter_id)?.chapter_id;
      if (primaryChapterId) {
        try {
          const statsData = await getChapterStats(primaryChapterId);
          setStats(statsData);
        } catch (err) {
          console.error('Error fetching stats:', err);
        }
      }

    } catch (err: any) {
      console.error('Error fetching dashboard data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMeeting = async (meetingId: string, action: 'accepted' | 'declined' | 'completed' | 'cancelled') => {
    try {
      await updateMeetingStatus({ meeting_id: meetingId, action });
      fetchDashboardData();
    } catch (err: any) {
      alert('Error updating meeting: ' + err.message);
    }
  };

  const handleUpdateReferral = async (referralId: string, status: any) => {
    try {
      await updateReferralStatus({ referral_id: referralId, status });
      fetchDashboardData();
    } catch (err: any) {
      alert('Error updating referral: ' + err.message);
    }
  };

  if (loading) return <LoadingSpinner text="Initializing dashboard..." />;

  const pendingMeetings = meetings.filter(m => m.status === 'pending' && m.receiver_id === user?.id);
  const activeMeetings = meetings.filter(m => m.status === "accepted" || (m.status === "pending" && m.requester_id === user?.id));
  const outgoingReferrals = referrals.filter(r => r.sender_id === user?.id);

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <CyberStatusDot status="active" />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00f0ff' }}>Dashboard Active</span>
          </div>
          <h1 className="page-title" style={{ color: '#fff' }}>Welcome, {profile?.full_name?.split(' ')[0]}</h1>
          <p className="page-subtitle">Your networking activity at a glance.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/directory">
            <Button variant="secondary">Directory</Button>
          </Link>
          <Link to="/playbook">
            <Button variant="secondary">Playbook</Button>
          </Link>
          <Link to="/chapters">
            <Button>+ Chapter</Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats — Cyber */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: 'Meetings', value: meetings.filter(m => m.status === 'completed').length, icon: Calendar, trend: 'Completed 1-on-1s', color: '#00f0ff' },
          { title: 'Referrals', value: outgoingReferrals.length, icon: Target, trend: 'Opportunities given', color: '#00ff88' },
          { title: 'Win Rate', value: stats?.referral_stats?.win_rate ? `${Math.round(stats.referral_stats.win_rate)}%` : '0%', icon: TrendingUp, trend: 'Chapter average', color: '#8b5cf6' },
          { title: 'Impact', value: `$${(stats?.referral_stats?.total_closed_value || 0).toLocaleString()}`, icon: DollarSign, trend: 'Closed chapter value', color: '#facc15' },
        ].map((stat, i) => (
          <div key={stat.title} className="stat-card-cyber group animate-fade-in-up" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="absolute top-0 left-0 right-0 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity"
                 style={{ background: `linear-gradient(90deg, transparent, ${stat.color}, transparent)` }} />
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl border" style={{ background: `${stat.color}10`, borderColor: `${stat.color}20` }}>
                <stat.icon className="w-6 h-6" style={{ color: stat.color }} />
              </div>
              <span className="stat-label">{stat.title}</span>
            </div>
            <div className="stat-value" style={{ color: '#fff' }}>{stat.value}</div>
            <div className="stat-trend mt-2">{stat.trend}</div>
          </div>
        ))}
      </div>

      {/* Activity data stream */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DataStreamBar value={stats?.meeting_stats?.completed_meetings ? (stats.meeting_stats.completed_meetings / Math.max(stats.meeting_stats.total_meetings, 1)) * 100 : 0} label="Meeting Completion Rate" />
        <DataStreamBar value={stats?.referral_stats?.win_rate || 0} label="Referral Win Rate" />
        <DataStreamBar value={stats?.member_count ? (stats.member_count / 50) * 100 : 0} label="Chapter Capacity" />
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Meetings Section — Cyber */}
        <div className="card-cyber p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-neon-cyan" />
              My Meetings
            </h2>
            <CyberStatusDot status={pendingMeetings.length > 0 ? 'active' : 'idle'} />
          </div>

          {pendingMeetings.length > 0 && (
            <div className="space-y-3 animate-fade-in">
              <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Pending Requests</h3>
              {pendingMeetings.map(meeting => (
                <div key={meeting.id} className="p-4 rounded-xl flex items-center justify-between"
                     style={{ background: 'rgba(0, 240, 255, 0.05)', border: '1px solid rgba(0, 240, 255, 0.1)' }}>
                  <div>
                    <p className="text-sm font-bold text-white">Request from {meeting.requester?.full_name}</p>
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{meeting.type} • {meeting.notes || 'No notes'}</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleUpdateMeeting(meeting.id, 'accepted')}
                      className="p-2 rounded-lg transition-colors" style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.2)', color: '#00ff88' }}>
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleUpdateMeeting(meeting.id, 'declined')}
                      className="p-2 rounded-lg transition-colors" style={{ background: 'rgba(255,50,50,0.1)', border: '1px solid rgba(255,50,50,0.2)', color: '#ff6464' }}>
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
            {activeMeetings.length > 0 ? (
              activeMeetings.map(meeting => (
                <div key={meeting.id} className="py-3 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center"
                         style={{ background: 'rgba(0,240,255,0.08)', border: '1px solid rgba(0,240,255,0.1)' }}>
                      <Clock className="w-5 h-5 text-neon-cyan" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {meeting.requester_id === user?.id ? `With ${meeting.receiver?.full_name}` : `From ${meeting.requester?.full_name}`}
                      </p>
                      <p className="text-xs capitalize" style={{ color: 'rgba(255,255,255,0.4)' }}>{meeting.status} • {meeting.type}</p>
                    </div>
                  </div>
                  {meeting.status === 'accepted' && (
                    <button 
                      onClick={() => handleUpdateMeeting(meeting.id, 'completed')}
                      className="text-xs font-bold hover:underline" style={{ color: '#00f0ff' }}>
                      Complete
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="py-12 text-center">
                <Calendar className="w-8 h-8 mx-auto mb-3" style={{ color: 'rgba(255,255,255,0.15)' }} />
                <p className="text-sm font-bold text-white/40">No active meetings</p>
                <Link to="/directory" className="text-xs mt-2 inline-block" style={{ color: '#00f0ff' }}>Browse directory →</Link>
              </div>
            )}
          </div>
        </div>

        {/* Referrals Section — Cyber */}
        <div className="card-cyber p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5" style={{ color: '#00ff88' }} />
              My Referrals
            </h2>
            <span className="text-xs font-bold" style={{ color: 'rgba(255,255,255,0.3)' }}>{referrals.length} total</span>
          </div>

          <div className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
            {referrals.length > 0 ? (
              referrals.map(ref => (
                <div key={ref.id} className="py-4 hover:bg-white/[0.02] transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <Badge variant={getStatusBadge(ref.status)}>{ref.status.replace('_', ' ')}</Badge>
                      <h3 className="font-bold text-white mt-2 text-sm">{ref.description}</h3>
                      <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
                        {ref.sender_id === user?.id ? `To ${ref.receiver?.full_name}` : `From ${ref.sender?.full_name}`}
                      </p>
                    </div>
                    {ref.estimated_value && (
                      <span className="text-sm font-bold" style={{ color: '#facc15' }}>${ref.estimated_value.toLocaleString()}</span>
                    )}
                  </div>

                  {ref.receiver_id === user?.id && ref.status === 'open' && (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => handleUpdateReferral(ref.id, 'in_progress')} 
                        className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                        style={{ background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.2)', color: '#00f0ff' }}>
                        In Progress
                      </button>
                      <button onClick={() => handleUpdateReferral(ref.id, 'closed_won')} 
                        className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                        style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.2)', color: '#00ff88' }}>
                        Won
                      </button>
                      <button onClick={() => handleUpdateReferral(ref.id, 'closed_lost')} 
                        className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                        style={{ background: 'rgba(255,50,50,0.1)', border: '1px solid rgba(255,50,50,0.2)', color: '#ff6464' }}>
                        Lost
                      </button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="py-12 text-center">
                <Target className="w-8 h-8 mx-auto mb-3" style={{ color: 'rgba(255,255,255,0.15)' }} />
                <p className="text-sm font-bold text-white/40">No referrals yet</p>
                <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>Start giving referrals to members</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;