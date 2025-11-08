"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { daoStorage, DAO } from "@/lib/dao-storage";
import { useWallet } from "@/contexts/WalletContext";
import { Loader2, Plus, Check } from "lucide-react";

interface DAOCreationWizardProps {
  onComplete?: (dao: DAO) => void;
  onCancel?: () => void;
}

export function DAOCreationWizard({ onComplete, onCancel }: DAOCreationWizardProps) {
  const { toast } = useToast();
  const { address, isConnected } = useWallet();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    type: "University" as DAO['type'],
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step === 1 && (!formData.name || !formData.description)) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleCreateDAO = async () => {
    if (!isConnected || !address) {
      toast({
        title: "Wallet Required",
        description: "Please connect your wallet to create a DAO.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const newDAO = daoStorage.createDAO({
        name: formData.name,
        description: formData.description,
        type: formData.type,
        members: 1, // Creator is the first member
        creator: address,
      });

      // Add creator as admin member
      daoStorage.addMember({
        daoId: newDAO.id,
        name: "DAO Creator",
        email: "",
        role: "Admin",
        reputation: 1000,
        badges: ["genesis-member"],
        avatar: "1",
        address: address,
      });

      toast({
        title: "DAO Created Successfully!",
        description: `${formData.name} is now ready for governance.`,
      });

      onComplete?.(newDAO);
    } catch (error) {
      console.error("Error creating DAO:", error);
      toast({
        title: "Creation Failed",
        description: "Failed to create DAO. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: "Basic Information",
      description: "Tell us about your DAO",
    },
    {
      title: "Review & Create",
      description: "Review your DAO details",
    },
  ];

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Create New DAO
        </CardTitle>
        <CardDescription>
          Set up your decentralized autonomous organization in just a few steps.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Progress Indicator */}
        <div className="flex items-center justify-center mb-8">
          {steps.map((stepInfo, index) => (
            <div key={index} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step > index + 1
                    ? "bg-green-500 text-white"
                    : step === index + 1
                    ? "bg-blue-500 text-white"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {step > index + 1 ? <Check className="h-4 w-4" /> : index + 1}
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`w-16 h-1 mx-2 ${
                    step > index + 1 ? "bg-green-500" : "bg-gray-200"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Basic Information */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <Label htmlFor="name">DAO Name *</Label>
              <Input
                id="name"
                placeholder="e.g., Stanford Blockchain Club"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe your DAO's purpose and goals..."
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="type">DAO Type</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => handleInputChange("type", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="University">University</SelectItem>
                  <SelectItem value="NGO">NGO</SelectItem>
                  <SelectItem value="Startup">Startup</SelectItem>
                  <SelectItem value="Community">Community</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* Step 2: Review & Create */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">DAO Details</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Name:</span> {formData.name}
                </div>
                <div>
                  <span className="font-medium">Type:</span> {formData.type}
                </div>
                <div>
                  <span className="font-medium">Description:</span> {formData.description}
                </div>
                <div>
                  <span className="font-medium">Creator:</span> {address?.slice(0, 8)}...{address?.slice(-8)}
                </div>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                What happens next?
              </h4>
              <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                <li>• Your DAO will be created and stored locally</li>
                <li>• You'll become the admin member</li>
                <li>• You can start creating proposals and managing members</li>
                <li>• Connect smart contracts later for blockchain integration</li>
              </ul>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-6">
          <div>
            {step > 1 && (
              <Button variant="outline" onClick={handleBack}>
                Back
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {onCancel && (
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            {step < 2 ? (
              <Button onClick={handleNext}>Next</Button>
            ) : (
              <Button onClick={handleCreateDAO} disabled={loading || !isConnected}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create DAO"
                )}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
