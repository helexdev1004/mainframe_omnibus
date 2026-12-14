import { Alert, Check } from "./Icons";

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "name"> & {
  id: string;
  name: string;
  label: string;
  /** the word "optional", shown beside the label of a field that may stay empty */
  optional?: string;
  /** the message to show; its presence is what marks the field invalid */
  error?: string | null;
  /** shown under the field while there is no error */
  hint?: string;
  /** show the tick that says the value is fine */
  ok?: boolean;
  /** sits at the end of the label's row, e.g. a "forgot password" link */
  aside?: React.ReactNode;
  /** a control at the field's right edge, e.g. show/hide; replaces the tick */
  trailing?: React.ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
};

/**
 * A labelled text input with its hint, error message and status tick, wired
 * up for assistive technology. Used by the registration and login forms;
 * styled in src/app/auth.css.
 */
export default function Field({
  id,
  name,
  label,
  optional,
  error,
  hint,
  ok,
  aside,
  trailing,
  inputRef,
  ...input
}: FieldProps) {
  const showHint = Boolean(hint) && !error;
  return (
    <div className="field" data-field={name}>
      <div className="field-top">
        <label htmlFor={id} className="field-label">
          {label}
          {optional && <span className="field-optional"> · {optional}</span>}
        </label>
        {aside}
      </div>
      <div className="field-control">
        <input
          {...input}
          ref={inputRef}
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : showHint ? `${id}-hint` : undefined}
          className="field-input"
        />
        {trailing}
        {ok && !trailing && (
          <span aria-hidden className="field-ok">
            <Check size={13} strokeWidth={3.2} />
          </span>
        )}
      </div>
      {showHint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          <Alert size={16} strokeWidth={2.2} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
