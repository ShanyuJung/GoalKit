import styled from "styled-components";
import { MemberInterface } from "../../../types";

const Wrapper = styled.div`
  display: flex;
  gap: 4px;
  align-items: center;
`;
const Badge = styled.span`
  display: inline-flex;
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
