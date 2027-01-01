import { useRef, useState } from 'react';
import { Camera, RotateCcw, User } from 'lucide-react';
import { DEMO_IMAGES } from '../data/portfolioData';

interface PhotoUploadSlotProps {
  src: string;
  onChange: (newSrc: string) => void;
  variant?: 'hero' | 'about';
}

export default function PhotoUploadSlot({ src, onChange, variant = 'about' }: PhotoUploadSlotProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const isCustom = src !== DEMO_IMAGES.portrait;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgFailed(false);
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const isHero = variant === 'hero';

  return (
    <div
      className={`glass-surface group relative flex flex-col overflow-hidden ${
        isHero
          ? 'aspect-[3/4] w-full max-w-[270px] rounded-[28px] sm:max-w-[300px]'
          : 'h-full min-h-[380px] rounded-3xl'
      }`}
    >
      {!imgFailed ? (
        <img
          src={src}
          alt="Portrait photograph of Manoj R, aspiring SOC Analyst L1"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full flex-1 object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-[#04060A] p-6 text-center">
          <User className="mb-2 h-10 w-10 text-slate-500" />
          <p className="text-xs font-medium text-slate-200">Your Portrait</p>
        </div>
      )}

      {/* Subtle glass bottom caption & upload swap button */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04060A]/92 via-[#04060A]/55 to-transparent px-4 pb-4 pt-14">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">Manoj R</p>
            <p className="truncate text-[11px] text-slate-300">
              {isCustom ? 'Custom photo' : 'MCA · Bangalore'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isCustom && (
              <button
                type="button"
                onClick={() => {
                  setImgFailed(false);
                  onChange(DEMO_IMAGES.portrait);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:bg-white hover:text-[#04060A]"
                title="Reset photo"
                aria-label="Reset photo"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-semibold text-[#04060A] transition-colors hover:bg-slate-200 whitespace-nowrap"
            >
              <Camera className="h-3 w-3" />
              <span>{isHero ? 'Swap Photo' : 'Test Photo'}</span>
            </button>
          </div>
        </div>
      </div>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}
