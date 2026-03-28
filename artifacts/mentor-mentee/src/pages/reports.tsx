import { useState } from "react";
import { useGetConsolidatedReport, useGetYearwiseReport, useGetMentors } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Printer, Loader2, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Reports() {
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear() + "-" + (new Date().getFullYear() + 1));
  const [mentorId, setMentorId] = useState<string>("all");

  const { data: mentors } = useGetMentors();
  const { data: consolidatedData, isLoading: isConsolidatedLoading } = useGetConsolidatedReport({ academicYear, mentorId: mentorId !== "all" ? parseInt(mentorId) : undefined });
  const { data: yearwiseData, isLoading: isYearwiseLoading } = useGetYearwiseReport({ academicYear });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print-hidden">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Official Reports</h1>
          <p className="text-muted-foreground mt-1">Generate and export mentoring data.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint} className="rounded-xl bg-white shadow-sm">
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 p-4 bg-slate-100 rounded-2xl print-hidden">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-500 uppercase">Academic Year</label>
          <Select value={academicYear} onValueChange={setAcademicYear}>
            <SelectTrigger className="w-[180px] bg-white rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="2023-2024">2023-2024</SelectItem>
              <SelectItem value="2024-2025">2024-2025</SelectItem>
              <SelectItem value="2025-2026">2025-2026</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-500 uppercase">Filter Mentor</label>
          <Select value={mentorId} onValueChange={setMentorId}>
            <SelectTrigger className="w-[250px] bg-white rounded-xl"><SelectValue placeholder="All Mentors" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Mentors</SelectItem>
              {mentors?.map(m => <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="consolidated" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-6 print-hidden rounded-xl h-12 p-1 bg-slate-100/80">
          <TabsTrigger value="consolidated" className="rounded-lg h-full data-[state=active]:shadow-sm">Consolidated List</TabsTrigger>
          <TabsTrigger value="yearwise" className="rounded-lg h-full data-[state=active]:shadow-sm">Year-wise Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="consolidated" className="space-y-4">
          <Card className="border-0 shadow-md rounded-2xl overflow-hidden print-card-border">
            <div className="p-6 border-b bg-white">
              <h2 className="text-xl font-display font-bold text-center">Consolidated Mentor-Mentee Allocation</h2>
              <p className="text-center text-muted-foreground text-sm">Academic Year: {academicYear}</p>
            </div>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="w-1/3">Mentor Details</TableHead>
                    <TableHead>Assigned Mentees</TableHead>
                    <TableHead className="text-center">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isConsolidatedLoading ? (
                    <TableRow><TableCell colSpan={3} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                  ) : consolidatedData?.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground">No data for selected criteria</TableCell></TableRow>
                  ) : (
                    consolidatedData?.map((row, idx) => (
                      <TableRow key={idx} className="hover:bg-slate-50/50">
                        <TableCell className="align-top font-medium">
                          <div className="text-primary font-bold">{row.mentor.name}</div>
                          <div className="text-xs text-slate-500">{row.mentor.department} • {row.mentor.designation}</div>
                        </TableCell>
                        <TableCell>
                          <ul className="list-disc pl-4 text-sm space-y-1 text-slate-700">
                            {row.mentees.map(m => (
                              <li key={m.id}>{m.name} <span className="text-xs text-slate-400">({m.rollNumber})</span></li>
                            ))}
                          </ul>
                          {row.mentees.length === 0 && <span className="text-sm text-slate-400 italic">No mentees assigned</span>}
                        </TableCell>
                        <TableCell className="align-top text-center font-bold text-lg">{row.totalMentees}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="yearwise" className="space-y-4">
          <Card className="border-0 shadow-md rounded-2xl overflow-hidden print-card-border">
            <div className="p-6 border-b bg-white">
              <h2 className="text-xl font-display font-bold text-center">Annual Interaction Summary</h2>
              <p className="text-center text-muted-foreground text-sm">Academic Year: {academicYear}</p>
            </div>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Mentor</TableHead>
                    <TableHead className="text-center">Total Assigned</TableHead>
                    <TableHead className="text-center">Total Interactions</TableHead>
                    <TableHead className="text-center">Engagement Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isYearwiseLoading ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                  ) : yearwiseData?.summary.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-10 text-muted-foreground">No interactions recorded this year</TableCell></TableRow>
                  ) : (
                    yearwiseData?.summary.map((row, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-semibold text-slate-900">{row.mentor.name}</TableCell>
                        <TableCell className="text-center">{row.menteeCount}</TableCell>
                        <TableCell className="text-center font-bold text-primary">{row.interactionCount}</TableCell>
                        <TableCell className="text-center">
                          {row.menteeCount > 0 ? (
                            <Badge variant="outline" className="bg-slate-100">
                              {(row.interactionCount / row.menteeCount).toFixed(1)} / student
                            </Badge>
                          ) : '-'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}
