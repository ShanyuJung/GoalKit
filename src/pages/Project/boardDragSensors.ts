import { createContext, useContext, useMemo } from "react";
import { useKeyboardSensor, useMouseSensor, useTouchSensor, type SensorAPI } from "react-beautiful-dnd";

export const DragInProgressContext = createContext<() => boolean>(() => false);

function useGuardedSensor(api: SensorAPI): SensorAPI {
  const isDragInProgress = useContext(DragInProgressContext);
  return useMemo(() => ({
    ...api,
    canGetLock: (id) => !isDragInProgress() && api.canGetLock(id),
    tryGetLock: (...args) => isDragInProgress() ? null : api.tryGetLock(...args),
  }), [api, isDragInProgress]);
}

// 鍵盤跨欄時套件只接受完整可見的目標卡片。先把相鄰欄捲進畫面，
// 等套件收到 scroll 事件並更新座標，再沿用原本的鍵盤移動邏輯。
function revealAdjacentList(scroller: HTMLElement, direction: number) {
  const current = scroller.querySelector("[data-drop-target=true]")?.closest("[data-list-id]");
  const target = direction > 0 ? current?.nextElementSibling : current?.previousElementSibling;
  if (!target?.hasAttribute("data-list-id")) return false;
  const bounds = scroller.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  if (rect.left >= bounds.left && rect.right <= bounds.right) return false;
  scroller.scrollLeft += rect.left - bounds.left + (rect.width - scroller.clientWidth) / 2;
  return true;
}

function useBoardKeyboardSensor(api: SensorAPI) {
  const guarded = useGuardedSensor(api);
  const keyboard = useMemo<SensorAPI>(() => ({
    ...guarded,
    tryGetLock: (...args) => {
      const lock = guarded.tryGetLock(...args);
      const handle = args[2]?.sourceEvent?.target;
      if (!lock || !(handle instanceof Element) || !window.matchMedia("(max-width: 808px)").matches) return lock;
      const column = handle.closest<HTMLElement>("[data-list-id]");
      const scroller = column?.parentElement;
      if (!scroller || column.dataset.listId === args[0]) return lock;
      return {
        ...lock,
        snapLift: () => {
          const actions = lock.snapLift();
          const move = (direction: number, step: () => void) => {
            if (!revealAdjacentList(scroller, direction)) return step();
            requestAnimationFrame(() => { if (actions.isActive()) step(); });
          };
          return { ...actions, moveLeft: () => move(-1, actions.moveLeft), moveRight: () => move(1, actions.moveRight) };
        },
      };
    },
  }), [guarded]);
  useKeyboardSensor(keyboard);
}

function useBoardMouseSensor(api: SensorAPI) {
  useMouseSensor(useGuardedSensor(api));
}

function useBoardTouchSensor(api: SensorAPI) {
  useTouchSensor(useGuardedSensor(api));
}

export const boardDragSensors = [useBoardMouseSensor, useBoardKeyboardSensor, useBoardTouchSensor];
