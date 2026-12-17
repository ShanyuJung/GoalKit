import { SectionTitle } from "./SectionTitle";
import styled from "styled-components";
import TagsIcon from "../../../../assets/tags-svgrepo-com.svg?react";

const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const TagWrapper = styled.div<{ colorCode: string }>`
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  width: fit-content;
  min-width: 60px;
  max-width: 220px;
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

const TagPoint = styled.div<{ colorCode: string }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: ${(props) => props.colorCode};
  margin-right: 10px;
  flex-shrink: 0;
`;

const Tag = styled.div`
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
  if (!tags?.some(tag => tagsIDs?.includes(tag.id))) return null;
  return (
    <div>
      <SectionTitle>
        <TagsIcon />
        <span>Tags</span>
      </SectionTitle>
      <TagList>
        {tagsIDs &&
          tags &&
          tags.map((tag) => {
            if (tagsIDs?.includes(tag.id)) {
              return (
                <TagWrapper key={tag.id} colorCode={tag.colorCode}>
                  <TagPoint colorCode={tag.colorCode} />
                  <Tag>{tag.title}</Tag>
                </TagWrapper>
              );
            }
          })}
      </TagList>
    </div>
  );
};

export default Tags;
