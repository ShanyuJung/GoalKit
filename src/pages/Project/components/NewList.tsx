import { PrimaryButton as Button } from "../../../components/Controls";
import React, { useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import closeIcon from "../../../assets/close-svgrepo-com.svg?react";

const Wrapper = styled.div`
  width: clamp(210px, 20vw, 280px);
  flex-shrink: 0;
  margin: 0px 10px;
  height: fit-content;
`;

const TextArea = styled.textarea<{ isFocused: boolean }>`
  width: 100%;
  resize: none;
  cursor: pointer;
  font-family: inherit;
  padding: 8px;
  &::placeholder { color: var(--muted); font-weight: 600; }
  font-size: var(--text-body);
  line-height: 20px;
  height: ${(props) => (props.isFocused ? "" : "44px")};
  background-color: ${(props) => (props.isFocused ? "var(--surface)" : "color-mix(in srgb, var(--surface) 60%, transparent)")};
  border-radius: var(--control-radius);
  border: 1px ${props => props.isFocused ? "solid var(--ink)" : "dashed var(--edge)"};
  overflow: hidden;

  &:hover {
    background-color: var(--surface);
  }
`;

const ButtonWrapper = styled.div<{ isShow: boolean }>`
  display: ${(props) => (props.isShow ? "flex" : "none")};
  gap: 8px;
  margin-top: 8px;
  align-items: center;
  justify-content: space-between;
`;

const CloseButton = styled(closeIcon)`
  width: 30px;
  height: 30px;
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

interface Props {
  onSubmit: (newListTitle: string) => Promise<boolean>;
}

const NewList = ({ onSubmit }: Props) => {
  const savingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const ref = useRef(null);
  const [isTextAreaFocus, setIsTextAreaFocus] = useState<boolean>(false);

  const focusHandler = () => {
    setIsTextAreaFocus(true);
  };

  const clickOutsideHandler = () => {
    if (!textRef.current) return;
    setIsTextAreaFocus(false);
    textRef.current?.blur();
    textRef.current.value = "";
  };

  const onSubmitHandler = async (event: React.FormEvent) => {
    event.preventDefault();
    if (savingRef.current) return;
    if (!textRef.current?.value.trim()) {
      showAlert(
        "Invalid list name",
        "List name must contain at least one characters.",
        "warning"
      );
      return;
    }
    if (textRef.current.value.trim().length > 50) {
      showAlert(
        "Invalid list name",
        "List name must not contain over 50 characters.",
        "warning"
      );
      return;
    }
    const input = textRef.current;
    const title = input.value.trim();
    savingRef.current = true;
    setIsSaving(true);
    try {
      if (await onSubmit(title) && textRef.current === input && input.value.trim() === title) {
        input.value = "";
      }
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  useOnClickOutside(ref, clickOutsideHandler);

  return (
    <Wrapper onFocus={focusHandler} ref={ref}>
      <form onSubmit={onSubmitHandler}>
        <TextArea
          placeholder="&#43; Add new list"
          ref={textRef}
          isFocused={isTextAreaFocus}
          required
        />
        <ButtonWrapper isShow={isTextAreaFocus}>
          <Button disabled={isSaving}>Add New list</Button>
          <CloseButton onClick={clickOutsideHandler} />
        </ButtonWrapper>
      </form>
    </Wrapper>
  );
};

export default NewList;
