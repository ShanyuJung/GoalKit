import { Property, PropertyValue } from "./SectionTitle";
import { ActionButton, PrimaryButton } from "../../../../components/Controls";
import { DateTimeField, parseSchedule } from "../../../../components/DateTimeField";
import { FormEvent, useEffect, useId, useRef } from "react";
import { useCurrentTime } from "../../../../utils/useCurrentTime";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import { CardIcon } from "../../../../components/CardIcon";

const dates = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

const Form = styled.form`
  display: flex;
  flex-direction: column;
`;

const TimeEditAreaWrapper = styled.div`
  margin-top: 12px;
  padding: 8px;
  background: var(--canvas);
  border-radius: 10px;
  form { gap: 16px; }
`;

const TimeLabelWrapper = styled.span<{ $color: string }>`
  display: flex;
  align-items: center;
  border-radius: 5px;
  padding: 5px 8px;
  font-weight: 600;
  color: ${(props) => props.$color};
  background: color-mix(in srgb, currentColor 10%, var(--surface));
`;

const ButtonWrapper = styled.div`
  display: flex;
  gap: 8px;
`;

interface Props {
  compact?: boolean;
  curStart: number | undefined;
  curDeadline: number | undefined;
  isComplete: boolean;
  onSubmit(start: number, deadline: number): void;
  isEdit: boolean;
  setIsEdit: (value: boolean) => void;
}

const Time: React.FC<Props> = ({
  compact,
  curStart,
  curDeadline,
  onSubmit,
  isComplete,
  isEdit,
  setIsEdit,
}) => {
  const now = useCurrentTime();
  const dateId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (isEdit) formRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isEdit]);
  const range = curStart !== undefined && curDeadline !== undefined && new Date(curStart) <= new Date(curDeadline)
    ? `${dates.formatRange(curStart, curDeadline)} UTC` : undefined;
  const timeCheckboxColor = isComplete
    ? "var(--accent)"
    : curDeadline && curDeadline < now ? "var(--error)" : "var(--apricot)";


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

  return (
    <div>
      <Property aria-label="Edit Date" aria-describedby={compact ? dateId : undefined}
        aria-expanded={isEdit} onClick={() => setIsEdit(!isEdit)}>
        <CardIcon name="date" /> Date
        {compact && <PropertyValue id={dateId}>{range ?? "Set date"}</PropertyValue>}
        <CardIcon name="down" />
      </Property>
      {!compact && <Property onClick={() => setIsEdit(!isEdit)} aria-expanded={isEdit}>
        {range ? <TimeLabelWrapper $color={timeCheckboxColor}>{range}</TimeLabelWrapper> : "Set date"}
      </Property>}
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
