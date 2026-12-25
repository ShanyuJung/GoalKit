import { PrimaryButton } from "../../../components/Controls";
import { CreateForm, CreateTitle, NameField } from "../../../components/layout/CollectionStyles";
import { type FormEvent, useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import styled from "styled-components";
import { CardIcon, IconButton } from "../../../components/CardIcon";

const Entry = styled.div`
  position: relative;
  flex: none;
  @media (max-width: 1240px) { position: static; }
`;

const Create = styled(PrimaryButton)`
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  box-shadow: var(--shadow);
  position: relative;
`;

const Form = styled(CreateForm)`
  z-index: 5;
  inset-inline: auto 0;
  width: min(100cqw, 380px);
  @media (max-width: 1240px) { inset-inline: 0 auto; }
  > button:first-of-type { position: absolute; right: 6px; top: 5px; width: 44px; height: 44px; }
  > button:last-child { min-height: 44px; }
  [role="alert"] { color: var(--error); font-size: var(--text-body); }
`;

interface Props {
  onSubmit: (newWorkspaceTitle: string) => void;
}

const NewWorkspace = ({ onSubmit }: Props) => {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const ref = useRef(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [error, setError] = useState("");

  const cancel = () => {
    setIsEdit(false);
    buttonRef.current?.focus();
  };
  useOnClickOutside(ref, () => { if (isEdit) cancel(); });

  const onSubmitHandler = (event: FormEvent) => {
    event.preventDefault();
    const title = textRef.current?.value.trim() ?? "";
    if (!title || title.length > 40) {
      setError("Enter a workspace name between 1 and 40 characters.");
      textRef.current?.focus();
      return;
    }
    onSubmit(title);
    cancel();
  };

  return (
    <Entry ref={ref} onKeyDown={event => {
      if (isEdit && event.key === "Escape" && !event.nativeEvent.isComposing) cancel();
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsEdit(false);
    }}>
      <Create type="button" ref={buttonRef} aria-expanded={isEdit} onClick={() => {
        setError("");
        setIsEdit(!isEdit);
      }}>
        <CardIcon name="plus" />Create New Workspace
      </Create>
      {isEdit && (
        <Form onSubmit={onSubmitHandler}>
          <CreateTitle htmlFor="new-workspace">New workspace</CreateTitle>
          <IconButton type="button" aria-label="Cancel creation" onClick={cancel}>
            <CardIcon name="close" />
          </IconButton>
          <NameField id="new-workspace" placeholder="Type workspace name ..." ref={textRef} autoFocus
            aria-invalid={!!error} aria-describedby={error ? "workspace-error" : undefined}
            onChange={() => setError("")} />
          {error && <span id="workspace-error" role="alert">{error}</span>}
          <PrimaryButton>Add new workspace</PrimaryButton>
        </Form>
      )}
    </Entry>
  );
};

export default NewWorkspace;
