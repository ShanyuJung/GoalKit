import { Checkbox, PrimaryButton, TextField } from "../../../../components/Controls";
import { FormEvent, useRef, useState } from "react";
import { useParams } from "react-router";
import { ProjectTag, TagAction, saveProjectTag } from "../../projectTags";
import styled from "styled-components";
import { v4 as uuidv4 } from "uuid";
import { showAlert } from "../../../../utils/showAlert";
import editIcon from "../../../../assets/edit-svgrepo-com.svg?react";

const TagSelectorList = styled.div`
  display: grid;
  gap: 8px;
  padding: 12px;
  grid-template-columns: minmax(0, 1fr);
`;

const TagSelectorWrapper = styled.div`
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
`;

const TagLabelWrapper = styled.div<{ colorCode: string }>`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0px 5px;
  flex: 1;
  min-width: 0;
  border-radius: 5px;
  padding: 0px 10px;

  &::before {
    position: absolute;
    content: "";
    width: 100%;
    border-radius: 5px;
    left: 0;
    height: 28px;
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
  flex-shrink: 0;
`;

const TagCheckboxLabel = styled.label`
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  padding: 2px 10px;
  font-size: 14px;
  flex-grow: 1;
  cursor: pointer;
`;

const EditIcon = styled(editIcon)`
  height: 16px;
  width: 16px;
  cursor: pointer;

  path {
    fill: var(--muted);
  }

  &:hover {
    path {
      fill: var(--muted);
    }
  }
`;

const NewTagInputForm = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  margin-top: 8px;
  input + label { margin-top: 4px; }
`;

const NewTagFormLabel = styled.label`
  font-size: var(--text-small);
  font-weight: 600;
`;

const NewTagInput = styled(TextField)`
  width: 100%;
`;

const ColorSelectorWrapper = styled.div`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  margin: 0 0 8px;
`;

const ColorBlock = styled.div<{ colorCode: string; selectColor: string }>`
  background: ${p => p.colorCode};
  outline: ${p => p.selectColor === p.colorCode ? "2px solid var(--ink)" : "none"};
  outline-offset: 1px;
  height: 26px;
  border-radius: 6px;
  cursor: pointer;
  &:hover { box-shadow: inset 0 0 0 2px var(--ink); }
`;

const TagEditBoardWrapper = styled.div`
  padding: 12px;
`;

const TagButtonWrapper = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: 8px;
`;

const DeleteTagButton = styled(PrimaryButton)`
  background: var(--surface);
  color: var(--error);
  border: 1px solid var(--line);
  padding-inline: 8px;
  &:enabled:hover { background: var(--panel); border-color: var(--error); }
`;

const EditBoardTitleWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const EditBoardCancelButton = styled.button`
  cursor: pointer;
  padding: 4px;
  line-height: 20px;
  border: none;
  font-size: 18px;
  background: transparent;
  color: var(--muted);
`;

const EditBoardTitle = styled.div`
  font-size: var(--text-body);
  font-weight: 600;
`;

const TAG_COLOR_LIST = [
  "#7BC86C",
  "#5AAC44",
  "#49852E",
  "#298FCA",
  "#0079BF",
  "#094C72",
  "#F5DD29",
  "#E6C60D",
  "#CCA42B",
  "#29CCE5",
  "#00AECC",
  "#0082A0",
  "#FFAF3F",
  "#E79217",
  "#B4760F",
  "#6DECA9",
  "#4ED583",
  "#49AA54",
  "#EF7564",
  "#CF513D",
  "#DC3535",
  "#FF8ED4",
  "#E568AF",
  "#AE4270",
  "#EDDBF4",
  "#CD8DE5",
  "#A86CC1",
  "#DFE1E6",
  "#C1C7D0",
  "#777777",
];

interface Props {
  tagsIDs: string[] | undefined;
  tags: { id: string; colorCode: string; title: string }[] | undefined;
}

const TagsEditor: React.FC<Props> = ({
  tagsIDs,
  tags,
}) => {
  const newTagRef = useRef<HTMLInputElement>(null);
  const editTagRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectTag, setSelectTag] = useState<ProjectTag | undefined>(undefined);
  const [selectColor, setSelectColor] = useState("#7BC86C");
  const savingRef = useRef(false);
  const { projectID, cardID } = useParams();

  const save = async (action: TagAction) => {
    if (!projectID || savingRef.current) return false;
    savingRef.current = true;
    setIsLoading(true);
    try {
      await saveProjectTag(projectID, action);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      showAlert({ titleText: "Could not save tag changes", text: message, icon: "warning" });
      return false;
    } finally {
      savingRef.current = false;
      setIsLoading(false);
    }
  };

  const tagFormHandler = async (event: FormEvent) => {
    event.preventDefault();
    const input = newTagRef.current;
    const title = input?.value.trim();
    if (!input || !title) return;
    const tag = { id: uuidv4(), title, colorCode: selectColor };
    if (await save({ type: "create", tag }) && newTagRef.current === input && input.value.trim() === title) {
      input.value = "";
    }
  };

  const onChangeHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!cardID) return;
    const { value: tagID, checked } = event.target;
    void save({ type: "assign", cardID, tagID, checked });
  };

  const startEditHandler = (tag: ProjectTag) => {
    if (savingRef.current) return;
    setSelectColor(tag.colorCode);
    setSelectTag(tag);
    setIsEdit(true);
  };

  const stopEditHandler = () => {
    if (savingRef.current) return;
    setIsEdit(false);
    setSelectColor("#7BC86C");
    setSelectTag(undefined);
  };

  const deleteTagHandler = async () => {
    if (selectTag && await save({ type: "delete", tagID: selectTag.id })) stopEditHandler();
  };

  const updateTagHandler = async () => {
    const title = editTagRef.current?.value.trim();
    if (!selectTag || !title) return;

    const changes = {
      ...(title !== selectTag.title ? { title } : {}),
      ...(selectColor !== selectTag.colorCode ? { colorCode: selectColor } : {}),
    };
    if (!Object.keys(changes).length || await save({ type: "edit", tagID: selectTag.id, changes })) {
      stopEditHandler();
    }
  };

  const colorGroup = () => {
    return (
      <ColorSelectorWrapper>
        {TAG_COLOR_LIST.map((item) => {
          return (
            <ColorBlock
              colorCode={item}
              selectColor={selectColor}
              key={`color-block-${item}`}
              onClick={() => {
                setSelectColor(item);
              }}
            />
          );
        })}
      </ColorSelectorWrapper>
    );
  };

  const renderTagSelector = () => {
    return (
      <TagSelectorList>
        {tags &&
          tags.map((tag) => {
            return (
              <TagSelectorWrapper key={tag.id}>
                <Checkbox
                  id={tag.id}
                  name="tags"
                  value={tag.id || ""}
                  onChange={onChangeHandler}
                  disabled={isLoading}
                  checked={tagsIDs?.includes(tag.id) || false}
                />
                <TagLabelWrapper colorCode={tag.colorCode}>
                  <TagPoint colorCode={tag.colorCode} />
                  <TagCheckboxLabel htmlFor={tag.id}>
                    {tag.title}
                  </TagCheckboxLabel>
                </TagLabelWrapper>
                <EditIcon
                  onClick={() => {
                    startEditHandler(tag);
                  }}
                />
              </TagSelectorWrapper>
            );
          })}
        <NewTagInputForm onSubmit={tagFormHandler}>
          <NewTagFormLabel>Tag name:</NewTagFormLabel>
          <NewTagInput type="text" required ref={newTagRef} />
          <NewTagFormLabel>Select color:</NewTagFormLabel>
          {colorGroup()}
          <PrimaryButton disabled={isLoading}>Add tag</PrimaryButton>
        </NewTagInputForm>
      </TagSelectorList>
    );
  };

  const renderTagEditBoard = () => {
    return (
      <TagEditBoardWrapper>
        <EditBoardTitleWrapper>
          <EditBoardCancelButton onClick={stopEditHandler}>
            ←
          </EditBoardCancelButton>
          <EditBoardTitle>Edit </EditBoardTitle>
        </EditBoardTitleWrapper>
        <NewTagInputForm
          onSubmit={(e) => {
            e.preventDefault();
            updateTagHandler();
          }}
        >
          <NewTagFormLabel>Tag name:</NewTagFormLabel>
          <NewTagInput
            type="text"
            ref={editTagRef}
            required
            defaultValue={selectTag?.title}
          />
          <NewTagFormLabel>Select color:</NewTagFormLabel>
          {colorGroup()}
          <TagButtonWrapper>
            <PrimaryButton disabled={isLoading}>Save</PrimaryButton>
            <DeleteTagButton disabled={isLoading} type="button" onClick={deleteTagHandler}>
              Delete Tag
            </DeleteTagButton>
          </TagButtonWrapper>
        </NewTagInputForm>
      </TagEditBoardWrapper>
    );
  };

  return <>{isEdit ? renderTagEditBoard() : renderTagSelector()}</>;
};

export default TagsEditor;
