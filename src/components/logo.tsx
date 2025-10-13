import { cn } from '@/lib/utils';
import { GraduationCap } from 'lucide-react';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center size-10 bg-primary text-primary-foreground rounded-full", className)}>
      <GraduationCap className="size-6" />
    </div>
  );
}
