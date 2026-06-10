import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import type { Tables } from '../types/supabase';
import { Save, User as UserIcon, Building, MapPin, Briefcase, Globe, Link as LinkIcon, Shield } from 'lucide-react';
import { Button, Card, LoadingSpinner } from '../components/ui';

const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Tables<'profiles'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    if (user) {
      supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
        .then(({ data }) => {
          setProfile(data);
          setLoading(false);
        });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;

    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        bio: profile.bio,
        business_name: profile.business_name,
        industry: profile.industry,
        job_title: profile.job_title,
        city: profile.city,
        state: profile.state,
        website_url: profile.website_url,
        linkedin_url: profile.linkedin_url,
        national_visibility: profile.national_visibility,
        skills: profile.skills,
        needs: profile.needs,
        goals: profile.goals,
        startup_interests: profile.startup_interests,
      })
      .eq('id', user.id);

    setSaving(false);
    if (error) {
      setMessageType('error');
      setMessage('Error updating profile: ' + error.message);
    } else {
      setMessageType('success');
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleArrayChange = (field: keyof Tables<'profiles'>, value: string) => {
    const arr = value.split(',').map(s => s.trim()).filter(Boolean);
    setProfile(p => p ? ({ ...p, [field]: arr }) as Tables<'profiles'> : null);
  };

  if (loading) return <LoadingSpinner text="Loading your profile..." />;

  if (!profile) return <LoadingSpinner text="Profile not found" />;

  return (
    <div className="space-y-8 pb-20 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Your Profile</h1>
          <p className="page-subtitle">Control how other members see you.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {message && (
          <div className={`animate-fade-in ${messageType === 'error' ? 'alert-error' : 'alert-success'}`}>
            {message}
          </div>
        )}

        {/* Basic Information */}
        <Card>
          <h2 className="text-xl font-bold text-gray-900 border-b border-gray-50 pb-4 mb-6">Basic Information</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="label">
                <UserIcon className="w-4 h-4" /> Full Name
              </label>
              <input
                type="text"
                value={profile.full_name || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, full_name: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">
                <Building className="w-4 h-4" /> Business Name
              </label>
              <input
                type="text"
                value={profile.business_name || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, business_name: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">
                <Briefcase className="w-4 h-4" /> Job Title
              </label>
              <input
                type="text"
                value={profile.job_title || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, job_title: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">
                <Briefcase className="w-4 h-4" /> Industry
              </label>
              <input
                type="text"
                value={profile.industry || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, industry: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">
                <MapPin className="w-4 h-4" /> City
              </label>
              <input
                type="text"
                value={profile.city || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, city: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">
                <MapPin className="w-4 h-4" /> State
              </label>
              <input
                type="text"
                value={profile.state || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, state: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
              />
            </div>
          </div>
        </Card>

        {/* Links & Visibility */}
        <Card>
          <h2 className="text-xl font-bold text-gray-900 border-b border-gray-50 pb-4 mb-6">Links & Visibility</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="label">
                <Globe className="w-4 h-4" /> Website URL
              </label>
              <input
                type="url"
                value={profile.website_url || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, website_url: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="label">
                <LinkIcon className="w-4 h-4" /> LinkedIn URL
              </label>
              <input
                type="url"
                value={profile.linkedin_url || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, linkedin_url: e.target.value }) as Tables<'profiles'> : null)}
                className="input-field"
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <div className="md:col-span-2 bg-brand-50 p-5 rounded-2xl border border-brand-100">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.national_visibility || false}
                  onChange={(e) => setProfile(p => p ? ({ ...p, national_visibility: e.target.checked }) as Tables<'profiles'> : null)}
                  className="w-5 h-5 mt-0.5 text-brand-600 border-gray-300 rounded focus:ring-brand-500"
                />
                <div>
                  <div className="font-bold text-gray-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-brand-500" /> National Visibility
                  </div>
                  <p className="text-sm text-gray-600 mt-0.5">Make your profile visible to members outside your local chapter.</p>
                </div>
              </label>
            </div>
          </div>
        </Card>

        {/* Skills & Collaboration */}
        <Card>
          <h2 className="text-xl font-bold text-gray-900 border-b border-gray-50 pb-4 mb-6">Skills & Collaboration</h2>
          <div className="space-y-6">
            <div>
              <label className="label">Bio</label>
              <textarea
                rows={4}
                value={profile.bio || ''}
                onChange={(e) => setProfile(p => p ? ({ ...p, bio: e.target.value }) as Tables<'profiles'> : null)}
                className="textarea-field"
                placeholder="Tell other members about yourself and your business..."
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="label">Skills (comma separated)</label>
                <input
                  type="text"
                  value={profile.skills?.join(', ') || ''}
                  onChange={(e) => handleArrayChange('skills', e.target.value)}
                  className="input-field"
                  placeholder="React, Sales, Carpentry..."
                />
              </div>

              <div>
                <label className="label">Needs (comma separated)</label>
                <input
                  type="text"
                  value={profile.needs?.join(', ') || ''}
                  onChange={(e) => handleArrayChange('needs', e.target.value)}
                  className="input-field"
                  placeholder="Mentorship, Funding, Referrals..."
                />
              </div>

              <div>
                <label className="label">Goals (comma separated)</label>
                <input
                  type="text"
                  value={profile.goals?.join(', ') || ''}
                  onChange={(e) => handleArrayChange('goals', e.target.value)}
                  className="input-field"
                  placeholder="Scale to $1M, Hire a CEO..."
                />
              </div>

              <div>
                <label className="label">Startup Interests (comma separated)</label>
                <input
                  type="text"
                  value={profile.startup_interests?.join(', ') || ''}
                  onChange={(e) => handleArrayChange('startup_interests', e.target.value)}
                  className="input-field"
                  placeholder="SaaS, Real Estate, E-commerce..."
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-gray-50 mt-6">
            <Button type="submit" loading={saving} size="lg">
              <Save className="w-5 h-5" />
              Save Profile
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
};

export default Profile;