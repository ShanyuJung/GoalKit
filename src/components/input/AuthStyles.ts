import styled from "styled-components";
import { Link } from "react-router";

export const Wrapper = styled.main`
  display: grid;
  place-items: center;
  min-height: calc(100dvh - 70px);
  padding: 32px 16px;
  background: radial-gradient(ellipse at top, var(--tint), transparent 70%);
`;

export const Card = styled.section`
  width: min(100%, 440px);
  padding: clamp(24px, 5vw, 40px);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  background: var(--surface);
  box-shadow: var(--shadow);
  font-size: 14px;
  text-align: center;
  color: var(--muted);
`;

export const CardTitle = styled.h1`
  font-size: 30px;
  color: var(--ink);
  margin: 0 0 8px;
  letter-spacing: -1px;
`;

export const Form = styled.form`
  display: grid;
  gap: 16px;
  margin: 24px 0 16px;
`;

export const InputWrapper = styled.label`
  display: grid;
  gap: 6px;
  text-align: left;
  font-weight: 600;
  color: var(--ink);
`;

export const StyledInput = styled.input<{ $isValid?: boolean }>`
  width: 100%;
  min-width: 0;
  font-size: 16px;
  padding: 0 12px;
  height: 48px;
  color: var(--ink);
  border-radius: var(--control-radius);
  border: 1px solid ${p => p.$isValid === false ? "var(--error)" : "var(--edge)"};
`;

export const SubmitButton = styled.button`
  margin-top: 8px;
  font-size: 16px;
  height: 48px;
  border: none;
  border-radius: var(--control-radius);
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 600;
  cursor: pointer;
  &:hover { background: var(--accent-hover); }
  &:disabled { opacity: 0.6; cursor: wait; }
`;

export const StyledLink = styled(Link)`
  color: var(--accent);
  text-decoration: none;
  font-weight: 600;
  &:hover { text-decoration: underline; }
`;

export const Text = styled.div`
  margin-top: 20px;
`;

export const ErrorMessageWrapper = styled.div.attrs({ role: "alert" })`
  color: var(--error);
  font-weight: 400;
`;
