import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Moon, Sun, Copy, Trash2, Settings as SettingsIcon } from "lucide-react";
import { useTheme } from "next-themes";

export default function Settings() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [authCode, setAuthCode] = useState<string>("7K4M9P2B");
  const [email, setEmail] = useState<string>("user@example.com");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(authCode);
    toast({
      title: "Copied!",
      description: "Auth code copied to clipboard",
    });
  };

  const handleResetCode = () => {
    const newCode = Math.random().toString(36).substring(2, 10).toUpperCase();
    setAuthCode(newCode);
    toast({
      title: "Code Reset",
      description: "Your auth code has been reset",
    });
  };

  const handleDeleteAccount = () => {
    toast({
      title: "Account Deleted",
      description: "Your account and all associated data has been deleted",
      variant: "destructive",
    });
    setShowDeleteConfirm(false);
    // In a real app, this would call an API endpoint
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
          {/* Account Management */}
          <Card>
            <CardHeader>
              <CardTitle>Account Management</CardTitle>
              <CardDescription>View and manage your account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Email Address</label>
                <Input value={email} disabled className="bg-muted" data-testid="input-email-display" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Account ID</label>
                <Input value="ACC_2024_001" disabled className="bg-muted" data-testid="input-account-id" />
              </div>
            </CardContent>
          </Card>

          {/* Auth Code */}
          <Card>
            <CardHeader>
              <CardTitle>Authentication Code</CardTitle>
              <CardDescription>Share this code with team managers to be added to their team</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input value={authCode} disabled className="font-mono bg-muted" data-testid="input-auth-code" />
                <Button onClick={copyToClipboard} variant="outline" size="icon" data-testid="button-copy-code">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <Button onClick={handleResetCode} variant="secondary" className="w-full" data-testid="button-reset-code">
                Generate New Code
              </Button>
              <p className="text-xs text-muted-foreground">
                This code is saved securely and can be reset at any time. Share it only with people you trust.
              </p>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how the app looks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-muted-foreground">Toggle dark mode on or off</p>
                </div>
                <Button
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  variant="outline"
                  size="icon"
                  data-testid="button-toggle-dark-mode"
                >
                  {theme === "dark" ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>Irreversible actions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  <p className="text-sm text-foreground">
                    Are you sure? This action cannot be undone. All your data, projects, and notes will be permanently deleted.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleDeleteAccount}
                      variant="destructive"
                      className="flex-1"
                      data-testid="button-confirm-delete"
                    >
                      Yes, Delete My Account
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
