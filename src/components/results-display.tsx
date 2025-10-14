'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RotateCw, CheckCircle } from 'lucide-react';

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
    <div className="w-full">
      <div className="text-center mb-6">
        <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-2" />
        <h2 className="text-2xl font-bold">解碼完成</h2>
        <p className="text-muted-foreground">這是您的解碼結果。</p>
      </div>

      <div className="grid md:grid-cols-1 gap-6">
        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle className="text-lg">偵測到的摩斯密碼</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-code text-accent text-lg break-words" aria-label="Morse Code">
              {results.ciphertext}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle className="text-lg">解碼後的純文字</CardTitle>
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
          解碼另一個檔案
        </Button>
      </div>
    </div>
  );
}
