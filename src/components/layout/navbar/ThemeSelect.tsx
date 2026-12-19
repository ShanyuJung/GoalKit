import styled from "styled-components";

const modes = [
  { value: "auto", label: "Auto", icon: <path d="M3 4h18v13H3z M12 17v4 M8 21h8" /> },
  { value: "light", label: "Light", icon: <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
  </> },
  { value: "dark", label: "Dark", icon: <path d="M20.6 14.4A9 9 0 0 1 9.6 3.4a9 9 0 1 0 11 11Z" /> },
];

const Switch = styled.div`
  margin: 0 16px 0 10px;
  display: flex;
  padding: 3px;
  gap: 2px;
  border-radius: var(--card-radius);
  border: 1px solid var(--line);
  background: var(--panel);

  label { position: relative; }
  input {
    position: absolute;
    inset: 0;
    margin: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  span {
    display: flex;
    gap: 7px;
    align-items: center;
    justify-content: center;
    height: 34px;
    padding: 0 12px;
    border-radius: var(--control-radius);
    color: var(--muted);
    font-size: 14px;
    font-weight: 500;
  }
  input:hover + span { background: var(--surface); color: var(--ink); }
  input:checked + span {
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: var(--shadow);
  }
  input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
  @media (prefers-reduced-motion: no-preference) {
    span { transition: color 150ms, background-color 150ms; }
  }
  @media (max-width: 620px) {
    margin-inline: 5px 8px;
    span { width: 38px; height: 38px; padding: 0; }
    b { display: none; }
  }
  @media (max-width: 370px) {
    span { width: 32px; }
  }
`;

function setTheme(value: string) {
  document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem("goalkit.theme", value);
  } catch {
    // 封鎖本機儲存時，本頁仍可切換主題。
  }
}

export default function ThemeSelect() {
  const current = document.documentElement.dataset.theme || "auto";
  return (
    <Switch role="radiogroup" aria-label="Theme">
      {modes.map(({ value, label, icon }) => (
        <label key={value} title={label}>
          <input
            type="radio"
            name="theme"
            aria-label={label}
            value={value}
            defaultChecked={current === value}
            onChange={() => setTheme(value)}
          />
          <span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {icon}
            </svg>
            <b>{label}</b>
          </span>
        </label>
      ))}
    </Switch>
  );
}
