import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { members } from "@/lib/data";
import { Award, Gem, Star, Shield } from "lucide-react";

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
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Roles & Reputation</h1>
        <p className="text-muted-foreground">View member roles, reputation scores, and earned badges.</p>
      </div>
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
