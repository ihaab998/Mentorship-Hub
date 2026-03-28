import React from "react";
import { Link, useLocation } from "wouter";
import { 
  SidebarProvider, 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton, 
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  Link as LinkIcon, 
  MessagesSquare, 
  FileBarChart,
  LogOut,
  GraduationCap as LogoIcon
} from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "4rem",
  };

  const adminMenu = [
    { title: "Dashboard", url: "/admin-dashboard", icon: LayoutDashboard },
    { title: "Mentors", url: "/mentors", icon: Users },
    { title: "Mentees", url: "/mentees", icon: GraduationCap },
    { title: "Allocations", url: "/allocations", icon: LinkIcon },
    { title: "Interactions", url: "/interactions", icon: MessagesSquare },
    { title: "Reports", url: "/reports", icon: FileBarChart },
  ];

  const mentorMenu = [
    { title: "Dashboard", url: "/mentor-dashboard", icon: LayoutDashboard },
    { title: "Interactions", url: "/interactions", icon: MessagesSquare },
    { title: "Reports", url: "/reports", icon: FileBarChart },
  ];

  const menuItems = user?.role === "admin" ? adminMenu : mentorMenu;

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-slate-50 dark:bg-slate-950">
        <Sidebar className="print-hidden border-r shadow-sm">
          <SidebarHeader className="p-4 border-b">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary p-2 rounded-xl">
                <LogoIcon className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-bold text-sm leading-tight text-foreground">MentorConnect</span>
                <span className="text-xs text-muted-foreground">College Portal</span>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent className="px-2 py-4">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2">
                  {menuItems.map((item) => {
                    const isActive = location === item.url || location.startsWith(`${item.url}/`);
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                          <Link href={item.url} className={isActive ? "bg-primary/10 text-primary font-medium" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"}>
                            <item.icon className="w-5 h-5" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-sm font-semibold truncate">{user?.name}</span>
                  <span className="text-xs text-muted-foreground capitalize">{user?.role}</span>
                </div>
              </div>
              <Button variant="outline" className="w-full justify-start text-muted-foreground shadow-none" onClick={logout}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between p-4 bg-white/50 backdrop-blur-md border-b print-hidden z-10 sticky top-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h2 className="font-display font-semibold text-lg text-slate-800">
                {menuItems.find(m => location === m.url || location.startsWith(`${m.url}/`))?.title || "Portal"}
              </h2>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="mx-auto max-w-7xl">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
