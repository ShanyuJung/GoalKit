import React, { useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import closeIcon from "../../../assets/close-svgrepo-com.svg?react";

const Wrapper = styled.div`
  width: 250px;
`;

const TextArea = styled.textarea<{ isFocused: boolean }>`
  width: 100%;
  resize: none;
  cursor: pointer;
  font-family: "Poppins", sans-serif;
  padding: 5px 5px;
  font-size: 16px;
  background-color: ${(props) => (props.isFocused ? "#fff" : "transparent")};
  border-radius: 5px;
  border-color: ${(props) => (props.isFocused ? "#000" : "transparent")};
  overflow: hidden;

  &:hover {
    background-color: ${(props) => (props.isFocused ? "#fff" : "#ccc")};
  }
`;

const ButtonWrapper = styled.div<{ isShow: boolean }>`
  display: ${(props) => (props.isShow ? "flex" : "none")};
  gap: 10px;
  justify-content: space-between;
`;

const Button = styled.button`
  cursor: pointer;
  color: #fff;
  background-color: #0085d1;
  border: none;
  font-size: 16px;
  border-radius: 5px;
  margin: 0px;
  padding: 5px;
  font-weight: 600;

  &:hover {
    background-color: #0079bf;
  }
`;

const CloseButton = styled(closeIcon)`
  width: 30px;
  height: 30px;
  cursor: pointer;
  path {
    fill: #999;
  }

  &:hover {
    path {
      fill: #555;
    }
  }
`;

interface Props {
  onSubmit: (newCardTitle: string, parentID: string) => Promise<boolean>;
  parentID: string;
}

const NewCard = ({ onSubmit, parentID }: Props) => {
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
        "Invalid card name",
        "Card name must contain at least one characters.",
        "warning"
      );
      return;
    }
    if (textRef.current.value.trim().length > 50) {
      showAlert(
        "Invalid card name",
        "Card name must not contain over 50 characters.",
        "warning"
      );
      return;
    }
    const input = textRef.current;
    const title = input.value.trim();
    savingRef.current = true;
    setIsSaving(true);
    try {
      if (await onSubmit(title, parentID) && textRef.current === input && input.value.trim() === title) {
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
          placeholder="&#43; Add new card"
          ref={textRef}
          isFocused={isTextAreaFocus}
          rows={isTextAreaFocus ? 2 : 1}
          required
        />
        <ButtonWrapper isShow={isTextAreaFocus}>
          <Button disabled={isSaving}>Add New card</Button>
          <CloseButton onClick={clickOutsideHandler} />
        </ButtonWrapper>
      </form>
    </Wrapper>
  );
};

export default NewCard;
