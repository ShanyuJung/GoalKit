import { TextField } from "../../../../components/Controls";
import { useState } from "react";
import { useParams } from "react-router";
import { CardEdit, updateCard } from "../../updateCard";
import { CardFieldError } from "../../cardFields";
import Description from "./Description";
import Time from "./Time";
import Tags from "./Tags";
import Owners from "./Owners";
import CardDetailSideBar from "./CardDetailSidebar";
import Todo from "./Todo";
import styled from "styled-components";
import { v4 as uuidv4 } from "uuid";
import { showAlert } from "../../../../utils/showAlert";
import cardIcon from "../../../../assets/details-svgrepo-com.svg?react";
import closeIcon from "../../../../assets/close-svgrepo-com.svg?react";
import {
  CardInterface,
  ListInterface,
  MemberInterface,
} from "../../../../types";

const Container = styled.div`
  font-size: var(--text-body);
  line-height: 1.5;
`;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 24px;
`;

const TitleWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 56px 16px 24px;
  border-bottom: 1px solid var(--line);
  @media (max-width: 500px) { padding: 12px 44px 12px 16px; }
`;

const CardLogo = styled(cardIcon)`
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  path { fill: var(--muted); }
`;

const ContainerWrapper = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 248px;
  gap: 28px;
  padding: 24px;
  @media (max-width: 720px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    padding: 16px;
  }
`;

const TitleInput = styled(TextField)`
  flex: 1;
  font-size: clamp(18px, 3vw, 22px);
  line-height: 1.3;
  font-weight: 650;
  letter-spacing: -0.02em;
  border-color: transparent;
  padding: 6px 8px;
  &:hover, &:focus { background: var(--canvas); }
`;

const ErrorText = styled.div`
  width: 100%;
  text-align: center;
  font-size: 20px;
`;

const CloseButton = styled(closeIcon)`
  width: 30px;
  height: 30px;
  position: absolute;
  top: 20px;
  right: 16px;
  cursor: pointer;
  @media (max-width: 500px) { top: 16px; right: 8px; }

  path {
    fill: var(--muted);
  }

  &:hover {
    path {
      fill: var(--ink);
    }
  }
`;

interface Props {
  listsArray: ListInterface[];
  tags?: { id: string; colorCode: string; title: string }[];
  members?: MemberInterface[];
  onDelete: (targetCardID: string) => Promise<boolean>;
  onClose: (value: boolean | ((prevVar: boolean) => boolean)) => void;
  draggingLists?: { listID: string; displayName: string }[] | undefined;
  draggingCards?: { cardID: string; displayName: string }[] | undefined;
}

const initialState: CardInterface = {
  title: "",
  id: "",
};

const CardDetail: React.FC<Props> = ({
  listsArray,
  tags,
  members,
  onDelete,
  onClose,
  draggingCards,
}) => {
  const [isEditDate, setIsEditDate] = useState(false);
  const [titleDraft, setTitleDraft] = useState<{ cardID: string; value: string }>();
  const { projectID, cardID } = useParams();
  const card = listsArray.flatMap(list => list.cards).find(item => item.id === cardID);
  const state = card ?? initialState;
  const ownerInfo = members?.filter(member => card?.owner?.includes(member.uid)) ?? [];

  const saveCard = async (edit: CardEdit) => {
    if (!projectID || !card) return;
    try {
      await updateCard(projectID, card.id, edit);
    } catch (error) {
      const message = error instanceof CardFieldError ? error.message : "Reload the card and try again.";
      showAlert("Failed to update card!", message, "warning");
    }
  };

  const updateTitleHandler = async () => {
    if (!card || titleDraft?.cardID !== card.id) return;
    const newTitle = titleDraft.value.trim();
    if (!newTitle) {
      showAlert(
        "Empty title is not allowed!",
        "Please type something",
        "warning"
      );

    } else if (newTitle.length > 50) {
      showAlert(
        "Invalid card name",
        "Card name must not contain over 50 characters.",
        "warning"
      );
    } else if (newTitle !== state.title) {
      await saveCard(() => ({ title: newTitle }));
    }
    setTitleDraft(draft => draft === titleDraft ? undefined : draft);
  };

  const updateDescriptionHandler = (text: string) => {
    if (!card) return;
    void saveCard(() => ({ description: text }));
  };

  const updateTimeHandler = (curStart: number, curDeadline: number) => {
    if (!card) return;
    const newTime = { start: curStart, deadline: curDeadline };
    void saveCard(() => ({ time: newTime }));
  };

  const addOwnerHandler = (ownerID: string) => {
    void saveCard(latest => latest.owner?.includes(ownerID)
      ? {}
      : { owner: [...(latest.owner ?? []), ownerID] });
  };

  const removeOwnerHandler = (ownerID: string) => {
    void saveCard(latest => ({ owner: latest.owner?.filter(id => id !== ownerID) ?? [] }));
  };

  const completeTaskHandler = (isChecked: boolean) => {
    if (!card) return;
    void saveCard(() => ({ complete: isChecked }));
  };

  const addNewTodoHandler = (titleText: string) => {
    const todo = { id: uuidv4(), title: titleText, isDone: false };
    const start = Date.now();
    void saveCard(latest => ({
      todo: [...(latest.todo ?? []), todo],
      ...(!latest.time?.start || !latest.time.deadline
        ? { time: { start, deadline: start + 86400000 } }
        : {}),
    }));
  };

  const deleteTodoHandler = (todoID: string) => {
    void saveCard(latest => ({ todo: latest.todo?.filter(item => item.id !== todoID) ?? [] }));
  };

  const completeTodoHandler = (isChecked: boolean, id: string) => {
    void saveCard(latest => ({
      todo: latest.todo?.map(item => item.id === id ? { ...item, isDone: isChecked } : item) ?? [],
    }));
  };

  const deleteCardHandler = async (targetCardID: string) => {
    const checkIsDraggingHandler = () => {
      if (!draggingCards) return false;

      const draggingCardsID = draggingCards?.map((cards) => cards.cardID);
      if (draggingCardsID.includes(targetCardID)) {
        showAlert(
          "Warning!",
          "Selected card is dragging by other user, deleting failed.",
          "warning"
        );
        return true;
      }

      return false;
    };

    const isDeleteValid = checkIsDraggingHandler();
    if (isDeleteValid) return;

    if (await onDelete(targetCardID)) {
      showAlert("Deleted!", "Selected card has been deleted.", "success");
    }
  };

  const renderCardInfo = () => {
    if (state.id === "") return null;

    return (
      <Wrapper>
        <Description
          onSubmit={updateDescriptionHandler}
          text={state.description || ""}
        />
        <Time
          curStart={state.time?.start}
          curDeadline={state.time?.deadline}
          isComplete={state.complete || false}
          onSubmit={updateTimeHandler}
          onCheck={completeTaskHandler}
          todo={state.todo || []}
          isEdit={isEditDate}
          setIsEdit={setIsEditDate}
        />
        <Todo
          todo={state.todo || []}
          onCheck={completeTodoHandler}
          onDelete={deleteTodoHandler}
        />
        <Tags tagsIDs={state.tagsIDs} tags={tags} />
        <Owners
          ownerInfo={ownerInfo || []}
          removeOwnerHandler={removeOwnerHandler}
        />
      </Wrapper>
    );
  };

  if (!card) {
    return (
      <Container>
        <ErrorText>Card is deleted or not exist.</ErrorText>
        <CloseButton
          onClick={() => {
            onClose(false);
          }}
        />
      </Container>
    );
  }

  return (
    <Container>
      <CloseButton
        onClick={() => {
          onClose(false);
        }}
      />
      <TitleWrapper>
        <CardLogo />
        <TitleInput
          type="text"
          value={titleDraft?.cardID === card.id ? titleDraft.value : state.title}
          onChange={event => setTitleDraft({ cardID: card.id, value: event.target.value })}
          onBlur={updateTitleHandler}
        />
      </TitleWrapper>
      <ContainerWrapper>
        {renderCardInfo()}
        <CardDetailSideBar
          onDelete={deleteCardHandler}
          todoHandler={addNewTodoHandler}
          setIsEditDate={setIsEditDate}
          members={members || []}
          addOwnerHandler={addOwnerHandler}
          tagsIDs={state.tagsIDs}
          tags={tags}
        />
      </ContainerWrapper>
    </Container>
  );
};

export default CardDetail;
