'use client';

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RotateCw, Check } from 'lucide-react';

import ResultsDisplay from '@/components/results-display';
import MorseIcon from '@/components/morse-icon';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { decodeMorse } from '@/lib/morse-decoder';

type AppState = 'idle' | 'finished';

interface DecodeResult {
  ciphertext: string;
  plaintext: string;
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [morseInput, setMorseInput] = useState<string>('');
  const [year, setYear] = useState<number>();
  const [results, setResults] = useState<DecodeResult | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const handleReset = useCallback(() => {
    setAppState('idle');
    setMorseInput('');
    setResults(null);
  }, []);
  
  const handleDecode = useCallback(() => {
    if (!morseInput) return;
    
    const plaintext = decodeMorse(morseInput);
    setResults({
      ciphertext: morseInput,
      plaintext: plaintext,
    });
    setAppState('finished');

  }, [morseInput]);
  
  const renderContent = () => {
    switch(appState) {
      case 'finished':
        return <ResultsDisplay results={results} onReset={handleReset} />;
      case 'idle':
      default:
        return (
          <div className="flex flex-col gap-4">
             <Label htmlFor="morse-input" className="text-lg">Enter Morse Code</Label>
             <Textarea
                id="morse-input"
                value={morseInput}
                onChange={(e) => setMorseInput(e.target.value)}
                placeholder="e.g. .... . .-.. .-.. --- / .-- --- .-. .-.. -.."
                rows={6}
                className="font-code text-base"
             />
             <Button onClick={handleDecode} disabled={!morseInput}>
                <Check className="mr-2 h-4 w-4" />
                Decode
             </Button>
          </div>
        );
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-2xl mx-auto">
        <header className="flex flex-col items-center text-center mb-8">
          <MorseIcon className="w-16 h-16 mb-4 text-primary" />
          <h1 className="text-4xl font-bold font-headline tracking-tight text-foreground sm:text-5xl">
            Morse Decoder Pro
          </h1>
          <p className="mt-2 text-lg text-muted-foreground max-w-md">
            Enter morse code below to translate it into plain text instantly. Use spaces between letters and '/' between words.
          </p>
        </header>

        <main>
          <Card className="bg-card/70 backdrop-blur-sm border-dashed border-2">
            <CardContent className="p-6">
              {renderContent()}
            </CardContent>
          </Card>
          <footer className="text-center mt-8 text-sm text-muted-foreground">
              {year && <p>&copy; {year} Morse Decoder Pro. All Rights Reserved.</p>}
          </footer>
        </main>
      </div>
    </div>
  );
}
