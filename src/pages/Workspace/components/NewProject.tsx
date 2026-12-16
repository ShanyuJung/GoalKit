import { PrimaryButton } from "../../../components/Controls";
import { CreateTile, CreateButton, CreateForm, CreateTitle, NameField } from "../../../components/layout/CollectionStyles";
import React, { useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import closeIcon from "../../../assets/close-svgrepo-com.svg?react";

const CloseButton = styled(closeIcon)`
  width: 26px;
  height: 26px;
  position: absolute;
  top: 14px;
  right: 12px;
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

const NewProject = ({ onSubmit }: Props) => {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const ref = useRef(null);
  const [isEdit, setIsEdit] = useState<boolean>(false);

  useOnClickOutside(ref, () => setIsEdit(false));

  const editHandler = () => {
    setIsEdit((prevIsEdit) => !prevIsEdit);
  };

  const onSubmitHandler = (event: React.FormEvent) => {
    event.preventDefault();
    if (!textRef.current?.value.trim()) {
      showAlert(
        "Invalid Project name",
        "Project name must contain at least one characters.",
        "warning"
      );
      return;
    }
    if (textRef.current.value.trim().length > 30) {
      showAlert(
        "Invalid project name",
        "Project name must not contain over 30 characters.",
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
      <CreateButton onClick={editHandler}>Create New Project</CreateButton>
      {isEdit && (
        <CreateForm onSubmit={onSubmitHandler}>
          <CreateTitle htmlFor="new-project">New project</CreateTitle>
          <CloseButton onClick={() => setIsEdit(false)} />
          <NameField id="new-project" placeholder="Type project name ..." ref={textRef} />
          <PrimaryButton>Add new project</PrimaryButton>
        </CreateForm>
      )}
    </CreateTile>
  );
};

export default NewProject;
