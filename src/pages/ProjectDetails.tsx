import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { 
  ArrowLeft, Users, Calendar, Target, Lightbulb, Rocket, CheckCircle2,
  Clock, MessageSquare, Share2, UserPlus, LogOut, Edit, Globe, Lock, Building, Plus
} from 'lucide-react';
import { manageProject, manageProjectMember, projectTasks } from '../lib/api';
import type { ProjectData, ProjectMemberData, ProjectTaskData } from '../lib/api';
import { Button, Card, Badge, getStatusBadge, LoadingSpinner } from '../components/ui';

interface Project extends ProjectData {
  profiles: { full_name: string | null; business_name: string | null } | null;
}

const ProjectDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLeader, setIsLeader] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [members, setMembers] = useState<(ProjectMemberData & { profiles: { full_name: string | null; business_name: string | null } })[]>([]);
  const [tasks, setTasks] = useState<ProjectTaskData[]>([]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium' as const, status: 'todo' as const });

  useEffect(() => {
    if (id) { fetchProject(); fetchMembers(); fetchTasks(); }
  }, [id]);

  const fetchProject = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('projects')
        .select(`*, profiles:leader_id (full_name, business_name)`)
        .eq('id', id).single();
      if (error) throw error;
      setProject(data);
      setIsLeader(data.leader_id === user?.id);
    } catch (err: any) {
      console.error('Error fetching project:', err.message);
      navigate('/projects');
    } finally { setLoading(false); }
  };

  const fetchMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('project_members')
        .select('*, profiles:user_id(full_name, business_name)')
        .eq('project_id', id);
      if (error) throw error;
      setMembers(data || []);
      setIsMember(data?.some(m => m.user_id === user?.id) || false);
    } catch (err: any) { console.error('Error fetching members:', err.message); }
  };

  const fetchTasks = async () => {
    try {
      const { data, error } = await supabase
        .from('project_tasks')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setTasks(data || []);
    } catch (err: any) { console.error('Error fetching tasks:', err.message); }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!isLeader) return;
    try {
      const response = await manageProject({ action: 'update', project_id: id, status: newStatus });
      if (response.data) setProject(project ? { ...project, status: newStatus } : null);
    } catch (err: any) { alert('Error updating status: ' + err.message); }
  };

  const handleJoinLeave = async () => {
    try {
      const action = isMember ? 'leave' : 'join';
      await manageProjectMember({ action, project_id: id! });
      fetchMembers();
      fetchProject();
    } catch (err: any) { alert('Error: ' + err.message); }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await projectTasks({ action: 'create', project_id: id!, ...newTask });
      fetchTasks();
      setShowTaskModal(false);
      setNewTask({ title: '', description: '', priority: 'medium', status: 'todo' });
    } catch (err: any) { alert('Error creating task: ' + err.message); }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: string) => {
    try {
      await projectTasks({ action: 'update', task_id: taskId, status });
      fetchTasks();
    } catch (err: any) { alert('Error updating task: ' + err.message); }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-12 space-y-8">
        <div className="h-8 skeleton w-1/3" />
        <div className="h-64 skeleton rounded-2xl" />
        <div className="space-y-4">
          <div className="h-4 skeleton w-full" />
          <div className="h-4 skeleton w-full" />
          <div className="h-4 skeleton w-2/3" />
        </div>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12 animate-fade-in">
      {/* Back & Actions */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/projects')} className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors text-sm font-medium">
          <ArrowLeft className="w-4 h-4" />
          Back to Projects
        </button>
        <div className="flex gap-2">
          <button className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all">
            <Share2 className="w-5 h-5" />
          </button>
          {isLeader && (
            <button className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all">
              <Edit className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Project Title Card */}
      <Card>
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <Badge variant={getStatusBadge(project.status)}>{project.status.replace('_', ' ')}</Badge>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-50 text-gray-500 rounded-full text-xs font-bold uppercase">
            {project.visibility === 'public' ? <Globe className="w-3.5 h-3.5" /> :
             project.visibility === 'org' ? <Building className="w-3.5 h-3.5" /> :
             <Lock className="w-3.5 h-3.5" />}
            {project.visibility}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">{project.name}</h1>
        <p className="text-lg text-gray-500 leading-relaxed mb-8">{project.description}</p>

        <div className="flex flex-wrap items-center gap-8 py-6 border-t border-gray-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 font-bold">
              {project.profiles?.full_name?.charAt(0) || 'L'}
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Proposed By</p>
              <p className="font-bold text-gray-900">{project.profiles?.full_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Date Listed</p>
              <p className="font-bold text-gray-900">{new Date(project.created_at).toLocaleDateString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Team Size</p>
              <p className="font-bold text-gray-900">{project.member_count} {project.member_count === 1 ? 'Member' : 'Members'}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex gap-4">
          <Button 
            onClick={handleJoinLeave}
            variant={isMember ? 'secondary' : 'primary'}
            className="flex-1"
            size="lg"
          >
            {isMember ? <><LogOut className="w-5 h-5" /> Leave Project</> : <><UserPlus className="w-5 h-5" /> Join Project</>}
          </Button>
          <Button variant="secondary" className="flex-1" size="lg">
            <MessageSquare className="w-5 h-5" />
            Project Chat
          </Button>
        </div>
      </Card>

      {/* Detail Sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          <Card>
            <div className="flex items-center gap-2 mb-4 text-orange-600">
              <Target className="w-6 h-6" />
              <h2 className="text-xl font-bold">The Problem</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">{project.problem || 'No specific problem statement provided.'}</p>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4 text-brand-600">
              <Lightbulb className="w-6 h-6" />
              <h2 className="text-xl font-bold">The Solution</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">{project.solution || 'No specific solution described yet.'}</p>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4 text-green-600">
              <Rocket className="w-6 h-6" />
              <h2 className="text-xl font-bold">Business Model</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">{project.business_model || 'Business model details are still being refined.'}</p>
          </Card>

          <Card>
            <div className="section-header">
              <div className="flex items-center gap-2 text-brand-600">
                <CheckCircle2 className="w-6 h-6" />
                <h2 className="text-xl font-bold text-gray-900">Project Tasks</h2>
              </div>
              {isMember && (
                <Button variant="ghost" size="sm" onClick={() => setShowTaskModal(true)}>
                  <Plus className="w-4 h-4" /> Add Task
                </Button>
              )}
            </div>
            
            <div className="space-y-3">
              {tasks.length > 0 ? tasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleUpdateTaskStatus(task.id, task.status === 'done' ? 'todo' : 'done')}
                      className={`p-1 rounded-md border transition-colors ${
                        task.status === 'done' ? 'bg-green-100 border-green-200 text-green-600' : 'bg-white border-gray-200 text-transparent hover:text-gray-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <div>
                      <p className={`font-bold text-gray-900 ${task.status === 'done' ? 'line-through text-gray-400' : ''}`}>
                        {task.title}
                      </p>
                      {task.description && <p className="text-xs text-gray-500 mt-0.5">{task.description}</p>}
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    task.priority === 'urgent' ? 'bg-red-100 text-red-600' :
                    task.priority === 'high' ? 'bg-orange-100 text-orange-600' :
                    task.priority === 'medium' ? 'bg-brand-100 text-brand-600' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {task.priority}
                  </span>
                </div>
              )) : (
                <p className="text-center text-gray-400 py-8 text-sm italic">No tasks listed yet.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-8">
          {/* Team Members */}
          <Card>
            <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-600" /> Team Roster
            </h2>
            <div className="space-y-4">
              {members.map((member) => (
                <div key={member.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 text-xs font-bold">
                    {member.profiles?.full_name?.charAt(0) || 'M'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{member.profiles?.full_name}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">{member.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Leader Actions */}
          {isLeader && (
            <div className="card-dark p-8">
              <h2 className="text-xl font-bold mb-6">Leader Actions</h2>
              <p className="text-brand-100 text-sm mb-6">As the project leader, you can update the project status as it evolves.</p>
              <div className="space-y-3">
                {['idea', 'in_progress', 'launched', 'completed'].map((status) => (
                  <button
                    key={status}
                    onClick={() => handleUpdateStatus(status)}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between px-4 ${
                      project.status === status 
                        ? 'bg-white text-brand-700' 
                        : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                    }`}
                  >
                    {status.replace('_', ' ').toUpperCase()}
                    {project.status === status && <CheckCircle2 className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Project Info */}
          <Card>
            <h2 className="text-lg font-bold text-gray-900 mb-6">Project Info</h2>
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-gray-500">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm">Status</span>
                </div>
                <span className="text-sm font-bold text-gray-900 capitalize">{project.status.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-gray-500">
                  <Users className="w-4 h-4" />
                  <span className="text-sm">Contributors</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{project.member_count}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-gray-500">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm">Listed</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{new Date(project.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900">Add Project Task</h2>
                <button onClick={() => setShowTaskModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <Plus className="w-6 h-6 rotate-45 text-gray-400" />
                </button>
              </div>
              <form onSubmit={handleCreateTask} className="space-y-6">
                <div>
                  <label className="label">Task Title</label>
                  <input required type="text" value={newTask.title}
                    onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                    placeholder="What needs to be done?" className="input-field" />
                </div>
                <div>
                  <label className="label">Description (Optional)</label>
                  <textarea value={newTask.description}
                    onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                    placeholder="Add details..." className="textarea-field" rows={3} />
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select value={newTask.priority}
                    onChange={(e) => setNewTask({...newTask, priority: e.target.value as any})}
                    className="select-field">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="flex gap-4 pt-4">
                  <Button variant="secondary" onClick={() => setShowTaskModal(false)} className="flex-1">Cancel</Button>
                  <Button type="submit" className="flex-1">Create Task</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;