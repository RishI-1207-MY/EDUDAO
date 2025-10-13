import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { marketplaceProjects } from "@/lib/data";
import Image from "next/image";

export default function MarketplacePage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Institutional Marketplace</h1>
        <p className="text-muted-foreground">Fund innovative projects and initiatives from across the network.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {marketplaceProjects.map((project) => {
          const progress = (project.raised / project.fundingGoal) * 100;
          return (
            <Card key={project.id} className="overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
              <CardHeader className="p-0">
                <div className="relative aspect-video">
                  <Image 
                    src={`https://picsum.photos/seed/${project.imageId}/600/400`}
                    alt={project.name}
                    fill
                    className="object-cover"
                    data-ai-hint={project.hint}
                  />
                </div>
              </CardHeader>
              <div className="p-6 flex flex-col flex-grow">
                 <CardTitle className="font-headline mb-2">{project.name}</CardTitle>
                <div className="flex-grow space-y-4">
                  <Progress value={progress} className="w-full h-2" />
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-muted-foreground">Raised: <span className="text-foreground">${project.raised.toLocaleString()}</span></span>
                    <span className="font-medium text-muted-foreground">Goal: <span className="text-foreground">${project.fundingGoal.toLocaleString()}</span></span>
                  </div>
                </div>
              </div>
              <CardFooter className="bg-muted/50 dark:bg-card p-4">
                {progress >= 100 ? (
                    <Button disabled className="w-full">Fully Funded</Button>
                ) : (
                    <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">Fund Project</Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
