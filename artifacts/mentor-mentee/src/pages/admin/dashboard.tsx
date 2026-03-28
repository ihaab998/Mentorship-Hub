import { useGetAdminDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, GraduationCap, Link as LinkIcon, MessagesSquare, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function AdminDashboard() {
  const { data, isLoading } = useGetAdminDashboard();

  if (isLoading || !data) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const statCards = [
    { title: "Total Mentors", value: data.totalMentors, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { title: "Total Mentees", value: data.totalMentees, icon: GraduationCap, color: "text-emerald-600", bg: "bg-emerald-100" },
    { title: "Allocations", value: data.totalAllocations, icon: LinkIcon, color: "text-purple-600", bg: "bg-purple-100" },
    { title: "Interactions", value: data.totalInteractions, icon: MessagesSquare, color: "text-orange-600", bg: "bg-orange-100" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Admin Overview</h1>
        <p className="text-muted-foreground mt-1">Key metrics and recent activity across the institution.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <Card key={i} className="border-0 shadow-md shadow-slate-200/50 hover:shadow-lg transition-all duration-300 rounded-2xl overflow-hidden group">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{stat.title}</p>
                  <p className="text-4xl font-display font-bold text-foreground">{stat.value}</p>
                </div>
                <div className={`p-4 rounded-2xl ${stat.bg} group-hover:scale-110 transition-transform duration-300`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 border-0 shadow-md shadow-slate-200/50 rounded-2xl">
          <CardHeader className="border-b bg-slate-50/50 rounded-t-2xl pb-4">
            <CardTitle className="text-lg">Department Statistics</CardTitle>
            <CardDescription>Distribution of mentors and mentees by department</CardDescription>
          </CardHeader>
          <CardContent className="p-6 h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.departmentStats} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="department" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
                <Bar dataKey="mentorCount" name="Mentors" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="menteeCount" name="Mentees" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-1 border-0 shadow-md shadow-slate-200/50 rounded-2xl overflow-hidden flex flex-col">
          <CardHeader className="border-b bg-slate-50/50 pb-4">
            <CardTitle className="text-lg">Recent Interactions</CardTitle>
            <CardDescription>Latest logged mentoring sessions</CardDescription>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-y-auto">
            <div className="divide-y">
              {data.recentInteractions.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
                  <MessagesSquare className="w-10 h-10 mb-3 opacity-20" />
                  <p>No interactions logged yet</p>
                </div>
              ) : (
                data.recentInteractions.map(interaction => (
                  <div key={interaction.id} className="p-5 hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold text-sm">{interaction.mentor.name} ➔ {interaction.mentee.name}</span>
                      <span className="text-xs text-muted-foreground bg-slate-100 px-2 py-1 rounded-md">{format(new Date(interaction.date), 'MMM d, yyyy')}</span>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-2">{interaction.issueDiscussed}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {interaction.mode}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
