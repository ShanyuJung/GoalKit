import ReactDOM from "react-dom/client";
import isPropValid from "@emotion/is-prop-valid";
import { StyleSheetManager } from "styled-components";
import {
  Navigate,
  type LoaderFunctionArgs,
  Route,
  createBrowserRouter,
  createRoutesFromElements,
} from "react-router";
import { RouterProvider } from "react-router/dom";
import App from "./App";
import Home from "./pages/Home/Home";

const checkPermissionHandler = async (args: LoaderFunctionArgs) =>
  (await import("./pages/Project/projectLoader")).checkPermissionHandler(args);

const loadProject = async () => ({ Component: (await import("./pages/Project/Project")).default });

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<App />} hydrateFallbackElement={<div role="status">Loading GoalKit…</div>}>
      <Route index element={<Home />} />
      <Route path="signup" lazy={async () => ({ Component: (await import("./pages/Signup/Signup")).default })} />
      <Route path="login" lazy={async () => ({ Component: (await import("./pages/Login/Login")).default })} />
      <Route path="forgot-password" lazy={async () => ({ Component: (await import("./pages/ForgotPassword/ForgotPassword")).default })} />
      <Route path="dashboard" lazy={async () => ({ Component: (await import("./pages/User/Dashboard")).default })} />
      <Route
        path="workspace/:workspaceID"
        lazy={async () => {
          const { default: Component, getProjectsHandler } = await import("./pages/Workspace/Workspace");
          return { Component, loader: getProjectsHandler };
        }}
      />
      <Route
        path="workspace/:workspaceID/project/:projectID"
        lazy={loadProject}
        loader={checkPermissionHandler}
      />
      <Route
        path="workspace/:workspaceID/project/:projectID/card/:cardID"
        lazy={loadProject}
        loader={checkPermissionHandler}
      />
      <Route
        path="workspace/:workspaceID/project/:projectID/chart/:chartType"
        lazy={async () => ({ Component: (await import("./pages/Chart/Chart")).default })}
        loader={checkPermissionHandler}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  )
);

root.render(
  <StyleSheetManager shouldForwardProp={(name, target) => typeof target !== "string" || isPropValid(name)}>
    <RouterProvider router={router} />
  </StyleSheetManager>
);
