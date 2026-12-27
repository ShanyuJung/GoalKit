import { type FormEvent, useRef, useState } from "react";
import styled from "styled-components";
import { ActionButton, PrimaryButton, TextField } from "../../../components/Controls";
import { CardIcon } from "../../../components/CardIcon";

const Create = styled(PrimaryButton)`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  min-height: 44px;
  @media (max-width: 360px) { padding-inline: 12px; }
`;

const Dialog = styled.dialog`
  width: min(400px, 100% - 24px);
  max-height: 92dvh;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  color: var(--ink);
  padding: 20px;
  box-shadow: var(--shadow);
  &::backdrop { background: #10152d99; }
  form { display: grid; gap: 12px; }
  h2 { margin: 0 0 4px; }
  label { font-size: var(--text-body); font-weight: 600; }
  input { width: 100%; min-height: 44px; font-size: 16px; }
  small { color: var(--muted); }
  [role="alert"] { color: var(--error); }
  footer { display: flex; gap: 8px; justify-content: flex-end; margin-top: 6px; }
  button { min-height: 44px; }
`;

interface Props {
  onSubmit: (title: string) => void;
  busy: boolean;
}

export default function NewProject({ onSubmit, busy }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const title = fieldRef.current?.value.trim() ?? "";
    if (!title || title.length > 30) {
      setInvalid(true);
      fieldRef.current?.focus();
      return;
    }
    dialogRef.current?.close();
    onSubmit(title);
  }

  return (
    <>
      <Create type="button" disabled={busy} aria-haspopup="dialog" onClick={() => {
        setInvalid(false);
        fieldRef.current?.form?.reset();
        dialogRef.current?.showModal();
        fieldRef.current?.focus();
      }}>
        <CardIcon name="plus" />New board
      </Create>
      <Dialog ref={dialogRef} aria-labelledby="new-board-title">
        <form onSubmit={submit}>
          <h2 id="new-board-title">New board</h2>
          <label htmlFor="new-board-name">Board name</label>
          <TextField id="new-board-name" ref={fieldRef} aria-invalid={invalid}
            aria-describedby="board-name-hint" onChange={() => setInvalid(false)} />
          <small id="board-name-hint" role={invalid ? "alert" : undefined}>
            {invalid ? "Enter a board name between 1 and 30 characters." : "Up to 30 characters."}
          </small>
          <footer>
            <ActionButton type="button" onClick={() => dialogRef.current?.close()}>Cancel</ActionButton>
            <PrimaryButton type="submit" disabled={busy}>Create board</PrimaryButton>
          </footer>
        </form>
      </Dialog>
    </>
  );
}
