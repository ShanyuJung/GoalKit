import { useRef, useState } from "react";
import styled from "styled-components";
import { useOnClickOutside } from "../../../utils/hooks";
import filterIcon from "../../../assets/filter-svgrepo-com.svg?react";
import CloseIcon from "../../../assets/close-svgrepo-com.svg?react";

const Container = styled.div`
  display: flex;
  align-items: center;
  height: 40px;
`;

const Wrapper = styled.button<{ $isToggle: boolean; $keyword: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  height: 36px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 5px;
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

const DropdownWrapper = styled.div<{ $isToggle: boolean }>`
  max-height: ${(props) => (props.$isToggle ? "450px" : "0px")};
  overflow: auto;
  transition: max-height 0.3s ease-in;
  align-self: flex-start;
  margin-top: 40px;
`;

const DropdownMenuList = styled.div`
  position: absolute;
  z-index: 10;
  right: 16px;

  @media (max-width: 808px) {
    left: 16px; right: auto;
  }
`;

const DropdownChildrenWrapper = styled.div`
  width: 200px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 24px #19213922;
  background: var(--surface);
  border-radius: 10px;
  border: 1px solid var(--line);
`;

const DropdownTitle = styled.div`
  text-align: center;
  margin: 0px 5px;
  border-bottom: 1px var(--muted) solid;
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
  top: 0;
  right: 0;
`;

const ClearKeywordButton = styled(IconButton)`
  position: absolute;
  bottom: 5px;
  right: 10px;
`;

const WarningText = styled.div`
  padding: 5px 10px;
  font-size: 12px;
  color: var(--error);
`;

const DropdownInputWrapper = styled.div`
  position: relative;
  padding: 5px 10px;
`;

const DropdownInputLabel = styled.label`
  font-size: 14px;
`;

const DropdownInput = styled.input`
  margin: 0;
  height: 32px;
  padding-right: 32px;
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
      <DropdownChildrenWrapper>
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
          Drag and drop feature will not work while filtering cards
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
      <DropdownWrapper $isToggle={isToggle}>
        {isToggle ? (
          <DropdownMenuList>{dropdownContent()}</DropdownMenuList>
        ) : null}
      </DropdownWrapper>
    </Container>
  );
};

export default CardFilter;
