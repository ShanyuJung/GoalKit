import styled, { css } from "styled-components";

const field = css`
  appearance: none;
  min-width: 0;
  max-width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--edge);
  border-radius: var(--control-radius);
  background: var(--surface);
  color: var(--ink);
  font-size: var(--text-body);
  line-height: 20px;

  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  &:disabled { cursor: not-allowed; opacity: 0.6; }
`;

export const TextField = styled.input`${field}`;
export const TextBox = styled.textarea`${field}`;

export const ActionButton = styled.button`
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: var(--control-radius);
  background: var(--surface);
  color: var(--accent);
  font-size: var(--text-body);
  line-height: 20px;
  font-weight: 600;
  cursor: pointer;

  &:enabled:hover { background: var(--tint); border-color: var(--accent); }
  &:disabled { cursor: not-allowed; opacity: 0.6; }
`;

export const PrimaryButton = styled.button`
  min-height: 38px;
  padding: 8px 16px;
  font-size: var(--text-body);
  line-height: 20px;
  font-weight: 600;
  color: var(--on-accent);
  background: var(--accent);
  border: 0;
  border-radius: var(--control-radius);
  cursor: pointer;
  &:enabled:hover { background: var(--accent-hover); }
  &:disabled { cursor: not-allowed; opacity: 0.6; }
`;

export const Checkbox = styled.input.attrs({ type: "checkbox" })`
  appearance: none;
  display: inline-grid;
  place-content: center;
  flex: none;
  margin: 4px;
  width: 18px;
  height: 18px;
  border: 1px solid var(--edge);
  border-radius: 5px;
  background: var(--surface);
  cursor: pointer;

  &:enabled:hover { border-color: var(--accent); }
  &:checked { background: var(--accent); border-color: var(--accent); }
  &:checked::after {
    content: "";
    width: 4px;
    height: 9px;
    border: solid var(--on-accent);
    border-width: 0 2px 2px 0;
    transform: translateY(-1px) rotate(45deg);
  }
  &:disabled { cursor: not-allowed; opacity: 0.6; }
  @media (forced-colors: active) {
    appearance: auto;
    &:checked::after { content: none; }
  }
`;
