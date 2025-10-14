'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { RotateCw, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface ResultsDisplayProps {
  results: {
    ciphertext: string;
    plaintext: string;
  } | null;
  onReset: () => void;
}

export default function ResultsDisplay({ results, onReset }: ResultsDisplayProps) {
  if (!results) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full"
    >
      <div className="text-center mb-6">
        <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-2" />
        <h2 className="text-2xl font-bold">Decoding Complete</h2>
        <p className="text-muted-foreground">Here are your results.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle className="text-lg">Ciphertext (Morse)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-code text-accent text-lg break-words" aria-label="Morse Code">
              {results.ciphertext}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle className="text-lg">Plaintext (Decoded)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-headline text-foreground text-2xl tracking-widest" aria-label="Decoded Text">
              {results.plaintext}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 text-center">
        <Button onClick={onReset} size="lg">
          <RotateCw className="mr-2 h-4 w-4" />
          Decode Another File
        </Button>
      </div>
    </motion.div>
  );
}
