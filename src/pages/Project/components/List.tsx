import { useMemo, useRef, useState } from "react";
import { useOnClickOutside } from "../../../utils/hooks";
import Card from "./Card";
import NewCard from "./NewCard";
import DropdownButton from "../../../components/button/DropdownButton";
import styled from "styled-components";
import { showAlert } from "../../../utils/showAlert";
import { Droppable, Draggable } from "react-beautiful-dnd";
import moreIcon from "../../../assets/more-svgrepo-com.svg?react";
import trashIcon from "../../../assets/trash-svgrepo-com.svg?react";
import moveIcon from "../../../assets/move-arrows-svgrepo-com.svg?react";
import { ListInterface, MemberInterface } from "../../../types";

interface IsDraggingProps {
  $isDragging: boolean;
  $draggingUser: string;
}

const Container = styled.div<IsDraggingProps>`
  position: relative;
  border-radius: var(--panel-radius);
  margin: 0 8px;
  background: var(--panel);
  html[data-style="soft"] [data-rbd-draggable-id]:nth-child(3n+1) & { background: var(--lane-warm); }
  html[data-style="soft"] [data-rbd-draggable-id]:nth-child(3n) & { background: var(--lane-cool); }
  padding: 12px;
  outline: ${(props) => (props.$isDragging ? "2px solid blue" : "none")};
  width: clamp(300px, 24vw, 400px);
  border: 1px solid var(--line);
  min-height: min(420px, 46dvh);

  &::before {
    content: ${(props) =>
      props.$draggingUser ? `"${props.$draggingUser}"` : ""};
    position: absolute;
    z-index: 2;
    background-color: #3498db;
    padding: 0px 5px;
    border-radius: 5px;
    bottom: -10px;
    right: 10px;
  }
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
  align-items: start;
  margin: 4px 0 12px;
  @media (max-height: 500px) and (orientation: landscape) { margin: 0; }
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
    background: var(--accent);
    margin-right: 10px;
  }
  [data-rbd-draggable-id]:nth-child(3n+1) &::before { background: var(--apricot); }
  [data-rbd-draggable-id]:nth-child(3n+2) &::before { background: var(--purple); }
  font-weight: 600;
  font-size: 16px;
  overflow: hidden;
  overflow-wrap: anywhere;
`;

const Count = styled.span`
  margin: 4px auto 0 0;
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
  display: flex;
  flex-direction: column;
  height: 30px;
  width: 48px;
`;

const MoreIcon = styled(moreIcon)`
  height: 18px;
  width: 48px;
  margin: 5px 0px;
  cursor: pointer;

  circle {
    fill: var(--muted);
  }

  &:hover {
    circle {
      fill: var(--muted);
    }
  }
`;

const ModalWrapper = styled.div`
  height: 0px;
`;

const MoreModal = styled.div<{ isShow: boolean }>`
  display: ${(props) => (props.isShow ? "block" : "none")};
  background-color: var(--panel);
  position: relative;
  width: 180px;
  padding: 8px;
  border-radius: 10px;
  top: -5px;
  right: 137px;
  box-shadow: 3px 3px 10px rgba(0, 0, 0, 0.35);
  z-index: 20;
`;

const ModalList = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
`;

const ModalListItem = styled.div`
  padding: 5px 10px;
  width: 100%;
  cursor: pointer;
  font-size: var(--text-small);
  font-weight: 600;
  color: var(--muted);
  display: flex;
  align-items: center;

  &:hover {
    color: var(--ink);
    background-color: var(--line);
  }
`;

const TrashIcon = styled(trashIcon)`
  height: 16px;
  width: 16px;
  margin-right: 5px;

  path {
    fill: var(--muted);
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
  background-color: var(--line);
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
  background-color: var(--line);
  cursor: pointer;

  &:hover {
    background-color: var(--line);
  }
`;

interface Props {
  title: string;
  cards: { title: string; id: string }[];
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
}

const List = ({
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
}: Props) => {
  const [isShowModal, setIsShowModal] = useState<boolean>(false);
  const dragging = draggingLists?.find(list => list.listID === id);
  const ref = useRef(null);

  const displayCards = useMemo(() => {
    if (!isFilter) return cards;
    try {
      const pattern = new RegExp(keyword.toLowerCase());
      return cards.filter(card => pattern.test(card.title.toLowerCase()));
    } catch {
      return [];
    }
  }, [cards, isFilter, keyword]);

  const checkDeleteListHandler = () => {
    showAlert({
      titleText: "Confirm to delete selected list",
      text: "You won't be able to revert this!",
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
          const cardsID = displayCards.map((card) => card.id);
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
          $isDragging={Boolean(dragging)}
          $draggingUser={dragging?.displayName ?? ""}
        >
          <TitleWrapper>
            <Title>{title}</Title>
            <Count>{displayCards.length}</Count>
            <LogoWrapper ref={ref}>
              <MoreIcon
                onClick={() => {
                  setIsShowModal((prevIsShowModal) => !prevIsShowModal);
                }}
              />
              <ModalWrapper>
                <MoreModal isShow={isShowModal}>
                  <ModalList>
                    <ModalListItem onClick={checkDeleteListHandler}>
                      <TrashIcon />
                      Delete list
                    </ModalListItem>
                    <DropdownButton
                      logo={<MoveIcon />}
                      text={"Move all cards"}
                      fontSize={13}
                      isDisabled={cards.length > 0 ? false : true}
                    >
                      {listGroup()}
                    </DropdownButton>
                  </ModalList>
                </MoreModal>
              </ModalWrapper>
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
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      data-is-dragging={
                        snapshot.isDragging && !snapshot.isDropAnimating
                      }
                    >
                      <Card
                        key={card.id}
                        cardInfo={card}
                        tags={tags}
                        members={members}
                        draggingCards={draggingCards}
                      />
                    </div>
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
