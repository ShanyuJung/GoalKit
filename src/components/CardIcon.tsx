import styled from "styled-components";

// 以 16 × 16 的整數座標繪製，避免圖示邊緣模糊。
const paths = {
  comment: "M1 1h14v11H8l-5 4v-4H1zm2 2v7h2v2l2-2h6V3zM5 5h6v1H5zm0 2h4v1H5z",
  description: "M1 2h14v2H1zm0 5h11v2H1zm0 5h8v2H1z",
  todo: "M2 1h8v2H3v10h10V9h2v5h-1v1H2v-1H1V2h1z M5 7h2v1h1V7h2V5h2V3h3v2h-2v2h-2v2H9v2H7V9H5z",
  check: "M1 7h3v2h2V8h2V6h2V4h2V2h3v3h-2v2h-2v2H9v2H7v2H5v-2H3V9H1z",
  date: "M1 3h3V1h2v2h4V1h2v2h3v12H1zm2 2v2h10V5zm0 4v4h10V9zm2 1h2v2H5z",
  owner: "M5 1h6v1h1v5h-1v1H5V7H4V2h1zm1 2v3h4V3zM1 15v-4h2V9h10v2h2v4h-2v-3h-2v-1H5v1H3v3z",
  tag: "M1 1h8v2h2v2h2v2h2v3h-2v2h-2v2H9v1H7v-2H5v-2H3V9H1zm3 3v2h2V4z",
  plus: "M7 2h2v5h5v2H9v5H7V9H2V7h5z",
  close: "M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z",
  more: "M1 7h3v3H1zm5 0h3v3H6zm5 0h3v3h-3z",
  edit: "M1 15v-4h2V9h2V7h2V5h2V3h2V1h2v2h2v2h-2v2h-2v2H9v2H7v2H5v2zm2-2h2v-2H3z",
  down: "M2 5h3v2h2v2h2V7h2V5h3v3h-2v2h-2v2H6v-2H4V8H2z",
  trash: "M6 1h4v2h5v2H1V3h5zM3 6h10v9H3zm2 1v6h1V7zm5 0v6h1V7z",
};

export function CardIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <path fill="currentColor" fillRule="evenodd" d={paths[name]} />
    </svg>
  );
}

export const IconButton = styled.button`
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 6px;
  color: var(--muted);
  background: transparent;
  cursor: pointer;
  &:hover, &[aria-expanded="true"] { color: var(--accent); background: var(--tint); }
`;
