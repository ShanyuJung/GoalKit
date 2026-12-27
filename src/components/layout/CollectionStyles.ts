import { TextBox } from "../Controls";
import styled from "styled-components";

export const CreateForm = styled.form`
  position: absolute;
  top: calc(100% + 8px);
  inset-inline: 0;
  display: grid;
  gap: 12px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--card-radius);
  box-shadow: 0 8px 24px #142a331a;
`;

export const CreateTitle = styled.label`
  padding-right: 28px;
  font-size: var(--text-title);
  font-weight: 650;
  line-height: 24px;
`;

export const NameField = styled(TextBox)`
  width: 100%;
  resize: none;
`;
