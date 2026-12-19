import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { InputWrapper, StyledInput, ErrorMessageWrapper } from "./AuthStyles";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  labelText: string;
  error?: string;
  hint?: string;
}

const AuthInput = forwardRef<HTMLInputElement, Props>(({ labelText, error, hint, ...props }, ref) => {
  const id = useId();
  return (
    <InputWrapper>
      <label htmlFor={id}>{labelText}</label>
      <StyledInput ref={ref} required {...props} id={id}
        aria-invalid={!!error} aria-describedby={error || hint ? `${id}-help` : undefined} />
      {error ? <ErrorMessageWrapper id={`${id}-help`}>{error}</ErrorMessageWrapper>
        : hint && <small id={`${id}-help`}>{hint}</small>}
    </InputWrapper>
  );
});

AuthInput.displayName = "AuthInput";
export default AuthInput;
