import { useRef, useState } from "react";
import styled from "styled-components";
import { useOnClickOutside } from "../../../utils/hooks";
import filterIcon from "../../../assets/filter-svgrepo-com.svg?react";
import closeIcon from "../../../assets/close-svgrepo-com.svg?react";

const Container = styled.div`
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
  margin-top: 2px;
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

const FilterTitle = styled.div`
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
  margin-top: 2px;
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

const ClearFilterCriteriaButton = styled(closeIcon)`
  position: relative;
  top: 0px;
  right: 3px;
  width: 24px;
  height: 24px;
  cursor: pointer;

  path {
    fill: var(--muted);
  }

  &:hover {
    path {
      fill: var(--ink);
    }
  }
`;

const CloseButton = styled(closeIcon)`
  position: absolute;
  top: 3px;
  right: 3px;
  width: 20px;
  height: 20px;
  cursor: pointer;

  path {
    fill: var(--muted);
  }

  &:hover {
    path {
      fill: var(--ink);
    }
  }
`;

const ClearKeywordButton = styled(closeIcon)`
  position: absolute;
  top: 60px;
  right: 10px;
  width: 20px;
  height: 20px;
  cursor: pointer;

  path {
    fill: var(--muted);
  }

  &:hover {
    path {
      fill: var(--ink);
    }
  }
`;

const WarningText = styled.div`
  padding: 5px 10px;
  font-size: 12px;
  color: var(--error);
`;

const DropdownInputWrapper = styled.div`
  padding: 5px 10px;
`;

const DropdownInputLabel = styled.label`
  font-size: 14px;
`;

const DropdownInput = styled.input`
  margin: 0px;
  width: 100%;
`;

interface Props {
  keyword: string;
  setKeyword: (keyword: string) => void;
}

const CardFilter: React.FC<Props> = ({ keyword, setKeyword }) => {
  const [isToggle, setIsToggle] = useState<boolean>(false);
  const ref = useRef(null);
  const textRef = useRef<HTMLInputElement>(null);

  useOnClickOutside(ref, () => setIsToggle(false));

  const clearKeywordHandler = () => {
    if (!textRef.current) return;
    setKeyword("");
    textRef.current.value = "";
  };

  const dropdownContent = () => {
    return (
      <DropdownChildrenWrapper>
        <DropdownTitle>Filter Criteria</DropdownTitle>
        <CloseButton
          onClick={() => {
            setIsToggle(false);
          }}
        />
        <DropdownInputWrapper>
          <DropdownInputLabel htmlFor="board-filter">Key word</DropdownInputLabel>
          <DropdownInput
            id="board-filter"
            type="text"
            defaultValue={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
            }}
            ref={textRef}
          />
          {keyword && <ClearKeywordButton onClick={clearKeywordHandler} />}
        </DropdownInputWrapper>

        <WarningText>
          Drag and drop feature will not work while filtering cards
        </WarningText>
      </DropdownChildrenWrapper>
    );
  };

  return (
    <Container ref={ref}>
      <Wrapper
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
        {keyword && <ClearFilterCriteriaButton onClick={clearKeywordHandler} />}
      </Wrapper>
      <DropdownWrapper $isToggle={isToggle}>
        {isToggle ? (
          <DropdownMenuList>{dropdownContent()}</DropdownMenuList>
        ) : null}
      </DropdownWrapper>
    </Container>
  );
};

export default CardFilter;
