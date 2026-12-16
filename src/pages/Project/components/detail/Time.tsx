import { SectionTitle } from "./SectionTitle";
import { ActionButton, Checkbox, PrimaryButton } from "../../../../components/Controls";
import { DateTimeField, parseSchedule } from "../../../../components/DateTimeField";
import { FormEvent, useEffect, useRef } from "react";
import { useCurrentTime } from "../../../../utils/useCurrentTime";
import { useParams } from "react-router";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import DateIcon from "../../../../assets/clock-svgrepo-com.svg?react";

const Form = styled.form`
  display: flex;
  flex-direction: column;
`;

const TimeCheckboxWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  input { margin: 0; }
`;

const TimeLogo = styled(DateIcon)`
  width: 20px;
  line-height: 20px;

  path {
    fill: currentColor;
  }
`;

const TimeCheckboxLabel = styled.label`
  padding: 6px 8px;
  font-size: var(--text-small);
  cursor: pointer;
`;

const TimeEditAreaWrapper = styled.div`
  margin-top: 12px;
  padding: 12px;
  background: var(--canvas);
  border-radius: 10px;
  form { gap: 16px; }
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
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (isEdit) formRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isEdit]);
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
    <div>
      <SectionTitle>
        <DateIcon />
        <span>Date</span>
      </SectionTitle>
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
        <Form ref={formRef} onSubmit={submitHandler}>
          <DateTimeField label="Start from" name="start" initial={curStart} />
          <DateTimeField label="Deadline" name="deadline" initial={curDeadline} />
          <ButtonWrapper>
            <PrimaryButton>Save</PrimaryButton>
            <ActionButton
              type="button"
              onClick={() => {
                setIsEdit(false);
              }}
            >
              Cancel
            </ActionButton>
          </ButtonWrapper>
        </Form>
      </TimeEditAreaWrapper>}
    </div>
  );
};

export default Time;
