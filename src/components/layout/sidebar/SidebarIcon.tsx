const paths = {
  tasks: "M2 2h11v2H4v12h12v-5h2v7H2zM6 8h2v2h2V8h2V6h2V4h2V2h2v4h-2v2h-2v2h-2v2h-2v2H8v-2H6z",
  workspace: "M1 2h7v2h3v1h8v13H1zm2 2v12h14V7H9V6H6V4zM5 9h10v2H5z",
  board: "M1 2h18v16H1zm2 2v12h14V4zm1 1h3v8H4zm5 0h2v5H9zm4 0h3v10h-3z",
  profile: "M7 1h6v1h1v1h1v5h-1v1h-1v1H7V9H6V8H5V3h1V2h1zm1 2v1H7v3h1v1h4V7h1V4h-1V3zM2 19v-5h2v-2h3v-1h6v1h3v2h2v5zm2-2h12v-2h-2v-1h-2v-1H8v1H6v1H4z",
  members: "M4 3h5v1h1v6H3V4h1zm1 2v3h3V5zm7-1h4v1h1v5h-5V8h3V6h-3zM0 18v-5h2v-2h9v2h2v5zm2-2h9v-2H9v-1H4v1H2zm11-5h5v2h2v5h-5v-2h3v-2h-2v-1h-3z",
  chat: "M1 2h18v13h-9v1H8v2H6v1H3v-4H1zm2 2v9h2v3h1v-1h1v-1h2v-1h8V4zm2 3h2v3H5zm4 0h2v3H9zm4 0h2v3h-2z",
  gantt: "M1 1h2v2h14V1h2v5H1zm0 7h9v3H1zm6 4h9v3H7zm6 4h6v3h-6z",
  progress: "M9 1v4H7v1H6v1H5v2H4v2h1v2h1v1h1v1h2v1h2v-1h2v-1h1v-1h1v-2h4v3h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V6h1V4h2V2h2V1zm2 0h3v1h2v2h2v2h1v3h-4V7h-1V6h-1V5h-2z",
  logout: "M2 1h9v2H4v14h7v2H2zm11 3h2v2h2v2h2v4h-2v2h-2v2h-2v-3h2v-2H7V9h8V7h-2z",
  back: "M8 3h2v3H8v2H6v1h13v2H6v1h2v2h2v3H8v-2H6v-2H4v-2H2V9h2V7h2V5h2z",
  menu: "M2 3h16v2H2zm0 6h16v2H2zm0 6h16v2H2z",
  close: "M3 3h3v2h2v2h1v1h2V7h1V5h2V3h3v3h-2v2h-2v1h-1v2h1v1h2v2h2v3h-3v-2h-2v-2h-1v-1H9v1H8v2H6v2H3v-3h2v-2h2v-1h1V9H7V8H5V6H3z",
};

export type SidebarGlyph = keyof typeof paths;

export function SidebarIcon({ name }: { name: SidebarGlyph }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" shapeRendering="crispEdges">
      <path fill="currentColor" fillRule="evenodd" d={paths[name]} />
    </svg>
  );
}

const chevron = "M1 3h3v2h2v2h2v2h2v2H8v2H6v2H4v2H1v-2h2v-2h2v-2h2V9H5V7H3V5H1z";

export function SidebarArrows() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" shapeRendering="crispEdges">
      <path d={chevron} />
      <path d={chevron} transform="translate(9 0)" />
    </svg>
  );
}
