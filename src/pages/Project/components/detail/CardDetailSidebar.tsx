import { TextField } from "../../../../components/Controls";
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
  width: 250px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
`;

const ListTitle = styled.div`
  font-size: 18px;
  font-weight: 600;
  color: var(--ink);
`;

const ButtonList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
`;

const DateIcon = styled(dateIcon)`
  height: 16px;
  width: 16px;
  margin-right: 10px;

  path {
    fill: var(--ink);
  }
`;

const OwnerIcon = styled(ownerIcon)`
  height: 16px;
  width: 16px;
  margin-right: 10px;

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
  margin-right: 10px;

  path {
    fill: var(--muted);
  }
`;

const ButtonListItem = styled.div`
  height: 30px;
`;

const CardFeatureButton = styled.button`
  height: 30px;
  width: 100%;
  display: flex;
  align-items: center;
  font-size: 16px;
  padding: 5px 10px;
  border: none;
  color: var(--muted);
  background-color: var(--panel);
  cursor: pointer;
  font-weight: 600;

  &:hover {
    color: var(--ink);
    background-color: var(--line);
  }
`;

const ToDoIcon = styled(toDoIcon)`
  height: 16px;
  width: 16px;
  margin-right: 10px;

  path {
    fill: var(--muted);
  }
`;

const DropdownChildrenWrapper = styled.div`
  width: 100%;
`;

const NewToDoCard = styled.div`
  width: 100%;
  padding: 5px 10px;
  background-color: var(--surface);
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
`;

const CardLabel = styled.label`
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  border-bottom: 1px solid var(--line);
  margin-bottom: 10px;
`;

const Input = styled(TextField)`
  height: 36px;
  border: 1px solid var(--edge);
  border-radius: 5px;
  font-size: 16px;
  font-weight: 600;
  padding-left: 5px;
`;

const Button = styled.button`
  color: var(--on-accent);
  background-color: var(--accent);
  border: none;
  margin: 10px;
  font-size: 16px;
  width: 100%;
  border-radius: 5px;
  margin: 10px 0px;
  padding: 5px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background-color: var(--accent-hover);
  }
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
  margin-right: 10px;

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
                <CardLabel htmlFor="toDoInput">Add Todo List</CardLabel>
                <Input type="text" id="toDoInput" required ref={todoRef} />
                <Button>Add to do</Button>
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
