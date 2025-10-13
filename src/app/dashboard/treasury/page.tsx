import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { treasuryTransactions, members } from "@/lib/data";
import { cn } from "@/lib/utils";
import { PlusCircle, ArrowUpRight, ArrowDownLeft, UserCheck } from "lucide-react";

const statusStyles: { [key: string]: string } = {
  Approved: "text-green-800 bg-green-100 dark:bg-green-900/50 dark:text-green-300 border-green-200 dark:border-green-700",
  Pending: "text-yellow-800 bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700",
  Completed: "text-blue-800 bg-blue-100 dark:bg-blue-900/50 dark:text-blue-300 border-blue-200 dark:border-blue-700",
};

const signatories = members.filter(m => m.badges.includes('treasury-signer'));

export default function TreasuryPage() {
  const balance = treasuryTransactions.reduce((acc, txn) => acc + txn.amount, 150000); // Start with a mock balance

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Treasury</h1>
          <p className="text-muted-foreground">Manage your DAO's funds, transactions, and signatories.</p>
        </div>
        <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
          <PlusCircle className="mr-2 h-4 w-4" /> New Transaction
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <span className="text-muted-foreground font-mono text-sm">USDC</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${balance.toLocaleString()}</div>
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
                {treasuryTransactions.map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-full ${txn.amount > 0 ? 'bg-green-100 dark:bg-green-900' : 'bg-red-100 dark:bg-red-900'}`}>
                           {txn.amount > 0 ? <ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-300" /> : <ArrowDownLeft className="h-4 w-4 text-red-600 dark:text-red-300" />}
                        </div>
                        {txn.description}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(statusStyles[txn.status])}>{txn.status}</Badge>
                    </TableCell>
                    <TableCell>{txn.date}</TableCell>
                    <TableCell className={cn("text-right font-medium", txn.amount > 0 ? 'text-green-600' : 'text-foreground')}>{txn.amount > 0 ? '+' : ''}${Math.abs(txn.amount).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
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
