'use client';

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, X, Check, Loader } from 'lucide-react';

import ResultsDisplay from '@/components/results-display';
import MorseIcon from '@/components/morse-icon';
import { Progress } from '@/components/ui/progress';
import { decodeMorse } from '@/lib/morse-decoder';
import { analyzeMorseAudio } from '@/lib/audio-analyzer';
import type { ProcessStep } from '@/lib/types';


type AppState = 'idle' | 'analyzing' | 'finished' | 'error';

interface DecodeResult {
  ciphertext: string;
  plaintext: string;
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [year, setYear] = useState<number>();
  const [results, setResults] = useState<DecodeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [steps, setSteps] = useState<ProcessStep[]>([]);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAudioFile(file);
      setAppState('idle');
      setResults(null);
      setError(null);
    }
  };

  const handleReset = useCallback(() => {
    setAppState('idle');
    setAudioFile(null);
    setResults(null);
    setError(null);
    setProgress(0);
    setSteps([]);
    // Reset the file input
    const fileInput = document.getElementById('audio-upload') as HTMLInputElement;
    if(fileInput) fileInput.value = '';
  }, []);
  
  const handleDecode = useCallback(async () => {
    if (!audioFile) return;

    setAppState('analyzing');
    setResults(null);
    setError(null);
    
    const initialSteps: ProcessStep[] = [
      { name: 'Analyzing Audio', status: 'in-progress' },
      { name: 'Decoding Morse', status: 'pending' },
      { name: 'Finished', status: 'pending' },
    ];
    setSteps(initialSteps);

    try {
      const morseText = await analyzeMorseAudio(audioFile, (p) => {
        setProgress(p * 50); // analysis is first 50%
      });
      
      setSteps(prev => prev.map(s => s.name === 'Analyzing Audio' ? {...s, status: 'completed'} : s));
      setSteps(prev => prev.map(s => s.name === 'Decoding Morse' ? {...s, status: 'in-progress'} : s));
      setProgress(75); // move to next step progress

      if (!morseText) {
        throw new Error("Could not detect morse code in the audio. Please check the audio file.");
      }

      const plaintext = decodeMorse(morseText);
      setResults({
        ciphertext: morseText,
        plaintext: plaintext,
      });

      setSteps(prev => prev.map(s => s.name === 'Decoding Morse' ? {...s, status: 'completed'} : s));
      setSteps(prev => prev.map(s => s.name === 'Finished' ? {...s, status: 'completed'} : s));
      setProgress(100);

      setAppState('finished');

    } catch (e: any) {
      setError(e.message || 'An unknown error occurred during analysis.');
      setAppState('error');
      setSteps(prev => prev.map(s => s.status === 'in-progress' ? {...s, status: 'error'} : s));
    }

  }, [audioFile]);

  const renderAnalysisState = () => (
    <div className="flex flex-col items-center justify-center text-center gap-4">
      <Loader className="h-12 w-12 text-primary animate-spin" />
      <h2 className="text-xl font-semibold">Analyzing Audio...</h2>
      <p className="text-muted-foreground">Please wait while we process the audio file.</p>
      <Progress value={progress} className="w-full" />
      <div className="w-full text-left mt-2">
        {steps.map((step, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            {step.status === 'completed' && <Check className="h-4 w-4 text-green-400" />}
            {step.status === 'in-progress' && <Loader className="h-4 w-4 animate-spin" />}
            {step.status === 'pending' && <div className="h-4 w-4 border-2 border-muted-foreground rounded-full" />}
            {step.status === 'error' && <X className="h-4 w-4 text-destructive" />}
            <span className={
              step.status === 'completed' ? 'text-green-400' :
              step.status === 'error' ? 'text-destructive' : 'text-muted-foreground'
            }>
              {step.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
  
  const renderContent = () => {
    switch(appState) {
      case 'analyzing':
        return renderAnalysisState();
      case 'finished':
        return <ResultsDisplay results={results} onReset={handleReset} />;
      case 'error':
        return (
          <div className="text-center">
            <X className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-bold text-destructive">Analysis Failed</h2>
            <p className="text-muted-foreground mt-2">{error}</p>
            <Button onClick={handleReset} className="mt-6" variant="outline">
              Try Again
            </Button>
          </div>
        )
      case 'idle':
      default:
        return (
          <div className="flex flex-col gap-4 items-center">
            <input
              type="file"
              id="audio-upload"
              accept="audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="audio-upload" className="w-full">
              <div className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                {audioFile ? (
                   <div className="text-center">
                     <Check className="h-8 w-8 text-green-400 mx-auto" />
                     <p className="font-semibold">{audioFile.name}</p>
                     <p className="text-xs text-muted-foreground">Click to change file</p>
                   </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <Upload className="h-8 w-8 mx-auto" />
                    <p>Click to upload audio file</p>
                    <p className="text-xs">(.mp3, .wav, etc.)</p>
                  </div>
                )}
              </div>
            </label>
            <Button onClick={handleDecode} disabled={!audioFile}>
              <Check className="mr-2 h-4 w-4" />
              Decode Audio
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
            Morse Audio Decoder
          </h1>
          <p className="mt-2 text-lg text-muted-foreground max-w-md">
            Upload an audio file containing morse code to translate it into plain text.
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
