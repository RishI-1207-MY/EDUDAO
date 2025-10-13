import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { daos } from "@/lib/data";
import { PlusCircle, Users } from "lucide-react";
import Link from "next/link";
import { CreateDaoWizard } from "@/components/create-dao-wizard";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your DAOs.</p>
        </div>
        <CreateDaoWizard>
          <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <PlusCircle className="mr-2 h-4 w-4" /> Create New DAO
          </Button>
        </CreateDaoWizard>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {daos.map((dao) => (
          <Card key={dao.id} className="flex flex-col hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="font-headline">{dao.name}</CardTitle>
              <CardDescription>{dao.type}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <p className="text-sm text-muted-foreground">{dao.description}</p>
            </CardContent>
            <div className="flex items-center justify-between p-6 pt-0">
               <div className="flex items-center text-sm text-muted-foreground">
                 <Users className="mr-2 h-4 w-4" />
                 <span>{dao.members} members</span>
               </div>
              <Button asChild variant="outline">
                <Link href={`/dashboard/governance`}>View</Link>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
