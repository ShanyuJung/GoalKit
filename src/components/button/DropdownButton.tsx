import { useRef, useState } from "react";
import { useOnClickOutside } from "../../utils/hooks";
import styled from "styled-components";

const ButtonListItem = styled.div`
  min-width: 0;
`;

const CardFeatureButton = styled.button<{
  isToggle: boolean;
  $fontSize: number | undefined;
}>`
  min-height: 36px;
  border-radius: 8px;
  width: 100%;
  display: flex;
  align-items: center;
  font-size: ${(props) => (props.$fontSize ? `${props.$fontSize}px` : "var(--text-body)")};
  padding: 8px 12px;
  border: none;
  color: ${(props) => (props.isToggle ? "var(--ink)" : "var(--muted)")};
  background-color: ${(props) => (props.isToggle ? "var(--line)" : "var(--panel)")};
  cursor: ${(props) => (props.disabled ? "not-allowed" : "pointer")};
  font-weight: 600;

  &:hover {
    color: var(--ink);
    background-color: var(--line);
  }
`;

const DropdownWrapper = styled.div`
  margin-top: 8px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
`;

const DropdownMenuList = styled.div`
  position: relative;
  z-index: 10;
`;

interface Props {
  logo: React.JSX.Element;
  text: string;
  children: React.ReactNode;
  fontSize?: number;
  isDisabled?: boolean;
}

const DropdownButton: React.FC<Props> = ({
  logo,
  text,
  children,
  fontSize,
  isDisabled,
}) => {
  const [isToggle, setIsToggle] = useState<boolean>(false);
  const ref = useRef(null);

  const toggleHandler = () => {
    setIsToggle((prevToggle) => !prevToggle);
  };

  useOnClickOutside(ref, () => setIsToggle(false));

  return (
    <ButtonListItem ref={ref}>
      <CardFeatureButton
        aria-expanded={isToggle}
        onClick={toggleHandler}
        isToggle={isToggle}
        $fontSize={fontSize}
        disabled={isDisabled}
      >
        {logo}
        {text}
      </CardFeatureButton>
      {isToggle && (
        <DropdownWrapper>
          <DropdownMenuList>{children}</DropdownMenuList>
        </DropdownWrapper>
      )}
    </ButtonListItem>
  );
};

export default DropdownButton;
