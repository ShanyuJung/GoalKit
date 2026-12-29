import { TextField } from "../../../components/Controls";
import type { CardPriority } from "../../../types";
import { PriorityLabel, PrioritySelect } from "./Priority";
import { CardIcon } from "../../../components/CardIcon";
import type { filterCards } from "../filterCards";
import { useRef, useState } from "react";
import styled from "styled-components";
import { useOnClickOutside } from "../../../utils/hooks";
import filterIcon from "../../../assets/filter-svgrepo-com.svg?react";
import CloseIcon from "../../../assets/close-svgrepo-com.svg?react";

const Container = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  height: 40px;
`;

const Wrapper = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  height: 38px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--control-radius);
  background-color: ${(props) =>
    props.$active ? "var(--tint)" : "var(--surface)"};

  &:hover {
    background-color: var(--tint);
  }
`;

const FilterIcon = styled(filterIcon)`
  fill: currentColor;
  width: 18px;
  height: 18px;
  margin: 0px 5px;
`;

const FilterTitle = styled.span`
  font-size: 14px;
  font-weight: 600;
  margin: 0px 5px;

  @media (max-width: 370px) {
    display: none;
  }
`;

const DropdownChildrenWrapper = styled.div`
  position: absolute;
  left: 0;
  top: calc(100% + 4px);
  z-index: 10;
  max-height: min(320px, 45dvh);
  padding: 16px;
  gap: 12px;
  overflow: auto;
  width: min(280px, 100vw - 40px);
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 24px #19213922;
  background: var(--surface);
  border-radius: var(--card-radius);
  border: 1px solid var(--line);
  @media (max-height: 500px) and (min-width: 520px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: min(480px, 100vw - 40px);
    padding: 10px 14px;
    gap: 6px 12px;
    > div:first-child, > div:last-child { grid-column: 1 / -1; }
  }
`;

const DropdownTitle = styled.div`
  font-size: var(--text-title);
  font-weight: 650;
  line-height: 24px;
  padding-right: 28px;
`;

const IconButton = styled.button`
  display: grid;
  place-items: center;
  background: transparent;
  color: var(--muted);
  border: 0;
  padding: 4px;
  cursor: pointer;
  svg { width: 22px; height: 22px; }
  path { fill: currentColor; }
  &:hover { color: var(--ink); }
`;

const CloseButton = styled(IconButton)`
  position: absolute;
  top: 12px;
  right: 12px;
  @media (max-width: 808px) { top: 4px; right: 4px; width: 44px; height: 44px; }
`;

const ClearKeywordButton = styled(IconButton)`
  position: absolute;
  bottom: 4px;
  right: 4px;
`;

const WarningText = styled.div`
  font-size: var(--text-small);
  line-height: 1.5;
  color: var(--muted);
`;

const Results = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: var(--text-small);
  font-weight: 600;
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 36px;
    padding: 4px 8px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--control-radius);
    font: inherit;
    cursor: pointer;
  }
  > button {
    background: transparent;
    border-color: transparent;
    color: var(--accent);
    white-space: nowrap;
  }
  button:hover { border-color: var(--accent); background: var(--tint); }
  @media (max-width: 1050px) {
    order: 1;
    flex-basis: 100%;
    gap: 6px;
  }
  @media (max-width: 680px) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px;
    > button { grid-area: 1 / 2; }
  }
`;

const Conditions = styled.div`
  display: flex;
  gap: 6px;
  min-width: 0;
  button {
    background: var(--tint);
    color: var(--ink);
    min-width: 0;
    flex: none;
    white-space: nowrap;
  }
  svg { flex: none; }
  button[title] { flex-shrink: 1; max-width: 24ch; }
  button > span { overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 680px) { grid-area: 2 / 1 / 3 / -1; }
`;

const Count = styled.span`
  font-size: var(--text-small);
  color: var(--muted);
  b { color: var(--apricot); }
  b + small { margin-left: 8px; }
  small { font: 600 var(--text-small) var(--mono); white-space: nowrap; }
`;

const DropdownInputWrapper = styled.div`
  position: relative;
  display: grid;
  gap: 8px;
`;

const DropdownInputLabel = styled.label`
  font-size: var(--text-small);
  font-weight: 600;
`;

const DropdownInput = styled(TextField)`
  padding-right: 36px;
  width: 100%;
`;

interface Props {
  keyword: string;
  setKeyword: (keyword: string) => void;
  priority: CardPriority | "all";
  setPriority: (value: CardPriority | "all") => void;
  results: Omit<ReturnType<typeof filterCards>, "byList">;
}

const CardFilter: React.FC<Props> = ({ keyword, setKeyword, priority, setPriority, results }) => {
  const [isToggle, setIsToggle] = useState<boolean>(false);
  const ref = useRef(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { active, matched, total, invalid } = results;
  const query = keyword.trim();
  const message = invalid ? "Invalid pattern" : !total ? "No cards yet" : !matched ? "No matching cards" : "";
  const count = (
    <Count role="status">
      {message && <b>{message} </b>}
      {active && <small>{matched} / {total}{!message && " shown"}</small>}
    </Count>
  );

  useOnClickOutside(ref, () => setIsToggle(false));

  const close = () => {
    setIsToggle(false);
    triggerRef.current?.focus();
  };

  const dropdownContent = () => {
    return (
      <DropdownChildrenWrapper role="group" aria-label="Filter Criteria">
        <DropdownTitle>Filter Criteria</DropdownTitle>
        <CloseButton aria-label="Close filter" onClick={close}><CloseIcon /></CloseButton>
        <DropdownInputWrapper>
          <DropdownInputLabel htmlFor="board-filter">Key word</DropdownInputLabel>
          <DropdownInput
            ref={inputRef}
            id="board-filter"
            aria-invalid={invalid}
            type="text"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
            }}
          />
          {keyword && (
            <ClearKeywordButton aria-label="Clear keyword" onClick={() => {
              setKeyword("");
              inputRef.current?.focus();
            }}>
              <CloseIcon />
            </ClearKeywordButton>
          )}
        </DropdownInputWrapper>

        <PrioritySelect filter value={priority} onChange={setPriority} />
        {active && <WarningText>
          {count}
          <div>Clear all filters to drag cards and lists again.</div>
        </WarningText>}
      </DropdownChildrenWrapper>
    );
  };

  return (<>
    <Container ref={ref} onKeyDown={event => {
      if (event.key === "Escape" && isToggle && !event.nativeEvent.isComposing) close();
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsToggle(false);
    }}>
      <Wrapper
        ref={triggerRef}
        aria-label="Filter Criteria"
        aria-expanded={isToggle}
        $active={isToggle || active}
        onClick={() => {
          setIsToggle((prevToggle) => !prevToggle);
        }}
      >
        <FilterIcon />
        <FilterTitle>Filter</FilterTitle>
      </Wrapper>
      {isToggle && dropdownContent()}
    </Container>
    {!active && !total && count}
    {active && !isToggle && (
      <Results role="group" aria-label="Active filters">
        {count}
        <Conditions>
          {query && (
            <button type="button" title={query} aria-label={`Remove keyword: ${query}`}
              onClick={() => { setKeyword(""); close(); }}>
              <span>“{query}”</span><CardIcon name="close" />
            </button>
          )}
          {priority !== "all" && (
            <button type="button" aria-label={`Remove priority: ${priority}`}
              onClick={() => { setPriority("all"); close(); }}>
              <PriorityLabel level={priority} />
              <CardIcon name="close" />
            </button>
          )}
        </Conditions>
        <button type="button" aria-label="Clear all filters" onClick={() => {
          setKeyword("");
          setPriority("all");
          close();
        }}>Clear all</button>
      </Results>
    )}
  </>);
};

export default CardFilter;
