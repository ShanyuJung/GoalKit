import React from "react";
import ReactDOM from "react-dom";
import styled from "styled-components";

const Backdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  z-index: 80;
  background-color: #0d1a26a8;
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(800px, calc(100% - 24px));
  height: fit-content;
  max-height: calc(100dvh - 40px);
  overflow-y: auto;
  background: var(--surface);
  border-radius: var(--panel-radius);
  box-shadow: 0 24px 72px #142a3340;
  z-index: 90;
  overscroll-behavior: contain;
`;

const portalElement: HTMLElement | null = document.getElementById("overlays");

interface Props {
  onClose: () => void;
  children: React.ReactNode;
}

const Modal: React.FC<Props> = ({ onClose, children }) => {
  if (!portalElement) return <></>;

  return (
    <>
      {ReactDOM.createPortal(<Backdrop onClick={onClose} />, portalElement)}
      {children &&
        ReactDOM.createPortal(
          <ModalOverlay>
            <div>{children}</div>
          </ModalOverlay>,
          portalElement
        )}
    </>
  );
};

export default Modal;
