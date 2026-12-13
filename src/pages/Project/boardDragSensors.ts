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

function useBoardKeyboardSensor(api: SensorAPI) {
  useKeyboardSensor(useGuardedSensor(api));
}

function useBoardMouseSensor(api: SensorAPI) {
  useMouseSensor(useGuardedSensor(api));
}

function useBoardTouchSensor(api: SensorAPI) {
  useTouchSensor(useGuardedSensor(api));
}

export const boardDragSensors = [useBoardMouseSensor, useBoardKeyboardSensor, useBoardTouchSensor];
