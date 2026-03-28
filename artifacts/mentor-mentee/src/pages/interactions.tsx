import { useState } from "react";
import { useGetInteractions, useCreateInteraction, useDeleteInteraction, InteractionWithDetails } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useGetMentorDashboard } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Loader2, Calendar } from "lucide-react";
import { format } from "date-fns";

const schema = z.object({
  menteeId: z.coerce.number().min(1, "Mentee is required"),
  date: z.string().min(1, "Date is required"),
  mode: z.enum(["In-Person", "Video Call", "Phone", "Email", "Other"]),
  issueDiscussed: z.string().min(5, "Please provide details"),
  actionTaken: z.string().min(5, "Please provide action taken"),
  remarks: z.string().optional(),
  nextFollowupDate: z.string().optional().or(z.literal('')),
});

export default function Interactions() {
  const { user } = useAuth();
  // If mentor, limit to their ID. If admin, they see all.
  const mentorId = user?.role === 'mentor' && user.mentorId ? user.mentorId : undefined;
  
  const { data: interactions, isLoading } = useGetInteractions(mentorId ? { mentorId } : {});
  // For dropdown, get mentees assigned to this mentor (only relevant if role is mentor for now, admin might need complex assignment flow, keeping it simple: mentor can log).
  const { data: mentorDash } = useGetMentorDashboard({ query: { enabled: user?.role === 'mentor' } });
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useCreateInteraction();
  const deleteMutation = useDeleteInteraction();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { date: new Date().toISOString().split('T')[0], mode: "In-Person", issueDiscussed: "", actionTaken: "", remarks: "", nextFollowupDate: "" },
  });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    if (!mentorId) {
      toast({ title: "Error", description: "You must be a mentor to log interactions", variant: "destructive" });
      return;
    }
    try {
      await createMutation.mutateAsync({ data: { ...values, mentorId } as any });
      toast({ title: "Interaction logged successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/interactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/mentor"] });
      setIsFormOpen(false);
      form.reset({ date: new Date().toISOString().split('T')[0], mode: "In-Person", issueDiscussed: "", actionTaken: "", remarks: "", nextFollowupDate: "" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const onDelete = async (id: number) => {
    if (!confirm("Delete this interaction record?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["/api/interactions"] });
      toast({ title: "Record deleted" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const menteesList = mentorDash?.assignedMentees || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Interactions Log</h1>
          <p className="text-muted-foreground mt-1">Record and review mentoring sessions.</p>
        </div>
        {user?.role === 'mentor' && (
          <Button onClick={() => setIsFormOpen(true)} className="rounded-xl px-6 bg-primary text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30">
            <Plus className="w-4 h-4 mr-2" /> Log Session
          </Button>
        )}
      </div>

      <Card className="border-0 shadow-md rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Date & Mode</TableHead>
                  {user?.role === 'admin' && <TableHead>Mentor</TableHead>}
                  <TableHead>Student</TableHead>
                  <TableHead className="w-[30%]">Discussion & Action</TableHead>
                  <TableHead>Follow-up</TableHead>
                  {user?.role === 'admin' && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : interactions?.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No interactions logged yet</TableCell></TableRow>
                ) : (
                  interactions?.map((interaction) => (
                    <TableRow key={interaction.id} className="hover:bg-slate-50 transition-colors">
                      <TableCell>
                        <div className="font-semibold text-slate-900">{format(new Date(interaction.date), 'MMM d, yyyy')}</div>
                        <div className="text-xs font-medium uppercase tracking-wider text-primary mt-1">{interaction.mode}</div>
                      </TableCell>
                      {user?.role === 'admin' && (
                        <TableCell className="font-medium text-slate-700">{interaction.mentor.name}</TableCell>
                      )}
                      <TableCell>
                        <div className="font-medium text-slate-900">{interaction.mentee.name}</div>
                        <div className="text-xs text-slate-500">{interaction.mentee.rollNumber}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm mb-1"><span className="font-semibold">Issue:</span> {interaction.issueDiscussed}</div>
                        <div className="text-sm text-slate-600"><span className="font-semibold">Action:</span> {interaction.actionTaken}</div>
                      </TableCell>
                      <TableCell>
                        {interaction.nextFollowupDate ? (
                          <div className="flex items-center text-sm text-orange-600 font-medium">
                            <Calendar className="w-3 h-3 mr-1" />
                            {format(new Date(interaction.nextFollowupDate), 'MMM d')}
                          </div>
                        ) : <span className="text-slate-400 text-sm">None</span>}
                      </TableCell>
                      {user?.role === 'admin' && (
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" onClick={() => onDelete(interaction.id)} className="text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Log New Interaction</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="menteeId" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Student (Mentee)</FormLabel>
                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? field.value.toString() : ""}>
                      <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Select student" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {menteesList.map(m => <SelectItem key={m.id} value={m.id.toString()}>{m.name} ({m.rollNumber})</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="date" render={({ field }) => (
                  <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} className="rounded-xl" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="mode" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mode of Interaction</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="In-Person">In-Person</SelectItem>
                        <SelectItem value="Video Call">Video Call</SelectItem>
                        <SelectItem value="Phone">Phone</SelectItem>
                        <SelectItem value="Email">Email</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="issueDiscussed" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>Issue Discussed</FormLabel><FormControl><Textarea {...field} className="rounded-xl resize-none" rows={3} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="actionTaken" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>Action Taken / Advice Given</FormLabel><FormControl><Textarea {...field} className="rounded-xl resize-none" rows={3} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="remarks" render={({ field }) => (
                  <FormItem><FormLabel>Private Remarks (Optional)</FormLabel><FormControl><Input {...field} className="rounded-xl" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="nextFollowupDate" render={({ field }) => (
                  <FormItem><FormLabel>Follow-up Date (Optional)</FormLabel><FormControl><Input type="date" {...field} className="rounded-xl" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t mt-6">
                <Button variant="outline" type="button" onClick={() => setIsFormOpen(false)} className="rounded-xl">Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending} className="rounded-xl px-6 bg-primary text-white hover:bg-primary/90">
                  {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save Record
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
