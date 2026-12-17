import { CardIcon } from "./CardIcon";
import { useId, useRef, useState } from "react";
import styled from "styled-components";
import { ActionButton, TextField } from "./Controls";

const Field = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  label { grid-column: 1 / -1; font-size: 14px; font-weight: 600; }
  input { font-family: var(--mono); padding: 8px; }
  button { padding: 6px 8px; }
`;

const Calendar = styled.div`
  grid-column: 1 / -1;
  background: var(--surface);
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
  font-size: 13px;
  gap: 2px;
  align-items: center;
  strong { grid-column: span 5; }
  && button { min-width: 0; padding: 6px 0; border-color: transparent; color: var(--ink); }
  && button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); }
`;

export function parseSchedule(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return NaN;
  const iso = value.replace(" ", "T") + ":00.000Z";
  const time = Date.parse(iso);
  return Number.isFinite(time) && new Date(time).toISOString() === iso ? time : NaN;
}

export function DateTimeField({ label, name, initial }: {
  label: string;
  name: string;
  initial?: number;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(() => initial === undefined ? "" :
    new Date(initial).toISOString().slice(0, 16).replace("T", " "));
  const [month, setMonth] = useState<Date | null>(null);
  const year = month?.getUTCFullYear() ?? 0;
  const index = month?.getUTCMonth() ?? 0;
  const days = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
  const first = new Date(Date.UTC(year, index, 1)).getUTCDay();

  return (
    <Field>
      <label htmlFor={id}>{label} (UTC)</label>
      <TextField ref={inputRef} id={id} name={name} required placeholder="YYYY-MM-DD HH:mm"
        value={value} onChange={event => setValue(event.target.value)} />
      <ActionButton type="button" aria-label={`Choose ${label} date`} aria-expanded={!!month}
        onClick={() => {
          const parsed = parseSchedule(value);
          setMonth(month ? null : new Date(Number.isFinite(parsed) ? parsed : Date.now()));
        }}>
        <CardIcon name="date" />
      </ActionButton>
      {month && <Calendar role="group" aria-label={`${label} calendar`}>
        <ActionButton type="button" aria-label="Previous month"
          onClick={() => setMonth(new Date(Date.UTC(year, index - 1, 1)))}><span style={{ display: "grid", transform: "rotate(90deg)" }}><CardIcon name="down" /></span></ActionButton>
        <strong aria-live="polite">{month.toISOString().slice(0, 7)}</strong>
        <ActionButton type="button" aria-label="Next month"
          onClick={() => setMonth(new Date(Date.UTC(year, index + 1, 1)))}><span style={{ display: "grid", transform: "rotate(-90deg)" }}><CardIcon name="down" /></span></ActionButton>
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(day => <span key={day}>{day}</span>)}
        {Array.from({ length: days }, (_, offset) => {
          const day = offset + 1;
          const date = new Date(Date.UTC(year, index, day)).toISOString().slice(0, 10);
          return <ActionButton key={date} type="button" aria-label={date}
            style={{ gridColumnStart: offset === 0 ? first + 1 : undefined }}
            aria-pressed={value.startsWith(date)}
            onClick={() => {
              setValue(date + " " + (value.slice(11) || "00:00"));
              setMonth(null);
              inputRef.current?.focus();
              inputRef.current?.setSelectionRange(11, 16);
            }}>{day}</ActionButton>;
        })}
      </Calendar>}
    </Field>
  );
}
