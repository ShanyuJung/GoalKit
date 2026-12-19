import type { ReactNode } from "react";
import styled from "styled-components";
import { LoginRoute } from "../route/PrivateRoute";
import Landscape from "../layout/Landscape";
import { CardIcon } from "../CardIcon";
import assistant from "../../assets/assistant.svg";

const Frame = styled.main`
  display: grid;
  grid-template-columns: minmax(0, 948px);
  place-content: center;
  min-height: calc(100dvh - 70px);
  padding: 32px 20px;
  @media (max-width: 760px) { grid-template-columns: minmax(0, 460px); padding: 16px 12px; }
`;

const Panel = styled.section`
  display: grid;
  grid-template-columns: 46% minmax(0, 1fr);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  box-shadow: var(--shadow);
  overflow: hidden;
  @media (max-width: 760px) { grid-template-columns: minmax(0, 1fr); }
`;

const Scene = styled.div`
  position: relative;
  overflow: hidden;
  display: grid;
  align-content: center;
  padding: 46px 10% 142px;
  background: var(--art), var(--tint);
  html[data-style="classic"] & { background: var(--tint); }
  > svg { top: auto; bottom: 0; display: block; width: 127%; }
  html:not([data-style="pixel"]) & .steps { display: none; }
  img { position: absolute; right: 14%; bottom: 8%; width: 70px; image-rendering: pixelated; }
  b { font-size: clamp(28px, 3.2vw, 42px); letter-spacing: -0.05em; line-height: 1.12; margin-bottom: 34px; }
  html[data-style="pixel"] & b { font-family: var(--mono); }
  @media (max-width: 760px) {
    height: 86px;
    padding: 0;
    b, div { display: none; }
    img { width: 48px; bottom: 16%; right: 16%; }
    > svg { width: min(112%, 360px); }
  }
  @media (max-height: 520px) and (max-width: 760px) { display: none; }
`;

const Task = styled.div`
  width: 91%;
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--surface);
  border-radius: var(--card-radius);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 12px;
  padding: 14px;
  &:nth-of-type(2) { margin-left: 9%; }
  svg { flex: none; color: var(--accent); }
  span { margin-left: auto; color: var(--muted); font: 13px var(--mono); }
`;

const Content = styled.div`
  align-self: center;
  padding: clamp(28px, 4.5vw, 58px);
  font-size: var(--text-body);
  line-height: 1.5;
  color: var(--muted);
  h1 { margin: 0 0 6px; font-size: 30px; letter-spacing: -0.035em; line-height: 1.2; color: var(--ink); }
  [role="status"] { color: var(--accent); font-weight: 600; }
  @media (max-width: 760px) { padding: 22px 20px; h1 { font-size: 26px; } }
`;

export default function AuthPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <LoginRoute>
      <Frame>
        <Panel>
          <Scene aria-hidden="true">
            <b>One team.<br />One board.</b>
            <Task><CardIcon name="check" />Approve copy<span>2/2</span></Task>
            <Task><CardIcon name="todo" />Review designs<span>3/4</span></Task>
            <Task><CardIcon name="date" />Launch website</Task>
            <Landscape />
            <img src={assistant} alt="" />
          </Scene>
          <Content>
            <h1>{title}</h1>
            {intro}
            {children}
          </Content>
        </Panel>
      </Frame>
    </LoginRoute>
  );
}
