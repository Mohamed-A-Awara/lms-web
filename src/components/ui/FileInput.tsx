import { useId, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';

const ACCEPT = '.pdf,.doc,.docx,.txt,.md,.zip,.png,.jpg,.jpeg,.pptx,.xlsx';
const MAX_BYTES = 10 * 1024 * 1024;
const EXTENSIONS = ACCEPT.split(',').map((item) => item.replace('.', '').toLowerCase());

function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index === -1 ? '' : name.slice(index + 1).toLowerCase();
}

/**
 * A file picker that checks the size and the type before the form is submitted,
 * so the failure shows up next to the field instead of as a server error.
 */
export function FileInput({
  file,
  onFile,
  label,
  hint,
}: {
  file: File | null;
  onFile(file: File | null): void;
  label?: string;
  hint?: string;
}) {
  const { t, fileSize } = useI18n();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  function handlePick(chosen: File | undefined) {
    setError(null);
    if (!chosen) {
      onFile(null);
      return;
    }
    if (chosen.size > MAX_BYTES) {
      setError(t('assign.error.fileTooBig'));
      if (input.current) input.current.value = '';
      onFile(null);
      return;
    }
    if (!EXTENSIONS.includes(extensionOf(chosen.name))) {
      setError(t('assign.error.fileType'));
      if (input.current) input.current.value = '';
      onFile(null);
      return;
    }
    onFile(chosen);
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink-700">
        {label ?? t('assign.upload')}
      </label>

      <div
        className={`flex flex-col gap-3 rounded-xl border border-dashed px-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
          error ? 'border-red-300 bg-red-50/40' : 'border-line bg-white hover:border-brand-400'
        }`}
      >
        <div className="min-w-0">
          {file ? (
            <>
              <p className="truncate text-[13.5px] font-medium text-ink-900" title={file.name}>
                {file.name}
              </p>
              <p className="mt-0.5 text-[12px] text-ink-400">{fileSize(file.size)}</p>
            </>
          ) : (
            <p className="text-[12.5px] leading-5 text-ink-500">{hint ?? t('assign.uploadHint')}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {file ? (
            <button
              type="button"
              onClick={() => {
                onFile(null);
                setError(null);
                if (input.current) input.current.value = '';
              }}
              className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-ink-500 transition-colors hover:bg-ink-950/[0.05] hover:text-ink-900"
            >
              {t('common.remove')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-ink-900 transition-colors hover:border-ink-400"
          >
            {file ? t('assign.replace') : t('assign.chooseFile')}
          </button>
        </div>
      </div>

      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(event) => handlePick(event.target.files?.[0])}
      />

      {error ? <p className="mt-1.5 text-[12.5px] text-red-600">{error}</p> : null}
    </div>
  );
}
