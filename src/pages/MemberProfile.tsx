import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  MapPin, Briefcase, Globe, Shield, Calendar, ArrowLeft, Target, X, Building, Star
} from 'lucide-react';
import { scheduleMeeting, createReferral } from '../lib/api';
import type { MeetingType, ReferralType, ReferralSource } from '../lib/api';
import { Button, Card, Badge, getStatusBadge, LoadingSpinner } from '../components/ui';

const MemberProfile = () => {
  const { id } = useParams<{ id: string }>();
  const { user, roles } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showMeetingModal, setShowEventModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [networkingLoading, setNetworkingLoading] = useState(false);

  const [meetingForm, setMeetingForm] = useState({
    type: 'coffee' as MeetingType,
    notes: ''
  });

  const [referralForm, setReferralForm] = useState({
    description: '',
    estimated_value: '',
    referral_type: 'client' as ReferralType,
    referral_source: 'direct' as ReferralSource,
    notes: ''
  });

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          user_roles (
            role,
            chapters (
              id,
              name
            )
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      setNetworkingLoading(true);
      const userChapterIds = roles.map(r => r.chapter_id).filter(Boolean);
      const profileChapterIds = profile.user_roles?.map((r: any) => r.chapters?.id).filter(Boolean) || [];
      const sharedChapterId = userChapterIds.find(id => profileChapterIds.includes(id));

      if (!sharedChapterId) {
        alert("You must share a chapter with this member to schedule a meeting.");
        return;
      }

      await scheduleMeeting({
        chapter_id: sharedChapterId as string,
        receiver_id: profile.id,
        type: meetingForm.type,
        notes: meetingForm.notes
      });

      alert("Meeting request sent successfully!");
      setShowEventModal(false);
      setMeetingForm({ type: 'coffee', notes: '' });
    } catch (err: any) {
      alert("Error scheduling meeting: " + err.message);
    } finally {
      setNetworkingLoading(false);
    }
  };

  const handleGiveReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      setNetworkingLoading(true);
      const userChapterIds = roles.map(r => r.chapter_id).filter(Boolean);
      const profileChapterIds = profile.user_roles?.map((r: any) => r.chapters?.id).filter(Boolean) || [];
      const sharedChapterId = userChapterIds.find(id => profileChapterIds.includes(id));

      if (!sharedChapterId) {
        alert("You must share a chapter with this member to give a referral.");
        return;
      }

      await createReferral({
        chapter_id: sharedChapterId as string,
        receiver_id: profile.id,
        description: referralForm.description,
        estimated_value: referralForm.estimated_value ? parseFloat(referralForm.estimated_value) : undefined,
        referral_type: referralForm.referral_type,
        referral_source: referralForm.referral_source,
        notes: referralForm.notes
      });

      alert("Referral sent successfully!");
      setShowReferralModal(false);
      setReferralForm({
        description: '', estimated_value: '', referral_type: 'client',
        referral_source: 'direct', notes: ''
      });
    } catch (err: any) {
      alert("Error sending referral: " + err.message);
    } finally {
      setNetworkingLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading member profile..." />;

  if (error || !profile) return (
    <div className="text-center py-20">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <Shield className="w-8 h-8 text-gray-300" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900">Profile not found</h2>
      <Button variant="secondary" onClick={() => navigate('/directory')} className="mt-4">
        Back to Directory
      </Button>
    </div>
  );

  const isOwnProfile = user?.id === profile.id;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-fade-in">
      <button 
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors text-sm font-medium"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Left Column: Profile Card */}
        <div className="space-y-6">
          <Card className="text-center">
            <div className="w-28 h-28 bg-brand-50 rounded-3xl mx-auto mb-5 flex items-center justify-center overflow-hidden shadow-lg shadow-brand-50">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-black text-brand-600">
                  {profile.full_name?.charAt(0)}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">{profile.full_name}</h1>
            <p className="text-brand-600 font-medium mb-6">{profile.business_name || 'Individual Member'}</p>
            
            <div className="space-y-3 pt-6 border-t border-gray-50">
              {profile.job_title && (
                <div className="flex items-center justify-center gap-3 text-gray-600">
                  <Briefcase className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium">{profile.job_title}</span>
                </div>
              )}
              {(profile.city || profile.state) && (
                <div className="flex items-center justify-center gap-3 text-gray-600">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium">{profile.city}{profile.city && profile.state ? ', ' : ''}{profile.state}</span>
                </div>
              )}
              {profile.website_url && (
                <a href={profile.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 text-brand-600 hover:underline">
                  <Globe className="w-4 h-4" />
                  <span className="text-sm font-medium">Website</span>
                </a>
              )}
              {profile.linkedin_url && (
                <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 text-brand-600 hover:underline">
                  <Globe className="w-4 h-4" />
                  <span className="text-sm font-medium">LinkedIn Profile</span>
                </a>
              )}
            </div>
          </Card>

          {!isOwnProfile && (
            <div className="card-dark p-6 space-y-4">
              <h3 className="font-bold text-lg">Connect with {profile.full_name?.split(' ')[0]}</h3>
              <p className="text-brand-100 text-sm">Reach out for collaboration, referrals, or a 1-on-1 meeting.</p>
              <Button 
                onClick={() => setShowEventModal(true)}
                className="w-full bg-white text-brand-700 hover:bg-gray-100"
              >
                <Calendar className="w-5 h-5" /> Request Meeting
              </Button>
              <button 
                onClick={() => setShowReferralModal(true)}
                className="w-full bg-brand-500/30 text-white py-3 rounded-xl font-bold hover:bg-brand-500/50 transition-colors flex items-center justify-center gap-2 border border-white/10"
              >
                <Target className="w-5 h-5" /> Give Referral
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Detailed Info */}
        <div className="md:col-span-2 space-y-8">
          <Card>
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-gold-500" /> About
            </h2>
            <p className="text-gray-600 whitespace-pre-wrap leading-relaxed">
              {profile.bio || "No bio provided."}
            </p>
          </Card>

          <div className="grid sm:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-lg font-bold text-gray-900 mb-4">Skills & Expertise</h2>
              <div className="flex flex-wrap gap-2">
                {profile.skills?.map((skill: string) => (
                  <span key={skill} className="px-3 py-1.5 bg-green-50 text-green-700 text-sm rounded-lg font-medium border border-green-100">
                    {skill}
                  </span>
                )) || <span className="text-gray-400 italic text-sm">No skills listed.</span>}
              </div>
            </Card>
            <Card>
              <h2 className="text-lg font-bold text-gray-900 mb-4">Goals</h2>
              <div className="flex flex-wrap gap-2">
                {profile.goals?.map((goal: string) => (
                  <span key={goal} className="px-3 py-1.5 bg-brand-50 text-brand-700 text-sm rounded-lg font-medium border border-brand-100">
                    {goal}
                  </span>
                )) || <span className="text-gray-400 italic text-sm">No goals listed.</span>}
              </div>
            </Card>
            <Card>
              <h2 className="text-lg font-bold text-gray-900 mb-4">Needs</h2>
              <div className="flex flex-wrap gap-2">
                {profile.needs?.map((need: string) => (
                  <span key={need} className="px-3 py-1.5 bg-orange-50 text-orange-700 text-sm rounded-lg font-medium border border-orange-100">
                    {need}
                  </span>
                )) || <span className="text-gray-400 italic text-sm">No needs listed.</span>}
              </div>
            </Card>
            <Card>
              <h2 className="text-lg font-bold text-gray-900 mb-4">Interests</h2>
              <div className="flex flex-wrap gap-2">
                {profile.startup_interests?.map((interest: string) => (
                  <span key={interest} className="px-3 py-1.5 bg-purple-50 text-purple-700 text-sm rounded-lg font-medium border border-purple-100">
                    {interest}
                  </span>
                )) || <span className="text-gray-400 italic text-sm">No interests listed.</span>}
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-500" /> Member Status
            </h2>
            <div className="space-y-3">
              {profile.user_roles?.map((role: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-gray-200">
                      <Shield className="w-5 h-5 text-brand-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 capitalize">{role.role.replace('_', ' ')}</p>
                      <p className="text-gray-500 text-sm">{role.chapters?.name || 'National'}</p>
                    </div>
                  </div>
                  <Badge variant={getStatusBadge(role.role)}>{role.role.replace('_', ' ')}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Meeting Request Modal */}
      {showMeetingModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Request a Meeting</h2>
                <button onClick={() => setShowEventModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleScheduleMeeting} className="space-y-6">
                <div>
                  <label className="label">Meeting Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['coffee', 'lunch', 'virtual', 'phone'] as MeetingType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setMeetingForm({ ...meetingForm, type })}
                        className={`p-4 rounded-xl border-2 font-bold text-sm capitalize transition-all ${
                          meetingForm.type === type 
                            ? 'border-brand-600 bg-brand-50 text-brand-600' 
                            : 'border-gray-100 hover:border-gray-200 text-gray-500'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">Note (Optional)</label>
                  <textarea
                    value={meetingForm.notes}
                    onChange={(e) => setMeetingForm({ ...meetingForm, notes: e.target.value })}
                    placeholder="Suggest a topic or location..."
                    className="textarea-field"
                    rows={3}
                  />
                </div>

                <Button type="submit" loading={networkingLoading} size="xl" className="w-full">
                  Send Request
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Give Referral Modal */}
      {showReferralModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Give a Referral</h2>
                <button onClick={() => setShowReferralModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleGiveReferral} className="space-y-6">
                <div>
                  <label className="label">Referral Opportunity</label>
                  <textarea
                    required
                    value={referralForm.description}
                    onChange={(e) => setReferralForm({ ...referralForm, description: e.target.value })}
                    placeholder="Describe the opportunity..."
                    className="textarea-field"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Estimated Value ($)</label>
                    <input
                      type="number"
                      value={referralForm.estimated_value}
                      onChange={(e) => setReferralForm({ ...referralForm, estimated_value: e.target.value })}
                      placeholder="Optional"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label">Referral Type</label>
                    <select
                      value={referralForm.referral_type}
                      onChange={(e) => setReferralForm({ ...referralForm, referral_type: e.target.value as ReferralType })}
                      className="select-field"
                    >
                      <option value="client">Client</option>
                      <option value="partner">Partner</option>
                      <option value="vendor">Vendor</option>
                      <option value="investor">Investor</option>
                    </select>
                  </div>
                </div>

                <Button type="submit" loading={networkingLoading} size="xl" className="w-full">
                  Send Referral
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberProfile;