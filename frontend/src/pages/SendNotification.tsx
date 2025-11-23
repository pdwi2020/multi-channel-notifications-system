import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationAPI, templateAPI } from '../services/api';
import { Send } from 'lucide-react';

export default function SendNotification() {
  const [channel, setChannel] = useState('EMAIL');
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [templateId, setTemplateId] = useState('');

  const { data: templates } = useQuery({
    queryKey: ['templates', channel],
    queryFn: async () => {
      const response = await templateAPI.getAll(channel);
      return response.data.data;
    },
  });

  const sendMutation = useMutation({
    mutationFn: (data: any) => notificationAPI.send(data),
    onSuccess: () => {
      toast.success('Notification sent successfully!');
      setRecipient('');
      setSubject('');
      setMessage('');
      setTemplateId('');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to send notification');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMutation.mutate({
      channel,
      recipient,
      subject: channel === 'EMAIL' ? subject : undefined,
      message,
      templateId: templateId || undefined,
    });
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Send Notification</h1>
        <p className="text-slate-400">Send notifications across multiple channels</p>
      </div>

      <div className="card max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="label">Channel</label>
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="select">
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
              <option value="PUSH">Push Notification</option>
              <option value="SLACK">Slack</option>
              <option value="WEBHOOK">Webhook</option>
            </select>
          </div>

          <div>
            <label className="label">
              {channel === 'EMAIL' ? 'Email Address' : channel === 'SMS' ? 'Phone Number' : 'Recipient'}
            </label>
            <input
              type={channel === 'EMAIL' ? 'email' : 'text'}
              required
              className="input"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder={channel === 'EMAIL' ? 'user@example.com' : channel === 'SMS' ? '+1234567890' : 'Recipient'}
            />
          </div>

          {templates && templates.length > 0 && (
            <div>
              <label className="label">Template (Optional)</label>
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="select">
                <option value="">No template</option>
                {templates.map((template: any) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {channel === 'EMAIL' && (
            <div>
              <label className="label">Subject</label>
              <input
                type="text"
                required
                className="input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Email subject"
              />
            </div>
          )}

          <div>
            <label className="label">Message</label>
            <textarea
              required
              rows={6}
              className="textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter your message here..."
            />
          </div>

          <button type="submit" disabled={sendMutation.isPending} className="w-full btn btn-primary flex items-center justify-center">
            <Send className="w-4 h-4 mr-2" />
            {sendMutation.isPending ? 'Sending...' : 'Send Notification'}
          </button>
        </form>
      </div>
    </div>
  );
}
