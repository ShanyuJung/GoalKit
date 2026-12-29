import { TextField } from "../../../../components/Controls";
import StyleSelect from "../../../../components/layout/navbar/StyleSelect";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { CardEdit, updateCard } from "../../updateCard";
import { CardFieldError } from "../../cardFields";
import Description from "./Description";
import Time from "./Time";
import { useOnClickOutside } from "../../../../utils/hooks";
import { CardIcon, IconButton } from "../../../../components/CardIcon";
import { PixelCheckbox } from "./PixelCheckbox";
import CardDetailSideBar from "./CardDetailSidebar";
import { PrioritySelect } from "../Priority";
import Todo from "./Todo";
import Comments from "./Comments";
import type { BoardComments } from "../../useBoardComments";
import styled from "styled-components";
import { v4 as uuidv4 } from "uuid";
import { showAlert } from "../../../../utils/showAlert";
import {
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
  padding: 20px 26px 26px;
  @media (max-width: 720px) { padding: 0 16px 16px; gap: 16px; }
`;

const Header = styled.div`
  padding: 14px 20px 14px 26px;
  border-bottom: 1px solid var(--line);
  @media (max-width: 720px) { padding: 10px 12px 10px 16px; }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-small);
  overflow-wrap: anywhere;
  @media (max-width: 808px) {
    ${IconButton} { width: 44px; height: 44px; }
  }
`;

const Menu = styled.div`
  position: relative;
  flex: none;
`;

const Delete = styled.button`
  position: absolute;
  z-index: 2;
  top: 100%;
  right: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  font-size: var(--text-body);
  border-radius: 8px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  color: var(--error);
  cursor: pointer;
  &:hover { background: var(--canvas); }
`;

const ContainerWrapper = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 276px;
  @media (max-width: 720px) { grid-template-columns: minmax(0, 1fr); }
`;

function useCompactCard() {
  const [media] = useState(() => window.matchMedia?.("(max-width: 720px)"));
  const [compact, setCompact] = useState(media?.matches ?? false);
  useEffect(() => {
    if (!media) return;
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [media]);
  return compact;
}

const TitleInput = styled(TextField)`
  flex: 1;
  min-width: 0;
  color: var(--ink);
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

interface Props {
  comments?: BoardComments;
  userID?: string;
  listsArray: ListInterface[];
  tags?: { id: string; colorCode: string; title: string }[];
  members?: MemberInterface[];
  onDelete: (targetCardID: string) => Promise<boolean>;
  onClose: (value: boolean | ((prevVar: boolean) => boolean)) => void;
  draggingLists?: { listID: string; displayName: string }[] | undefined;
  draggingCards?: { cardID: string; displayName: string }[] | undefined;
}

const CardDetail: React.FC<Props> = ({
  userID,
  comments,
  listsArray,
  tags,
  members,
  onDelete,
  onClose,
  draggingCards,
}) => {
  const compact = useCompactCard();
  const [isEditDate, setIsEditDate] = useState(false);
  const [titleDraft, setTitleDraft] = useState<{ cardID: string; value: string }>();
  const { projectID, cardID } = useParams();
  const [actions, setActions] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useOnClickOutside(menuRef, () => setActions(false));
  const list = listsArray.find(list => list.cards.some(item => item.id === cardID));
  const card = list?.cards.find(item => item.id === cardID);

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
    } else if (newTitle !== card.title) {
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
    if (isChecked && card.todo?.some(item => !item.isDone)) {
      showAlert("Unfinished tasks", "Finish all tasks before completing the card.", "warning");
      return;
    }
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

    setActions(false);
    const result = await showAlert({
      titleText: "Confirm to delete selected card",
      text: "This card and its comments will be permanently deleted.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
    });
    if (result.isConfirmed && await onDelete(targetCardID)) {
      onClose(false);
      showAlert("Deleted!", "Selected card has been deleted.", "success");
    }
  };

  const close = <IconButton aria-label="Close card" onClick={() => onClose(false)}>
    <CardIcon name="close" />
  </IconButton>;

  if (!card) return <Row><ErrorText>Card is deleted or not exist.</ErrorText>{close}</Row>;

  const discussion = projectID && comments && userID && (
    <Comments key={card.id} projectID={projectID} compact={compact}
      cardID={card.id} userID={userID} members={members ?? []} comments={comments} />
  );
  const properties = (
    <CardDetailSideBar key="properties" compact={compact}
      owners={card.owner ?? []}
      members={members ?? []}
      addOwnerHandler={addOwnerHandler}
      removeOwnerHandler={removeOwnerHandler}
      tagsIDs={card.tagsIDs}
      tags={tags}
    >
      <PrioritySelect value={card.priority} onChange={priority => void saveCard(() => ({ priority }))} />
      <Time compact={compact} curStart={card.time?.start} curDeadline={card.time?.deadline}
        isComplete={!!card.complete} onSubmit={updateTimeHandler}
        isEdit={isEditDate} setIsEdit={setIsEditDate} />
    </CardDetailSideBar>
  );

  return (
    <Container>
      <Header>
        <Row>
          <span style={{ color: "var(--apricot)" }}>■</span>{list?.title}
          <StyleSelect compact />
          <Menu ref={menuRef} onKeyDown={event => {
            if (event.key === "Escape" && actions) {
              event.stopPropagation();
              setActions(false);
              menuRef.current?.querySelector("button")?.focus();
            }
          }}>
            <IconButton aria-label="Card actions" aria-expanded={actions} onClick={() => setActions(!actions)}>
              <CardIcon name="more" />
            </IconButton>
            {actions && <Delete onClick={() => deleteCardHandler(card.id)}>
              <CardIcon name="trash" /> Delete Card
            </Delete>}
          </Menu>
          {close}
        </Row>
        <Row>
          <PixelCheckbox aria-label="Complete card" checked={!!card.complete}
            onChange={event => completeTaskHandler(event.target.checked)} />
          <TitleInput
            aria-label="Card title"
            type="text"
            value={titleDraft?.cardID === card.id ? titleDraft.value : card.title}
            onChange={event => setTitleDraft({ cardID: card.id, value: event.target.value })}
            onBlur={updateTitleHandler}
          />
        </Row>
      </Header>
      <ContainerWrapper>
        {compact && properties}
        <Wrapper key="content">
          {compact && discussion}
          <Description onSubmit={updateDescriptionHandler} text={card.description ?? ""} />
          <Todo todo={card.todo ?? []} onAdd={addNewTodoHandler}
            onCheck={completeTodoHandler} onDelete={deleteTodoHandler} />
          {!compact && discussion}
        </Wrapper>
        {!compact && properties}
      </ContainerWrapper>
    </Container>
  );
};

export default CardDetail;
