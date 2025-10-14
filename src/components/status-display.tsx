'use client';

import type { ProcessStep } from '@/lib/types';
import {
  CheckCircle2,
  XCircle,
  Loader,
  Clock,
  FileAudio,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';

interface StatusDisplayProps {
  steps: ProcessStep[];
  fileName: string | null;
}

const statusIcons = {
  pending: <Clock className="h-5 w-5 text-muted-foreground/60" />,
  'in-progress': <Loader className="h-5 w-5 text-accent animate-spin" />,
  completed: <CheckCircle2 className="h-5 w-5 text-green-400" />,
  error: <XCircle className="h-5 w-5 text-destructive" />,
};

export default function StatusDisplay({ steps, fileName }: StatusDisplayProps) {
  return (
    <div className="w-full">
      <div className="flex items-center gap-3 p-3 mb-6 rounded-md bg-muted/50 border">
        <FileAudio className="h-6 w-6 text-primary" />
        <div className="flex-1 overflow-hidden">
          <p className="text-sm font-medium text-foreground truncate">{fileName || "Processing file..."}</p>
          <p className="text-xs text-muted-foreground">Decoding in progress</p>
        </div>
      </div>
      
      <ul className="space-y-3">
        <AnimatePresence>
          {steps.map((step, index) => (
            <motion.li
              key={step.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                'flex items-start gap-4 p-3 rounded-md transition-colors',
                step.status === 'in-progress' && 'bg-accent/10'
              )}
            >
              <div className="flex-shrink-0 mt-0.5">{statusIcons[step.status]}</div>
              <div className="flex-1">
                <p
                  className={cn(
                    'font-medium text-foreground',
                    step.status === 'pending' && 'text-muted-foreground',
                    step.status === 'completed' && 'text-green-400/90',
                    step.status === 'error' && 'text-destructive'
                  )}
                >
                  {step.name}
                </p>
                {step.message && (
                  <p className="text-xs text-destructive/80 mt-1">{step.message}</p>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
