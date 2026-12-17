const paths = {
  workspace: "M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z",
  board: "M1 2h14v12H1zm2 2v8h2V4zm4 0v5h2V4zm4 0v7h2V4z",
  profile: "M5 1h6v1h1v5h-1v1H5V7H4V2h1zm1 2v3h4V3zM1 15v-4h2V9h10v2h2v4h-2v-3h-2v-1H5v1H3v3z",
  members: "M2 2h5v5H2zM9 3h4v4H9zM0 14v-4h2V9h5v1h2v4H7v-3H2v3zm10-5h4v1h2v4h-2v-3h-4z",
  chat: "M1 2h14v10H8v1H6v1H4v1H2v-3H1zm2 2v6h10V4zM5 6h2v2H5zm4 0h2v2H9z",
  gantt: "M1 1h2v12h12v2H1zm4 1h6v2H5zm3 4h7v2H8zm-3 4h5v2H5z",
  progress: "M1 13h14v2H1zm1-6h3v5H2zm5-5h3v10H7zm5 3h3v7h-3z",
  logout: "M1 1h7v2H3v10h5v2H1zm9 2h2v2h2v2h2v2h-2v2h-2v2h-2v-3h1V9H5V7h6V6h-1z",
  back: "M6 2h2v2H6v2H4v1h11v2H4v1h2v2h2v2H6v-2H4v-2H2V9H1V7h1V6h2V4h2z",
  collapse: "M1 2h14v12H1zm2 2v8h2V4zm4 0v8h6V4z",
  menu: "M1 2h14v2H1zm0 5h14v2H1zm0 5h14v2H1z",
  close: "M2 2h2v2h2v2h4V4h2V2h2v3h-2v2h-2v2h2v2h2v3h-2v-2h-2v-2H6v2H4v2H2v-3h2V9h2V7H4V5H2z",
};

export type SidebarGlyph = keyof typeof paths;

export function SidebarIcon({ name }: { name: SidebarGlyph }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <path fill="currentColor" fillRule="evenodd" d={paths[name]} />
    </svg>
  );
}
