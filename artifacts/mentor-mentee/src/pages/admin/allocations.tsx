import { useState } from "react";
import { useGetAllocations, useCreateAllocation, useDeleteAllocation, useGetMentors, useGetMentees } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Search, Loader2, Link as LinkIcon } from "lucide-react";

const schema = z.object({
  mentorId: z.coerce.number().min(1, "Mentor is required"),
  menteeId: z.coerce.number().min(1, "Mentee is required"),
  academicYear: z.string().min(1, "Required"),
});

export default function Allocations() {
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const { data: allocations, isLoading } = useGetAllocations({ department: departmentFilter !== "all" ? departmentFilter : undefined });
  const { data: mentors } = useGetMentors();
  const { data: mentees } = useGetMentees();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useCreateAllocation();
  const deleteMutation = useDeleteAllocation();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { academicYear: new Date().getFullYear() + "-" + (new Date().getFullYear() + 1) },
  });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    try {
      await createMutation.mutateAsync({ data: values });
      toast({ title: "Allocation created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/allocations"] });
      setIsFormOpen(false);
      form.reset({ ...values, menteeId: 0 }); // Keep year & mentor, reset mentee for fast entry
    } catch (err: any) {
      toast({ title: "Allocation Failed", description: err.message, variant: "destructive" });
    }
  };

  const onDelete = async (id: number) => {
    if (!confirm("Remove this allocation?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["/api/allocations"] });
      toast({ title: "Allocation removed" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const activeMentors = mentors?.filter(m => m.status === 'active') || [];
  const unassignedMentees = mentees?.filter(m => m.status === 'active' && !allocations?.find(a => a.menteeId === m.id)) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Mentor Allocations</h1>
          <p className="text-muted-foreground mt-1">Assign students to faculty mentors.</p>
        </div>
        <Button onClick={() => setIsFormOpen(true)} className="rounded-xl px-6">
          <LinkIcon className="w-4 h-4 mr-2" /> Assign Mentee
        </Button>
      </div>

      <Card className="border-0 shadow-md rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 border-b bg-slate-50/50 flex flex-wrap gap-4 items-center">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-full sm:w-[250px] rounded-xl bg-white">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {Array.from(new Set(mentors?.map(m => m.department))).filter(Boolean).map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-sm text-muted-foreground">
              Total Allocations: {allocations?.length || 0}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Academic Year</TableHead>
                  <TableHead>Mentor</TableHead>
                  <TableHead>Mentee (Student)</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : allocations?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No allocations found</TableCell></TableRow>
                ) : (
                  allocations?.map((allocation) => (
                    <TableRow key={allocation.id} className="hover:bg-slate-50 transition-colors">
                      <TableCell className="font-medium">{allocation.academicYear}</TableCell>
                      <TableCell>
                        <div className="font-semibold text-primary">{allocation.mentor.name}</div>
                        <div className="text-xs text-slate-500">{allocation.mentor.mentorId}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-900">{allocation.mentee.name}</div>
                        <div className="text-xs text-slate-500">{allocation.mentee.rollNumber}</div>
                      </TableCell>
                      <TableCell>{allocation.mentee.department}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => onDelete(allocation.id)} className="text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl flex items-center gap-2">
              <LinkIcon className="w-5 h-5 text-primary" /> Assign Student to Mentor
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField control={form.control} name="academicYear" render={({ field }) => (
                <FormItem><FormLabel>Academic Year</FormLabel><FormControl><Input {...field} className="rounded-xl" placeholder="e.g., 2024-2025" /></FormControl><FormMessage /></FormItem>
              )} />
              
              <FormField control={form.control} name="mentorId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Mentor</FormLabel>
                  <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? field.value.toString() : ""}>
                    <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Choose a mentor" /></SelectTrigger></FormControl>
                    <SelectContent className="max-h-64">
                      {activeMentors.map(m => (
                        <SelectItem key={m.id} value={m.id.toString()}>{m.name} ({m.department})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="menteeId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Mentee (Unassigned Students)</FormLabel>
                  <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? field.value.toString() : ""}>
                    <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Choose a student" /></SelectTrigger></FormControl>
                    <SelectContent className="max-h-64">
                      {unassignedMentees.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">No unassigned students available</div>
                      ) : (
                        unassignedMentees.map(m => (
                          <SelectItem key={m.id} value={m.id.toString()}>{m.name} ({m.rollNumber})</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="flex justify-end gap-3 pt-4 border-t mt-6">
                <Button variant="outline" type="button" onClick={() => setIsFormOpen(false)} className="rounded-xl">Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending} className="rounded-xl px-6 bg-primary hover:bg-primary/90 text-white">
                  {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Allocate
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
