import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationAPI } from '../services/api';
import { format } from 'date-fns';
import { Mail, MessageSquare, Bell, Slack, Webhook, CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react';

export default function History() {
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', channelFilter, statusFilter],
    queryFn: async () => {
      const response = await notificationAPI.getAll({
        channel: channelFilter || undefined,
        status: statusFilter || undefined,
      });
      return response.data.data;
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => notificationAPI.retry(id),
    onSuccess: () => {
      toast.success('Notification queued for retry');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to retry');
    },
  });

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'EMAIL':
        return <Mail className="w-5 h-5" />;
      case 'SMS':
        return <MessageSquare className="w-5 h-5" />;
      case 'PUSH':
        return <Bell className="w-5 h-5" />;
      case 'SLACK':
        return <Slack className="w-5 h-5" />;
      case 'WEBHOOK':
        return <Webhook className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SENT':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'FAILED':
        return <XCircle className="w-5 h-5 text-red-400" />;
      case 'PENDING':
      case 'SCHEDULED':
        return <Clock className="w-5 h-5 text-yellow-400" />;
      default:
        return <Clock className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Notification History</h1>
        <p className="text-slate-400">View all sent notifications</p>
      </div>

      {/* Filters */}
      <div className="card mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Channel</label>
            <select className="select" value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)}>
              <option value="">All channels</option>
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
              <option value="PUSH">Push</option>
              <option value="SLACK">Slack</option>
              <option value="WEBHOOK">Webhook</option>
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="SENT">Sent</option>
              <option value="FAILED">Failed</option>
              <option value="PENDING">Pending</option>
              <option value="SCHEDULED">Scheduled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      {isLoading ? (
        <div className="card text-center py-12">
          <p className="text-slate-400">Loading notifications...</p>
        </div>
      ) : notifications?.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-slate-400">No notifications found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications?.map((notification: any) => (
            <div key={notification.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                      {getChannelIcon(notification.channel)}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{notification.subject || notification.title || 'Notification'}</h3>
                      <p className="text-sm text-slate-400">
                        To: {notification.recipient} • {format(new Date(notification.createdAt), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>

                  <p className="text-slate-300 mb-3">{notification.message}</p>

                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      {getStatusIcon(notification.status)}
                      <span className={`ml-2 text-sm font-medium ${
                        notification.status === 'SENT'
                          ? 'text-green-400'
                          : notification.status === 'FAILED'
                          ? 'text-red-400'
                          : 'text-yellow-400'
                      }`}>
                        {notification.status}
                      </span>
                    </div>

                    {notification.sentAt && (
                      <span className="text-sm text-slate-400">Sent: {format(new Date(notification.sentAt), 'MMM d, h:mm a')}</span>
                    )}
                  </div>

                  {notification.error && <p className="text-sm text-red-400 mt-2">Error: {notification.error}</p>}
                </div>

                {notification.status === 'FAILED' && (
                  <button onClick={() => retryMutation.mutate(notification.id)} disabled={retryMutation.isPending} className="btn btn-secondary ml-4">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
