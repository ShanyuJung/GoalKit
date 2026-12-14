import React, { useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import closeIcon from "../../../assets/close-svgrepo-com.svg?react";

const Wrapper = styled.div`
  width: 230px;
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
  &::placeholder { color: var(--muted); }
  font-size: 14px;
  height: ${(props) => (props.isFocused ? "" : "44px")};
  background-color: ${(props) => (props.isFocused ? "var(--surface)" : "var(--panel)")};
  border-radius: 8px;
  border-color: ${(props) => (props.isFocused ? "var(--ink)" : "transparent")};
  overflow: hidden;

  &:hover {
    background-color: ${(props) => (props.isFocused ? "var(--surface)" : "var(--line)")};
  }
`;

const ButtonWrapper = styled.div<{ isShow: boolean }>`
  display: ${(props) => (props.isShow ? "flex" : "none")};
  gap: 10px;
  justify-content: space-between;
`;

const Button = styled.button`
  cursor: pointer;
  color: var(--on-accent);
  background-color: var(--accent);
  border: none;
  font-size: 14px;
  border-radius: 8px;
  margin: 0px;
  padding: 5px;
  font-weight: 600;

  &:hover {
    background-color: var(--accent-hover);
  }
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
