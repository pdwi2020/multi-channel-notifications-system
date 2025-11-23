import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { templateAPI } from '../services/api';
import { FileText, Plus, Trash2, Edit } from 'lucide-react';

export default function Templates() {
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    channel: 'EMAIL',
    subject: '',
    html: '',
    text: '',
  });

  const queryClient = useQueryClient();

  const { data: templates } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const response = await templateAPI.getAll();
      return response.data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => templateAPI.create(data),
    onSuccess: () => {
      toast.success('Template created!');
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to create template');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: any) => templateAPI.update(id, data),
    onSuccess: () => {
      toast.success('Template updated!');
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to update template');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => templateAPI.delete(id),
    onSuccess: () => {
      toast.success('Template deleted!');
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to delete template');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTemplate) {
      updateMutation.mutate({ id: editingTemplate.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', channel: 'EMAIL', subject: '', html: '', text: '' });
    setEditingTemplate(null);
    setShowForm(false);
  };

  const handleEdit = (template: any) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      channel: template.channel,
      subject: template.subject || '',
      html: template.html || '',
      text: template.text || '',
    });
    setShowForm(true);
  };

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Templates</h1>
          <p className="text-slate-400">Manage notification templates</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary flex items-center">
          <Plus className="w-4 h-4 mr-2" />
          New Template
        </button>
      </div>

      {showForm && (
        <div className="card mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">{editingTemplate ? 'Edit Template' : 'New Template'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Channel</label>
                <select
                  className="select"
                  value={formData.channel}
                  onChange={(e) => setFormData({ ...formData, channel: e.target.value })}
                >
                  <option value="EMAIL">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="PUSH">Push</option>
                  <option value="SLACK">Slack</option>
                </select>
              </div>
            </div>

            {formData.channel === 'EMAIL' && (
              <div>
                <label className="label">Subject</label>
                <input
                  type="text"
                  className="input"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
              </div>
            )}

            <div>
              <label className="label">HTML Template</label>
              <textarea
                rows={6}
                className="textarea font-mono text-sm"
                value={formData.html}
                onChange={(e) => setFormData({ ...formData, html: e.target.value })}
                placeholder="<h1>Hello {{name}}!</h1>"
              />
            </div>

            <div>
              <label className="label">Text Template</label>
              <textarea
                rows={4}
                className="textarea"
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                placeholder="Hello {{name}}!"
              />
            </div>

            <div className="flex space-x-3">
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn btn-primary">
                {editingTemplate ? 'Update' : 'Create'} Template
              </button>
              <button type="button" onClick={resetForm} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates?.map((template: any) => (
          <div key={template.id} className="card">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center">
                <FileText className="w-5 h-5 text-blue-400 mr-2" />
                <h3 className="text-lg font-semibold text-white">{template.name}</h3>
              </div>
              <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded">{template.channel}</span>
            </div>

            {template.subject && <p className="text-sm text-slate-400 mb-2">Subject: {template.subject}</p>}

            <p className="text-sm text-slate-400 mb-4 line-clamp-3">{template.text}</p>

            <div className="flex space-x-2">
              <button onClick={() => handleEdit(template)} className="flex-1 btn btn-secondary flex items-center justify-center">
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </button>
              <button onClick={() => deleteMutation.mutate(template.id)} className="btn btn-danger">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {templates?.length === 0 && (
        <div className="card text-center py-12">
          <FileText className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No templates yet</h3>
          <p className="text-slate-400 mb-6">Create your first template to get started</p>
          <button onClick={() => setShowForm(true)} className="btn btn-primary">
            <Plus className="w-4 h-4 mr-2 inline" />
            Create Template
          </button>
        </div>
      )}
    </div>
  );
}
