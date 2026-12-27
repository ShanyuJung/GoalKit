import styled from "styled-components";

export const SectionTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: var(--text-title);
  font-weight: 650;
  line-height: 24px;

  svg { flex: none; color: var(--muted); }
`;

export const Property = styled.button`
  display: flex;
  width: 100%;
  gap: 8px;
  align-items: center;
  color: var(--muted);
  padding: 4px 0;
  background: none;
  border: none;
  cursor: pointer;
  font-size: var(--text-small);
  text-align: left;
  &:hover, &[aria-expanded="true"] { color: var(--accent); }
  svg { flex: none; }
  svg:last-child { margin-left: auto; }
  &[aria-expanded="true"] svg:last-child { transform: rotate(180deg); }
  @media (max-width: 720px) {
    min-height: 44px;
    font-weight: 600;
    gap: 6px;
  }
`;

export const PropertyValue = styled.span`
  flex: 1;
  min-width: 0;
  text-align: right;
  color: var(--ink);
  overflow-wrap: anywhere;
  font-size: var(--text-body);
`;
