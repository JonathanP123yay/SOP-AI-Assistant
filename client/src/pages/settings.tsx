import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Moon, Sun, Copy, Trash2, Settings as SettingsIcon, LogOut, RefreshCw, Download, Apple, Monitor, Laptop } from "lucide-react";
import { useTheme } from "next-themes";
import { useUser } from "@/hooks/use-user";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Settings() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { user, logout } = useUser();
  const queryClient = useQueryClient();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const downloadBaseUrl = (import.meta.env.VITE_APP_DOWNLOAD_BASE_URL as string | undefined) || "/downloads";
  const buildDownloadUrl = (file: string) =>
    downloadBaseUrl.endsWith("/") ? `${downloadBaseUrl}${file}` : `${downloadBaseUrl}/${file}`;
  const downloads = [
    { label: "macOS", icon: Apple, file: "express-ai-mac.dmg" },
    { label: "Windows", icon: Monitor, file: "express-ai-windows.exe" },
    { label: "Linux", icon: Laptop, file: "express-ai-linux.AppImage" },
  ];

  const resetCodeMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/users/code/reset", { userId: user?.id }),
    onSuccess: async (res: Response) => {
      const data = await res.json();
      queryClient.setQueryData(["/api/auth/me"], (old: any) => old ? { ...old, code: data.code } : old);
      toast({ title: "Code reset", description: "Your auth code has been updated" });
    },
    onError: () => toast({ title: "Error", description: "Failed to reset code", variant: "destructive" }),
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/users/${user?.id}`),
    onSuccess: () => {
      queryClient.clear();
      toast({ title: "Account deleted", description: "Your account has been permanently deleted", variant: "destructive" });
    },
    onError: () => toast({ title: "Error", description: "Failed to delete account", variant: "destructive" }),
  });

  const copyCode = () => {
    if (user?.code) {
      navigator.clipboard.writeText(user.code);
      toast({ title: "Copied!", description: "Auth code copied to clipboard" });
    }
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight flex items-center gap-2">
            <SettingsIcon className="w-8 h-8" />
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">Manage your account preferences and security</p>
        </div>

        <div className="grid gap-6 max-w-2xl">
          {/* Account Info */}
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>Your account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <Input value={user?.name ?? ""} disabled className="bg-muted" data-testid="input-name-display" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <Input value={user?.email ?? ""} disabled className="bg-muted" data-testid="input-email-display" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Role</label>
                <Input value={user?.isManager ? "Manager" : "Member"} disabled className="bg-muted" data-testid="input-role-display" />
              </div>
              <Button variant="outline" className="w-full" onClick={() => logout()} data-testid="button-logout">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </CardContent>
          </Card>

          {/* Auth Code */}
          <Card>
            <CardHeader>
              <CardTitle>Authentication Code</CardTitle>
              <CardDescription>
                Share your email and this code with a manager to be added to their team
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={user?.code ?? ""}
                  disabled
                  className="font-mono text-lg tracking-widest bg-muted"
                  data-testid="input-auth-code"
                />
                <Button onClick={copyCode} variant="outline" size="icon" data-testid="button-copy-code">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <Button
                onClick={() => resetCodeMutation.mutate()}
                variant="secondary"
                className="w-full"
                disabled={resetCodeMutation.isPending}
                data-testid="button-reset-code"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${resetCodeMutation.isPending ? "animate-spin" : ""}`} />
                Generate New Code
              </Button>
              <p className="text-xs text-muted-foreground">
                Resetting your code will invalidate the old one immediately.
              </p>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how Express AI looks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-muted-foreground">Toggle dark/light theme</p>
                </div>
                <Button
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  variant="outline"
                  size="icon"
                  data-testid="button-toggle-dark-mode"
                >
                  {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Desktop App */}
          <Card>
            <CardHeader>
              <CardTitle>Desktop App</CardTitle>
              <CardDescription>Download for offline usage</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Install the desktop app to keep working even when you are offline.
              </p>
              <div className="flex flex-wrap gap-2">
                {downloads.map((item) => (
                  <Button
                    key={item.label}
                    variant="outline"
                    asChild
                    data-testid={`button-download-${item.label.toLowerCase()}`}
                  >
                    <a href={buildDownloadUrl(item.file)} download>
                      <item.icon className="w-4 h-4 mr-2" />
                      {item.label}
                    </a>
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Download className="h-3.5 w-3.5" />
                Files are served from {downloadBaseUrl}
              </div>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>Permanent, irreversible actions</CardDescription>
            </CardHeader>
            <CardContent>
              {!showDeleteConfirm ? (
                <Button
                  onClick={() => setShowDeleteConfirm(true)}
                  variant="destructive"
                  className="w-full"
                  data-testid="button-delete-account"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Account
                </Button>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm">
                    Are you absolutely sure? All your data, projects, and notes will be permanently deleted. This cannot be undone.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => deleteAccountMutation.mutate()}
                      variant="destructive"
                      className="flex-1"
                      disabled={deleteAccountMutation.isPending}
                      data-testid="button-confirm-delete"
                    >
                      Yes, Delete Everything
                    </Button>
                    <Button
                      onClick={() => setShowDeleteConfirm(false)}
                      variant="outline"
                      className="flex-1"
                      data-testid="button-cancel-delete"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
