import { useState } from 'react';
import { User } from 'lucide-react';

interface PhotoUploadSlotProps {
  src: string;
  variant?: 'hero' | 'about';
}

export default function PhotoUploadSlot({ src, variant = 'about' }: PhotoUploadSlotProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isHero = variant === 'hero';

  return (
    <div
      className={`glass-surface group relative flex flex-col overflow-hidden ${
        isHero
          ? 'aspect-[3/4] w-full max-w-[260px] rounded-[28px] sm:max-w-[290px]'
          : 'h-full min-h-[340px] rounded-3xl sm:min-h-[380px]'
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
          <p className="text-xs font-medium text-slate-200">Manoj R</p>
        </div>
      )}

      {/* Clean read-only portrait caption */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04060A]/92 via-[#04060A]/50 to-transparent px-4 pb-4 pt-12">
        <p className="truncate font-display text-sm font-semibold text-white">Manoj R</p>
        <p className="truncate text-[11px] text-slate-300">MCA · Bangalore University</p>
      </div>
    </div>
  );
}
