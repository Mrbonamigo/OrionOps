"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Member = {
  user: { id: string; email: string; name: string | null };
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
  createdAt: string;
};

type Invite = {
  id: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

type CreateInviteResponse =
  | { ok: true; invite: Invite; token?: string }
  | { ok: false };

function normalizeEmail(email: string) {
  return email.toLowerCase().trim();
}

function formatDateEn(value: string) {
  try {
    return new Date(value).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function inviteStatus(i: Invite) {
  if (i.revokedAt) return "REVOKED";
  if (i.acceptedAt) return "ACCEPTED";
  const exp = new Date(i.expiresAt).getTime();
  if (Date.now() > exp) return "EXPIRED";
  return "PENDING";
}

export default function MembersPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw)
    ? workspaceIdRaw[0]
    : workspaceIdRaw;

  if (!workspaceId) return null;

  const qc = useQueryClient();

  const membersKey = useMemo(
    () => ["members", workspaceId] as const,
    [workspaceId],
  );
  const invitesKey = useMemo(
    () => ["invites", workspaceId] as const,
    [workspaceId],
  );

  const membersQ = useQuery({
    queryKey: membersKey,
    queryFn: () => api<Member[]>(`/workspaces/${workspaceId}/members`),
  });

  const invitesQ = useQuery({
    queryKey: invitesKey,
    queryFn: () => api<Invite[]>(`/workspaces/${workspaceId}/invites`),
  });

  // Create invite dialog state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Member["role"]>("MEMBER");
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [lastToken, setLastToken] = useState<string | null>(null);

  const createInvite = useMutation({
    mutationFn: async () => {
      setLastToken(null);

      const payload = {
        email: normalizeEmail(inviteEmail),
        role: inviteRole,
        expiresInDays: Number(expiresInDays || "7"),
      };

      return api<CreateInviteResponse>(`/workspaces/${workspaceId}/invites`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: invitesKey });

      if (res && "token" in res && typeof res.token === "string") {
        // Only present in dev if your backend returns it.
        setLastToken(res.token);
      }

      setInviteEmail("");
      setInviteRole("MEMBER");
      setExpiresInDays("7");
      setInviteOpen(false);
    },
  });

  const resendInvite = useMutation({
    mutationFn: async (inviteId: string) =>
      api<{ ok: true }>(
        `/workspaces/${workspaceId}/invites/${inviteId}/resend`,
        { method: "POST" },
      ),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: invitesKey });
    },
  });

  const revokeInvite = useMutation({
    mutationFn: async (inviteId: string) =>
      api<{ ok: true }>(`/workspaces/${workspaceId}/invites/${inviteId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: invitesKey });
    },
  });

  const updateRole = useMutation({
    mutationFn: async (input: { userId: string; role: Member["role"] }) =>
      api<{ ok: true }>(`/workspaces/${workspaceId}/members/${input.userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: input.role }),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: membersKey });
    },
  });

  const removeMember = useMutation({
    mutationFn: async (userId: string) =>
      api<{ ok: true }>(`/workspaces/${workspaceId}/members/${userId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: membersKey });
    },
  });

  const members = membersQ.data ?? [];
  const invites = invitesQ.data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Workspace</div>
            <h1 className="text-3xl font-semibold tracking-tight">Members</h1>
            <div className="mt-2 text-xs text-muted-foreground">
              Members: <span className="font-mono">{members.length}</span> ·
              Invites: <span className="font-mono">{invites.length}</span>
            </div>
          </div>

          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button>Invite member</Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>New invite</DialogTitle>
              </DialogHeader>

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="text-sm">Email</div>
                  <Input
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="member@local.dev"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="text-sm">Role</div>
                    <Select
                      value={inviteRole}
                      onValueChange={(v) => setInviteRole(v as any)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">ADMIN</SelectItem>
                        <SelectItem value="MEMBER">MEMBER</SelectItem>
                        <SelectItem value="VIEWER">VIEWER</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <div className="text-sm">Expires (days)</div>
                    <Input
                      value={expiresInDays}
                      onChange={(e) => setExpiresInDays(e.target.value)}
                      placeholder="7"
                      inputMode="numeric"
                    />
                  </div>
                </div>

                {lastToken ? (
                  <div className="rounded-lg border border-muted/60 bg-background/70 p-3">
                    <div className="text-xs text-muted-foreground">
                      Token (dev only):{" "}
                      <span className="font-mono break-all">{lastToken}</span>
                    </div>
                  </div>
                ) : null}
              </div>

              <DialogFooter>
                <Button
                  variant="secondary"
                  onClick={() => setInviteOpen(false)}
                  disabled={createInvite.isPending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => createInvite.mutate()}
                  disabled={
                    createInvite.isPending || normalizeEmail(inviteEmail) === ""
                  }
                >
                  {createInvite.isPending ? "Sending..." : "Create invite"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-muted/60 bg-background/60 backdrop-blur">
        <CardHeader>
          <CardTitle>Management</CardTitle>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="members">
            <TabsList>
              <TabsTrigger value="members">Members</TabsTrigger>
              <TabsTrigger value="invites">Invites</TabsTrigger>
            </TabsList>

            <TabsContent value="members" className="mt-4">
              {membersQ.isLoading ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
              ) : membersQ.isError ? (
                <div className="text-sm text-destructive">
                  Failed to load members.
                </div>
              ) : members.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  No members found.
                </div>
              ) : (
                <div className="space-y-3">
                  {members.map((m, idx) => (
                    <div key={m.user.id}>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-muted/60 bg-background/70 p-4">
                        <div className="min-w-0">
                          <div className="font-medium truncate">
                            {m.user.name ?? m.user.email}
                          </div>
                          <div className="text-sm text-muted-foreground truncate">
                            {m.user.email} ·{" "}
                            <span className="font-mono">{m.user.id}</span>
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Joined:{" "}
                            <span className="font-mono">
                              {formatDateEn(m.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{m.role}</Badge>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="secondary">Actions</Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() =>
                                  updateRole.mutate({
                                    userId: m.user.id,
                                    role: "ADMIN",
                                  })
                                }
                              >
                                Set ADMIN
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  updateRole.mutate({
                                    userId: m.user.id,
                                    role: "MEMBER",
                                  })
                                }
                              >
                                Set MEMBER
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  updateRole.mutate({
                                    userId: m.user.id,
                                    role: "VIEWER",
                                  })
                                }
                              >
                                Set VIEWER
                              </DropdownMenuItem>
                              <Separator />
                              <DropdownMenuItem
                                onClick={() => removeMember.mutate(m.user.id)}
                              >
                                Remove
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {idx < members.length - 1 ? (
                        <Separator className="my-3" />
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="invites" className="mt-4">
              {invitesQ.isLoading ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
              ) : invitesQ.isError ? (
                <div className="text-sm text-destructive">
                  Failed to load invites.
                </div>
              ) : invites.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  No invites found.
                </div>
              ) : (
                <div className="space-y-3">
                  {invites.map((i, idx) => {
                    const status = inviteStatus(i);

                    return (
                      <div key={i.id}>
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-muted/60 bg-background/70 p-4">
                          <div className="min-w-0">
                            <div className="font-medium truncate">
                              {i.email}
                            </div>

                            <div className="text-sm text-muted-foreground">
                              role: <span className="font-mono">{i.role}</span>{" "}
                              · status:{" "}
                              <span className="font-mono">{status}</span>
                            </div>

                            <div className="mt-1 text-xs text-muted-foreground">
                              expires:{" "}
                              <span className="font-mono">
                                {formatDateEn(i.expiresAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{status}</Badge>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="secondary">Actions</Button>
                              </DropdownMenuTrigger>

                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => resendInvite.mutate(i.id)}
                                >
                                  Resend
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => revokeInvite.mutate(i.id)}
                                >
                                  Revoke
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {idx < invites.length - 1 ? (
                          <Separator className="my-3" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
