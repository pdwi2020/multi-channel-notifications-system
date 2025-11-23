import { useQuery } from '@tanstack/react-query';
import { notificationAPI } from '../services/api';
import { Mail, MessageSquare, Bell, Slack, Webhook, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const response = await notificationAPI.getStats(30);
      return response.data.data;
    },
  });

  const channels = [
    { name: 'Email', icon: Mail, key: 'EMAIL', color: 'bg-blue-500' },
    { name: 'SMS', icon: MessageSquare, key: 'SMS', color: 'bg-green-500' },
    { name: 'Push', icon: Bell, key: 'PUSH', color: 'bg-purple-500' },
    { name: 'Slack', icon: Slack, key: 'SLACK', color: 'bg-pink-500' },
    { name: 'Webhook', icon: Webhook, key: 'WEBHOOK', color: 'bg-orange-500' },
  ];

  const statuses = [
    { name: 'Sent', icon: CheckCircle, key: 'SENT', color: 'text-green-400' },
    { name: 'Failed', icon: XCircle, key: 'FAILED', color: 'text-red-400' },
    { name: 'Pending', icon: Clock, key: 'PENDING', color: 'text-yellow-400' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-slate-400">Overview of your notification system</p>
      </div>

      {/* Total Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <p className="text-sm text-slate-400 mb-1">Total Notifications</p>
          <p className="text-3xl font-bold text-white">{stats?.total || 0}</p>
        </div>
        {statuses.map((status) => {
          const Icon = status.icon;
          return (
            <div key={status.key} className="card">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-slate-400">{status.name}</p>
                <Icon className={`w-5 h-5 ${status.color}`} />
              </div>
              <p className="text-3xl font-bold text-white">{stats?.byStatus?.[status.key] || 0}</p>
            </div>
          );
        })}
      </div>

      {/* Channel Stats */}
      <div className="card mb-8">
        <h2 className="text-xl font-semibold text-white mb-6">Notifications by Channel</h2>
        <div className="space-y-4">
          {channels.map((channel) => {
            const Icon = channel.icon;
            const count = stats?.byChannel?.[channel.key] || 0;
            const percentage = stats?.total ? (count / stats.total) * 100 : 0;

            return (
              <div key={channel.key}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <div className={`w-8 h-8 ${channel.color} rounded-lg flex items-center justify-center mr-3`}>
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-white font-medium">{channel.name}</span>
                  </div>
                  <span className="text-slate-400">{count}</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2">
                  <div className={`${channel.color} h-2 rounded-full`} style={{ width: `${percentage}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Success Rate */}
      <div className="card">
        <h2 className="text-xl font-semibold text-white mb-4">Success Rate</h2>
        <div className="text-center">
          <div className="text-5xl font-bold text-green-400 mb-2">
            {stats?.total ? ((stats.byStatus.SENT / stats.total) * 100).toFixed(1) : 0}%
          </div>
          <p className="text-slate-400">
            {stats?.byStatus?.SENT || 0} of {stats?.total || 0} notifications delivered successfully
          </p>
        </div>
      </div>
    </div>
  );
}
