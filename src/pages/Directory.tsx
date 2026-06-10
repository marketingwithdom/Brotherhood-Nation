import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Tables } from '../types/supabase';
import { Search, User as UserIcon, MapPin, Building, Briefcase, Filter, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button, Card, LoadingSpinner } from '../components/ui';

const Directory = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [chapters, setChapters] = useState<Tables<'chapters'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');

  useEffect(() => {
    if (user) {
      fetchInitialData();
    }
  }, [user]);

  const fetchInitialData = async () => {
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('chapter_id')
      .eq('user_id', user?.id)
      .limit(1);
    
    const chapterId = roleData?.[0]?.chapter_id || null;

    const { data: chaptersData } = await supabase
      .from('chapters')
      .select('*')
      .order('name');
    
    if (chaptersData) setChapters(chaptersData);

    await fetchMembers(chapterId);
  };

  const fetchMembers = async (currentMyChapterId: string | null) => {
    setLoading(true);
    
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        user_roles (
          chapter_id,
          role,
          chapters (
            name
          )
        )
      `);

    if (error) {
      console.error('Error fetching members:', error);
    } else if (data) {
      const visibleMembers = data.filter(profile => {
        if (user?.id === profile.id) return true;
        const profileChapters = profile.user_roles?.map((r: any) => r.chapter_id) || [];
        const isSameChapter = currentMyChapterId && profileChapters.includes(currentMyChapterId);
        return isSameChapter || profile.national_visibility;
      });

      setMembers(visibleMembers);
    }
    setLoading(false);
  };

  const filteredMembers = members.filter(m => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      (m.full_name?.toLowerCase() || '').includes(searchLower) ||
      (m.business_name?.toLowerCase() || '').includes(searchLower) ||
      (m.bio?.toLowerCase() || '').includes(searchLower);
    
    const profileChapters = m.user_roles?.map((r: any) => r.chapter_id) || [];
    const matchesChapter = !selectedChapter || profileChapters.includes(selectedChapter);
    const matchesIndustry = !selectedIndustry || m.industry === selectedIndustry;
    const matchesSkill = !selectedSkill || (m.skills || []).includes(selectedSkill);

    return matchesSearch && matchesChapter && matchesIndustry && matchesSkill;
  });

  const industries = Array.from(new Set(members.map(m => m.industry).filter(Boolean))).sort();
  const allSkills = Array.from(new Set(members.flatMap(m => m.skills || []).filter(Boolean))).sort();

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedChapter('');
    setSelectedIndustry('');
    setSelectedSkill('');
  };

  const hasFilters = searchTerm || selectedChapter || selectedIndustry || selectedSkill;

  return (
    <div className="space-y-8 pb-20 animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Member Directory</h1>
          <p className="page-subtitle">Connect with {members.length} members across the nation.</p>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <X className="w-4 h-4" /> Reset Filters
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <Card padding="md" className="space-y-4">
        <div className="search-wrapper">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Search by name, business, or bio..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase ml-1 mb-1 block">Chapter</label>
            <div className="relative">
              <select
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                className="select-field"
              >
                <option value="">All Chapters</option>
                {chapters.map(chapter => (
                  <option key={chapter.id} value={chapter.id}>{chapter.name}</option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-400 uppercase ml-1 mb-1 block">Industry</label>
            <div className="relative">
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="select-field"
              >
                <option value="">All Industries</option>
                {industries.map(industry => (
                  <option key={industry} value={industry}>{industry}</option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-400 uppercase ml-1 mb-1 block">Skill</label>
            <div className="relative">
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="select-field"
              >
                <option value="">All Skills</option>
                {allSkills.map(skill => (
                  <option key={skill} value={skill}>{skill}</option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            </div>
          </div>
        </div>
      </Card>

      {/* Members Grid */}
      {loading ? (
        <LoadingSpinner text="Finding members..." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMembers.map((member, i) => (
            <Link 
              key={member.id} 
              to={`/profile/${member.id}`}
              className="card-premium p-6 hover:shadow-premium-lg transition-all duration-300 group animate-fade-in-up flex flex-col h-full"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-start gap-4 mb-4">
                <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center text-brand-500 flex-shrink-0 overflow-hidden border border-brand-100 group-hover:scale-105 transition-transform duration-300">
                  {member.profile_photo_url ? (
                    <img src={member.profile_photo_url} alt={member.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon className="w-8 h-8" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-lg group-hover:text-brand-600 transition-colors truncate">
                    {member.full_name || 'Anonymous Member'}
                  </h3>
                  <p className="text-gray-500 text-sm font-medium truncate">{member.job_title}</p>
                </div>
              </div>

              <div className="space-y-2 mb-6 flex-grow">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Building className="w-4 h-4 text-brand-500 shrink-0" />
                  <span className="truncate">{member.business_name || 'No business listed'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Briefcase className="w-4 h-4 text-brand-500 shrink-0" />
                  <span className="truncate">{member.industry || 'No industry listed'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4 text-brand-500 shrink-0" />
                  <span>{member.city}{member.city && member.state ? ', ' : ''}{member.state}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-50">
                {member.skills && member.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {member.skills.slice(0, 3).map((skill: string) => (
                      <span key={skill} className="px-2.5 py-1 bg-gray-50 text-gray-500 text-[10px] uppercase font-bold rounded-lg border border-gray-100">
                        {skill}
                      </span>
                    ))}
                    {member.skills.length > 3 && (
                      <span className="text-[10px] text-gray-400 font-bold self-center">+{member.skills.length - 3}</span>
                    )}
                  </div>
                ) : (
                  <span className="text-[10px] text-gray-300 font-bold uppercase">No skills listed</span>
                )}
              </div>
            </Link>
          ))}

          {filteredMembers.length === 0 && !loading && (
            <div className="col-span-full empty-state bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
              <div className="empty-icon">
                <UserIcon className="w-8 h-8" />
              </div>
              <p className="empty-title">No members found</p>
              <p className="empty-text">Try adjusting your search or filter criteria.</p>
              <Button variant="secondary" size="sm" onClick={resetFilters}>Clear all filters</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Directory;