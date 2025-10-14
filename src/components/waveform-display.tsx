'use client';

import { useRef, useEffect } from 'react';

interface WaveformDisplayProps {
  file: File | null;
}

export default function WaveformDisplay({ file }: WaveformDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        audioContext.decodeAudioData(e.target.result as ArrayBuffer)
          .then(audioBuffer => {
            draw(audioBuffer, canvas);
          })
          .catch(error => console.error('Error decoding audio data:', error));
      }
    };
    reader.readAsArrayBuffer(file);

    return () => {
      audioContext.close();
    };
  }, [file]);

  const draw = (buffer: AudioBuffer, canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Get HSL values from CSS variables for theming
    const style = getComputedStyle(document.documentElement);
    const primaryColor = `hsl(${style.getPropertyValue('--primary')})`;
    
    const data = buffer.getChannelData(0);
    const width = canvas.width;
    const height = canvas.height;
    const step = Math.ceil(data.length / width);
    const amp = height / 2;

    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    // Draw center line
    ctx.moveTo(0, amp);
    ctx.lineTo(width, amp);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, amp);

    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;

      for (let j = 0; j < step; j++) {
        const datum = data[(i * step) + j];
        if (datum < min) {
          min = datum;
        }
        if (datum > max) {
          max = datum;
        }
      }
      
      ctx.lineTo(i, (1 + min) * amp);
      ctx.lineTo(i, (1 + max) * amp);
    }
    
    ctx.stroke();
  };

  return (
    <div className="bg-muted/50 rounded-lg p-2">
      <canvas ref={canvasRef} width="600" height="100" className="w-full"></canvas>
    </div>
  );
}
