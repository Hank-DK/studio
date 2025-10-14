'use client';

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, X, Check, Loader, RotateCw } from 'lucide-react';

import ResultsDisplay from '@/components/results-display';
import MorseIcon from '@/components/morse-icon';
import { Progress } from '@/components/ui/progress';
import { analyzeMorseAudio } from '@/lib/audio-analyzer';
import { decodeMorse } from '@/lib/morse-decoder';
import type { ProcessStep } from '@/lib/types';
import WaveformDisplay from '@/components/waveform-display';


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
      setProgress(0);
      setSteps([]);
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
      { name: '分析音訊中', status: 'in-progress' },
      { name: '解碼摩斯密碼', status: 'pending' },
      { name: '完成', status: 'pending' },
    ];
    setSteps(initialSteps);

    try {
      const morseText = await analyzeMorseAudio(audioFile, (p) => {
        // analysis is first 90%
        setProgress(p * 90); 
      });
      
      setSteps(prev => prev.map(s => s.name === '分析音訊中' ? {...s, status: 'completed'} : s));
      setSteps(prev => prev.map(s => s.name === '解碼摩斯密碼' ? {...s, status: 'in-progress'} : s));
      setProgress(95);

      if (!morseText || morseText.trim() === '') {
        throw new Error("在音訊中偵測不到摩斯密碼。請檢查音訊檔案。");
      }

      const plaintext = decodeMorse(morseText);
      setResults({
        ciphertext: morseText,
        plaintext: plaintext,
      });

      setSteps(prev => prev.map(s => s.name === '解碼摩斯密碼' ? {...s, status: 'completed'} : s));
      setSteps(prev => prev.map(s => s.name === '完成' ? {...s, status: 'completed'} : s));
      setProgress(100);

      setAppState('finished');

    } catch (e: any) {
      setError(e.message || '分析過程中發生未知錯誤。');
      setAppState('error');
      setSteps(prev => prev.map(s => s.status === 'in-progress' ? {...s, status: 'error'} : s));
    }

  }, [audioFile]);
  
  const renderProgressTracker = () => (
    <div className="flex flex-col items-center justify-center text-center gap-4 w-full">
      {appState === 'analyzing' && (
        <>
          <Loader className="h-12 w-12 text-primary animate-spin" />
          <h2 className="text-xl font-semibold">分析音訊中...</h2>
          <p className="text-muted-foreground">請稍候，我們正在處理您的音訊檔案。</p>
        </>
      )}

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
    const showWaveform = audioFile;
    const showProgress = appState === 'analyzing' || appState === 'finished' || appState === 'error';
    const showResults = appState === 'finished' && results;
    const showError = appState === 'error' && error;
    const showIdle = appState === 'idle';

    return (
      <div className="flex flex-col gap-6 items-center">
        {showIdle && (
          <>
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
                     <p className="text-xs text-muted-foreground">點擊以更換檔案</p>
                   </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <Upload className="h-8 w-8 mx-auto" />
                    <p>點擊以上傳音訊檔案</p>
                    <p className="text-xs">(.mp3, .wav, etc.)</p>
                  </div>
                )}
              </div>
            </label>
          </>
        )}

        {showWaveform && (
            <div className="w-full">
                <p className="text-sm font-medium text-center mb-2 text-muted-foreground">音訊波形圖</p>
                <WaveformDisplay file={audioFile!} />
            </div>
        )}

        {showProgress && (
          <div className="w-full">
            {renderProgressTracker()}
          </div>
        )}

        {showResults && <ResultsDisplay results={results} />}

        {showError && (
          <div className="w-full mt-4">
            <Card className="bg-destructive/10 border-destructive/50 text-left">
              <CardContent className="p-4">
                <p className="text-sm font-semibold text-destructive">錯誤詳情：</p>
                <p className="text-xs text-destructive/90 font-code mt-2 break-all">{error}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {appState === 'idle' && (
          <Button onClick={handleDecode} disabled={!audioFile}>
            <Check className="mr-2 h-4 w-4" />
            解碼音訊
          </Button>
        )}
        
        {(appState === 'finished' || appState === 'error') && (
           <Button onClick={handleReset} className="mt-6" variant="outline">
             <RotateCw className="mr-2 h-4 w-4" />
             再試一次
           </Button>
        )}

      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-2xl mx-auto">
        <header className="flex flex-col items-center text-center mb-8">
          <MorseIcon className="w-16 h-16 mb-4 text-primary" />
          <h1 className="text-4xl font-bold font-headline tracking-tight text-foreground sm:text-5xl">
            摩斯密碼音訊解碼器
          </h1>
          <p className="mt-2 text-lg text-muted-foreground max-w-md">
            上傳包含摩斯密碼的音訊檔案，將其翻譯成純文字。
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
