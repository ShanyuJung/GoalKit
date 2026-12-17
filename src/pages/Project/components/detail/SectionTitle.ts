import styled from "styled-components";

export const SectionTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: var(--text-title);
  font-weight: 650;
  line-height: 24px;

  svg { width: 18px; height: 18px; flex: none; }
  svg :is(path, circle) { fill: var(--muted); }
`;
