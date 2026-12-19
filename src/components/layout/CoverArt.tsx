import { useId } from "react";
import styled from "styled-components";
import type { Cover } from "../../utils/workspaceCover";

const Scene = styled.svg`
  display: block;
  width: 100%;
  aspect-ratio: 480 / 168;
  html[data-style="pixel"] & { shape-rendering: crispEdges; }
`;

const sky = {
  alpine: ["light-dark(#81d5d4, #264966)", "light-dark(#fff5c7, #83c5bc)"],
  lighthouse: ["light-dark(#fc9279, #513b73)", "light-dark(#ffe7ac, #fc9686)"],
  orbit: ["light-dark(#373275, #141439)", "light-dark(#b595ef, #574899)"],
};

function Alpine() {
  return <>
    <circle cx="309" cy="56" r="36" fill="#fff4bd" />
    <path fill="#fff" opacity=".6" d="M15 40q6-11 23-9q13-24 34-2q17-2 21 11zm322 23q6-8 17-7q15-20 33 0q11-1 15 7z" />
    <path fill="#6499ac" d="M0 85L104 47l79 50 73-44 54 36 92-51 78 50v32H0z" />
    <path fill="#397789" d="M33 112l89-56 16 6 48-44 33 22 71 72z" />
    <path fill="#235973" d="M186 18l33 22 71 72h-51l-52-62-18 12z" />
    <path fill="#faf9ea" d="M134 66l52-48 33 22 30 31-33-17 2 12-26-21-14 14-5-8-20 19 1-12z" />
    <path fill="#3e907e" d="M0 52q64 9 111 33t109 24q68-1 147-26t113-15v52H0z" />
    <path fill="light-dark(#5ec2bb, #367e8c)" d="M0 110h480v58H0z" />
    <path fill="#246260" d="M0 76q46 2 94 26l71 14H0zm480 5q-53-4-103 22l-81 11h184z" />
    <path stroke="#fff0b4" strokeWidth="3" strokeLinecap="round" d="M220 116h46m-36 7h57m-40 8h18m-58 9h37m21 8h23m-118-21h17m116 0h36" />
    <path fill="#123f4a" d="M0 114l43 9 60 23 89 22H0zm480-7-69 22-95 22-23 17h187z" />
    {[12, 47, 78, 111, 370, 402, 429, 466].map((x, i) =>
      <path key={x} fill={i % 2 ? "#123f4a" : "#195557"}
        transform={`translate(${x} 157) scale(${[1.3, 1, .75, .4, .53, .8, 1.15, 1.4][i]})`}
        d="M0-87l-15 35h6l-12 23h9L-25-3h50L12-29h9L9-52h6z" />)}
  </>;
}

function Lighthouse() {
  return <>
    <circle cx="179" cy="77" r="44" fill="#fff5bc" />
    <path fill="#fff3d6" opacity=".65" d="M37 47h95l-14-6H94Q80 22 63 40zm167 28h83q-9-6-23-5-17-16-35 0z" />
    <path fill="#976386" d="M0 67l48 11 35 18 37 4 25 8H0zm480 3-80 14-52-4-95 28h227z" />
    <path fill="light-dark(#5885a7, #384a7f)" d="M0 106h480v62H0z" />
    <path stroke="#ffdca0" strokeWidth="4" strokeLinecap="round" d="M131 110h95m-75 8h62m-44 8h23m-39 10h44m-22 11h16" />
    <path stroke="#aecfe2" strokeWidth="2" d="M6 123h42m16 21h43m-83 10h33m165-27h20m-33 28h77" />
    <path fill="#fff4dc" d="M102 130H82l20-31zm3-24v24h12zM319 103l8-59h21l8 59z" />
    <path fill="#db5241" d="M325 60h25l2 12h-29zm-4 26h33l2 14h-37zm1-53 15-13 16 13z" />
    <path fill="#333257" d="M79 132h41l-7 6H86zM323 32h29v14h4v5h-37v-5h4zm12 43h5v7h-5z" />
    <path fill="#ffe895" d="M327 35h9v10h-9zm12 0h9v10h-9z" />
    <path fill="#38315b" d="M480 69l-89 24-60 4-40 14-12 23-33 6-23 28h257z" />
    <path fill="#745176" d="M480 75l-88 29-32 48-21-24-48-17 40-14 60-4z" />
    <path fill="#e87962" d="M480 63l-93 25-62 5-36 17 60-8 49-2 82-23z" />
    <path fill="none" stroke="#41345e" strokeWidth="3" strokeLinecap="round" d="M231 41q9-2 14 5 4-11 15-12m4 20q7-2 11 4 3-8 10-8" />
  </>;
}

function Orbit() {
  return <>
    <g fill="#fff5ce">
      {[[43, 87], [89, 34], [135, 55], [306, 24], [362, 80], [432, 40], [207, 108]].map(([x, y]) =>
        <path key={x} transform={`translate(${x} ${y})`} d="M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2z" />)}
      {Array.from({ length: 36 }, (_, i) =>
        <circle key={i} cx={i * 73 % 480} cy={i * i * 11 % 123} r={i % 3 ? 1 : 2} />)}
    </g>
    <circle cx="393" cy="46" r="14" fill="#92dadb" />
    <circle cx="389" cy="42" r="10" fill="#b9f5e1" />
    <g transform="translate(239 77) rotate(-19)">
      <ellipse rx="111" ry="20" fill="none" stroke="#bba8ff" strokeWidth="6" />
      <circle r="55" fill="#fa917f" />
      <path fill="#ffd59f" d="M-55 0a55 55 0 0 1 110 0H26q-8 0-8-6t8-6h13q10 0 10-7t-10-7H-8q-8 0-8 6t8 6H2q7 0 7 7T2 0z" />
      <path fill="#d16285" d="M-50 23q49 17 100 0A55 55 0 0 1-50 23" />
      <path fill="none" stroke="#ffedd1" strokeWidth="7" d="M-111 0a111 20 0 0 0 222 0" />
    </g>
    <path fill="#6757aa" d="M0 109q78-31 153 13t139 10q109-60 188-25v61H0z" />
    <path fill="#3c3479" d="M0 123q60-22 163 13t200-3q62-19 117 3v32H0z" />
    <path fill="#252554" d="M0 140q37-13 162 28H0zm480 0q-75-6-157 28h157z" />
  </>;
}

export default function CoverArt({ cover }: { cover: Exclude<Cover, "default"> }) {
  const id = useId();
  const [top, horizon] = sky[cover];
  return (
    <Scene viewBox="0 0 480 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="75%">
          <stop stopColor={top} />
          <stop offset="1" stopColor={horizon} />
        </linearGradient>
      </defs>
      <rect width="480" height="168" fill={`url(#${id})`} />
      {cover === "alpine" ? <Alpine /> : cover === "lighthouse" ? <Lighthouse /> : <Orbit />}
    </Scene>
  );
}
