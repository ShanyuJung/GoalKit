import styled from "styled-components";

const Select = styled.select`
  margin-left: auto;
  margin-right: 16px;
  border-radius: 6px;
  border: 1px solid var(--line);
  height: 38px;
  padding: 0 10px;
  font-size: 14px;
  cursor: pointer;
  @media (max-width: 420px) {
    margin-right: 8px;
    padding: 0 4px;
  }
`;

export default function ThemeSelect() {
  const root = document.documentElement;
  return (
    <Select
      aria-label="Theme"
      defaultValue={root.dataset.theme || "auto"}
      onChange={event => {
        const theme = event.currentTarget.value;
        root.dataset.theme = theme;
        try {
          localStorage.setItem("goalkit.theme", theme);
        } catch {
          // 封鎖本機儲存時，本頁仍可切換主題。
        }
      }}
    >
      <option value="auto">Auto</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </Select>
  );
}
