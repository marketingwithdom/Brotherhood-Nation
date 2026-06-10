import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Tables } from '../types/supabase';
import { MapPin, Users, ArrowRight, Search, Star } from 'lucide-react';
import { Button, Card, LoadingSpinner } from '../components/ui';

const Chapters = () => {
  const [chapters, setChapters] = useState<Tables<'chapters'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchChapters();
  }, []);

  const fetchChapters = async () => {
    const { data } = await supabase
      .from('chapters')
      .select('*')
      .eq('visibility', 'public_apply')
      .order('name');
    
    if (data) setChapters(data);
    setLoading(false);
  };

  const filteredChapters = chapters.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Find a Chapter</h1>
          <p className="page-subtitle">Connect with men in your local area.</p>
        </div>
      </div>

      <div className="search-wrapper max-w-xl">
        <Search className="search-icon" />
        <input
          type="text"
          placeholder="Search by city or chapter name..."
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingSpinner text="Finding chapters near you..." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChapters.length > 0 ? (
            filteredChapters.map((chapter, i) => (
              <div 
                key={chapter.id} 
                className="card-premium p-6 hover:shadow-premium-lg transition-all duration-300 animate-fade-in-up group"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
                    <Star className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-brand-600 transition-colors">
                    {chapter.name}
                  </h3>
                </div>
                
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4 text-brand-500" />
                    <span className="text-sm font-medium">{chapter.city}, {chapter.state}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-500 text-sm">
                    <Users className="w-4 h-4" />
                    <span>Open for applications</span>
                  </div>
                </div>

                <button className="w-full bg-brand-50 text-brand-700 py-2.5 rounded-xl font-bold hover:bg-brand-100 transition-colors flex items-center justify-center gap-2 group-hover:bg-brand-600 group-hover:text-white transition-all">
                  Apply to Join <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))
          ) : (
            <div className="col-span-full empty-state bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
              <div className="empty-icon">
                <MapPin className="w-8 h-8" />
              </div>
              <p className="empty-title">No chapters found</p>
              <p className="empty-text">Try a different search or be the first to launch a chapter in your city.</p>
              <Button>Launch a Chapter</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Chapters;