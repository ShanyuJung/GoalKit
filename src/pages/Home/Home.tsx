import { Link } from "react-router";
import styled, { keyframes } from "styled-components";
import { useAuth } from "../../contexts/AuthContext";
import ExampleBoard from "./ExampleBoard";

const revealLine = keyframes`
  from { opacity: 0; transform: translateY(0.25em); }
`;

const Hero = styled.section`
  max-width: 1480px;
  margin: auto;
  min-height: min(760px, calc(100dvh - 70px));
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  align-items: center;
  gap: 4%;
  padding: 48px 5%;

  h1 {
    margin: 0;
    font-size: clamp(38px, 4.45vw, 68px);
    line-height: 1.08;
    letter-spacing: -0.055em;
    span { display: block; width: fit-content; }
    span:last-child {
      position: relative;
      color: var(--accent);
      &::after {
        content: "";
        position: absolute;
        inset: auto 0 -0.06em;
        height: 0.045em;
        border-radius: 1em;
        background: currentColor;
        transform: scaleX(0);
        transform-origin: left;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      span { animation: ${revealLine} 900ms ease-out backwards; }
      span:last-child { animation-delay: 350ms; }
      span:last-child::after { transition: transform 260ms ease-out; }
    }
    @media (hover: hover) {
      &:hover span:last-child::after { transform: scaleX(1); }
    }
  }

  p {
    max-width: 420px;
    color: var(--muted);
    font-size: 18px;
    line-height: 1.7;
    margin: 24px 0 32px;
  }

  a {
    display: inline-flex;
    gap: 12px;
    padding: 16px 24px;
    border-radius: var(--card-radius);
    html[data-style="pixel"] & { box-shadow: var(--shadow); }
    color: var(--on-accent);
    background: var(--accent);
    font-weight: 600;
    text-decoration: none;
    &:hover { background: var(--accent-hover); }
  }

  @media (max-width: 920px) {
    grid-template-columns: 1fr;
    gap: 28px;
    padding: 32px 4%;
    h1 { font-size: clamp(35px, 10vw, 64px); }
    text-align: center;
    h1 span { margin-inline: auto; }
    p { margin: 16px auto 24px; font-size: 16px; }
  }
  @media (max-width: 920px) and (max-height: 500px) and (orientation: landscape) {
    padding-block: 16px;
    h1 { font-size: clamp(32px, 5vw, 44px); }
    p { margin: 12px auto 16px; line-height: 1.45; }
    a { padding-block: 12px; }
  }
  @media (max-width: 556px) and (max-height: 680px) {
    padding-block: 16px;
    gap: 16px;
    h1 { font-size: 32px; }
    p { margin: 8px auto 12px; line-height: 1.4; }
    a { padding-block: 12px; }
  }
`;

const Guide = styled.section`
  margin: auto;
  max-width: 1330px;
  width: 90%;
  padding: 42px 0 80px;
  border-top: 1px solid var(--line);
  h2 { font-size: clamp(24px, 3vw, 36px); letter-spacing: -0.035em; margin: 0 0 28px; }
  ol {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px;
    padding: 0;
    margin: 0;
  }
  h3 { font-size: 19px; margin: 18px 0 8px; }
  p { font-size: 16px; line-height: 1.6; margin: 0; color: var(--muted); }
  @media (max-width: 760px) { ol { grid-template-columns: 1fr; gap: 32px; } }
`;

const Preview = styled.div`
  display: grid;
  place-content: center;
  background: var(--panel);
  border-radius: var(--panel-radius);
  height: 142px;
  padding: 16px;
  font-size: 14px;
  > div {
    display: grid;
    align-items: center;
    width: min(240px, 26vw);
    border-radius: var(--card-radius);
    background: var(--surface);
    border: 1px solid var(--line);
    padding: 14px;
    box-shadow: var(--shadow);
    gap: 10px;
  }
  span { display: flex; align-items: center; gap: 8px; }
  b { background: var(--tint); color: var(--accent); padding: 4px 9px; border-radius: 50%; }
  i { display: block; height: 9px; border-radius: var(--control-radius); background: var(--accent); }
  li:nth-child(2) & { background: color-mix(in srgb, var(--apricot) 13%, var(--canvas)); }
  li:last-child & { background: color-mix(in srgb, var(--purple) 14%, var(--canvas)); }
  @media (max-width: 760px) { > div { width: min(240px, 76vw); } }
`;

function LaunchGuide() {
  return (
    <Guide aria-labelledby="example-guide">
      <h2 id="example-guide">How a team ships a website</h2>
      <ol>
        <li>
          <Preview aria-hidden="true">
            <div><strong>Design the pricing page</strong><span><b>A</b>Alex · Design</span></div>
          </Preview>
          <h3>Assign the work</h3>
          <p>Alex owns the pricing page. Mia reviews the copy. Open a card to see who’s responsible.</p>
        </li>
        <li>
          <Preview aria-hidden="true">
            <div><strong>2 of 3 complete</strong><i style={{ background: "linear-gradient(to right, var(--accent) 67%, var(--panel) 67%)" }} /></div>
          </Preview>
          <h3>Track what’s finished</h3>
          <p>When Alex checks off the design, the board updates. Moving a card on its own won’t change the count.</p>
        </li>
        <li>
          <Preview aria-hidden="true">
            <div>
              <strong>Launch week</strong>
              <i style={{ width: "42%", background: "var(--purple)" }} />
              <i style={{ width: "50%", marginLeft: "26%" }} />
              <i style={{ width: "34%", marginLeft: "66%", background: "var(--apricot)" }} />
            </div>
          </Preview>
          <h3>Plan the handoff</h3>
          <p>Set dates on the cards. The Gantt chart shows when the design and copy reviews overlap before launch.</p>
        </li>
      </ol>
    </Guide>
  );
}

export default function Home() {
  const { currentUser } = useAuth();
  return (
    <main>
      <Hero>
        <div>
          <h1><span>Assign tasks.</span><span>See progress.</span></h1>
          <p>Plan projects, assign tasks and track deadlines on one shared board.</p>
          <Link to={currentUser ? "/dashboard" : "/login"}>
            {currentUser ? "Back to Dashboard" : "Get Started"}<span aria-hidden="true"> →</span>
          </Link>
        </div>
        <ExampleBoard />
      </Hero>
      <LaunchGuide />
    </main>
  );
}
