import styled from "styled-components";

const Scene = styled.svg`
  display: none;
  position: absolute;
  right: 0;
  top: 0;
  width: 100%;
  color: var(--accent);
  pointer-events: none;
  html:is([data-style="pixel"], [data-style="soft"]) & { display: block; }
  html[data-style="pixel"] & .curves, html[data-style="soft"] & .steps { display: none; }
`;

export default function Landscape() {
  return (
    <Scene viewBox="0 0 600 168" aria-hidden="true">
      <circle cx="425" cy="68" r="39" fill="#ffca70" />
      <path fill="white" opacity=".8" d="M60 64v-9h24V43h38v12h22v9zm230-28v-9h21v-9h24v9h18v9zm186 40V64h18V51h44v13h20v12z" />
      <g fill="currentColor" className="steps">
        <path opacity=".35" d="M0 168v-30h45v-20h36V94h41V72h52v24h39v21h61V94h40V74h48v21h41v14h80V90h43V71h44V55h30V168Z" />
        <path opacity=".62" d="M0 168v-13h135v-22h83v-20h54V93h56v22h43v23h100v-19h41V99h52v23h36v46Z" />
      </g>
      <g fill="currentColor" className="curves">
        <path opacity=".35" d="M0 168Q130 20 232 103T430 97Q540 12 600 80V168Z" />
        <path opacity=".62" d="M0 168Q44 131 130 144C230 149 229 57 371 127S501 51 600 99V168Z" />
      </g>
    </Scene>
  );
}
