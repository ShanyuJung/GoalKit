import { TextField } from "../../../components/Controls";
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

const Wrapper = styled.button<{ $isToggle: boolean; $keyword: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  height: 38px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--control-radius);
  background-color: ${(props) =>
    props.$isToggle || props.$keyword ? "var(--tint)" : "transparent"};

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

  @media (max-width: 808px) {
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
}

const CardFilter: React.FC<Props> = ({ keyword, setKeyword }) => {
  const [isToggle, setIsToggle] = useState<boolean>(false);
  const ref = useRef(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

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
        $isToggle={isToggle}
        $keyword={keyword}
        onClick={() => {
          setIsToggle((prevToggle) => !prevToggle);
        }}
      >
        <FilterIcon />
        <FilterTitle>Filter Criteria</FilterTitle>
      </Wrapper>
      {keyword && !isToggle && (
        <IconButton aria-label="Clear filter" onClick={() => {
          setKeyword("");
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
