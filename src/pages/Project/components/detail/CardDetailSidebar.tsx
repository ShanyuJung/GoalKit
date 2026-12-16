import { PrimaryButton, TextField } from "../../../../components/Controls";
import { FormEvent, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import DropdownButton from "../../../../components/button/DropdownButton";
import TagsEditor from "./TagsEditor";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import trashIcon from "../../../../assets/trash-svgrepo-com.svg?react";
import toDoIcon from "../../../../assets/checkbox-svgrepo-com.svg?react";
import dateIcon from "../../../../assets/clock-svgrepo-com.svg?react";
import ownerIcon from "../../../../assets/user-svgrepo-com.svg?react";
import tagsIcon from "../../../../assets/tags-svgrepo-com.svg?react";
import { MemberInterface } from "../../../../types";

const Wrapper = styled.div`
  min-width: 0;
  @media (max-width: 720px) { border-top: 1px solid var(--line); padding-top: 20px; }
`;

const ListTitle = styled.div`
  font-size: var(--text-title);
  font-weight: 650;
  line-height: 24px;
  margin-bottom: 8px;
`;

const ButtonList = styled.div`
  display: grid;
  gap: 8px;
`;

const DateIcon = styled(dateIcon)`
  height: 16px;
  width: 16px;
  margin-right: 8px;

  path {
    fill: var(--ink);
  }
`;

const OwnerIcon = styled(ownerIcon)`
  height: 16px;
  width: 16px;
  margin-right: 8px;

  circle {
    fill: var(--muted);
  }

  path {
    fill: var(--muted);
  }
`;

const TrashIcon = styled(trashIcon)`
  height: 16px;
  width: 16px;
  margin-right: 8px;

  path {
    fill: var(--muted);
  }
`;

const ButtonListItem = styled.div`
  min-width: 0;
`;

const CardFeatureButton = styled.button`
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 36px;
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  background: var(--panel);
  color: var(--muted);
  font-size: var(--text-body);
  font-weight: 600;
  cursor: pointer;
  &:hover { color: var(--ink); background: var(--line); }
  line-height: 20px;
`;

const ToDoIcon = styled(toDoIcon)`
  height: 16px;
  width: 16px;
  margin-right: 8px;

  path {
    fill: var(--muted);
  }
`;

const DropdownChildrenWrapper = styled.div`
  width: 100%;
`;

const NewToDoCard = styled.div`
  padding: 12px;
`;

const Form = styled.form`
  display: grid;
  gap: 8px;
`;

const CardLabel = styled.label`
  font-size: var(--text-small);
  font-weight: 600;
`;

const Input = styled(TextField)`
  width: 100%;
`;

const OwnerButtonWrapper = styled.div`
  display: flex;
  flex-direction: column;
  padding: 5px;
  gap: 5px;
  background-color: var(--surface);
`;

const OwnerButton = styled.button`
  width: 100%;
  background-color: var(--tint);
  border: none;
  padding: 5px;
  border-radius: 5px;
  cursor: pointer;
`;

const TagsIcon = styled(tagsIcon)`
  height: 16px;
  width: 16px;
  margin-right: 8px;

  path {
    fill: var(--muted);
  }
`;

interface Props {
  onDelete: (targetCardID: string) => void;
  todoHandler: (titleText: string) => void;
  setIsEditDate: (value: boolean | ((prevVar: boolean) => boolean)) => void;
  members: MemberInterface[];
  addOwnerHandler(id: string): void;
  tagsIDs: string[] | undefined;
  tags: { id: string; colorCode: string; title: string }[] | undefined;
}

const CardDetailSideBar: React.FC<Props> = ({
  onDelete,
  todoHandler,
  setIsEditDate,
  members,
  addOwnerHandler,
  tagsIDs,
  tags,
}) => {
  const todoRef = useRef<HTMLInputElement | null>(null);

  const { workspaceID, projectID, cardID } = useParams();
  const navigate = useNavigate();

  const addTodoListHandler = (event: FormEvent) => {
    event.preventDefault();
    if (todoRef.current?.value.trim()) {
      todoHandler(todoRef.current.value.trim());
      todoRef.current.value = "";
    }
  };

  const checkDeleteCardHandler = () => {
    if (!cardID) return;
    showAlert({
      titleText: "Confirm to delete selected card",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#658da6b4",
      confirmButtonText: "Yes, delete it!",
      confirmButtonColor: "#e74d3ce3",
    }).then((result) => {
      if (result.isConfirmed) {
        onDelete(cardID);
        navigate(`/workspace/${workspaceID}/project/${projectID}`);
      }
    });
  };

  return (
    <Wrapper>
      <ListTitle>Edit Card</ListTitle>
      <ButtonList>
        <ButtonListItem>
          <CardFeatureButton
            onClick={() => {
              setIsEditDate((prevIsEdit) => !prevIsEdit);
            }}
          >
            <DateIcon />
            Edit Date
          </CardFeatureButton>
        </ButtonListItem>
        <DropdownButton logo={<ToDoIcon />} text={"Add Todo List"}>
          <DropdownChildrenWrapper>
            <NewToDoCard>
              <Form onSubmit={addTodoListHandler}>
                <CardLabel htmlFor="toDoInput">Item name</CardLabel>
                <Input type="text" id="toDoInput" required ref={todoRef} />
                <PrimaryButton>Add item</PrimaryButton>
              </Form>
            </NewToDoCard>
          </DropdownChildrenWrapper>
        </DropdownButton>
        <DropdownButton logo={<TagsIcon />} text={"Edit Tags"}>
          <DropdownChildrenWrapper>
            <TagsEditor
              tags={tags}
              tagsIDs={tagsIDs}
            />
          </DropdownChildrenWrapper>
        </DropdownButton>
        <DropdownButton logo={<OwnerIcon />} text={"Add Owners"}>
          <DropdownChildrenWrapper>
            <OwnerButtonWrapper>
              {members?.map((member) => {
                return (
                  <OwnerButton
                    key={`newOwner-${member.uid}`}
                    onClick={() => {
                      addOwnerHandler(member.uid);
                    }}
                  >
                    {member.displayName}
                  </OwnerButton>
                );
              })}
            </OwnerButtonWrapper>
          </DropdownChildrenWrapper>
        </DropdownButton>
        <ButtonListItem>
          <CardFeatureButton onClick={checkDeleteCardHandler}>
            <TrashIcon />
            Delete Card
          </CardFeatureButton>
        </ButtonListItem>
      </ButtonList>
    </Wrapper>
  );
};

export default CardDetailSideBar;
