import { create } from 'zustand';
import api from '../services/api';

const useProjectStore = create((set) => ({
  projects: [],
  currentProject: null,
  stats: null,
  loading: false,

  fetchProjects: async () => {
    set({ loading: true });
    const { data } = await api.get('/projects');
    set({ projects: data, loading: false });
  },

  fetchProject: async (id) => {
    set({ loading: true });
    const { data } = await api.get(`/projects/${id}`);
    set({ currentProject: data, loading: false });
    return data;
  },

  fetchStats: async () => {
    const { data } = await api.get('/projects/stats');
    set({ stats: data });
  },

  createProject: async (projectData) => {
    const { data } = await api.post('/projects', projectData);
    set((s) => ({ projects: [data, ...s.projects] }));
    return data;
  },

  updateProject: async (id, updates) => {
    const { data } = await api.put(`/projects/${id}`, updates);
    set((s) => ({
      projects: s.projects.map((p) => (p._id === id ? data : p)),
      currentProject: s.currentProject?._id === id ? data : s.currentProject,
    }));
    return data;
  },

  deleteProject: async (id) => {
    await api.delete(`/projects/${id}`);
    set((s) => ({ projects: s.projects.filter((p) => p._id !== id) }));
  },

  saveDesign: async (id, designData) => {
    const { data } = await api.put(`/projects/${id}/design`, designData);
    set((s) => ({
      currentProject: s.currentProject?._id === id ? data : s.currentProject,
    }));
    return data;
  },
}));

export default useProjectStore;
