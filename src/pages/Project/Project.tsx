import BoardActions from "./components/BoardActions";
import ListNavigation from "./components/ListNavigation";
import { rememberVisit } from "../../utils/recentVisits";
import BoardProgress from "./components/BoardProgress";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { filterCards } from "./filterCards";
import {
  useNavigate,
  useParams,
  useLoaderData,
} from "react-router";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
import { db } from "../../firebase";
import {
  doc,
} from "firebase/firestore";
import { getMemberProfiles } from "../../utils/memberProfiles";
import { useAuth } from "../../contexts/AuthContext";
import type { BoardAction } from "./boardActions";
import { useBoardComments } from "./useBoardComments";
import { updateProjectLists } from "./updateProjectLists";
import { observeBoard, upgradeBoardCards } from "./projectCards";
import { createDropBuffer, prepareBoardDrag } from "./boardDrag";
import { boardDragSensors, DragInProgressContext } from "./boardDragSensors";
import { FinishDrag, startBoardDrag } from "./saveBoardDrag";
import CardDetail from "./components/detail/CardDetail";
import CardFilter from "./components/CardFilter";
import List from "./components/List";
import Modal from "../../components/modal/Modal";
import NewList from "./components/NewList";
import WorkspaceMembers from "./components/WorkspaceMembers";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import ProjectSidebar from "./components/ProjectSidebar";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import styled from "styled-components";
import { showAlert } from "../../utils/showAlert";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
  DragStart,
} from "@hello-pangea/dnd";
import { v4 as uuidv4 } from "uuid";
import {
  ListInterface,
  MemberInterface,
  ProjectInterface,
  CardPriority,
  WorkspaceInterface,
} from "../../types";

const Container = styled.div`
  display: flex;
  flex-wrap: nowrap;
`;

const BorderWrapper = styled.div<{ isShowSidebar: boolean }>`
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: calc(100dvh - 70px);
  flex-grow: 1;
  margin-left: ${(props) => (props.isShowSidebar ? "80px" : "var(--sidebar-collapsed)")};
  @media (min-width: 809px) and (prefers-reduced-motion: no-preference) {
    transition: margin 0.3s;
  }
  overflow: hidden;

  @media (max-width: 808px) {
    margin-left: 0px;
  }
`;

const Overview = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 28px 12px;
  gap: 16px;
  @media (max-width: 808px) { padding: 12px 16px 6px; }
  @media (max-width: 620px) { flex-wrap: wrap; gap: 4px; }
  @media (max-height: 500px) and (orientation: landscape) {
    padding: 4px 16px;
    flex-wrap: nowrap;
    h1 { flex: 1; font-size: 20px; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
  }
`;

const SubNavbar = styled.div`
  flex: none;
  padding: 6px 28px 14px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--line);
  gap: 8px 12px;
  position: relative;
  z-index: 10;

  @media (max-width: 808px) {
    padding: 4px 16px 8px;
    gap: 6px;
  }
  @media (max-height: 500px) and (orientation: landscape) {
    padding: 2px 16px;
  }
`;

const TitleWrapper = styled.h1`
  font-size: var(--page-title);
  line-height: 1.25;
  max-height: 20dvh;
  overflow: auto;
  margin: 0;
  letter-spacing: -0.03em;
  flex: 1;
  overflow-wrap: anywhere;

  @media (max-width: 808px) {
    flex-basis: 100%;
    font-size: 24px;
  }
`;

const Wrapper = styled.div`
  flex: 1;
  min-height: 0;
`;

const ListWrapper = styled.div`
  /* Keep drag surfaces non-selectable even while a save disables the handles. */
  -webkit-user-select: none;
  user-select: none;
  input, textarea, [contenteditable="true"] {
    -webkit-user-select: text;
    user-select: text;
  }

  padding: 20px;
  @media (max-width: 808px) { padding: 16px 8px; }
  @media (max-height: 500px) and (orientation: landscape) { padding: 4px 8px; }
  display: flex;
  overflow: auto;
  height: 100%;
`;

const ErrorText = styled.div`
  margin-top: 40px;
  font-size: 20px;
  font-weight: 600;
  width: 100%;
  text-align: center;
`;

const ProjectBoard = ({ currentUser, response, isShowSidebar, setIsShowSidebar }: {
  currentUser: MemberInterface | null;
  response: WorkspaceInterface | null;
  isShowSidebar: boolean;
  setIsShowSidebar: Dispatch<SetStateAction<boolean>>;
}) => {
  const [boardExists, setBoardExists] = useState<boolean>();
  const [boardError, setBoardError] = useState<{ projectID: string; text: string }>();
  const [lists, setLists] = useState<ListInterface[]>([]);
  const [dropBuffer] = useState(createDropBuffer);
  const latestListsRef = useRef<ListInterface[]>([]);
  const activeDragRef = useRef<{ id: string; visible: ListInterface[]; finish: FinishDrag; ending?: boolean } | undefined>(undefined);
  const [project, setProject] =
    useState<ProjectInterface | undefined>(undefined);
  const [roster, setRoster] = useState<{ workspace: WorkspaceInterface; profiles: MemberInterface[] }>();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeDragID, setActiveDragID] = useState<string>();
  const boardRootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dropFocusRef = useRef<{ id: string; destination: string } | undefined>(undefined);
  const isDragInProgress = useCallback(() => Boolean(activeDragRef.current), []);
  const navigate = useNavigate();
  const { workspaceID, projectID, cardID } = useParams();
  const [upgrading, setUpgrading] = useState(false);

  const upgradeCards = async () => {
    if (!projectID || upgrading) return;
    setUpgrading(true);
    try {
      await upgradeBoardCards(doc(db, "projects", projectID));
    } catch (error) {
      const message = error instanceof Error && !("code" in error)
        ? error.message : "The upgrade was not saved. Check your access or the existing card fields.";
      await showAlert("Could not upgrade board cards", message, "warning");
    } finally {
      setUpgrading(false);
    }
  };
  const userID = currentUser?.uid;
  const canAccess = Boolean(userID && response?.members.includes(userID));
  const isPermission = canAccess && boardError?.projectID !== projectID;
  const comments = useBoardComments(isPermission && project?.id === projectID ? projectID : undefined);
  useEffect(() => {
    if (isPermission && userID && workspaceID && projectID &&
      project?.id === projectID && project.workspaceID === workspaceID) {
      rememberVisit(userID, workspaceID, projectID);
    }
  }, [isPermission, userID, workspaceID, projectID, project?.id, project?.workspaceID]);
  const isExist = response ? (canAccess ? boardExists : true) : false;
  const members = canAccess && roster?.workspace === response ? roster.profiles : [];
  const [keyword, setKeyword] = useState<string>("");
  const [priority, setPriority] = useState<CardPriority | "all">("all");
  const results = useMemo(() => filterCards(lists, keyword, priority), [lists, keyword, priority]);
  const boardReady = isExist && isPermission && project?.id === projectID;

  const saveBoardAction = async (action: BoardAction) => {
    if (!projectID) return false;
    try {
      await updateProjectLists(projectID, action, project?.cardIds ? currentUser?.uid : undefined);
      return true;
    } catch (error) {
      const message = firestoreErrorMessage(error, error instanceof Error ? error.message : "Please try again.");
      showAlert({ titleText: "Could not save the change", text: message, icon: "warning" });
      return false;
    }
  };

  const onDragStartHandler = (result: DragStart) => {
    if (!projectID || !currentUser || isLoading || activeDragRef.current) return;
    const finish = startBoardDrag(projectID, result.draggableId, result.type, currentUser.displayName);
    if (finish) {
      dropFocusRef.current = undefined;
      activeDragRef.current = { id: result.draggableId, visible: lists, finish };
      setActiveDragID(result.draggableId);
    }
  };

  const findHandle = useCallback((id: string, column: string) => {
    const handles = boardRootRef.current?.querySelectorAll<HTMLElement>("[data-rfd-drag-handle-draggable-id]");
    return Array.from(handles ?? []).find(handle =>
      handle.dataset.rfdDragHandleDraggableId === id &&
      handle.closest("[data-rfd-draggable-id]")?.closest<HTMLElement>("[data-rfd-droppable-id]")?.dataset.rfdDroppableId === column
    );
  }, []);

  const onDragEndHandler = async (result: DropResult) => {
    const drag = activeDragRef.current;
    if (!drag || drag.ending || drag.id !== result.draggableId) return;
    drag.ending = true;
    const move = prepareBoardDrag(drag.visible, result);
    const before = latestListsRef.current;
    if (result.mode === "SNAP" || window.matchMedia("(max-width: 808px)").matches) {
      dropFocusRef.current = { id: drag.id, destination: (result.destination ?? result.source).droppableId };
    }
    if (move) {
      const optimisticLists = move(before);
      if (optimisticLists) setLists(optimisticLists);
      setIsLoading(true);
    }

    try {
      await drag.finish(move ?? undefined);
      if (move && activeDragRef.current === drag) {
        latestListsRef.current = dropBuffer.saved(before, move, latestListsRef.current);
      }
    } catch (error) {
      if (activeDragRef.current !== drag) return;
      dropFocusRef.current = undefined;
      const title = move ? "Could not save the move" : "Could not clear the drag indicator";
      const message = firestoreErrorMessage(error, "The board may have changed. Please try again.");
      showAlert({
        titleText: title,
        text: move ? `The last synced order has been restored. ${message}` : message,
        icon: "warning",
        // The optimistic handle is gone. Wait for the alert to release focus.
        didClose: result.mode === "SNAP" ? () => findHandle(drag.id, result.source.droppableId)?.focus() : undefined,
      });
    } finally {
      if (activeDragRef.current === drag) {
        activeDragRef.current = undefined;
        setActiveDragID(undefined);
        setLists(latestListsRef.current);
      }
      if (move) setIsLoading(false);
    }
  };

  const newCardHandler = (title: string, listID: string) =>
    saveBoardAction({ type: "addCard", listID, card: { id: uuidv4(), title } });

  const newListHandler = (title: string) =>
    saveBoardAction({ type: "addList", list: { id: uuidv4(), title, cards: [] } });

  const deleteCardHandler = (cardID: string) =>
    saveBoardAction({ type: "deleteCard", cardID });

  const deleteListHandler = (listID: string, cardIDs: string[]) =>
    saveBoardAction({ type: "deleteList", listID, cardIDs });

  const moveAllCardsHandler = async (fromID: string, toID: string) => {
    if (await saveBoardAction({ type: "moveAll", fromID, toID })) {
      showAlert("Cards moved", "The cards were moved to the selected list.", "success");
    }
  };

  const onCloseHandler = () => {
    navigate(`/workspace/${workspaceID}/project/${projectID}`);
  };

  useLayoutEffect(() => {
    const dropped = dropFocusRef.current;
    if (!dropped) return;

    // Moving between lists can replace the handle after the library restores focus.
    const request = requestAnimationFrame(() => {
      const movedHandle = findHandle(dropped.id, dropped.destination);
      // Firestore 的拖曳標記可能晚於排序更新才清除，等控制項重新啟用再結束焦點還原。
      if (!movedHandle) return;
      if (!activeDragID) dropFocusRef.current = undefined;
      const activeElement = document.activeElement;
      if (!activeElement || activeElement === document.body || activeElement === document.documentElement) {
        movedHandle.focus({ preventScroll: true });
      }
      if (!activeDragID && document.activeElement === movedHandle && window.matchMedia("(max-width: 808px)").matches) {
        movedHandle.scrollIntoView({ block: "nearest", inline: "center" });
      }
    });
    return () => cancelAnimationFrame(request);
  }, [lists, activeDragID, findHandle, project?.draggingLists, project?.draggingCards]);

  useEffect(() => {
    if (!response || !canAccess) return;
    let active = true;
    getMemberProfiles(response.members).then(profiles => {
      if (active) setRoster({ workspace: response, profiles });
    }).catch(error => {
      if (active) showAlert("Could not load workspace members", firestoreErrorMessage(error), "warning");
    });
    return () => { active = false; };
  }, [response, canAccess, userID]);

  useEffect(() => {
    if (!projectID || !canAccess) return;
    let active = true;
    const projectRef = doc(db, "projects", projectID);
    const stopActiveDrag = () => {
      const drag = activeDragRef.current;
      activeDragRef.current = undefined;
      if (drag && !drag.ending) void drag.finish().catch(() => undefined);
    };
    const unsubscribe = observeBoard(projectRef, newProject => {
      if (!active) return;
      setBoardExists(Boolean(newProject));
      setProject(newProject && { ...newProject, id: projectID });
      latestListsRef.current = dropBuffer.receive(newProject?.lists ?? []);
      if (!activeDragRef.current) setLists(latestListsRef.current);
    }, error => {
      if (!active) return;
      active = false;
      setBoardError({ projectID, text: firestoreErrorMessage(error) });
      setProject(undefined);
      latestListsRef.current = [];
      stopActiveDrag();
      dropFocusRef.current = undefined;
      setActiveDragID(undefined);
      setLists([]);
    });

    return () => {
      active = false;
      stopActiveDrag();
      unsubscribe();
    };
  }, [canAccess, projectID, dropBuffer]);

  const renderProjectBoard = () => {
    return (
      <Droppable
        droppableId={projectID || "default"}
        direction="horizontal"
        type="BOARD"
      >
        {(provided) => (
          <Wrapper {...provided.droppableProps} ref={provided.innerRef}>
            <ListWrapper ref={scrollerRef}>
              {lists.length > 0 &&
                lists.map((list, index) => {
                  return (
                    <Draggable
                      key={`draggable-${list.id}`}
                      draggableId={list.id}
                      index={index}
                      isDragDisabled={activeDragID !== list.id && (
                        isLoading ||
                        results.active ||
                        project?.draggingLists?.some(
                          (draggingList) => draggingList.listID === list.id
                        ) ||
                        false
                      )}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          data-list-id={list.id}
                          data-is-dragging={
                            snapshot.isDragging && !snapshot.isDropAnimating
                          }
                        >
                          <List
                            dragHandleProps={provided.dragHandleProps}
                            title={list.title}
                            cards={list.cards}
                            key={list.id}
                            newCardHandler={newCardHandler}
                            id={list.id}
                            tags={project?.tags || undefined}
                            members={members}
                            draggingLists={project?.draggingLists || undefined}
                            draggingCards={project?.draggingCards || undefined}
                            deleteList={deleteListHandler}
                            lists={lists}
                            moveAllCardsHandler={moveAllCardsHandler}
                            isFilter={results.active}
                            isSaving={isLoading}
                            activeDragID={activeDragID}
                            displayCards={results.byList[index]}
                            threads={comments.threads}
                          />
                        </div>
                      )}
                    </Draggable>
                  );
                })}
              {provided.placeholder}
              <NewList onSubmit={newListHandler} />
            </ListWrapper>
          </Wrapper>
        )}
      </Droppable>
    );
  };

  return (
    <PrivateRoute>
      <>
        {isPermission && project?.id === projectID && cardID !== undefined && (
          <Modal onClose={onCloseHandler}>
            {lists.length > 0 ? (
              <CardDetail
                comments={comments}
                userID={userID}
                listsArray={[...lists]}
                tags={project?.tags || undefined}
                members={members}
                onDelete={deleteCardHandler}
                onClose={onCloseHandler}
                draggingLists={project?.draggingLists}
                draggingCards={project?.draggingCards}
              />
            ) : null}
          </Modal>
        )}
        <Container>
          <ProjectSidebar
            isShow={isShowSidebar}
            onClose={() => {
              setIsShowSidebar((prevIsShowSidebar) => !prevIsShowSidebar);
            }}
          />
          <SidebarButton compact
            isShowSidebar={isShowSidebar}
            setIsShowSidebar={setIsShowSidebar}
          />
          <BorderWrapper ref={boardRootRef} isShowSidebar={isShowSidebar}>
            <Overview>
              <TitleWrapper>
                {isPermission && project?.id === projectID && project?.title}
              </TitleWrapper>
              {boardReady && <BoardProgress lists={lists} cardOpen={cardID !== undefined} filtered={results.active} />}
            </Overview>
            <SubNavbar>
              {isPermission && isExist === undefined && <span role="status">Loading board…</span>}
              {boardReady && <CardFilter keyword={keyword} setKeyword={setKeyword} priority={priority}
                setPriority={setPriority} results={results} />}
              <WorkspaceMembers members={isPermission ? members : []} />
              {isPermission && project && !project.cardIds && response?.owner === currentUser?.uid && (
                <BoardActions upgrading={upgrading} onUpgrade={upgradeCards} />
              )}
              {boardReady && lists.length > 1 && (
                <ListNavigation lists={lists} scrollerRef={scrollerRef} dragging={!!activeDragID} />
              )}
            </SubNavbar>
            <DragInProgressContext value={isDragInProgress}>
              <DragDropContext
                enableDefaultSensors={false}
                sensors={boardDragSensors}
                onDragEnd={onDragEndHandler}
                onDragStart={onDragStartHandler}
              >
                {boardReady && renderProjectBoard()}
                {isExist === false && (
                  <ErrorText>Board not found.</ErrorText>
                )}
                {boardError && boardError.projectID === projectID && <ErrorText role="alert">{boardError.text}</ErrorText>}
                {isExist && !isPermission && boardError?.projectID !== projectID && (
                  <ErrorText>
                    You do not have permission to enter this workspace.
                  </ErrorText>
                )}
              </DragDropContext>
            </DragInProgressContext>
          </BorderWrapper>
        </Container>
      </>
    </PrivateRoute>
  );
};

const Project = () => {
  const [isShowSidebar, setIsShowSidebar] = useState(true);
  const { workspaceID, projectID } = useParams();
  const response = useLoaderData() as WorkspaceInterface | null;
  const { currentUser } = useAuth();
  const userID = currentUser?.uid;
  const canAccess = Boolean(userID && response?.members.includes(userID));
  const key = JSON.stringify([workspaceID, projectID, userID, canAccess]);
  return (
    <ProjectBoard key={key} currentUser={currentUser} response={response}
      isShowSidebar={isShowSidebar} setIsShowSidebar={setIsShowSidebar} />
  );
};

export default Project;
