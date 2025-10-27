"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { members } from "@/lib/data";
import { Award, Gem, Star, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { connectWallet, getActiveAddress, getReputationAppId, awardReputation } from "@/lib/algorand";

const badgeIcons: { [key: string]: React.ReactNode } = {
  "genesis-member": <Star className="h-4 w-4 text-yellow-500" />,
  "top-voter": <Award className="h-4 w-4 text-blue-500" />,
  "proposer": <Gem className="h-4 w-4 text-purple-500" />,
  "treasury-signer": <Shield className="h-4 w-4 text-green-500" />,
};

const badgeTooltips: { [key: string]: string } = {
  "genesis-member": "Genesis Member",
  "top-voter": "Top Voter",
  "proposer": "Active Proposer",
  "treasury-signer": "Treasury Signatory",
};

export default function RolesPage() {
  const { toast } = useToast();
  const [address, setAddress] = useState<string | null>(getActiveAddress());
  const [target, setTarget] = useState("");
  const [points, setPoints] = useState(10);
  const [busy, setBusy] = useState(false);

  const connect = useCallback(async () => {
    try {
      const accs = await connectWallet();
      setAddress(accs?.[0] ?? null);
      if (accs?.[0]) toast({ title: "Wallet connected", description: accs[0] });
    } catch (e: any) {
      toast({ title: "Failed to connect wallet", description: e?.message ?? String(e), variant: "destructive" });
    }
  }, [toast]);

  const award = useCallback(async () => {
    try {
      setBusy(true);
      const appId = getReputationAppId();
      const txId = await awardReputation(appId, target, Number(points));
      toast({ title: "Reputation awarded", description: `Tx: ${txId}` });
      setTarget("");
    } catch (e: any) {
      toast({ title: "Award failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [target, points, toast]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Roles & Reputation</h1>
          <p className="text-muted-foreground">View member roles, reputation scores, and earned badges.</p>
        </div>
        {address ? (
          <span className="text-sm text-muted-foreground max-w-[240px] truncate">{address}</span>
        ) : (
          <Button onClick={connect} disabled={busy}>Connect Wallet</Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Award Reputation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="grid gap-2 md:col-span-2">
              <label className="text-sm font-medium">Target Address</label>
              <input className="border rounded px-3 py-2 bg-background" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="ALGO address" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Points</label>
              <input type="number" className="border rounded px-3 py-2 bg-background" value={points} onChange={(e) => setPoints(Number(e.target.value))} />
            </div>
          </div>
          <div className="mt-3">
            <Button onClick={award} disabled={!address || !target || busy}>Award</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>DAO Members</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Badges</TableHead>
                <TableHead className="text-right">Reputation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={`https://picsum.photos/seed/${member.avatar}/100/100`} data-ai-hint="person portrait"/>
                        <AvatarFallback>{member.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p>{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{member.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {member.badges.map(badge => (
                        <span key={badge} title={badgeTooltips[badge]}>{badgeIcons[badge]}</span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono">{member.reputation.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
