"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { treasuryTransactions as mockTransactions, members } from "@/lib/data";
import { cn } from "@/lib/utils";
import { PlusCircle, ArrowUpRight, ArrowDownLeft, UserCheck, RefreshCw } from "lucide-react";
import { useCallback, useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { 
  connectWallet, 
  getActiveAddress, 
  getTreasuryAppId, 
  proposeWithdraw, 
  approveWithdraw,
  getAllTreasuryRequests,
  TreasuryRequest,
  isAppDeployed
} from "@/lib/algorand";

const statusStyles: { [key: string]: string } = {
  Approved: "text-green-800 bg-green-100 dark:bg-green-900/50 dark:text-green-300 border-green-200 dark:border-green-700",
  Pending: "text-yellow-800 bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700",
  Completed: "text-blue-800 bg-blue-100 dark:bg-blue-900/50 dark:text-blue-300 border-blue-200 dark:border-blue-700",
};

const signatories = members.filter(m => m.badges.includes('treasury-signer'));

export default function TreasuryPage() {
  const { toast } = useToast();
  const [address, setAddress] = useState<string | null>(getActiveAddress());
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState(1000);
  const [approveId, setApproveId] = useState<number>(1);
  const [treasuryRequests, setTreasuryRequests] = useState<TreasuryRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [appDeployed, setAppDeployed] = useState(false);

  const balance = mockTransactions.reduce((acc, txn) => acc + txn.amount, 150000);

  const loadTreasuryRequests = useCallback(async () => {
    try {
      setLoading(true);
      const appId = getTreasuryAppId();
      const isDeployed = await isAppDeployed(appId);
      setAppDeployed(isDeployed);
      
      if (isDeployed) {
        const requests = await getAllTreasuryRequests(appId);
        setTreasuryRequests(requests);
      } else {
        // Fallback to mock data
        setTreasuryRequests(mockTransactions.map((txn, index) => ({
          id: index + 1,
          amount: txn.amount,
          toAddress: 'ALGO_ADDRESS_PLACEHOLDER',
          timestamp: Date.now() / 1000,
          status: txn.status.toLowerCase() as 'pending' | 'approved' | 'completed'
        })));
      }
    } catch (error) {
      console.error("Failed to load treasury requests:", error);
      // Fallback to mock data on error
      setTreasuryRequests(mockTransactions.map((txn, index) => ({
        id: index + 1,
        amount: txn.amount,
        toAddress: 'ALGO_ADDRESS_PLACEHOLDER',
        timestamp: Date.now() / 1000,
        status: txn.status.toLowerCase() as 'pending' | 'approved' | 'completed'
      })));
    } finally {
      setLoading(false);
    }
  }, []);

  const connect = useCallback(async () => {
    try {
      const accs = await connectWallet();
      setAddress(accs?.[0] ?? null);
      if (accs?.[0]) toast({ title: "Wallet connected", description: accs[0] });
    } catch (e: any) {
      toast({ title: "Failed to connect wallet", description: e?.message ?? String(e), variant: "destructive" });
    }
  }, [toast]);

  // Load treasury requests on component mount
  useEffect(() => {
    loadTreasuryRequests();
  }, [loadTreasuryRequests]);

  const propose = useCallback(async () => {
    try {
      setBusy(true);
      const appId = getTreasuryAppId();
      const txId = await proposeWithdraw(appId, Number(amount), to);
      toast({ title: "Withdrawal proposed", description: `Tx: ${txId}` });
      setTo("");
      // Reload treasury requests after proposing
      await loadTreasuryRequests();
    } catch (e: any) {
      toast({ title: "Propose failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [amount, to, toast, loadTreasuryRequests]);

  const approve = useCallback(async () => {
    try {
      setBusy(true);
      const appId = getTreasuryAppId();
      const txId = await approveWithdraw(appId, Number(approveId));
      toast({ title: "Approved", description: `Tx: ${txId}` });
      // Reload treasury requests after approving
      await loadTreasuryRequests();
    } catch (e: any) {
      toast({ title: "Approve failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [approveId, toast, loadTreasuryRequests]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Treasury</h1>
          <p className="text-muted-foreground">Manage your DAO's funds, transactions, and signatories.</p>
        </div>
        <div className="flex items-center gap-2">
          {address ? (
            <span className="text-sm text-muted-foreground max-w-[240px] truncate">{address}</span>
          ) : (
            <Button onClick={connect} disabled={busy}>Connect Wallet</Button>
          )}
          <Button 
            variant="outline" 
            onClick={loadTreasuryRequests} 
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            className="bg-accent hover:bg-accent/90 text-accent-foreground" 
            onClick={propose} 
            disabled={!address || busy || !to || !appDeployed}
          >
            <PlusCircle className="mr-2 h-4 w-4" /> New Transaction
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Propose Withdrawal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Amount (microAlgos)</label>
              <input type="number" className="border rounded px-3 py-2 bg-background" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </div>
            <div className="md:col-span-2 grid gap-2">
              <label className="text-sm font-medium">To Address</label>
              <input className="border rounded px-3 py-2 bg-background" value={to} onChange={(e) => setTo(e.target.value)} placeholder="ALGO address" />
            </div>
          </div>
          <div className="mt-3">
            <Button onClick={propose} disabled={!address || busy || !to}>Submit Proposal</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Approve Withdrawal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Request ID</label>
              <input type="number" className="border rounded px-3 py-2 bg-background" value={approveId} onChange={(e) => setApproveId(Number(e.target.value))} />
            </div>
          </div>
          <div className="mt-3">
            <Button onClick={approve} disabled={!address || busy}>Approve</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <span className="text-muted-foreground font-mono text-sm">ALGO</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{balance.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Current value of all assets</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Signatories</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{signatories.length}</div>
            <p className="text-xs text-muted-foreground">2 of {signatories.length} signatures required</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8">
                      <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Loading transactions...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : treasuryRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No transactions found
                    </TableCell>
                  </TableRow>
                ) : (
                  treasuryRequests.map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={`p-1.5 rounded-full ${txn.amount > 0 ? 'bg-green-100 dark:bg-green-900' : 'bg-red-100 dark:bg-red-900'}`}>
                            {txn.amount > 0 ? <ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-300" /> : <ArrowDownLeft className="h-4 w-4 text-red-600 dark:text-red-300" />}
                          </div>
                          <div>
                            <div className="font-medium">Withdrawal Request #{txn.id}</div>
                            <div className="text-sm text-muted-foreground">To: {txn.toAddress}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(statusStyles[txn.status])}>
                          {txn.status.charAt(0).toUpperCase() + txn.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(txn.timestamp * 1000).toLocaleDateString()}</TableCell>
                      <TableCell className={cn("text-right font-medium", txn.amount > 0 ? 'text-green-600' : 'text-foreground')}>
                        {txn.amount > 0 ? '+' : ''}{Math.abs(txn.amount).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Signatories</CardTitle>
            <CardDescription>Members responsible for approving transactions.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {signatories.map(member => (
              <div key={member.id} className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage src={`https://picsum.photos/seed/${member.avatar}/100/100`} data-ai-hint="person portrait"/>
                  <AvatarFallback>{member.name.split(' ').map(n=>n[0]).join('')}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-sm text-muted-foreground">{member.role}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
