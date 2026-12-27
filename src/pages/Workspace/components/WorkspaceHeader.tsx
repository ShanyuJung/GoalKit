import { useRef, useState } from "react";
import styled from "styled-components";
import { CardIcon } from "../../../components/CardIcon";
import { ActionButton, PrimaryButton } from "../../../components/Controls";
import CoverArt from "../../../components/layout/CoverArt";
import Landscape from "../../../components/layout/Landscape";
import { SidebarIcon } from "../../../components/layout/sidebar/SidebarIcon";
import { covers, useWorkspaceCover, type Cover } from "../../../utils/workspaceCover";

const Banner = styled.div`
  flex: none;
  display: grid;
  align-items: center;
  position: relative;
  overflow: hidden;
  margin: 24px var(--workspace-gutter) 24px;
  border-radius: var(--panel-radius);
  background: var(--tint);
  > div { min-width: 0; padding: 20px 26px 14px; }
  small {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    font-weight: 650;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ink);
  }
  small svg { width: 16px; height: 16px; }
  h1 { margin: 6px 0; font-size: var(--page-title); letter-spacing: -0.035em; overflow-wrap: anywhere; }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    min-width: 44px;
    margin-left: -8px;
    padding: 8px;
    gap: 8px;
    border: 0;
    background: transparent;
    font-size: var(--text-small);
    color: var(--ink);
    &:enabled:hover { background: var(--surface); }
  }
  p { margin: 10px 0 0; font-size: var(--text-body); }
  &[data-cover="default"] {
    > svg { width: 42%; top: auto; bottom: 0; }
    html:is([data-style="pixel"], [data-style="soft"]) & > div { padding-right: 43%; }
  }
  &:not([data-cover="default"]) {
    grid-template-columns: minmax(0, 1fr) min(54%, 620px);
    > svg { height: 100%; max-height: 184px; }
  }
  @media (max-width: 600px) {
    margin-block: 16px;
    > div {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 4px 8px;
      padding: 14px 12px 14px 16px;
    }
    h1 { grid-column: 1; margin: 0; }
    button { grid-area: 1 / 2 / 3; margin: 0; }
    button span { display: none; }
    p { grid-column: 1 / -1; }
    &:not([data-cover="default"]) {
      grid-template-columns: 100%;
      > svg { grid-row: 1; height: min(28vw, 124px); }
    }
    html:is([data-style="pixel"], [data-style="soft"]) &[data-cover="default"] > div {
      padding: 14px 12px 64px 16px;
    }
    &[data-cover="default"] > svg { width: min(100%, 250px); }
  }
  @media (max-height: 450px) and (min-width: 601px) {
    margin-block: 10px;
    > div { padding: 12px 16px; }
    &[data-cover="default"] > div { padding-right: 70px; }
    h1 { font-size: 22px; margin: 0; }
    button { position: absolute; right: 10px; top: 10px; background: var(--surface); }
    button span { display: none; }
    &:not([data-cover="default"]) > svg { max-height: 88px; }
  }
`;

const Picker = styled.dialog`
  width: min(500px, calc(100% - 24px));
  max-height: 92dvh;
  padding: clamp(16px, 4vw, 24px);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow);
  &::backdrop { background: #10152d99; }
  h2 { margin: 0; font-size: 21px; }
  p { color: var(--muted); margin: 6px 0 18px; font-size: var(--text-body); }
  section { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  label {
    display: flex;
    flex-direction: column;
    border-radius: var(--card-radius);
    overflow: hidden;
    border: 1px solid var(--line);
    cursor: pointer;
  }
  label:hover { border-color: var(--accent); }
  label:has(:checked) { box-shadow: 0 0 0 2px var(--accent); background: var(--tint); }
  label:has(:focus-visible) { outline: 2px dashed var(--ink); outline-offset: 4px; }
  label span { flex: 1; display: flex; align-items: center; gap: 6px; padding: 10px 6px; font-size: var(--text-body); }
  input { margin: 0; flex: none; width: 16px; height: 16px; cursor: pointer; }
  footer { display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px; }
`;

const Preview = styled.div`
  position: relative;
  aspect-ratio: 480 / 168;
  background: var(--tint);
  html:not([data-style="pixel"], [data-style="soft"]) & { background: var(--canvas); }
  svg { top: auto; bottom: 0; width: 80%; }
  &::before, &::after {
    content: "";
    position: absolute;
    background: var(--accent);
    left: 10%;
    top: 28%;
    height: 10%;
    width: 38%;
    border-radius: var(--control-radius);
  }
  &::after { top: 48%; width: 24%; opacity: .45; }
`;

interface Props {
  uid: string;
  workspaceID: string;
  title: string;
}

export default function WorkspaceHeader({ uid, workspaceID, title }: Props) {
  const { cover, save, isTemporary } = useWorkspaceCover(uid, workspaceID);
  const [draft, setDraft] = useState<Cover>(cover);
  const dialogRef = useRef<HTMLDialogElement>(null);

  return <>
    <Banner data-cover={cover}>
      <div>
        <small><SidebarIcon name="workspace" />Workspace</small>
        <h1>{title}</h1>
        <ActionButton aria-label="Change cover" title="Change cover" aria-haspopup="dialog" onClick={() => {
          setDraft(cover);
          dialogRef.current?.showModal();
          dialogRef.current?.querySelector<HTMLInputElement>(`input[value="${cover}"]`)?.focus();
        }}>
          <CardIcon name="edit" /><span>Change cover</span>
        </ActionButton>
        {isTemporary && <p role="status">Couldn’t save to this browser. This change lasts until you reload this tab.</p>}
      </div>
      {cover === "default" ? <Landscape /> : <CoverArt cover={cover} />}
    </Banner>
    <Picker ref={dialogRef} aria-labelledby="cover-heading" aria-describedby="cover-help">
      <h2 id="cover-heading">Workspace cover</h2>
      <p id="cover-help">Only you see this cover in this browser.</p>
      <section role="radiogroup" aria-labelledby="cover-heading">
        {covers.map(({ id, name }) => (
          <label key={id}>
            {id === "default" ? <Preview><Landscape /></Preview> : <CoverArt cover={id} />}
            <span>
              <input type="radio" name="cover" value={id} checked={draft === id} onChange={() => setDraft(id)} />
              {name}
            </span>
          </label>
        ))}
      </section>
      <footer>
        <ActionButton onClick={() => dialogRef.current?.close()}>Cancel</ActionButton>
        <PrimaryButton onClick={() => {
          save(draft);
          dialogRef.current?.close();
        }}>Save cover</PrimaryButton>
      </footer>
    </Picker>
  </>;
}
