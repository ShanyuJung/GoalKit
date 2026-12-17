import styled from "styled-components";

const TagList = styled.span`
  display: flex;
  flex-wrap: wrap;
  min-width: 0;
  gap: 8px;
`;

const TagWrapper = styled.span<{ colorCode: string }>`
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  width: fit-content;
  min-width: 60px;
  max-width: 100%;
  white-space: nowrap;
  text-overflow: ellipsis;
  height: 26px;
  padding: 4px 8px;
  border-radius: 5px;
  cursor: pointer;

  &::before {
    position: absolute;
    content: "";
    left: 0px;
    width: 100%;
    border-radius: 5px;
    height: 26px;
    background-color: ${(props) => props.colorCode};
    z-index: -1;
    opacity: 0.4;
  }

  &:hover {
    &::before {
      opacity: 0.7;
    }
  }
`;

const TagPoint = styled.span<{ colorCode: string }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: ${(props) => props.colorCode};
  margin-right: 10px;
  flex-shrink: 0;
`;

const Tag = styled.span`
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-small);
`;

interface Props {
  tagsIDs: string[] | undefined;
  tags: { id: string; colorCode: string; title: string }[] | undefined;
}

const Tags: React.FC<Props> = ({ tagsIDs, tags }) => {
  const selected = tags?.filter(tag => tagsIDs?.includes(tag.id));
  if (!selected?.length) return <>Add tags</>;
  return (
    <TagList>
      {selected.map(tag => (
        <TagWrapper key={tag.id} colorCode={tag.colorCode}>
          <TagPoint colorCode={tag.colorCode} />
          <Tag>{tag.title}</Tag>
        </TagWrapper>
      ))}
    </TagList>
  );
};

export default Tags;
