import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { complianceDocs } from "@/lib/data";
import { cn } from "@/lib/utils";
import { Check, X } from "lucide-react";

const statusStyles: { [key: string]: string } = {
  Approved: "text-green-800 bg-green-100 dark:bg-green-900/50 dark:text-green-300 border-green-200 dark:border-green-700",
  Pending: "text-yellow-800 bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700",
  Rejected: "text-red-800 bg-red-100 dark:bg-red-900/50 dark:text-red-300 border-red-200 dark:border-red-700",
};

export default function CompliancePage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Consent & Compliance</h1>
        <p className="text-muted-foreground">Manage consent workflows and compliance documents.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Compliance Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expires On</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {complianceDocs.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium">{doc.document}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn(statusStyles[doc.status])}>{doc.status}</Badge>
                  </TableCell>
                  <TableCell>{doc.expiry}</TableCell>
                  <TableCell className="text-right">
                    {doc.status === 'Pending' && (
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 hover:text-green-700">
                          <Check className="h-4 w-4" />
                          <span className="sr-only">Approve</span>
                        </Button>
                        <Button variant="outline" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700">
                          <X className="h-4 w-4" />
                          <span className="sr-only">Reject</span>
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
