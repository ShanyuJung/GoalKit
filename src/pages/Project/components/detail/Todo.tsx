import { SectionTitle } from "./SectionTitle";
import { Checkbox } from "../../../../components/Controls";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import ToDoIcon from "../../../../assets/checkbox-svgrepo-com.svg?react";
import closeIcon from "../../../../assets/close-svgrepo-com.svg?react";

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

const CloseButton = styled(closeIcon)`
  width: 20px;
  height: 20px;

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
  todo: { title: string; isDone: boolean; id: string }[];
  onCheck: (isChecked: boolean, id: string) => void;
  onDelete: (todoID: string) => void;
}

const Todo: React.FC<Props> = ({ todo, onCheck, onDelete }) => {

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

  if (todo.length === 0) {
    return null;
  }
  const progress = Math.round(todo.filter(item => item.isDone === true).length / todo.length * 100);

  return (
    <div>
      <SectionTitle>
        <ToDoIcon />
        <span>To Do List</span>
      </SectionTitle>
      <ProgressbarWrapper>
        <ProgressbarText>{`${progress}%`}</ProgressbarText>
        <Progressbar>
          <ProgressbarContent progress={`${progress}%`} />
        </Progressbar>
      </ProgressbarWrapper>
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
              <CloseButton
                onClick={() => {
                  onDeleteHandler(id);
                }}
              />
            </TodoWrapper>
          );
        })}
      </TodoListWrapper>
    </div>
  );
};

export default Todo;
