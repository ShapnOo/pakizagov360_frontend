import { useRef } from "react";
import { FileText, Upload, X } from "lucide-react";
import { FormFieldWrapper } from "./FormFieldWrapper";

interface FormFileUploadProps {
  label: string;
  files: File[];
  onChange: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
}

export function FormFileUpload({
  label,
  files,
  onChange,
  multiple = false,
  accept = ".pdf,.jpg,.jpeg,.png",
  required,
  helperText = "PDF, JPG or PNG (max 10 MB)",
  error,
  colSpan = 2,
}: FormFileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    onChange(multiple ? [...files, ...selected] : [selected[0]]);
    e.target.value = "";
  };

  const removeFile = (idx: number) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  return (
    <FormFieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-border hover:border-primary/50 bg-muted/20 hover:bg-primary/[0.03] py-5 px-4 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Upload className="size-4" />
          </div>
          <div className="text-xs font-bold text-foreground">
            Click to upload {multiple ? "files" : "a file"}
          </div>
          <div className="text-[10.5px] text-muted-foreground">{accept}</div>
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          onChange={handleSelect}
          className="hidden"
        />

        {files.length > 0 && (
          <div className="space-y-1.5">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted/40 border border-border/70 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="size-3.5 text-primary shrink-0" />
                  <span className="font-semibold text-foreground truncate">{file.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {(file.size / 1024).toFixed(0)} KB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="size-6 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer"
                  aria-label="Remove file"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  );
}
