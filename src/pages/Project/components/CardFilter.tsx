import { TextField } from "../../../components/Controls";
import type { CardPriority } from "../../../types";
import { PrioritySelect } from "./Priority";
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
}

const CardFilter: React.FC<Props> = ({ keyword, setKeyword, priority, setPriority }) => {
  const [isToggle, setIsToggle] = useState<boolean>(false);
  const ref = useRef(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const active = !!keyword || priority !== "all";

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
            id="board-filter"
            type="text"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
            }}
          />
          {keyword && (
            <ClearKeywordButton aria-label="Clear keyword" onClick={() => setKeyword("")}>
              <CloseIcon />
            </ClearKeywordButton>
          )}
        </DropdownInputWrapper>

        <PrioritySelect filter value={priority} onChange={setPriority} />
        <WarningText>
          Clear the filter to drag cards again.
        </WarningText>
      </DropdownChildrenWrapper>
    );
  };

  return (
    <Container ref={ref} onKeyDown={event => {
      if (event.key === "Escape" && isToggle) close();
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
      {active && !isToggle && (
        <IconButton aria-label="Clear filter" onClick={() => {
          setKeyword("");
          setPriority("all");
          triggerRef.current?.focus();
        }}>
          <CloseIcon />
        </IconButton>
      )}
      {isToggle && dropdownContent()}
    </Container>
  );
};

export default CardFilter;
