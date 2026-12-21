import { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { CardIcon, IconButton } from "../../../components/CardIcon";
import { useOnClickOutside } from "../../../utils/hooks";
import Card from "./Card";
import NewCard from "./NewCard";
import DropdownButton from "../../../components/button/DropdownButton";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import { Droppable, Draggable, type DraggableProvidedDragHandleProps } from "react-beautiful-dnd";
import trashIcon from "../../../assets/trash-svgrepo-com.svg?react";
import moveIcon from "../../../assets/move-arrows-svgrepo-com.svg?react";
import { CardInterface, CardPriority, ListInterface, MemberInterface } from "../../../types";
import { isCardPriority } from "../cardFields";
import type { BoardComments } from "../useBoardComments";

const Container = styled.div`
  position: relative;
  border-radius: var(--panel-radius);
  margin: 0 8px;
  background: color-mix(in srgb, var(--panel) 94%, light-dark(var(--ink), black));
  html[data-style="soft"] [data-rbd-draggable-id]:nth-child(3n+1) & { background: var(--lane-warm); }
  html[data-style="soft"] [data-rbd-draggable-id]:nth-child(3n) & { background: var(--lane-cool); }
  padding: 12px;
  width: clamp(300px, 25vw, 388px);
  border: 1px solid var(--line);
  min-height: min(300px, 42dvh);
  @media (max-width: 420px) { width: min(86vw, 330px); }
  @media (max-height: 500px) and (orientation: landscape) { padding: 6px 10px; }
  &[data-drop-target="true"] {
    outline: 2px dashed var(--accent);
    outline-offset: -3px;
    box-shadow: inset 0 0 0 5px var(--tint);
  }
  [data-is-dragging="true"] > & {
    outline: 2px solid var(--accent);
    box-shadow: 0 14px 32px #091b3240;
  }
`;

const DragName = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 85%;
  position: absolute;
  z-index: 8;
  top: -10px;
  right: 10px;
  background: var(--accent);
  color: var(--on-accent);
  padding: 2px 8px;
  border-radius: var(--control-radius);
  font-size: var(--text-small);
`;

const CardHandle = styled.div`
  border-radius: var(--card-radius);
  cursor: pointer;
  &[data-rbd-drag-handle-draggable-id] { cursor: grab; }
  &:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
`;

const Wrapper = styled.div<{ $dragSource: boolean }>`
  position: relative;
  z-index: ${props => props.$dragSource ? 6 : 5};

  &::-webkit-scrollbar {
    width: 7px;
  }

  &::-webkit-scrollbar-button {
    background: transparent;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-track-piece {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 4px;
    background-color: var(--line);
  }

  &::-webkit-scrollbar-track {
    box-shadow: transparent;
  }
`;

const TitleWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 0 0 12px;
  @media (max-height: 500px) and (orientation: landscape) { margin: 0; }
`;

const ListHandle = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  border-radius: var(--control-radius);
`;

const Title = styled.div`
  html[data-style="pixel"] & { font-family: var(--mono); }
  margin: 4px 8px;
  line-height: 22px;
  &::before {
    content: "";
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--accent);
    margin-right: 10px;
  }
  html[data-style="pixel"] &::before { border-radius: 0; }
  [data-rbd-draggable-id]:nth-child(3n+1) &::before { background: var(--apricot); }
  [data-rbd-draggable-id]:nth-child(3n+2) &::before { background: var(--purple); }
  font-weight: 600;
  font-size: 16px;
  overflow: hidden;
  overflow-wrap: anywhere;
`;

const Count = styled.span`
  flex: none;
  margin: 0 auto 0 0;
  background: var(--surface);
  line-height: 20px;
  font-size: 13px;
  font-weight: 600;
  border-radius: var(--card-radius);
  padding: 1px 8px;
  color: var(--muted);
  font-family: var(--mono);
`;

const LogoWrapper = styled.div`
  position: relative;
  flex: none;
`;

const MoreModal = styled.div`
  background: var(--surface);
  position: absolute;
  width: 194px;
  padding: 8px;
  border-radius: var(--card-radius);
  border: 1px solid var(--line);
  top: 100%;
  right: 0;
  box-shadow: 0 10px 26px #142a3326;
  z-index: 20;
  max-height: min(320px, 50dvh);
  overflow: auto;
  overflow-wrap: anywhere;
`;

const ModalList = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
`;

const ModalListItem = styled.button`
  padding: 10px 12px;
  background: transparent;
  border: none;
  border-radius: var(--control-radius);
  width: 100%;
  cursor: pointer;
  font-size: var(--text-small);
  font-weight: 600;
  color: var(--error);
  display: flex;
  align-items: center;

  &:hover {
    background-color: color-mix(in srgb, var(--error) 8%, transparent);
  }
`;

const TrashIcon = styled(trashIcon)`
  height: 16px;
  width: 16px;
  margin-right: 5px;

  path {
    fill: currentColor;
  }
`;

const NewCardWrapper = styled.div`
  margin: 8px 0;
`;

const MoveIcon = styled(moveIcon)`
  width: 16px;
  height: 16px;
  margin-right: 5px;
`;

const MoveAllWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  background-color: var(--surface);
`;

const MoveAllTitle = styled.div`
  font-size: var(--text-small);
  text-align: center;
  width: 90%;
  font-weight: 600;
  padding-top: 5px;
  border-bottom: 1px solid var(--muted);
  margin: auto;
`;

const MoveAllButton = styled.button`
  width: 100%;
  font-size: var(--text-small);
  font-weight: 600;
  padding: 5px 10px;
  border: none;
  text-align: left;
  background-color: var(--surface);
  cursor: pointer;

  &:hover {
    background-color: var(--tint);
  }
`;

interface Props {
  dragHandleProps?: DraggableProvidedDragHandleProps;
  title: string;
  cards: CardInterface[];
  id: string;
  tags?: { id: string; colorCode: string; title: string }[];
  newCardHandler: (newCardTitle: string, parentID: string) => Promise<boolean>;
  members: MemberInterface[];
  draggingLists: { listID: string; displayName: string }[] | undefined;
  draggingCards: { cardID: string; displayName: string }[] | undefined;
  deleteList: (targetListID: string, cardIDs: string[]) => Promise<boolean>;
  lists: ListInterface[];
  moveAllCardsHandler: (curListID: string, targetListID: string) => void;
  isFilter: boolean;
  isSaving: boolean;
  activeDragID?: string;
  keyword: string;
  priority: CardPriority | "all";
  threads: BoardComments["threads"];
}

const List = ({
  dragHandleProps,
  title,
  cards,
  id,
  newCardHandler,
  tags,
  members,
  draggingLists,
  draggingCards,
  deleteList,
  lists,
  moveAllCardsHandler,
  isFilter,
  isSaving,
  activeDragID,
  keyword,
  priority,
  threads,
}: Props) => {
  const [isShowModal, setIsShowModal] = useState<boolean>(false);
  const navigate = useNavigate();
  const { workspaceID, projectID } = useParams();
  const openCard = (cardID: string) => navigate(`/workspace/${workspaceID}/project/${projectID}/card/${cardID}`);
  const actionsRef = useRef<HTMLButtonElement>(null);
  const dragging = draggingLists?.find(list => list.listID === id);
  const ref = useRef(null);

  const displayCards = useMemo(() => {
    if (!isFilter) return cards;
    try {
      const pattern = new RegExp(keyword.trim() ? keyword.toLowerCase() : "");
      return cards.filter(card => {
        const level = isCardPriority(card.priority) ? card.priority : "none";
        return (priority === "all" || level === priority) && pattern.test(card.title.toLowerCase());
      });
    } catch {
      return [];
    }
  }, [cards, isFilter, keyword, priority]);

  const checkDeleteListHandler = () => {
    showAlert({
      titleText: "Confirm to delete selected list",
      text: "This list, its cards and their comments will be permanently deleted.",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#658da6b4",
      confirmButtonText: "Yes, delete it!",
      confirmButtonColor: "#e74d3ce3",
    }).then(async (result) => {
      if (result.isConfirmed) {
        const checkIsDraggingHandler = () => {
          if (!draggingLists && !draggingCards) return false;

          const draggingListsID = draggingLists?.map((list) => list.listID);
          if (draggingListsID && draggingListsID.includes(id)) {
            showAlert(
              "Warning!",
              "Selected list is dragging by other user, deleting failed.",
              "warning"
            );
            return true;
          }

          const draggingCardsID = draggingCards?.map((cards) => cards.cardID);
          const cardsID = cards.map((card) => card.id);
          if (!draggingCardsID) return false;

          const isChildDragging = cardsID.some(
            (r) => draggingCardsID.indexOf(r) >= 0
          );
          if (isChildDragging) {
            showAlert(
              "Warning!",
              "Child of selected list is dragging by other user, deleting failed.",
              "warning"
            );

            return true;
          }
          return false;
        };

        const isDeleteValid = checkIsDraggingHandler();
        if (isDeleteValid) return;
        if (await deleteList(id, cards.map(card => card.id))) {
          showAlert("Deleted!", "Selected list has been deleted.", "success");
        }
      }
    });
  };

  useOnClickOutside(ref, () => setIsShowModal(false));

  const listGroup = () => {
    return (
      <MoveAllWrapper>
        <MoveAllTitle>Move cards to :</MoveAllTitle>
        {lists.map((list) => {
          if (id !== list.id) {
            return (
              <MoveAllButton
                key={`move-all-${list.id}`}
                onClick={() => {
                  moveAllCardsHandler(id, list.id);
                  setIsShowModal(false);
                }}
              >
                {list.title}
              </MoveAllButton>
            );
          }
        })}
      </MoveAllWrapper>
    );
  };

  return (
    <Droppable droppableId={id} type="LIST">
      {(provided, listSnapshot) => (
        <Container
          {...provided.droppableProps}
          ref={provided.innerRef}
          data-drop-target={listSnapshot.isDraggingOver}
        >
          {dragging && <DragName>{dragging.displayName}</DragName>}
          <TitleWrapper>
            <ListHandle {...dragHandleProps}>
              <Title>{title}</Title>
              <Count>{displayCards.length}</Count>
            </ListHandle>
            <LogoWrapper ref={ref} onKeyDown={event => {
              if (event.key === "Escape" && isShowModal) {
                setIsShowModal(false);
                actionsRef.current?.focus();
              }
            }} onBlur={event => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsShowModal(false);
            }}>
              <IconButton ref={actionsRef} aria-label={`List actions: ${title}`} aria-expanded={isShowModal}
                onClick={() => setIsShowModal(!isShowModal)}>
                <CardIcon name="more" />
              </IconButton>
              {isShowModal && <MoreModal>
                <ModalList>
                  <DropdownButton
                    logo={<MoveIcon />}
                    text="Move all cards"
                    fontSize={13}
                    isDisabled={cards.length === 0}
                  >
                    {listGroup()}
                  </DropdownButton>
                  <ModalListItem onClick={checkDeleteListHandler}>
                    <TrashIcon />
                    Delete list
                  </ModalListItem>
                </ModalList>
              </MoreModal>}
            </LogoWrapper>
          </TitleWrapper>
          <Wrapper $dragSource={!!listSnapshot.draggingFromThisWith}>
            {displayCards.map((card, index) => {
              return (
                <Draggable
                  key={`draggable-card-${card.id}`}
                  draggableId={card.id}
                  index={index}
                  isDragDisabled={activeDragID !== card.id && (
                    isSaving ||
                    isFilter ||
                    draggingCards?.some(
                      (draggingCard) => draggingCard.cardID === card.id
                    ) ||
                    false
                  )}
                >
                  {(provided, snapshot) => (
                    <CardHandle
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      role="button"
                      tabIndex={0}
                      onClick={() => openCard(card.id)}
                      onKeyDown={event => {
                        if (event.key === "Enter" && !activeDragID && !event.defaultPrevented) openCard(card.id);
                      }}
                      data-is-dragging={
                        snapshot.isDragging && !snapshot.isDropAnimating
                      }
                    >
                      <Card
                        key={card.id}
                        cardInfo={card}
                        commentCount={threads?.get(card.id)?.length}
                        tags={tags}
                        members={members}
                        draggingCards={draggingCards}
                      />
                    </CardHandle>
                  )}
                </Draggable>
              );
            })}
            {provided.placeholder}
            <NewCardWrapper>
              <NewCard onSubmit={newCardHandler} parentID={id} />
            </NewCardWrapper>
          </Wrapper>
        </Container>
      )}
    </Droppable>
  );
};

export default List;
