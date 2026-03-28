import { useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { GraduationCap, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const { user, login, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (user) {
      setLocation(user.role === "admin" ? "/admin-dashboard" : "/mentor-dashboard");
    }
  }, [user, setLocation]);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    await login(values);
  };

  if (isLoading) {
    return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-screen w-full flex bg-slate-50 dark:bg-slate-950">
      <div className="hidden lg:flex flex-1 relative items-center justify-center bg-primary overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-primary/80 z-10" />
        <img 
          src={`${import.meta.env.BASE_URL}images/academic-hero.png`} 
          alt="Campus" 
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-40"
        />
        <div className="relative z-20 max-w-lg px-12 text-white">
          <div className="mb-8 inline-flex p-4 bg-white/10 rounded-2xl backdrop-blur-md">
            <GraduationCap className="w-12 h-12" />
          </div>
          <h1 className="text-5xl font-display font-bold mb-6 leading-tight">Empowering the Next Generation</h1>
          <p className="text-lg text-primary-foreground/80 leading-relaxed">
            Welcome to the centralized Mentor-Mentee management portal. Streamlining academic guidance, interaction tracking, and student success.
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-16 relative">
        <div className="w-full max-w-md">
          <div className="text-center mb-10 lg:hidden">
            <div className="inline-flex p-3 bg-primary/10 text-primary rounded-xl mb-4">
              <GraduationCap className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-display font-bold text-foreground">MentorConnect</h1>
          </div>

          <Card className="border-0 shadow-2xl shadow-primary/5 rounded-3xl overflow-hidden">
            <CardContent className="p-8">
              <div className="mb-8">
                <h2 className="text-2xl font-display font-bold text-foreground">Welcome back</h2>
                <p className="text-muted-foreground mt-2">Sign in to access your dashboard</p>
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground/80">Username</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="admin or mentor123" 
                            className="bg-slate-50 border-slate-200 h-12 rounded-xl focus-visible:ring-primary/20" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground/80">Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="••••••••" 
                            className="bg-slate-50 border-slate-200 h-12 rounded-xl focus-visible:ring-primary/20" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button 
                    type="submit" 
                    className="w-full h-12 text-base rounded-xl mt-4 font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300"
                    disabled={form.formState.isSubmitting}
                  >
                    {form.formState.isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign in to Portal"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
