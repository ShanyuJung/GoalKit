import { TextBox } from "../Controls";
import styled from "styled-components";

export const WorkspaceBanner = styled.h1`
  margin: 0;
  padding: 36px clamp(20px, 4vw, 60px);
  font-size: var(--page-title);
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;
  html:is([data-style="pixel"], [data-style="soft"]) & {
    position: relative;
    overflow: hidden;
    margin: 24px clamp(20px, 4vw, 60px) 32px;
    border-radius: var(--panel-radius);
    padding: 32px 42% 32px 24px;
    background: var(--tint);
    svg { width: 40%; top: auto; bottom: 0; }
    @media (max-width: 808px) {
      padding: 20px 18px min(27vw, 108px);
      svg { width: min(100%, 360px); }
    }
  }
`;

export const SectionTitle = styled.h2`
  font-size: 18px;
  margin: 0 clamp(20px, 4vw, 60px) 16px;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 16px;
  padding: 0 clamp(20px, 4vw, 60px) 36px;
`;

export const Tile = styled.button`
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 20px;
  height: 132px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  color: var(--ink);
  box-shadow: var(--shadow);
  text-align: left;
  cursor: pointer;
  &:hover { border-color: var(--accent); }
  &::before {
    content: "";
    width: 36px;
    height: 36px;
    border-radius: var(--control-radius);
    background: linear-gradient(var(--on-accent), var(--on-accent)) 9px 9px / 7px 18px no-repeat,
      linear-gradient(var(--on-accent), var(--on-accent)) 20px 9px / 7px 12px no-repeat, var(--accent);
  }
  &::after { content: "→"; color: var(--muted); grid-area: 1 / 2; font-size: 20px; }
`;

export const TileTitle = styled.span`
  grid-column: span 2;
  font-size: var(--text-title);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const CreateTile = styled.div<{ $isEdit: boolean }>`
  position: relative;
  z-index: 5;
  height: 132px;
  border-radius: var(--panel-radius);
  border: 1px dashed var(--edge);
  background: ${p => p.$isEdit ? "var(--tint)" : "var(--panel)"};
  &:hover { background: var(--tint); }
`;

export const CreateButton = styled.button`
  width: 100%;
  height: 100%;
  cursor: pointer;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--accent);
  background: transparent;
  border: none;
  &::before { content: "+"; display: block; font-size: 24px; }
`;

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
