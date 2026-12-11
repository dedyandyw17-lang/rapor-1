import React, { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';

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

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoading(true);
    try {
      await onFileSelected(file);
    } finally {
      setIsLoading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const baseClass =
    variant === 'primary'
      ? 'bg-blue-700 text-white hover:bg-blue-800 border border-blue-700'
      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300';

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
        disabled={disabled || isLoading}
      />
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
      {helperText && (
        <span className="text-xs text-slate-500">{helperText}</span>
      )}
    </div>
  );
};
