import { PrimaryButton } from "../../../components/Controls";
import { CreateTile, CreateButton, CreateForm, CreateTitle, NameField } from "../../../components/layout/CollectionStyles";
import React, { useEffect, useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import { CardIcon, IconButton } from "../../../components/CardIcon";

const Entry = styled(CreateTile)`
  display: grid;
  height: auto;
  min-height: 156px;
  align-content: center;
  background: color-mix(in srgb, var(--panel) 52%, transparent);
  > button { min-height: 154px; }
`;

const Form = styled(CreateForm)`
  position: relative;
  top: auto;
  border: 0;
  box-shadow: none;
  > button:first-of-type { position: absolute; right: 8px; top: 10px; }
`;

interface Props {
  onSubmit: (newWorkspaceTitle: string) => void;
}

const NewWorkspace = ({ onSubmit }: Props) => {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const ref = useRef(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isEdit, setIsEdit] = useState<boolean>(false);

  useOnClickOutside(ref, () => setIsEdit(false));

  useEffect(() => {
    if (isEdit) textRef.current?.focus();
  }, [isEdit]);

  const cancel = () => {
    setIsEdit(false);
    requestAnimationFrame(() => buttonRef.current?.focus());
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
    <Entry ref={ref} $isEdit={isEdit}>
      {isEdit ? (
        <Form onSubmit={onSubmitHandler} onKeyDown={event => {
          if (event.key === "Escape") cancel();
        }}>
          <CreateTitle htmlFor="new-workspace">New workspace</CreateTitle>
          <IconButton type="button" aria-label="Cancel creation" onClick={cancel}>
            <CardIcon name="close" />
          </IconButton>
          <NameField id="new-workspace" placeholder="Type workspace name ..." ref={textRef} />
          <PrimaryButton>Add new workspace</PrimaryButton>
        </Form>
      ) : (
        <CreateButton ref={buttonRef} onClick={() => setIsEdit(true)}>Create New Workspace</CreateButton>
      )}
    </Entry>
  );
};

export default NewWorkspace;
