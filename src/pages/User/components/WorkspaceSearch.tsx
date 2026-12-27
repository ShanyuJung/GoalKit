import { useRef } from "react";
import styled from "styled-components";
import { CardIcon, IconButton } from "../../../components/CardIcon";
import { TextField } from "../../../components/Controls";

const Search = styled.div`
  position: relative;
  width: 320px;
  max-width: 100%;
  margin-bottom: 8px;
  > svg { position: absolute; left: 13px; top: 13px; color: var(--muted); pointer-events: none; }
  input {
    width: 100%;
    height: 44px;
    padding-inline: 40px 44px;
    &::placeholder { color: var(--muted); opacity: 1; }
    &::-webkit-search-cancel-button { appearance: none; }
  }
  button { position: absolute; top: 0; right: 0; height: 44px; width: 44px; }
  @media (max-width: 960px) {
    width: 100%;
    margin: 0;
    input { font-size: 16px; }
  }
`;

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function WorkspaceSearch({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange("");
    inputRef.current?.focus();
  };
  return (
    <Search>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="8" cy="8" r="6" /><path d="m12.5 12.5 5.5 5.5" />
      </svg>
      <TextField type="search" ref={inputRef} value={value} autoComplete="off"
        aria-label="Search workspaces and boards" placeholder="Find a workspace or board"
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing) clear();
        }} />
      {value && <IconButton type="button" aria-label="Clear search" onClick={clear}><CardIcon name="close" /></IconButton>}
    </Search>
  );
}
