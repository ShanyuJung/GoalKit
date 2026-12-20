import styled from "styled-components";
import { Link } from "react-router";
import { PrimaryButton, TextField } from "../Controls";

export const Form = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  margin: 24px 0 16px;
`;

export const InputWrapper = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  label { color: var(--ink); font-weight: 600; font-size: var(--text-body); }
  small { color: var(--muted); font-size: var(--text-small); }
`;

export const StyledInput = styled(TextField)`
  width: 100%;
  font-size: 16px;
  min-height: 44px;
  &[aria-invalid="true"] { border-color: var(--error); }
`;

export const SubmitButton = styled(PrimaryButton)`
  margin-top: 4px;
  font-size: 16px;
  min-height: 46px;
  &[aria-disabled="true"] { cursor: wait; }
`;

export const StyledLink = styled(Link)`
  color: var(--accent);
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 3px;
  font-weight: 600;
  &:hover { text-decoration-color: currentColor; }
`;

export const Text = styled.div`
  margin-top: 20px;
  border-top: 1px solid var(--line);
  padding-top: 18px;
`;

export const ErrorMessageWrapper = styled.div.attrs({ role: "alert" })`
  color: var(--error);
  font-size: var(--text-body);
  line-height: 1.5;
  overflow-wrap: anywhere;
`;
