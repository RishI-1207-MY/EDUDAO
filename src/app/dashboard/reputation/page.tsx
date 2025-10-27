"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { members } from "@/lib/data";
import { cn } from "@/lib/utils";
import { Trophy, Award, Users, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { 
  connectWallet, 
  getActiveAddress, 
  getReputationAppId, 
  awardReputation, 
  getUserReputation,
  ReputationData 
} from "@/lib/algorand";

export default function ReputationPage() {
  const { toast } = useToast();
  const [address, setAddress] = useState<string | null>(getActiveAddress());
  const [busy, setBusy] = useState(false);
  const [targetAddress, setTargetAddress] = useState("");
  const [points, setPoints] = useState(100);
  const [reputationData, setReputationData] = useState<ReputationData[]>([]);
  const [userReputation, setUserReputation] = useState(0);

  const connect = useCallback(async () => {
    try {
      const accounts = await connectWallet();
      setAddress(accounts?.[0] ?? null);
      if (accounts?.[0]) {
        toast({ title: "Wallet connected", description: accounts[0] });
        await loadUserReputation(accounts[0]);
      }
    } catch (e: any) {
      toast({ title: "Failed to connect wallet", description: e?.message ?? String(e), variant: "destructive" });
    }
  }, [toast]);

  const loadUserReputation = useCallback(async (userAddress: string) => {
    try {
      const appId = getReputationAppId();
      const reputation = await getUserReputation(appId, userAddress);
      setUserReputation(reputation);
    } catch (error) {
      console.error("Failed to load user reputation:", error);
    }
  }, []);

  const awardPoints = useCallback(async () => {
    try {
      setBusy(true);
      const appId = getReputationAppId();
      const txId = await awardReputation(appId, targetAddress, points);
      toast({ title: "Reputation awarded", description: `Tx: ${txId}` });
      setTargetAddress("");
      setPoints(100);
      // Reload reputation data
      if (address) {
        await loadUserReputation(address);
      }
    } catch (e: any) {
      toast({ title: "Award failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [targetAddress, points, toast, address, loadUserReputation]);

  // Load reputation data for all members on component mount
  useEffect(() => {
    const loadAllReputation = async () => {
      const appId = getReputationAppId();
      const reputationPromises = members.map(async (member) => {
        try {
          // In a real app, you'd have the actual addresses
          // For demo purposes, we'll use mock data
          const reputation = Math.floor(Math.random() * 1000) + 100;
          return {
            address: member.email, // Using email as placeholder for address
            points: reputation
          };
        } catch (error) {
          return {
            address: member.email,
            points: 0
          };
        }
      });
      
      const data = await Promise.all(reputationPromises);
      setReputationData(data);
    };

    loadAllReputation();
  }, []);

  const topMembers = reputationData
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);

  const totalReputation = reputationData.reduce((sum, member) => sum + member.points, 0);
  const averageReputation = reputationData.length > 0 ? Math.floor(totalReputation / reputationData.length) : 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Reputation System</h1>
          <p className="text-muted-foreground">Track and manage member reputation points within your DAO.</p>
        </div>
        <div className="flex items-center gap-2">
          {address ? (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="max-w-[240px] truncate">{address}</Badge>
              <Badge variant="secondary" className="flex items-center gap-1">
                <Trophy className="h-3 w-3" />
                {userReputation} pts
              </Badge>
            </div>
          ) : (
            <Button onClick={connect} disabled={busy}>
              Connect Wallet
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reputationData.length}</div>
            <p className="text-xs text-muted-foreground">Active members</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reputation</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalReputation.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Points distributed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Reputation</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageReputation}</div>
            <p className="text-xs text-muted-foreground">Points per member</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Your Reputation</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userReputation}</div>
            <p className="text-xs text-muted-foreground">Your points</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Award Reputation Points</CardTitle>
            <CardDescription>Grant reputation points to members for their contributions.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="target-address">Target Address</Label>
                <Input
                  id="target-address"
                  placeholder="Enter member address"
                  value={targetAddress}
                  onChange={(e) => setTargetAddress(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="points">Points to Award</Label>
                <Input
                  id="points"
                  type="number"
                  placeholder="100"
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                />
              </div>
              <Button 
                onClick={awardPoints} 
                disabled={!address || busy || !targetAddress || points <= 0}
                className="w-full"
              >
                Award Points
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Contributors</CardTitle>
            <CardDescription>Members with the highest reputation scores.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topMembers.map((member, index) => {
                const memberInfo = members.find(m => m.email === member.address);
                return (
                  <div key={member.address} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                        {index + 1}
                      </div>
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={`https://picsum.photos/seed/${memberInfo?.avatar || 'default'}/100/100`} />
                        <AvatarFallback>
                          {memberInfo?.name.split(' ').map(n => n[0]).join('') || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{memberInfo?.name || 'Unknown Member'}</p>
                        <p className="text-sm text-muted-foreground">{member.address}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Trophy className="h-3 w-3" />
                      {member.points}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Members Reputation</CardTitle>
          <CardDescription>Complete list of member reputation scores.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Reputation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reputationData
                .sort((a, b) => b.points - a.points)
                .map((member) => {
                  const memberInfo = members.find(m => m.email === member.address);
                  return (
                    <TableRow key={member.address}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={`https://picsum.photos/seed/${memberInfo?.avatar || 'default'}/100/100`} />
                            <AvatarFallback>
                              {memberInfo?.name.split(' ').map(n => n[0]).join('') || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{memberInfo?.name || 'Unknown Member'}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{member.address}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{memberInfo?.role || 'Member'}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary" className="flex items-center gap-1 w-fit ml-auto">
                          <Trophy className="h-3 w-3" />
                          {member.points}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
