import { forwardRef } from "react";
import { InputWrapper, StyledInput } from "./AuthStyles";

interface Props {
  labelText: string;
  type: string;
  defaultValue?: string;
  maxLength?: number;
}

export type Ref = HTMLInputElement;

const AuthInput = forwardRef<Ref, Props>((props, ref) => {
  const { labelText, type, defaultValue } = props;
  return (
    <InputWrapper>
      <span>{labelText}</span>
      <StyledInput
        ref={ref}
        type={type}
        required
        autoComplete="off"
        defaultValue={defaultValue}
        maxLength={props.maxLength}
      />
    </InputWrapper>
  );
});

AuthInput.displayName = "AuthInput";

export default AuthInput;
