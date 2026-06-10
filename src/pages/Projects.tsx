import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, Search, Filter, Briefcase, Users, Clock, ChevronRight,
  Globe, Lock, Building
} from 'lucide-react';
import { manageProject } from '../lib/api';
import { Button, Card, Badge, getStatusBadge, LoadingSpinner } from '../components/ui';

interface Project {
  id: string;
  name: string;
  description: string;
  status: 'idea' | 'in_progress' | 'launched' | 'completed';
  visibility: 'chapter' | 'org' | 'public';
  created_at: string;
  leader_id: string;
  chapter_id: string;
  member_count: number;
  profiles: { full_name: string | null; business_name: string | null } | null;
}

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '', description: '', problem: '', solution: '',
    business_model: '', visibility: 'chapter' as const
  });

  useEffect(() => {
    fetchProjects();
  }, [statusFilter]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('projects')
        .select(`*, profiles:leader_id (full_name, business_name)`)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      setProjects(data || []);
    } catch (err: any) {
      console.error('Error fetching projects:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: membership, error: memError } = await supabase
        .from('chapter_members')
        .select('chapter_id')
        .eq('user_id', user?.id)
        .eq('membership_status', 'approved')
        .limit(1)
        .single();

      if (memError || !membership?.chapter_id) {
        alert('You must be an approved member of a chapter to propose a project.');
        return;
      }

      const response = await manageProject({
        action: 'create', chapter_id: membership.chapter_id, ...newProject
      });

      if (response.data) {
        fetchProjects();
        setShowCreateModal(false);
        setNewProject({ name: '', description: '', problem: '', solution: '', business_model: '', visibility: 'chapter' });
      }
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'idea': return 'badge-purple';
      case 'in_progress': return 'badge-blue';
      case 'launched': return 'badge-green';
      case 'completed': return 'badge-gray';
      default: return 'badge-gray';
    }
  };

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'public': return <Globe className="w-3 h-3" />;
      case 'org': return <Building className="w-3 h-3" />;
      default: return <Lock className="w-3 h-3" />;
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Collaborative Projects</h1>
          <p className="page-subtitle">Joint ventures and business initiatives within the Brotherhood.</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-5 h-5" />
          Propose Project
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="search-wrapper">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="select-field"
          >
            <option value="all">All Statuses</option>
            <option value="idea">Idea / Proposed</option>
            <option value="in_progress">In Progress</option>
            <option value="launched">Launched</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-64 rounded-2xl skeleton" />
          ))}
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredProjects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="card-premium p-6 hover:border-brand-200 hover:shadow-premium-lg transition-all duration-300 group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${getStatusColor(project.status)}`}>
                    {project.status.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-full">
                    {getVisibilityIcon(project.visibility)}
                    {project.visibility}
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-brand-500 transition-colors" />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-brand-600 transition-colors">
                {project.name}
              </h3>
              <p className="text-gray-500 text-sm line-clamp-2 mb-6">
                {project.description}
              </p>

              <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 font-bold">
                    {project.profiles?.full_name?.charAt(0) || 'L'}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{project.profiles?.full_name || 'Project Leader'}</p>
                    <p className="text-gray-500">{project.profiles?.business_name}</p>
                  </div>
                </div>
                <div className="flex gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {project.member_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(project.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state bg-white rounded-2xl border-2 border-dashed border-gray-200">
          <div className="empty-icon">
            <Briefcase className="w-8 h-8" />
          </div>
          <p className="empty-title">No projects found</p>
          <p className="empty-text">Be the first to propose a collaborative project in your chapter.</p>
          <Button onClick={() => setShowCreateModal(true)}>Propose a project now</Button>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900">Propose a Project</h2>
                <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <Plus className="w-6 h-6 rotate-45 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="label">Project Name</label>
                    <input required type="text" value={newProject.name}
                      onChange={(e) => setNewProject({...newProject, name: e.target.value})}
                      placeholder="e.g. Local Co-working Hub" className="input-field" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">Short Description</label>
                    <input required type="text" value={newProject.description}
                      onChange={(e) => setNewProject({...newProject, description: e.target.value})}
                      placeholder="One sentence summary" className="input-field" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">Problem Being Solved</label>
                    <textarea value={newProject.problem}
                      onChange={(e) => setNewProject({...newProject, problem: e.target.value})}
                      placeholder="What gap are you filling?" className="textarea-field" rows={3} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">Proposed Solution</label>
                    <textarea value={newProject.solution}
                      onChange={(e) => setNewProject({...newProject, solution: e.target.value})}
                      placeholder="How will it work?" className="textarea-field" rows={3} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">Business Model</label>
                    <input type="text" value={newProject.business_model}
                      onChange={(e) => setNewProject({...newProject, business_model: e.target.value})}
                      placeholder="e.g. Monthly membership, service fees..." className="input-field" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">Visibility</label>
                    <select value={newProject.visibility}
                      onChange={(e) => setNewProject({...newProject, visibility: e.target.value as any})}
                      className="select-field">
                      <option value="chapter">Chapter Only</option>
                      <option value="org">Organization Wide</option>
                      <option value="public">Public (National)</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 pt-4">
                  <Button variant="secondary" onClick={() => setShowCreateModal(false)} className="flex-1">Cancel</Button>
                  <Button type="submit" className="flex-1">Submit Proposal</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;