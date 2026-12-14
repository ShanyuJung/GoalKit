import { ActionButton, Checkbox } from "../../../../components/Controls";
import { DateTimeField, parseSchedule } from "../../../../components/DateTimeField";
import { FormEvent } from "react";
import { useCurrentTime } from "../../../../utils/useCurrentTime";
import { useParams } from "react-router";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import dateIcon from "../../../../assets/clock-svgrepo-com.svg?react";

const Form = styled.form`
  display: flex;
  flex-direction: column;
`;

const TimeWrapper = styled.div`
  margin: 10px;
`;

const TimeTitleWrapper = styled.div`
  display: flex;
  align-items: center;
`;

const TimeTitle = styled.div`
  font-size: 16px;
  font-weight: 900;
`;

const DateIcon = styled(dateIcon)`
  height: 20px;
  width: 20px;
  margin-right: 6px;

  path {
    fill: var(--ink);
  }
`;

const TimeCheckboxWrapper = styled.div`
  margin: 5px;
  display: flex;
  align-items: center;
  width: fit-content;
`;

const TimeLogo = styled(dateIcon)`
  width: 20px;
  line-height: 20px;

  path {
    fill: currentColor;
  }
`;

const TimeCheckboxLabel = styled.label`
  padding: 5px 10px;
  font-size: 14px;
`;

const TimeEditAreaWrapper = styled.div`
  padding: 12px;
  background-color: var(--panel);
  border-radius: 8px;
  form { gap: 12px; }
`;

const TimeLabelWrapper = styled.div<{ colorCode: string }>`
  display: flex;
  align-items: center;
  border-radius: 5px;
  padding-left: 10px;
  color: ${(props) => props.colorCode};
  background: color-mix(in srgb, currentColor 10%, var(--surface));
`;

const ButtonWrapper = styled.div`
  display: flex;
  gap: 8px;
`;

const TimeButton = styled.button`
  width: 80px;
  color: var(--on-accent);
  background-color: var(--accent);
  border: none;
  font-size: 14px;
  border-radius: 8px;
  padding: 8px 12px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background-color: var(--accent-hover);
  }
`;

interface Props {
  curStart: number | undefined;
  curDeadline: number | undefined;
  isComplete: boolean;
  onSubmit(start: number, deadline: number): void;
  onCheck(isChecked: boolean): void;
  todo: { title: string; isDone: boolean; id: string }[];
  isEdit: boolean;
  setIsEdit: (value: boolean) => void;
}

const Time: React.FC<Props> = ({
  curStart,
  curDeadline,
  onSubmit,
  isComplete,
  onCheck,
  todo,
  isEdit,
  setIsEdit,
}) => {
  const now = useCurrentTime();
  const timeCheckboxColor = isComplete
    ? "var(--accent)"
    : curDeadline && curDeadline < now ? "var(--error)" : "var(--apricot)";
  const { cardID } = useParams();

  const submitHandler = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const start = parseSchedule(String(data.get("start")));
    const deadline = parseSchedule(String(data.get("deadline")));
    if (!Number.isFinite(start) || !Number.isFinite(deadline)) {
      showAlert("Invalid date", "Use YYYY-MM-DD HH:mm in UTC.", "warning");
      return;
    }
    if (start >= deadline) {
      showAlert("Invalid range", "Start time must be earlier than the deadline.", "warning");
      return;
    }
    if (start !== curStart || deadline !== curDeadline) onSubmit(start, deadline);
    setIsEdit(false);
  };

  const checkTodoHandler = () => {
    return todo.find((item) => item.isDone === false);
  };

  const onCheckHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
    const isUnDoneTodo = checkTodoHandler();
    if (event.target.checked && !isUnDoneTodo) {
      onCheck(true);
    } else if (event.target.checked && isUnDoneTodo) {
      showAlert(
        "You have undone tasks in your todo list!",
        "Check out all todo before complete task.",
        "warning"
      );
    } else {
      onCheck(false);
    }
  };

  return (
    <TimeWrapper>
      <TimeTitleWrapper>
        <DateIcon />
        <TimeTitle>Date:</TimeTitle>
      </TimeTitleWrapper>
      {curStart !== undefined && curDeadline !== undefined ? (
        <TimeCheckboxWrapper>
          <Checkbox
            id={`time-checkbox-${cardID}`}
            checked={isComplete}
            onChange={onCheckHandler}
          />
          <TimeLabelWrapper colorCode={timeCheckboxColor}>
            <TimeLogo />
            <TimeCheckboxLabel htmlFor={`time-checkbox-${cardID}`}>
              {`${new Date(curStart).toLocaleDateString()} - ${new Date(
                curDeadline
              ).toLocaleDateString()}`}
            </TimeCheckboxLabel>
          </TimeLabelWrapper>
        </TimeCheckboxWrapper>
      ) : null}
      {isEdit && <TimeEditAreaWrapper>
        <Form onSubmit={submitHandler}>
          <DateTimeField label="Start from" name="start" initial={curStart} />
          <DateTimeField label="Deadline" name="deadline" initial={curDeadline} />
          <ButtonWrapper>
            <TimeButton>save</TimeButton>
            <ActionButton
              type="button"
              onClick={() => {
                setIsEdit(false);
              }}
            >
              cancel
            </ActionButton>
          </ButtonWrapper>
        </Form>
      </TimeEditAreaWrapper>}
    </TimeWrapper>
  );
};

export default Time;
