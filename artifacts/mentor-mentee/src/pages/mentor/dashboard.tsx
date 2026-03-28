import { useGetMentorDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, MessagesSquare, CalendarClock, Loader2, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";

export default function MentorDashboard() {
  const { data, isLoading } = useGetMentorDashboard();

  if (isLoading || !data) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const statCards = [
    { title: "Assigned Mentees", value: data.assignedMentees.length, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { title: "Total Interactions", value: data.totalInteractions, icon: MessagesSquare, color: "text-emerald-600", bg: "bg-emerald-100" },
    { title: "Pending Follow-ups", value: data.pendingFollowups.length, icon: CalendarClock, color: "text-orange-600", bg: "bg-orange-100" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Welcome, {data.mentor.name}</h1>
        <p className="text-muted-foreground mt-1">Here's an overview of your mentees and recent activity.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-md shadow-slate-200/50 rounded-2xl">
          <CardHeader className="border-b bg-slate-50/50 pb-4 flex flex-row items-center justify-between rounded-t-2xl">
            <div>
              <CardTitle className="text-lg">My Mentees</CardTitle>
              <CardDescription>Students currently assigned to you</CardDescription>
            </div>
            <Link href="/interactions" className="text-sm text-primary hover:underline flex items-center font-medium">
              Log Interaction <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {data.assignedMentees.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No mentees assigned currently.</div>
              ) : (
                data.assignedMentees.map(mentee => (
                  <div key={mentee.id} className="p-5 flex justify-between items-center hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="font-semibold">{mentee.name}</p>
                      <p className="text-sm text-muted-foreground">{mentee.department} • Sem {mentee.semester} • {mentee.rollNumber}</p>
                    </div>
                    <div className="text-right text-sm text-slate-500">
                      <p>{mentee.email}</p>
                      <p>{mentee.phone}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-0 shadow-md shadow-slate-200/50 rounded-2xl">
            <CardHeader className="border-b bg-orange-50/50 pb-4 rounded-t-2xl">
              <CardTitle className="text-lg text-orange-900">Pending Follow-ups</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {data.pendingFollowups.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">No pending follow-ups.</div>
                ) : (
                  data.pendingFollowups.map(interaction => (
                    <div key={interaction.id} className="p-5">
                      <div className="flex justify-between mb-1">
                        <span className="font-semibold">{interaction.mentee.name}</span>
                        <span className="text-sm font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded">
                          Due: {interaction.nextFollowupDate ? format(new Date(interaction.nextFollowupDate), 'MMM d, yyyy') : ''}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">Previous discussion: {interaction.issueDiscussed}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md shadow-slate-200/50 rounded-2xl">
            <CardHeader className="border-b bg-slate-50/50 pb-4 rounded-t-2xl">
              <CardTitle className="text-lg">Recent Interactions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {data.recentInteractions.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">No recent interactions.</div>
                ) : (
                  data.recentInteractions.map(interaction => (
                    <div key={interaction.id} className="p-5">
                      <div className="flex justify-between mb-1">
                        <span className="font-semibold">{interaction.mentee.name}</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(interaction.date), 'MMM d, yyyy')}</span>
                      </div>
                      <p className="text-sm text-slate-600 line-clamp-1">{interaction.actionTaken}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
