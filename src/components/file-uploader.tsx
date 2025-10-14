'use client';

import { useState, useCallback, useRef, type DragEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast"

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

const SUPPORTED_FORMATS = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/webm'];

export default function FileUploader({ onFileSelect, disabled }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFile = useCallback((file: File) => {
    if (SUPPORTED_FORMATS.includes(file.type)) {
      onFileSelect(file);
    } else {
      toast({
        variant: "destructive",
        title: "Unsupported File Format",
        description: "Please upload an MP3, M4A, WAV, or WEBM audio file.",
      });
    }
  }, [onFileSelect, toast]);

  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragging(true);
  }, [disabled]);

  const onDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  }, [disabled, handleFile]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const onZoneClick = () => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div
      onClick={onZoneClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'relative flex flex-col items-center justify-center w-full p-12 text-center border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300',
        'border-muted-foreground/30 bg-background/50 hover:border-accent hover:bg-accent/10',
        { 'border-accent bg-accent/20': isDragging },
        { 'cursor-not-allowed opacity-50': disabled }
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_FORMATS.join(',')}
        onChange={onFileChange}
        className="hidden"
        disabled={disabled}
      />
      <UploadCloud
        className={cn(
          'w-16 h-16 mb-4 text-muted-foreground/50 transition-colors duration-300',
          isDragging ? 'text-accent' : ''
        )}
      />
      <h3 className="text-xl font-semibold text-foreground">
        Drop audio file here
      </h3>
      <p className="mt-1 text-muted-foreground">or click to browse</p>
      <p className="text-xs text-muted-foreground/70 mt-4">Supports: MP3, M4A, WAV, WEBM</p>
    </div>
  );
}
