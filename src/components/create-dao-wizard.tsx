"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useState } from "react"
import { toast } from "@/hooks/use-toast"

export function CreateDaoWizard({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(1);

    const handleCreate = () => {
        // In a real app, you would submit the form data here.
        toast({
            title: "DAO Created Successfully!",
            description: "Your new DAO is now active.",
        })
        setOpen(false);
        setStep(1);
    }
  
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[625px]">
                <DialogHeader>
                    <DialogTitle className="font-headline text-2xl">Create a New DAO</DialogTitle>
                    <DialogDescription>
                        Follow the steps to configure and launch your decentralized organization.
                    </DialogDescription>
                </DialogHeader>

                {step === 1 && (
                     <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">DAO Name</Label>
                            <Input id="name" placeholder="e.g., Stanford Blockchain Club" className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="type" className="text-right">DAO Type</Label>
                            <Select>
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select a type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="university">University</SelectItem>
                                    <SelectItem value="ngo">NGO</SelectItem>
                                    <SelectItem value="startup">Startup</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="description" className="text-right">Description</Label>
                            <Textarea id="description" placeholder="What is the purpose of your DAO?" className="col-span-3" />
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="grid gap-4 py-4">
                        <p className="text-sm text-muted-foreground">Add initial members and assign their roles. You can add more later.</p>
                         <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="member-email" className="text-right">Member Email</Label>
                            <Input id="member-email" type="email" placeholder="member@example.com" className="col-span-2" />
                             <Select>
                                <SelectTrigger className="col-span-1">
                                    <SelectValue placeholder="Role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="member">Member</SelectItem>
                                    <SelectItem value="faculty">Faculty</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex justify-end">
                            <Button variant="outline">Add Member</Button>
                        </div>
                    </div>
                )}
               

                <DialogFooter>
                    {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)}>Previous</Button>}
                    {step < 2 && <Button onClick={() => setStep(step + 1)}>Next</Button>}
                    {step === 2 && <Button onClick={handleCreate}>Create DAO</Button>}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
