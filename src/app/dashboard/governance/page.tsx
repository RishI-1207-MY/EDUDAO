"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { proposals as mockProposals } from "@/lib/data";
import { daoStorage, Proposal } from "@/lib/dao-storage";
import { cn } from "@/lib/utils";
import { PlusCircle, Vote, CheckCircle, Clock, RefreshCw } from "lucide-react";
import { useCallback, useMemo, useState, useEffect } from "react";
import { 
  getGovernanceAppId, 
  createProposal as scCreateProposal, 
  vote as scVote,
  getAllProposals,
  Proposal,
  isAppDeployed
} from "@/lib/algorand";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";

const statusStyles: { [key: string]: string } = {
  active: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-200 dark:border-green-700",
  closed: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-red-200 dark:border-red-700",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700",
};

export default function GovernancePage() {
  const { toast } = useToast();
  const { address, isConnected, connect, loading: walletLoading } = useWallet();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [duration, setDuration] = useState(3600);
  const [busy, setBusy] = useState(false);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(false);
  const [appDeployed, setAppDeployed] = useState(false);
  const [currentDAO, setCurrentDAO] = useState(() => {
    if (typeof window === 'undefined' || !daoStorage) return null;
    return daoStorage.getCurrentDAO();
  });

  const activeProposals = proposals.filter(p => p.status === 'active').length;
  const totalVotes = proposals.reduce((acc, p) => 
    acc + (p.votes?.for || 0) + (p.votes?.against || 0) + (p.votes?.abstain || 0), 
    0
  );

  const loadProposals = useCallback(async () => {
    try {
      setLoading(true);
      
      // Always try to load from smart contract first if available
      try {
        const appId = getGovernanceAppId();
        const isDeployed = await isAppDeployed(appId);
        setAppDeployed(isDeployed);
        
        if (isDeployed) {
          const smartContractProposals = await getAllProposals(appId);
          if (smartContractProposals.length > 0) {
            // Convert smart contract proposals to the format expected by the UI
            const formattedProposals = smartContractProposals.map((prop) => ({
              id: prop.id,
              daoId: currentDAO?.id || 'smart-contract',
              title: prop.title,
              description: prop.description,
              status: prop.status,
              type: 'Governance' as any,
              endDate: new Date(prop.endTime * 1000).toISOString(),
              votes: prop.votes,
              creator: address || 'Unknown',
              createdAt: (prop.endTime - prop.duration) * 1000,
              endTime: prop.endTime,
            }));
            setProposals(formattedProposals);
            return; // Exit early if we got smart contract data
          }
        }
      } catch (error) {
        console.log("Smart contract not available:", error);
        setAppDeployed(false);
      }
      
      // Fallback to stored DAO data or mock data
      if (currentDAO) {
        const storedProposals = (daoStorage && typeof window !== 'undefined') 
          ? daoStorage.getProposals(currentDAO.id) 
          : [];
        if (storedProposals.length > 0) {
          setProposals(storedProposals);
          return;
        }
      }
      
      // Final fallback: show mock data
      setProposals(mockProposals.map((prop, index) => ({
        id: `mock_${index + 1}`,
        daoId: 'mock',
        title: prop.title,
        description: prop.description || '',
        status: prop.status.toLowerCase() as 'active' | 'closed' | 'pending',
        type: prop.type as any,
        endDate: prop.endDate,
        votes: prop.votes,
        creator: address || 'Unknown',
        createdAt: Date.now(),
      })));
    } catch (error) {
      console.error("Failed to load proposals:", error);
      setProposals([]);
    } finally {
      setLoading(false);
    }
  }, [currentDAO, address]);


  // Load proposals on component mount
  useEffect(() => {
    loadProposals();
  }, [loadProposals]);

  const createProposal = useCallback(async () => {
    try {
      setBusy(true);
      
      // Always try smart contract first if deployed
      if (appDeployed) {
        const appId = getGovernanceAppId();
        const txId = await scCreateProposal(appId, title, desc, Number(duration));
        toast({ 
          title: "Proposal submitted to blockchain", 
          description: `Transaction ID: ${txId.slice(0, 8)}...` 
        });
        setShowForm(false);
        setTitle("");
        setDesc("");
        setDuration(3600);
        // Wait a bit for the transaction to be confirmed
        await new Promise(resolve => setTimeout(resolve, 2000));
        await loadProposals();
        return;
      }
      
      // Fallback to local storage if smart contract not deployed
      if (currentDAO && daoStorage && typeof window !== 'undefined') {
        const newProposal = daoStorage.createProposal({
          daoId: currentDAO.id,
          title,
          description: desc,
          status: 'Active',
          type: 'Community',
          endDate: new Date(Date.now() + Number(duration) * 1000).toISOString(),
          creator: address || 'Unknown',
        });
        
        toast({ title: "Proposal created", description: `"${title}" has been added to ${currentDAO.name}` });
        setShowForm(false);
        setTitle("");
        setDesc("");
        setDuration(3600);
        await loadProposals();
      } else {
        toast({ 
          title: "Cannot create proposal", 
          description: "Smart contract not deployed and no DAO selected", 
          variant: "destructive" 
        });
      }
    } catch (e: any) {
      console.error("Create proposal error:", e);
      toast({ 
        title: "Create proposal failed", 
        description: e?.message ?? String(e), 
        variant: "destructive" 
      });
    } finally {
      setBusy(false);
    }
  }, [title, desc, duration, toast, loadProposals, currentDAO, address, appDeployed]);

  const castVote = useCallback(async (proposalId: number, value: number) => {
    try {
      setBusy(true);
      const appId = getGovernanceAppId();
      const txId = await scVote(appId, proposalId, value);
      toast({ title: "Vote submitted", description: `Tx: ${txId}` });
      // Reload proposals after voting
      await loadProposals();
    } catch (e: any) {
      toast({ title: "Vote failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [toast, loadProposals]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Governance</h1>
          <p className="text-muted-foreground">
            {currentDAO 
              ? `Manage proposals and voting for ${currentDAO.name}.`
              : "Select a DAO to manage proposals and voting."
            }
          </p>
          {currentDAO && (
            <div className="mt-2 text-sm text-blue-600 dark:text-blue-400">
              Current DAO: {currentDAO.name} ({currentDAO.type})
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {address ? (
            <Badge variant="outline" className="max-w-[240px] truncate">{address}</Badge>
          ) : (
            <Button onClick={connect} disabled={walletLoading || busy}>
              {walletLoading ? "Connecting..." : "Connect Wallet"}
            </Button>
          )}
          <Button 
            variant="outline" 
            onClick={loadProposals} 
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            className="bg-accent hover:bg-accent/90 text-accent-foreground" 
            onClick={() => setShowForm(v => !v)} 
            disabled={!isConnected || !appDeployed}
          >
            <PlusCircle className="mr-2 h-4 w-4" /> New Proposal
          </Button>
        </div>
      </div>

      {!appDeployed && (
        <Card className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
              <Clock className="h-4 w-4" />
              <span className="font-medium">Smart Contract Not Deployed</span>
            </div>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              The governance smart contract is not deployed yet. Using mock data for demonstration.
            </p>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Proposal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="col-span-2 grid gap-2">
                <label className="text-sm font-medium">Title</label>
                <input className="border rounded px-3 py-2 bg-background" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Proposal title" />
              </div>
              <div className="col-span-2 grid gap-2">
                <label className="text-sm font-medium">Description</label>
                <textarea className="border rounded px-3 py-2 min-h-[100px] bg-background" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What are we voting on?" />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Duration (seconds)</label>
                <input type="number" className="border rounded px-3 py-2 bg-background" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={createProposal} disabled={busy || !title || !desc || !appDeployed}>
                {appDeployed ? 'Submit' : 'Smart Contract Required'}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)} disabled={busy}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Proposals</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProposals}</div>
            <p className="text-xs text-muted-foreground">Currently open for voting</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Votes Cast</CardTitle>
            <Vote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalVotes.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all proposals</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Passed Proposals</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{proposals.filter(p => p.status === 'closed' && p.votes.for > p.votes.against).length}</div>
            <p className="text-xs text-muted-foreground">All-time passed proposals</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Proposals</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proposal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Voting Ends</TableHead>
                <TableHead className="text-right">Votes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading proposals...
                    </div>
                  </TableCell>
                </TableRow>
              ) : proposals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No proposals found
                  </TableCell>
                </TableRow>
              ) : (
                proposals.map((proposal) => (
                  <TableRow key={proposal.id}>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{proposal.title}</span>
                        <p className="text-sm text-muted-foreground mt-1">{proposal.description}</p>
                        <div className="mt-2 flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            disabled={!isConnected || busy || !appDeployed || proposal.status !== 'active'} 
                            onClick={() => castVote(proposal.id, 1)}
                          >
                            For
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            disabled={!isConnected || busy || !appDeployed || proposal.status !== 'active'} 
                            onClick={() => castVote(proposal.id, 0)}
                          >
                            Against
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            disabled={!isConnected || busy || !appDeployed || proposal.status !== 'active'} 
                            onClick={() => castVote(proposal.id, 2)}
                          >
                            Abstain
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(statusStyles[proposal.status])}>
                        {proposal.status.charAt(0).toUpperCase() + proposal.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>Governance</TableCell>
                    <TableCell>
                      {proposal.endTime 
                        ? new Date(proposal.endTime * 1000).toLocaleDateString()
                        : proposal.endDate 
                        ? new Date(proposal.endDate).toLocaleDateString()
                        : 'N/A'
                      }
                    </TableCell>
                    <TableCell className="text-right">
                      {(proposal.votes?.for || 0) + (proposal.votes?.against || 0) + (proposal.votes?.abstain || 0)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
