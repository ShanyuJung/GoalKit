import { Link } from "react-router";
import styled, { keyframes } from "styled-components";
import { useAuth } from "../../contexts/AuthContext";

const Hero = styled.main`
  max-width: 1360px;
  margin: auto;
  min-height: calc(100dvh - 70px);
  display: grid;
  grid-template-columns: 4fr 5fr;
  align-items: center;
  gap: 6%;
  padding: 56px 5%;

  h1 {
    margin: 0;
    font-size: clamp(44px, 5.2vw, 80px);
    line-height: 1.08;
    letter-spacing: -0.055em;
    span { display: block; color: var(--accent); }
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
    border-radius: 12px;
    color: var(--on-accent);
    background: var(--accent);
    font-weight: 600;
    text-decoration: none;
    &:hover { background: var(--accent-hover); }
  }

  @media (max-width: 920px) {
    grid-template-columns: 1fr;
    gap: 40px;
    padding: 44px 5%;
    text-align: center;
    p { margin: 16px auto 24px; font-size: 16px; }
  }
`;

const dropCard = keyframes`
  0% {
    opacity: 0;
    transform: translate(3cqw, -34cqw) rotate(8deg);
    animation-timing-function: ease-in;
  }
  28% { opacity: 1; }
  64% {
    transform: translate(-1cqw, 1cqw) rotate(-6deg);
    animation-timing-function: ease-out;
  }
  80% {
    transform: translateY(-2cqw) rotate(2deg);
    animation-timing-function: ease-in;
  }
  100% { transform: translateY(0) rotate(0); }
`;

const Example = styled.figure`
  margin: 0 auto;
  width: 100%;
  max-width: 660px;
  padding: 14% 5%;
  border-radius: 28px;
  background: radial-gradient(var(--edge) 1px, transparent 1px) 0 0 / 18px 18px, var(--tint);
  text-align: left;
  container-type: inline-size;

  section {
    background: var(--surface);
    box-shadow: 0 18px 38px #10293529;
    border-radius: 3cqw;
    padding: 4cqw;
    font-size: 4cqw;
    font-weight: 600;
  }
  article {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2cqw;
    margin-top: 4cqw;
    font-size: 2.6cqw;
  }
  div {
    padding: 2cqw;
    background: var(--canvas);
    border-radius: 2cqw;
    min-height: 46cqw;
  }
  small {
    display: block;
    margin-top: 2cqw;
    background: var(--surface);
    padding: 2cqw;
    border-radius: 1.5cqw;
    box-shadow: 0 2px 4px #18234114;
    font-size: 2.5cqw;
    &::before {
      content: "";
      display: block;
      width: 8cqw;
      height: 1.2cqw;
      margin-bottom: 2cqw;
      border-radius: 1cqw;
      background: #f8b558;
    }
  }
  div:nth-child(2) small {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${dropCard} 850ms 180ms backwards;
    }
    border: 0.3cqw solid var(--accent);
    &::before { background: var(--purple); }
  }
  div:last-child small::before { background: #38bb99; }
`;

export default function Home() {
  const { currentUser } = useAuth();
  return (
    <Hero>
      <div>
        <h1>One board.<span>One team.</span></h1>
        <p>Plan projects, assign tasks and track progress together, from the first idea to the final checkmark.</p>
        <Link to={currentUser ? "/dashboard" : "/login"}>
          {currentUser ? "Back to Dashboard" : "Get Started"}<span aria-hidden="true"> →</span>
        </Link>
      </div>
      <Example aria-label="Example project board">
        <section>
          Website launch
          <article>
            <div>To do<small>Review copy</small><small>Plan launch</small></div>
            <div>In progress<small>Design the pricing page</small></div>
            <div>Done<small>Pick colors</small><small>Update logo</small></div>
          </article>
        </section>
      </Example>
    </Hero>
  );
}
