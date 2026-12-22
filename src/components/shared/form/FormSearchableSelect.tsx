import { useId } from "react";
import { FormFieldWrapper } from "./FormFieldWrapper";
import { SearchableDropdown, type SelectOption } from "./FormSelect";

interface FormSearchableSelectProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
  disabled?: boolean;
}

export function FormSearchableSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "Search & select...",
  required,
  helperText,
  error,
  colSpan,
  disabled,
}: FormSearchableSelectProps) {
  const autoId = useId();
  const msgId = error || helperText ? `${autoId}-msg` : undefined;

  return (
    <FormFieldWrapper
      label={label}
      htmlFor={autoId}
      messageId={msgId}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <SearchableDropdown
        id={autoId}
        options={options}
        value={value}
        onSelect={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        error={Boolean(error)}
        ariaDescribedBy={msgId}
      />
    </FormFieldWrapper>
  );
}
