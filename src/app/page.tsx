'use client';

import { useState, useCallback, useEffect } from 'react';
import type { ProcessStep } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RotateCw } from 'lucide-react';

import FileUploader from '@/components/file-uploader';
import StatusDisplay from '@/components/status-display';
import ResultsDisplay from '@/components/results-display';
import MorseIcon from '@/components/morse-icon';
import { decodeMorse, type DecodeMorseOutput } from '@/ai/flows/decode-morse-flow';
import { useToast } from '@/hooks/use-toast';


type AppState = 'idle' | 'processing' | 'finished' | 'error';

const PROCESSING_STEPS: Omit<ProcessStep, 'status' | 'message'>[] = [
  { name: 'Initialize Decoder' },
  { name: 'Upload Audio File' },
  { name: 'Validate Audio Format' },
  { name: 'Send to AI for processing' },
  { name: 'Transcribing to Ciphertext' },
  { name: 'Translating to Plaintext' },
  { name: 'Finalizing Result' },
];

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [steps, setSteps] = useState<ProcessStep[]>(
    PROCESSING_STEPS.map((s) => ({ ...s, status: 'pending' }))
  );
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [year, setYear] = useState<number>();
  const [results, setResults] = useState<DecodeMorseOutput | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const updateStep = useCallback((index: number, newStatus: Partial<ProcessStep>) => {
    setSteps((prevSteps) => {
      const newSteps = [...prevSteps];
      newSteps[index] = { ...newSteps[index], ...newStatus };
      return newSteps;
    });
  }, []);

  const handleReset = useCallback(() => {
    setAppState('idle');
    setSteps(PROCESSING_STEPS.map((s) => ({ ...s, status: 'pending' })));
    setFileName(null);
    setErrorMessage(null);
    setResults(null);
  }, []);
  
  const fileToDataUri = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const startProcessing = useCallback(
    async (file: File) => {
      if (!file) return;

      setAppState('processing');
      setFileName(file.name);
      setResults(null);
      setErrorMessage(null);
      setSteps(PROCESSING_STEPS.map((s) => ({ ...s, status: 'pending' })));

      try {
        updateStep(0, { status: 'in-progress' });
        await new Promise(res => setTimeout(res, 200));
        updateStep(0, { status: 'completed' });

        updateStep(1, { status: 'in-progress' });
        const audioDataUri = await fileToDataUri(file);
        await new Promise(res => setTimeout(res, 200));
        updateStep(1, { status: 'completed' });

        updateStep(2, { status: 'in-progress' });
        await new Promise(res => setTimeout(res, 200));
        updateStep(2, { status: 'completed' });

        updateStep(3, { status: 'in-progress' });
        const decodedResults = await decodeMorse({ audioDataUri });
        setResults(decodedResults);
        updateStep(3, { status: 'completed' });

        updateStep(4, { status: 'in-progress' });
        await new Promise(res => setTimeout(res, 200));
        updateStep(4, { status: 'completed' });
        
        updateStep(5, { status: 'in-progress' });
        await new Promise(res => setTimeout(res, 200));
        updateStep(5, { status: 'completed' });

        updateStep(6, { status: 'in-progress' });
        await new Promise(res => setTimeout(res, 200));
        updateStep(6, { status: 'completed' });

        setAppState('finished');

      } catch (e: any) {
        console.error(e);
        const errorMsg = e.message || "An unknown error occurred.";
        setErrorMessage(errorMsg);
        setAppState('error');
        toast({
          variant: "destructive",
          title: "Processing Failed",
          description: errorMsg,
        });
        // Find the in-progress step and mark it as error
        const inProgressIndex = steps.findIndex(s => s.status === 'in-progress');
        if (inProgressIndex !== -1) {
          updateStep(inProgressIndex, { status: 'error', message: errorMsg });
        }
      }
    },
    [updateStep, toast, steps]
  );
  
  const renderContent = () => {
    switch(appState) {
      case 'processing':
      case 'error':
        return <StatusDisplay steps={steps} fileName={fileName} />;
      case 'finished':
        return <ResultsDisplay results={results} onReset={handleReset} />;
      case 'idle':
      default:
        return <FileUploader onFileSelect={startProcessing} disabled={appState !== 'idle'} />;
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
            Upload your morse code audio files and get them translated into plain text instantly.
          </p>
        </header>

        <main>
          <Card className="bg-card/70 backdrop-blur-sm border-dashed border-2">
            <CardContent className="p-6">
              {renderContent()}
              {appState === 'error' && (
                 <div className="mt-6 text-center">
                    <Button onClick={handleReset} variant="destructive">
                      <RotateCw className="mr-2 h-4 w-4" />
                      Try Again
                    </Button>
                  </div>
              )}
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
