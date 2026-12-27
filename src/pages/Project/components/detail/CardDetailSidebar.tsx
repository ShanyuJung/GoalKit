import { useId, useState } from "react";
import styled from "styled-components";
import { MemberInterface } from "../../../../types";
import { CardIcon, IconButton } from "../../../../components/CardIcon";
import { Property, PropertyValue } from "./SectionTitle";
import TagsEditor from "./TagsEditor";
import Tags from "./Tags";

const Sidebar = styled.aside`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 22px 20px;
  border-left: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel) 58%, var(--surface));
  @media (max-width: 720px) {
    border: none;
    border-bottom: 1px solid var(--line);
    padding: 8px 16px 0;
    gap: 0;
    > div { border-top: 1px solid var(--line); }
    > label {
      grid-template-columns: 30% minmax(0, 1fr);
      padding-bottom: 8px;
      svg, select { grid-area: 1 / 2; }
      select { min-height: 40px; }
    }
    ${PropertyValue}[title] { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  }
`;

const Editor = styled.div`
  margin-top: 8px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
`;

const Member = styled.button`
  display: flex;
  gap: 8px;
  padding: 8px;
  align-items: center;
  text-align: left;
  width: 100%;
  overflow-wrap: anywhere;
  background: transparent;
  border: none;
  cursor: pointer;
  &:hover { background: var(--tint); }
  svg { flex: none; color: var(--accent); }
`;

const Assigned = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
  padding-left: 8px;
  min-height: 40px;
  overflow-wrap: anywhere;
`;

const Avatar = styled.span`
  flex: none;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  background: var(--tint);
  color: var(--accent);
  border-radius: 50%;
`;

interface Props {
  compact?: boolean;
  children: React.ReactNode;
  members: MemberInterface[];
  owners: string[];
  addOwnerHandler(id: string): void;
  removeOwnerHandler(id: string): void;
  tagsIDs: string[] | undefined;
  tags: { id: string; colorCode: string; title: string }[] | undefined;
}

export default function CardDetailSidebar({
  children, members, owners, addOwnerHandler, removeOwnerHandler, tagsIDs, tags, compact,
}: Props) {
  const [open, setOpen] = useState<"owners" | "tags" | null>(null);
  const assigned = members.filter(member => owners.includes(member.uid));
  const selectedTags = tags?.filter(tag => tagsIDs?.includes(tag.id)) ?? [];
  const ownerId = useId();
  const tagsId = useId();
  const owner = assigned[0]?.displayName || (owners.length ? "Member " + owners[0].slice(0, 6) : "Unassigned");
  const tag = selectedTags[0]?.title ?? "Add tags";
  return (
    <Sidebar>
      {children}
      <div>
        <Property aria-label="Add Owners" aria-expanded={open === "owners"} aria-describedby={compact ? ownerId : undefined}
          onClick={() => setOpen(open === "owners" ? null : "owners")}>
          <CardIcon name="owner" /> Owner
          {compact && <>
            <PropertyValue id={ownerId} title={owner}>{owner}</PropertyValue>
            {owners.length > 1 && <strong>+{owners.length - 1}</strong>}
          </>}
          <CardIcon name="down" />
        </Property>
        {!compact && assigned.length === 0 && <Member onClick={() => setOpen("owners")}>Unassigned</Member>}
        {!compact && assigned.map(member => (
          <Assigned key={member.uid}>
            <Avatar>{member.displayName.charAt(0)}</Avatar>{member.displayName}
            <IconButton aria-label={`Remove ${member.displayName}`} onClick={() => removeOwnerHandler(member.uid)}>
              <CardIcon name="close" />
            </IconButton>
          </Assigned>
        ))}
        {open === "owners" && <Editor>
          {!members.length && <p role="status">No members available.</p>}
          {members.map(member => {
            const active = owners.includes(member.uid);
            return <Member key={member.uid} aria-pressed={active}
              onClick={() => active ? removeOwnerHandler(member.uid) : addOwnerHandler(member.uid)}>
              {member.displayName}{active && <CardIcon name="check" />}
            </Member>;
          })}
        </Editor>}
      </div>
      <div>
        <Property aria-label="Edit Tags" aria-expanded={open === "tags"} aria-describedby={compact ? tagsId : undefined}
          onClick={() => setOpen(open === "tags" ? null : "tags")}>
          <CardIcon name="tag" /> Tags
          {compact && <>
            <PropertyValue id={tagsId} title={tag}>{tag}</PropertyValue>
            {selectedTags.length > 1 && <strong>+{selectedTags.length - 1}</strong>}
          </>}
          <CardIcon name="down" />
        </Property>
        {open === "tags" ? <Editor><TagsEditor tags={tags} tagsIDs={tagsIDs} /></Editor> :
          !compact && <Member onClick={() => setOpen("tags")}>
            <Tags tags={tags} tagsIDs={tagsIDs} />
          </Member>}
      </div>
    </Sidebar>
  );
}
