import React, { createContext, useContext, useEffect } from "react";
import { useLocation } from "wouter";
import { useGetCurrentUser, useLogin, useLogout, UserInfo, LoginRequest } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: UserInfo | null | undefined;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const { data: user, isLoading, refetch } = useGetCurrentUser({
    query: {
      retry: false,
      throwOnError: false,
    }
  });

  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  const login = async (data: LoginRequest) => {
    try {
      await loginMutation.mutateAsync({ data });
      await refetch();
      toast({ title: "Success", description: "Logged in successfully." });
    } catch (error: any) {
      toast({ 
        title: "Login Failed", 
        description: error.message || "Invalid credentials", 
        variant: "destructive" 
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      await logoutMutation.mutateAsync();
      await refetch();
      setLocation("/login");
      toast({ title: "Logged out", description: "You have been logged out successfully." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to logout.", variant: "destructive" });
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
