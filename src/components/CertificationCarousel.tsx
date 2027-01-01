import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, ChevronLeft, ChevronRight, ExternalLink, FileText, Trash2 } from 'lucide-react';
import type { CertificationItem } from '../data/portfolioData';

interface CertificationCarouselProps {
  certifications: CertificationItem[];
  onRemoveAdded: (id: string) => void;
}

function downloadOrOpenDataUrl(dataUrl: string, title: string) {
  try {
    const [header, b64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:([^;]+);base64/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    const ext = mime === 'application/pdf' ? 'pdf' : mime.split('/')[1] || 'file';
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.${ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } catch {
    // Fallback noop on malformed data URL
  }
}

export default function CertificationCarousel({
  certifications,
  onRemoveAdded,
}: CertificationCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const count = certifications.length;
  if (count === 0) return null;

  const safeIndex = activeIndex % count;
  const prevIdx = (safeIndex - 1 + count) % count;
  const nextIdx = (safeIndex + 1) % count;
  const center = certifications[safeIndex];
  const left = count > 1 ? certifications[prevIdx] : null;
  const right = count > 2 ? certifications[nextIdx] : null;

  const isDataUrl = Boolean(center.pdfUrl?.startsWith('data:'));
  const isImageCert = center.fileType === 'image' || Boolean(center.pdfUrl?.startsWith('data:image/'));

  const goPrev = () => {
    setDirection(-1);
    setActiveIndex((i) => (i - 1 + count) % count);
  };

  const goNext = () => {
    setDirection(1);
    setActiveIndex((i) => (i + 1) % count);
  };

  return (
    <div className="glass-surface rounded-3xl p-6 sm:p-10">
      <div className="relative flex min-h-[290px] items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous certificate slide"
          className="z-20 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-colors hover:bg-white hover:text-[#04060A]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="relative flex flex-1 items-center justify-center gap-6 overflow-hidden py-4">
          {left && (
            <button
              type="button"
              onClick={goPrev}
              className="hidden w-56 shrink-0 scale-90 flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.025] p-6 text-center opacity-45 transition-opacity hover:opacity-75 md:flex"
            >
              <Award className="h-6 w-6 text-slate-400" />
              <p className="mt-3 line-clamp-2 font-display text-sm font-medium text-slate-200">
                {left.title}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{left.issuer}</p>
            </button>
          )}

          {/* Smooth Framer Motion Sliding Center Card */}
          <div className="relative w-full max-w-md min-h-[258px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={center.id}
                initial={{ opacity: 0, x: direction > 0 ? 48 : -48, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: direction > 0 ? -48 : 48, scale: 0.96 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="flex h-full flex-col items-center justify-center rounded-3xl border border-white/25 bg-gradient-to-b from-[#FFFFFF] via-[#F1F5F9] to-[#E2E8F0] p-7 text-center text-[#0F172A] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
              >
                {isImageCert && center.pdfUrl ? (
                  <img
                    src={center.pdfUrl}
                    alt={center.title}
                    className="mb-3 max-h-28 w-auto rounded-xl border border-slate-300 object-contain shadow-sm"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F172A] text-white">
                    <Award className="h-6 w-6" />
                  </div>
                )}

                <p className="mt-3 font-mono text-[11px] font-medium text-slate-500">
                  {center.status} · {center.date}
                </p>

                <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-[#090E17] sm:text-2xl">
                  {center.title}
                </h3>

                {center.subtitle && (
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-600">
                    {center.subtitle}
                  </p>
                )}

                {center.issuer && (
                  <p className="mt-3 text-xs font-semibold text-slate-800">{center.issuer}</p>
                )}
                {center.credentialId && center.credentialId !== 'Uploaded' && (
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    ID: {center.credentialId}
                  </p>
                )}

                {(center.pdfUrl || center.verifyUrl || center.source === 'LinkedIn Sync') && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    {center.pdfUrl && !isDataUrl && (
                      <a
                        href={center.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{isImageCert ? 'View Certificate' : 'View PDF'}</span>
                      </a>
                    )}
                    {center.pdfUrl && isDataUrl && (
                      <button
                        type="button"
                        onClick={() => downloadOrOpenDataUrl(center.pdfUrl!, center.title)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{isImageCert ? 'Download Image' : 'Download PDF'}</span>
                      </button>
                    )}
                    {center.verifyUrl && (
                      <a
                        href={center.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200"
                      >
                        <span>Verify</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {center.source === 'LinkedIn Sync' && (
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveAdded(center.id);
                          setActiveIndex(0);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {right && (
            <button
              type="button"
              onClick={goNext}
              className="hidden w-56 shrink-0 scale-90 flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.025] p-6 text-center opacity-45 transition-opacity hover:opacity-75 md:flex"
            >
              <Award className="h-6 w-6 text-slate-400" />
              <p className="mt-3 line-clamp-2 font-display text-sm font-medium text-slate-200">
                {right.title}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{right.issuer}</p>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next certificate slide"
          className="z-20 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-colors hover:bg-white hover:text-[#04060A]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Pagination Dots */}
      <div className="mt-6 flex items-center justify-center gap-2">
        {certifications.map((cert, idx) => (
          <button
            key={cert.id}
            type="button"
            onClick={() => {
              setDirection(idx >= safeIndex ? 1 : -1);
              setActiveIndex(idx);
            }}
            aria-label={`Slide ${idx + 1}: ${cert.title}`}
            className={`h-1.5 rounded-full transition-all ${
              idx === safeIndex ? 'w-8 bg-white' : 'w-1.5 bg-white/25 hover:bg-white/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
