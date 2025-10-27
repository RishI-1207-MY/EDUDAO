"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { marketplaceProjects as mockProjects } from "@/lib/data";
import Image from "next/image";
import { useCallback, useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { 
  connectWallet, 
  getActiveAddress, 
  getMarketplaceAppId, 
  listItem, 
  buyItem,
  getAllMarketplaceItems,
  MarketplaceItem,
  isAppDeployed
} from "@/lib/algorand";
import { RefreshCw } from "lucide-react";

export default function MarketplacePage() {
  const { toast } = useToast();
  const [address, setAddress] = useState<string | null>(getActiveAddress());
  const [busy, setBusy] = useState(false);
  const [asaId, setAsaId] = useState<number>(0);
  const [price, setPrice] = useState<number>(1000000);
  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [appDeployed, setAppDeployed] = useState(false);

  const loadMarketplaceItems = useCallback(async () => {
    try {
      setLoading(true);
      const appId = getMarketplaceAppId();
      const isDeployed = await isAppDeployed(appId);
      setAppDeployed(isDeployed);
      
      if (isDeployed) {
        const items = await getAllMarketplaceItems(appId);
        setMarketplaceItems(items);
      } else {
        // Fallback to mock data
        setMarketplaceItems([]);
      }
    } catch (error) {
      console.error("Failed to load marketplace items:", error);
      setMarketplaceItems([]);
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

  // Load marketplace items on component mount
  useEffect(() => {
    loadMarketplaceItems();
  }, [loadMarketplaceItems]);

  const list = useCallback(async () => {
    try {
      setBusy(true);
      const appId = getMarketplaceAppId();
      const txId = await listItem(appId, Number(asaId), Number(price));
      toast({ title: "Item listed", description: `Tx: ${txId}` });
      // Reload marketplace items after listing
      await loadMarketplaceItems();
    } catch (e: any) {
      toast({ title: "List failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [asaId, price, toast, loadMarketplaceItems]);

  const buy = useCallback(async () => {
    try {
      setBusy(true);
      const appId = getMarketplaceAppId();
      const txId = await buyItem(appId, Number(asaId));
      toast({ title: "Purchase submitted", description: `Tx: ${txId}` });
      // Reload marketplace items after purchase
      await loadMarketplaceItems();
    } catch (e: any) {
      toast({ title: "Buy failed", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [asaId, toast, loadMarketplaceItems]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Institutional Marketplace</h1>
          <p className="text-muted-foreground">Fund innovative projects and initiatives from across the network.</p>
        </div>
        <div className="flex items-center gap-2">
          {address ? (
            <span className="text-sm text-muted-foreground max-w-[240px] truncate">{address}</span>
          ) : (
            <Button onClick={connect} disabled={busy}>Connect Wallet</Button>
          )}
          <Button 
            variant="outline" 
            onClick={loadMarketplaceItems} 
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>List ASA</CardTitle>
          <CardDescription>List your ASA for sale (demo)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="grid gap-2">
              <label className="text-sm font-medium">ASA ID</label>
              <input type="number" className="border rounded px-3 py-2 bg-background" value={asaId} onChange={(e) => setAsaId(Number(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Price (microAlgos)</label>
              <input type="number" className="border rounded px-3 py-2 bg-background" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={list} disabled={!address || busy || !appDeployed}>List</Button>
            <Button variant="outline" onClick={buy} disabled={!address || busy || !asaId || !appDeployed}>Buy</Button>
          </div>
        </CardContent>
      </Card>

      {!appDeployed && (
        <Card className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
              <RefreshCw className="h-4 w-4" />
              <span className="font-medium">Smart Contract Not Deployed</span>
            </div>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              The marketplace smart contract is not deployed yet. Showing demo projects below.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full text-center py-8">
            <div className="flex items-center justify-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Loading marketplace items...
            </div>
          </div>
        ) : marketplaceItems.length > 0 ? (
          marketplaceItems.map((item) => (
            <Card key={item.asaId} className="overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
              <CardHeader className="p-0">
                <div className="relative aspect-video bg-muted">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold text-muted-foreground">ASA {item.asaId}</span>
                  </div>
                </div>
              </CardHeader>
              <div className="p-6 flex flex-col flex-grow">
                <CardTitle className="font-headline mb-2">ASA #{item.asaId}</CardTitle>
                <div className="flex-grow space-y-4">
                  <div className="text-sm text-muted-foreground">
                    <div>Seller: {item.seller.slice(0, 8)}...{item.seller.slice(-8)}</div>
                    <div>Status: {item.status}</div>
                  </div>
                </div>
              </div>
              <CardFooter className="bg-muted/50 dark:bg-card p-4">
                <div className="w-full space-y-2">
                  <div className="text-center font-bold text-lg">
                    {(item.price / 1000000).toFixed(2)} ALGO
                  </div>
                  <Button 
                    className="w-full" 
                    disabled={!address || busy || item.status !== 'listed'}
                    onClick={() => buy()}
                  >
                    {item.status === 'listed' ? 'Buy Now' : 'Sold'}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))
        ) : (
          mockProjects.map((project) => {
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
          })
        )}
      </div>
    </div>
  );
}

