import { SectionTitle } from "./SectionTitle";
import { PixelCheckbox as Checkbox } from "./PixelCheckbox";
import { TextField, PrimaryButton } from "../../../../components/Controls";
import { useState } from "react";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import { CardIcon, IconButton } from "../../../../components/CardIcon";

const ProgressbarWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
`;

const ProgressbarText = styled.div`
  font: 600 var(--text-small)/20px var(--mono);
  color: var(--accent);
`;

const Progressbar = styled.div`
  height: 6px;
  margin: 0px 3px;
  flex-grow: 1;
  background-color: var(--line);
  border-radius: 3px;
  overflow: hidden;
`;

const ProgressbarContent = styled.div<{ progress: string }>`
  height: 6px;
  width: ${(props) => props.progress};
  background-color: var(--accent);
  border-radius: 3px;
  transition: width 0.3s;
`;

const TodoListWrapper = styled.div`
  display: flex;
  flex-direction: column;
`;

const TodoWrapper = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 36px;
  input { margin: 0; }
  input:checked + label { color: var(--muted); text-decoration: line-through; }
  &:hover { background: var(--canvas); }
`;

const TodoLabel = styled.label`
  padding-block: 6px;
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  cursor: pointer;
`;

const Add = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  color: var(--accent);
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: var(--text-small);
  font-weight: 600;
  padding: 6px 0;
  @media (max-width: 808px) { min-height: 44px; }
  svg { color: inherit; }
`;

const Form = styled.form`
  display: grid;
  gap: 8px;
  margin-bottom: 12px;
  grid-template-columns: minmax(0, 1fr) auto;
  label { grid-column: 1 / -1; font-size: var(--text-small); }
`;

interface Props {
  onAdd(title: string): void;
  todo: { title: string; isDone: boolean; id: string }[];
  onCheck: (isChecked: boolean, id: string) => void;
  onDelete: (todoID: string) => void;
}

const Todo: React.FC<Props> = ({ todo, onCheck, onDelete, onAdd }) => {
  const [adding, setAdding] = useState(false);

  const onCheckHandler = (
    event: React.ChangeEvent<HTMLInputElement>,
    id: string
  ) => {
    if (event.target.checked) {
      onCheck(true, id);
    } else {
      onCheck(false, id);
    }
  };

  const onDeleteHandler = (todoID: string) => {
    showAlert({
      titleText: "Confirm to remove selected task from todo list.",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, remove it!",
    }).then((result) => {
      if (result.isConfirmed) {
        onDelete(todoID);
        showAlert("Removed!", "Selected task has been removed.", "success");
      }
    });
  };

  const done = todo.filter(item => item.isDone).length;
  const progress = todo.length ? Math.round(done / todo.length * 100) : 0;

  return (
    <div>
      <SectionTitle>
        <CardIcon name="todo" />
        <span>To Do List</span>
        <Add aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <CardIcon name={adding ? "close" : "plus"} />{adding ? "Cancel" : "Add task"}
        </Add>
      </SectionTitle>
      {adding && <Form onSubmit={event => {
        event.preventDefault();
        const input = event.currentTarget.elements.namedItem("task") as HTMLInputElement;
        if (!input.value.trim()) return;
        onAdd(input.value.trim());
        input.value = "";
        input.focus();
      }}>
        <label htmlFor="toDoInput">Item name</label>
        <TextField name="task" id="toDoInput" required autoFocus />
        <PrimaryButton>Add item</PrimaryButton>
      </Form>}
      {todo.length > 0 && <ProgressbarWrapper>
        <ProgressbarText>{`${progress}%`}</ProgressbarText>
        <Progressbar>
          <ProgressbarContent progress={`${progress}%`} />
        </Progressbar>
      </ProgressbarWrapper>}
      <TodoListWrapper>
        {todo.map(({ id, isDone, title }) => {
          return (
            <TodoWrapper key={id}>
              <Checkbox
                id={`todo-${id}`}
                checked={isDone}
                onChange={(e) => {
                  onCheckHandler(e, id);
                }}
              />
              <TodoLabel htmlFor={`todo-${id}`}>{title}</TodoLabel>
              <IconButton aria-label={`Remove ${title}`} onClick={() => onDeleteHandler(id)}>
                <CardIcon name="close" />
              </IconButton>
            </TodoWrapper>
          );
        })}
      </TodoListWrapper>
    </div>
  );
};

export default Todo;
