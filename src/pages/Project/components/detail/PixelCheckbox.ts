import styled from "styled-components";
import { Checkbox } from "../../../../components/Controls";

export const PixelCheckbox = styled(Checkbox)`
  margin: 0;
  border-width: 2px;
  border-radius: 2px;
  &:checked::after {
    width: 3px;
    height: 3px;
    border: none;
    background: var(--on-accent);
    transform: translate(-5px, -1px);
    box-shadow: 2px 2px var(--on-accent), 4px 4px var(--on-accent),
      6px 2px var(--on-accent), 8px 0 var(--on-accent), 10px -2px var(--on-accent);
  }
`;
