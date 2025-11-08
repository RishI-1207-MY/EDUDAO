"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Users, Settings, Trash2 } from "lucide-react";
import Link from "next/link";
import { DAOCreationWizard } from "@/components/dao-creation-wizard";
import { daoStorage, DAO } from "@/lib/dao-storage";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";

export default function DashboardPage() {
  const { toast } = useToast();
  const { address, isConnected } = useWallet();
  const [daos, setDAOs] = useState<DAO[]>([]);
  const [showCreateWizard, setShowCreateWizard] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDAOs();
  }, []);

  const loadDAOs = () => {
    // Only load in browser environment
    if (typeof window === 'undefined') {
      setLoading(false);
      return;
    }
    const allDAOs = daoStorage?.getAllDAOs() || [];
    setDAOs(allDAOs);
    setLoading(false);
  };

  const handleDAOCreated = (dao: DAO) => {
    setDAOs(prev => [...prev, dao]);
    setShowCreateWizard(false);
    toast({
      title: "DAO Created!",
      description: `${dao.name} is now ready for governance.`,
    });
  };

  const handleDeleteDAO = (daoId: string) => {
    // In a real app, you'd want confirmation
    // Remove DAO using daoStorage (which handles browser checks)
    if (typeof window === 'undefined' || !daoStorage) return;
    
    const allDAOs = daoStorage.getAllDAOs();
    const updatedDAOs = allDAOs.filter(dao => dao.id !== daoId);
    
    // Update all DAOs through localStorage (daoStorage doesn't have bulk update)
    if (typeof window !== 'undefined') {
      localStorage.setItem('edudao_daos', JSON.stringify(updatedDAOs));
    }
    
    setDAOs(updatedDAOs);
    
    toast({
      title: "DAO Deleted",
      description: "The DAO has been removed.",
    });
  };

  const setCurrentDAO = (dao: DAO) => {
    if (daoStorage && typeof window !== 'undefined') {
      daoStorage.setCurrentDAO(dao);
    }
    toast({
      title: "DAO Selected",
      description: `Now viewing ${dao.name}`,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p>Loading DAOs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            {daos.length > 0 
              ? `Welcome back! You have ${daos.length} DAO${daos.length === 1 ? '' : 's'}.`
              : "Welcome! Create your first DAO to get started."
            }
          </p>
        </div>
        <Button 
          onClick={() => setShowCreateWizard(true)}
          className="bg-accent hover:bg-accent/90 text-accent-foreground"
          disabled={!isConnected}
        >
          <PlusCircle className="mr-2 h-4 w-4" /> Create New DAO
        </Button>
      </div>

      {daos.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <PlusCircle className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No DAOs Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first DAO to start managing governance, members, and proposals.
              </p>
              <Button 
                onClick={() => setShowCreateWizard(true)}
                disabled={!isConnected}
              >
                <PlusCircle className="mr-2 h-4 w-4" /> Create Your First DAO
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {daos.map((dao) => (
            <Card key={dao.id} className="flex flex-col hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="font-headline">{dao.name}</CardTitle>
                    <CardDescription>{dao.type}</CardDescription>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setCurrentDAO(dao)}
                      title="Select DAO"
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteDAO(dao.id)}
                      title="Delete DAO"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground line-clamp-3">{dao.description}</p>
                <div className="mt-4 text-xs text-muted-foreground">
                  Created {new Date(dao.createdAt).toLocaleDateString()}
                </div>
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
      )}

      {/* DAO Creation Wizard Modal */}
      {showCreateWizard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <DAOCreationWizard
              onComplete={handleDAOCreated}
              onCancel={() => setShowCreateWizard(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
