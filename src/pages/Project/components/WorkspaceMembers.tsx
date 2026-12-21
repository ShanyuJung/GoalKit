import styled from "styled-components";
import { MemberInterface } from "../../../types";

const Wrapper = styled.div`
  display: flex;
  margin-left: auto;
  padding-left: 5px;
  align-items: center;
`;
const Badge = styled.span`
  display: inline-flex;
  margin-left: -5px;
  box-shadow: 0 0 0 2px var(--canvas);
  html[data-style="pixel"] & { border-radius: 4px; }
  width: 30px;
  height: 30px;
  border-radius: 50%;
  align-items: center;
  justify-content: center;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 13px;
  font-weight: 600;
  &:nth-child(even) { background: var(--purple); }
`;
const WorkspaceMembers = ({ members }: { members: MemberInterface[] }) => (
  <Wrapper aria-label="Workspace members">
    {members.slice(0, 3).map(member => (
      <Badge key={member.uid} title={member.displayName}>{member.displayName.charAt(0)}</Badge>
    ))}
    {members.length > 3 && <Badge title="More workspace members">+{members.length - 3}</Badge>}
  </Wrapper>
);
export default WorkspaceMembers;
