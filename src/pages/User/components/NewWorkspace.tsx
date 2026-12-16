import { TextBox } from "../../../components/Controls";
import { CreateTile, CreateButton } from "../../../components/layout/CollectionStyles";
import React, { useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import closeIcon from "../../../assets/close-svgrepo-com.svg?react";

const FormWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  position: absolute;
  top: 140px;
  left: 0px;
`;

const Form = styled.form`
  box-shadow: var(--shadow);
  width: 100%;
  padding: 20px;
  background-color: var(--surface);
  border: 1px solid var(--line);
  cursor: default;
`;

const FormTitle = styled.div`
  font-size: 16px;
  text-align: center;
  border-bottom: 1px solid var(--line);
  margin-bottom: 15px;
`;

const TextArea = styled(TextBox)`
  width: 100%;
  resize: none;
  font-size: 14px;
  border-radius: 5px;
  padding: 5px;
  font-family: inherit;
  cursor: text;
`;

const Button = styled.button`
  color: var(--on-accent);
  background-color: var(--accent);
  border: none;
  margin: 10px;
  font-size: 16px;
  width: 100%;
  border-radius: 5px;
  margin: 0;
  padding: 5px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    filter: brightness(110%);
  }
`;

const CloseButton = styled(closeIcon)`
  width: 26px;
  height: 26px;
  position: absolute;
  top: 10px;
  right: 5px;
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
  onSubmit: (newWorkspaceTitle: string) => void;
}

const NewWorkspace = ({ onSubmit }: Props) => {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const ref = useRef(null);
  const [isEdit, setIsEdit] = useState<boolean>(false);

  useOnClickOutside(ref, () => setIsEdit(false));

  const editHandler = () => {
    setIsEdit((prevEdit) => !prevEdit);
  };

  const onSubmitHandler = (event: React.FormEvent) => {
    event.preventDefault();
    if (!textRef.current?.value.trim()) {
      showAlert(
        "Invalid workspace name",
        "Workspace name must contain at least one characters.",
        "warning"
      );
      return;
    }
    if (textRef.current.value.trim().length > 40) {
      showAlert(
        "Invalid workspace name",
        "Workspace name must not contain over 40 characters.",
        "warning"
      );
      return;
    }
    onSubmit(textRef.current?.value.trim() || "");
    textRef.current.value = "";
    setIsEdit(false);
  };

  return (
    <CreateTile ref={ref} $isEdit={isEdit}>
      <CreateButton onClick={editHandler}>Create New Workspace</CreateButton>
      <FormWrapper>
        {isEdit ? (
          <Form onSubmit={onSubmitHandler}>
            <FormTitle>New Workspace</FormTitle>
            <CloseButton
              onClick={() => {
                setIsEdit(false);
              }}
            />
            <TextArea placeholder=" Type workspace name ..." ref={textRef} />
            <Button>Add New Workspace</Button>
          </Form>
        ) : null}
      </FormWrapper>
    </CreateTile>
  );
};

export default NewWorkspace;
