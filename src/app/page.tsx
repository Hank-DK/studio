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

type AppState = 'idle' | 'processing' | 'finished' | 'error';

const PROCESSING_STEPS: Omit<ProcessStep, 'status' | 'message'>[] = [
  { name: 'Initialize Decoder' },
  { name: 'Upload Audio File' },
  { name: 'Validate Audio Format' },
  { name: 'Load Audio Signal' },
  { name: 'Applying Denoising Filter' },
  { name: 'Signal Segmentation' },
  { name: 'Frequency Analysis' },
  { name: 'Transcribing to Ciphertext' },
  { name: 'Translating to Plaintext' },
  { name: 'Finalizing Result' },
];

const MOCK_RESULTS = {
  ciphertext: '.... . .-.. .-.. --- / .-- --- .-. .-.. -..',
  plaintext: 'HELLO WORLD',
};

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [steps, setSteps] = useState<ProcessStep[]>(
    PROCESSING_STEPS.map((s) => ({ ...s, status: 'pending' }))
  );
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [year, setYear] = useState<number>();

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
  }, []);

  const startProcessing = useCallback(
    async (file: File) => {
      if (!file) return;

      setAppState('processing');
      setFileName(file.name);
      
      const isError = Math.random() > 0.8; // 20% chance of error for demo
      const errorStep = 5;

      for (let i = 0; i < PROCESSING_STEPS.length; i++) {
        updateStep(i, { status: 'in-progress' });
        await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 400));
        
        if (isError && i === errorStep) {
          const errorMsg = "Failed to segment signal due to high background noise.";
          updateStep(i, { status: 'error', message: errorMsg });
          setErrorMessage(errorMsg)
          setAppState('error');
          return;
        }

        updateStep(i, { status: 'completed' });
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      setAppState('finished');
    },
    [updateStep]
  );
  
  const renderContent = () => {
    switch(appState) {
      case 'processing':
      case 'error':
        return <StatusDisplay steps={steps} fileName={fileName} />;
      case 'finished':
        return <ResultsDisplay results={MOCK_RESULTS} onReset={handleReset} />;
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
