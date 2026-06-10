import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Building2, Users, BookOpen, Shield, Target, DollarSign, Calendar,
  TrendingUp, Clock, AlertTriangle, Activity, BarChart3, FileText,
  UserCheck, Globe, XCircle, CheckCircle2, Cpu
} from 'lucide-react';
import { getAdminStats, adminManage, adminApplications } from '../lib/api';
import type { AdminOverview, AdminEngagement } from '../lib/api';
import { Badge, getStatusBadge, Button, LoadingSpinner } from '../components/ui';
import { CyberBackground, CyberStatusDot, DataStreamBar } from '../components/ui/CyberBackground';

const Admin = () => {
  const { isPlatformAdmin } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [engagement, setEngagement] = useState<AdminEngagement | null>(null);
  const [pending, setPending] = useState({ license_applications: 0, member_requests: 0 });
  const [monthlySignups, setMonthlySignups] = useState<Record<string, number>>({});
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [recentApps, setRecentApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'applications' | 'organizations' | 'users'>('overview');
  const [orgs, setOrgs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);

  useEffect(() => { if (isPlatformAdmin) fetchAdminData(); }, [isPlatformAdmin]);

  const fetchAdminData = async () => {
    try { setLoading(true); const stats = await getAdminStats(); setOverview(stats.overview); setEngagement(stats.engagement); setPending(stats.pending); setMonthlySignups(stats.monthly_signups); setRecentActivity(stats.recent_activity || []); setRecentApps(stats.recent_applications || []); }
    catch (err: any) { console.error('Error fetching admin data:', err.message); }
    finally { setLoading(false); }
  };
  const fetchOrgs = async () => { try { const result = await adminManage({ action: 'list', entity: 'organization' }); setOrgs((result as any).data || []); } catch (err: any) { console.error(err.message); } };
  const fetchUsers = async () => { try { const result = await adminManage({ action: 'list', entity: 'user' }); setUsers((result as any).data || []); } catch (err: any) { console.error(err.message); } };
  const fetchApplications = async (status?: string) => { try { const result = await adminApplications({ action: 'list', status, limit: 50 }); setApplications((result as any).data || []); } catch (err: any) { console.error(err.message); } };
  const handleApplicationStatus = async (appId: string, status: string) => { try { await adminApplications({ action: 'update', application_id: appId, status }); fetchApplications('pending'); fetchAdminData(); } catch (err: any) { alert('Error: ' + err.message); } };

  useEffect(() => { if (activeTab === 'organizations') fetchOrgs(); if (activeTab === 'users') fetchUsers(); if (activeTab === 'applications') fetchApplications('pending'); }, [activeTab]);

  if (!isPlatformAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Shield className="w-16 h-16 mx-auto mb-4" style={{ color: 'rgba(255,50,50,0.3)' }} />
          <h2 className="text-xl font-bold text-white">Access Denied</h2>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>Platform Admin access required.</p>
        </div>
      </div>
    );
  }

  if (loading) return <LoadingSpinner text="Loading admin console..." />;

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
    { id: 'applications' as const, label: 'Applications', icon: FileText },
    { id: 'organizations' as const, label: 'Organizations', icon: Building2 },
    { id: 'users' as const, label: 'Users', icon: Users },
  ];

  const statCards = [
    { label: 'Organizations', value: overview?.total_organizations || 0, icon: Building2, color: '#00f0ff' },
    { label: 'Total Chapters', value: overview?.total_chapters || 0, icon: BookOpen, color: '#8b5cf6' },
    { label: 'Active Chapters', value: overview?.active_chapters || 0, icon: Globe, color: '#00ff88' },
    { label: 'Suspended', value: overview?.suspended_chapters || 0, icon: AlertTriangle, color: '#ff6464' },
    { label: 'Total Users', value: overview?.total_users || 0, icon: Users, color: '#00f0ff' },
    { label: 'Affiliates', value: overview?.total_affiliates || 0, icon: Shield, color: '#facc15' },
    { label: 'Leaders', value: overview?.total_chapter_leaders || 0, icon: UserCheck, color: '#8b5cf6' },
    { label: 'Members', value: overview?.total_members || 0, icon: Users, color: '#00ff88' },
  ];

  return (
    <div className="space-y-8 pb-12 animate-fade-in relative">
      <CyberBackground variant="particles" className="opacity-40" />

      <div className="page-header relative">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <CyberStatusDot status="active" />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00f0ff' }}>Admin Console • Superuser</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Admin Console</h1>
          <p className="mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Platform-wide monitoring and management</p>
        </div>
        <div className="tab-bar-cyber">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={activeTab === tab.id ? 'tab-btn-cyber-active' : 'tab-btn-cyber-inactive flex items-center gap-1.5'}>
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {statCards.map((stat, i) => (
              <div key={stat.label} className="stat-card-cyber group animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="absolute top-0 left-0 right-0 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity"
                     style={{ background: `linear-gradient(90deg, transparent, ${stat.color}, transparent)` }} />
                <div className="p-2.5 rounded-xl border w-fit mb-4" style={{ background: `${stat.color}10`, borderColor: `${stat.color}20` }}>
                  <stat.icon className="w-6 h-6" style={{ color: stat.color }} />
                </div>
                <div className="text-3xl font-black text-white">{stat.value}</div>
                <p className="text-xs mt-1 font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 card-cyber p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-neon-cyan" /> Platform Engagement
                </h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { label: 'Total Referrals', value: engagement?.total_referrals || 0, color: '#fff' },
                  { label: 'Est. Value', value: `$${(engagement?.total_referral_value || 0).toLocaleString()}`, color: '#facc15' },
                  { label: 'Win Rate', value: `${engagement?.win_rate || 0}%`, color: '#00ff88' },
                  { label: 'Total Meetings', value: engagement?.total_meetings || 0, color: '#fff' },
                  { label: 'Completed', value: engagement?.completed_meetings || 0, color: '#fff' },
                  { label: 'Events', value: engagement?.total_events || 0, color: '#fff' },
                  { label: 'Closed Won', value: engagement?.closed_won || 0, color: '#00ff88' },
                  { label: 'Active Chapters', value: overview?.active_chapters || 0, color: '#00f0ff' },
                ].map((m, i) => (
                  <div key={i}>
                    <p className="text-2xl font-bold" style={{ color: m.color }}>{m.value}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{m.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-cyber p-6">
              <div className="flex items-center gap-2 mb-6">
                <Clock className="w-5 h-5" style={{ color: '#facc15' }} />
                <h2 className="font-bold text-white">Pending Reviews</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(250,204,21,0.05)', border: '1px solid rgba(250,204,21,0.1)' }}>
                  <div>
                    <p className="text-sm font-bold text-white">License Applications</p>
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Affiliate signups</p>
                  </div>
                  <span className="text-2xl font-bold" style={{ color: '#facc15' }}>{pending.license_applications}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(0,240,255,0.05)', border: '1px solid rgba(0,240,255,0.1)' }}>
                  <div>
                    <p className="text-sm font-bold text-white">Member Requests</p>
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Chapter join requests</p>
                  </div>
                  <span className="text-2xl font-bold" style={{ color: '#00f0ff' }}>{pending.member_requests}</span>
                </div>
              </div>
              <div className="mt-6">
                <button onClick={() => setActiveTab('applications')}
                  className="w-full py-2.5 rounded-xl font-bold text-sm transition-all"
                  style={{ background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.2)', color: '#00f0ff' }}>
                  Review Applications
                </button>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <div className="card-cyber p-6">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-5 h-5 text-neon-cyan" />
                <h2 className="font-bold text-white">Monthly Signups</h2>
              </div>
              <div className="space-y-3">
                {Object.entries(monthlySignups).sort().reverse().map(([month, count]) => (
                  <div key={month} className="flex items-center gap-4">
                    <span className="text-sm w-20" style={{ color: 'rgba(255,255,255,0.4)' }}>{month}</span>
                    <div className="flex-1 rounded-full h-3 overflow-hidden" style={{ background: 'rgba(0,240,255,0.08)' }}>
                      <div className="h-3 rounded-full transition-all" style={{ width: `${Math.min(100, (count / Math.max(...Object.values(monthlySignups), 1)) * 100)}%`, background: 'linear-gradient(90deg, rgba(0,240,255,0.3), rgba(0,240,255,0.6))', boxShadow: '0 0 8px rgba(0,240,255,0.15)' }} />
                    </div>
                    <span className="text-sm font-bold text-white w-8 text-right">{count}</span>
                  </div>
                ))}
                {Object.keys(monthlySignups).length === 0 && <p className="text-sm text-center py-8" style={{ color: 'rgba(255,255,255,0.2)' }}>No signup data available</p>}
              </div>
            </div>

            <div className="card-cyber p-6">
              <div className="flex items-center gap-2 mb-6">
                <Activity className="w-5 h-5 text-neon-purple" />
                <h2 className="font-bold text-white">Recent Activity</h2>
              </div>
              <div className="space-y-3 max-h-[400px] overflow-y-auto scrollbar-hide">
                {recentActivity.length > 0 ? recentActivity.slice(0, 20).map((activity: any, i: number) => (
                  <div key={activity.id || i} className="flex items-start gap-3 p-2 rounded-lg hover:bg-white/[0.02] transition-colors">
                    <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ background: '#00f0ff', boxShadow: '0 0 6px rgba(0,240,255,0.4)' }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{activity.description || activity.action}</p>
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                        {activity.admin?.full_name || 'System'} • {new Date(activity.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )) : <p className="text-sm text-center py-8" style={{ color: 'rgba(255,255,255,0.2)' }}>No recent activity</p>}
              </div>
            </div>
          </div>

          <div className="card-cyber p-6">
            <div className="flex items-center gap-2 mb-6">
              <FileText className="w-5 h-5" style={{ color: '#facc15' }} />
              <h2 className="font-bold text-white">Recent License Applications</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
                    <th className="text-left py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Name</th>
                    <th className="text-left py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>City/Region</th>
                    <th className="text-left py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Status</th>
                    <th className="text-left py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Date</th>
                    <th className="text-right py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentApps.length > 0 ? recentApps.slice(0, 10).map((app: any) => (
                    <tr key={app.id} className="border-b hover:bg-white/[0.02] transition-colors" style={{ borderColor: 'rgba(45,74,163,0.08)' }}>
                      <td className="py-3 font-medium text-white">{app.applicant?.full_name || 'N/A'}</td>
                      <td className="py-3" style={{ color: 'rgba(255,255,255,0.5)' }}>{app.city_region || 'N/A'}</td>
                      <td className="py-3"><span className={getStatusBadge(app.status) === 'green' ? 'badge-cyber-green' : app.status === 'rejected' ? 'badge-cyber-red' : 'badge-cyber'}>{app.status}</span></td>
                      <td className="py-3" style={{ color: 'rgba(255,255,255,0.3)' }}>{new Date(app.created_at).toLocaleDateString()}</td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleApplicationStatus(app.id, 'under_review')} className="text-xs font-bold hover:underline" style={{ color: '#00f0ff' }}>Review</button>
                          <button onClick={() => handleApplicationStatus(app.id, 'approved')} className="text-xs font-bold hover:underline" style={{ color: '#00ff88' }}>Approve</button>
                          <button onClick={() => handleApplicationStatus(app.id, 'rejected')} className="text-xs font-bold hover:underline" style={{ color: '#ff6464' }}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  )) : <tr><td colSpan={5} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.2)' }}>No applications pending</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'applications' && (
        <div className="card-cyber overflow-hidden" style={{ padding: 0 }}>
          <div className="p-6 border-b" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white">Affiliate License Applications</h2>
              <div className="flex gap-2 flex-wrap">
                {['pending', 'under_review', 'approved', 'rejected', 'onboarding'].map(status => (
                  <button key={status} onClick={() => fetchApplications(status)}
                    className="text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all"
                    style={{ background: 'rgba(0,240,255,0.06)', border: '1px solid rgba(0,240,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>
                    {status.replace('_', ' ')}
                  </button>
                ))}
                <button onClick={() => fetchApplications()}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider"
                  style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid rgba(0,240,255,0.2)', color: '#00f0ff' }}>All</button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'rgba(45,74,163,0.08)' }}>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Name</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Email</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Business</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>City</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Status</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Date</th>
                  <th className="text-right px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.08)' }}>
                {applications.map((app: any) => (
                  <tr key={app.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{app.applicant?.full_name || 'N/A'}</td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)' }}>{app.applicant?.email || 'N/A'}</td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)' }}>{app.applicant?.business_name || 'N/A'}</td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)' }}>{app.applicant?.city || app.city_region || 'N/A'}</td>
                    <td className="px-4 py-3">
                      <span className={app.status === 'approved' ? 'badge-cyber-green' : app.status === 'rejected' ? 'badge-cyber-red' : app.status === 'under_review' ? 'badge-cyber' : 'badge-cyber'}>
                        {app.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.3)' }}>{new Date(app.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleApplicationStatus(app.id, 'approved')}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg"
                          style={{ background: 'rgba(0,255,136,0.1)', color: '#00ff88' }}>Approve</button>
                        <button onClick={() => handleApplicationStatus(app.id, 'rejected')}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg"
                          style={{ background: 'rgba(255,50,50,0.1)', color: '#ff6464' }}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {applications.length === 0 && <tr><td colSpan={7} className="text-center py-12" style={{ color: 'rgba(255,255,255,0.2)' }}>No applications found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'organizations' && (
        <div className="card-cyber overflow-hidden" style={{ padding: 0 }}>
          <div className="p-6 border-b" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
            <h2 className="font-bold text-white">Organizations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'rgba(45,74,163,0.08)' }}>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Name</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Slug</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Subscription</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Created</th>
                  <th className="text-right px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.08)' }}>
                {orgs.map((org: any) => (
                  <tr key={org.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{org.name}</td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{org.slug}</td>
                    <td className="px-4 py-3">
                      <span className={org.subscription_status === 'active' ? 'badge-cyber-green' : 'badge-cyber-red'}>{org.subscription_status || 'inactive'}</span>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.3)' }}>{new Date(org.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-xs font-bold hover:underline" style={{ color: '#00f0ff' }}>Edit</button>
                    </td>
                  </tr>
                ))}
                {orgs.length === 0 && <tr><td colSpan={5} className="text-center py-12" style={{ color: 'rgba(255,255,255,0.2)' }}>No organizations found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card-cyber overflow-hidden" style={{ padding: 0 }}>
          <div className="p-6 border-b" style={{ borderColor: 'rgba(45,74,163,0.15)' }}>
            <h2 className="font-bold text-white">Users & Roles</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'rgba(45,74,163,0.08)' }}>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Name</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Roles</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Business</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>City</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'rgba(45,74,163,0.08)' }}>
                {users.map((u: any) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{u.full_name || 'N/A'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {(u.roles || []).map((r: any, i: number) => (
                          <span key={i} className="badge-cyber">{r.role}</span>
                        ))}
                        {(!u.roles || u.roles.length === 0) && <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>No roles</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)' }}>{u.business_name || '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)' }}>{u.city || '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.3)' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {users.length === 0 && <tr><td colSpan={5} className="text-center py-12" style={{ color: 'rgba(255,255,255,0.2)' }}>No users found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;