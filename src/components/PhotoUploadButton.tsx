import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ClipboardPaste, Loader2 } from 'lucide-react';

interface PhotoUploadButtonProps {
  label: string;
  helperText?: string;
  onFileSelected: (file: File) => Promise<void>;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export const PhotoUploadButton: React.FC<PhotoUploadButtonProps> = ({
  label,
  helperText,
  onFileSelected,
  variant = 'secondary',
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  const isLoadingRef = useRef(false);
  const onFileSelectedRef = useRef(onFileSelected);
  onFileSelectedRef.current = onFileSelected;

  const processFile = useCallback(async (file: File) => {
    if (isLoadingRef.current || disabled) return;
    isLoadingRef.current = true;
    setIsLoading(true);
    setPasteHint(null);
    try {
      await onFileSelectedRef.current(file);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }, [disabled]);

  // Listen for Ctrl+V / Cmd+V image paste anywhere on the active screen
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (disabled || isLoadingRef.current) return;
      const items = e.clipboardData?.items;
      const files = e.clipboardData?.files;

      let imageFile: File | null = null;

      if (items) {
        for (let i = 0; i < items.length; i += 1) {
          const item = items[i];
          if (item.type.startsWith('image/')) {
            const blob = item.getAsFile();
            if (blob) {
              imageFile = new File(
                [blob],
                `pasted-photo-${Date.now()}.png`,
                { type: blob.type || 'image/png' }
              );
              break;
            }
          }
        }
      }

      if (!imageFile && files && files.length > 0) {
        for (let i = 0; i < files.length; i += 1) {
          if (files[i].type.startsWith('image/')) {
            imageFile = files[i];
            break;
          }
        }
      }

      if (imageFile) {
        e.preventDefault();
        void processFile(imageFile);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [disabled, processFile]);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handlePasteFromClipboardButton = async () => {
    if (disabled || isLoading) return;
    setPasteHint(null);

    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      setPasteHint('Salin foto/screenshot lalu tekan Ctrl+V (atau Cmd+V).');
      return;
    }

    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File(
            [blob],
            `clipboard-photo-${Date.now()}.png`,
            { type: imageType }
          );
          await processFile(file);
          return;
        }
      }
      setPasteHint('Tidak ada gambar di clipboard. Salin foto/screenshot lalu coba lagi.');
    } catch {
      setPasteHint('Tekan Ctrl+V (atau Cmd+V) langsung untuk menempel foto dari clipboard.');
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled && !isLoading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isLoading) return;
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith('image/')
    );
    if (file) {
      await processFile(file);
    }
  };

  const baseClass =
    variant === 'primary'
      ? 'bg-blue-700 text-white hover:bg-blue-800 border border-blue-700'
      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300';

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`inline-flex flex-col items-start gap-1 rounded-lg transition-colors ${
        isDragging ? 'ring-2 ring-blue-600 ring-offset-2 bg-blue-50/40' : ''
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
        disabled={disabled || isLoading}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || isLoading}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${baseClass}`}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Camera className="w-4 h-4" />
          )}
          <span>{isLoading ? 'Memindai Foto dengan AI...' : label}</span>
        </button>

        <button
          type="button"
          onClick={handlePasteFromClipboardButton}
          disabled={disabled || isLoading}
          title="Tempel foto atau screenshot dari clipboard (Ctrl+V)"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <ClipboardPaste className="w-4 h-4 text-blue-700" />
          <span>Tempel Foto (Ctrl+V)</span>
        </button>
      </div>

      {pasteHint ? (
        <span className="text-xs text-amber-700">{pasteHint}</span>
      ) : (
        <span className="text-xs text-slate-500">
          {helperText || 'Bisa pilih file, tarik foto ke tombol, atau tekan Ctrl+V / Cmd+V.'}
        </span>
      )}
    </div>
  );
};
