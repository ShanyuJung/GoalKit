import { useId, type ComponentPropsWithRef } from "react";
import { InputWrapper, StyledInput, ErrorMessageWrapper } from "./AuthStyles";

interface Props extends ComponentPropsWithRef<"input"> {
  labelText: string;
  error?: string;
  hint?: string;
}

const AuthInput = ({ labelText, error, hint, ref, ...props }: Props) => {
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
};

AuthInput.displayName = "AuthInput";
export default AuthInput;
