import { useCallback, useMemo, useRef, useState } from "react";
import { Upload, Image as ImageIcon, AlertTriangle } from "lucide-react";

type Props = {
  disabled?: boolean;
  onFiles: (files: File[]) => Promise<void> | void;
};

function isJpeg(file: File) {
  const t = file.type.toLowerCase();
  return t === "image/jpeg" || t === "image/jpg" || file.name.match(/\.jpe?g$/i);
}

export function UploadZone({ disabled, onFiles }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lastRejected, setLastRejected] = useState<number>(0);

  const pick = useCallback(() => inputRef.current?.click(), []);

  const accept = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || disabled) return;
      const files = Array.from(fileList);
      const jpegs = files.filter(isJpeg);
      setLastRejected(files.length - jpegs.length);
      if (jpegs.length) await onFiles(jpegs);
    },
    [disabled, onFiles]
  );

  const hint = useMemo(() => {
    if (disabled) return "Finish exporting to upload more photos.";
    return "Drop geotagged JPEGs here or browse files.";
  }, [disabled]);

  return (
    <div className="space-y-3">
      <div
        className={[
          "relative rounded-xl border border-slate-800/70 bg-slate-950/40 p-4 shadow-soft",
          "transition",
          isDragging ? "ring-2 ring-blue-400/50 border-blue-400/40" : "hover:border-slate-700/80",
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        ].join(" ")}
        role="button"
        tabIndex={0}
        onClick={() => !disabled && pick()}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") pick();
        }}
        onDragEnter={(e) => {
          if (disabled) return;
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={async (e) => {
          if (disabled) return;
          e.preventDefault();
          setIsDragging(false);
          await accept(e.dataTransfer.files);
        }}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 grid h-9 w-9 place-items-center rounded-lg bg-slate-900/60 ring-1 ring-slate-800/70">
            <Upload className="h-5 w-5 text-slate-200" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-50">
              Drag & drop upload
            </div>
            <div className="mt-0.5 text-xs text-slate-300">{hint}</div>
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-100 ring-1 ring-slate-800/70 transition hover:bg-slate-900/80">
              <ImageIcon className="h-4 w-4" />
              Select JPEGs
            </div>
          </div>
        </div>

        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept="image/jpeg,image/jpg,.jpeg,.jpg"
          multiple
          onChange={(e) => void accept(e.currentTarget.files)}
        />
      </div>

      {lastRejected > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />
          <div className="min-w-0">
            Skipped {lastRejected} non-JPEG file{lastRejected === 1 ? "" : "s"}.
          </div>
        </div>
      )}
    </div>
  );
}

