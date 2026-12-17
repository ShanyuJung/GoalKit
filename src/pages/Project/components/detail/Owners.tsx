import { SectionTitle } from "./SectionTitle";
import styled from "styled-components";
import closeIcon from "../../../../assets/close-svgrepo-com.svg?react";
import OwnerIcon from "../../../../assets/user-svgrepo-com.svg?react";
import { MemberInterface } from "../../../../types";

const OwnerList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const OwnerWrapper = styled.div`
  width: fit-content;
  max-width: 100%;
  overflow-wrap: anywhere;
  padding: 2px 0px 2px 15px;
  border-radius: 5px;
  background-color: var(--tint);
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  cursor: default;
`;

const OwnerPoint = styled.div`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: var(--tint);
  margin-right: 10px;
  flex-shrink: 0;
`;

const Owner = styled.div`
  display: flex;
  align-items: center;
  flex-grow: 1;
`;

const RemoveOwnerButton = styled(closeIcon)`
  width: 30px;
  height: 30px;
  cursor: pointer;

  path {
    fill: var(--muted);
  }

  &:hover {
    path {
      fill: var(--ink);
    }
  }
`;

interface Props {
  ownerInfo: MemberInterface[];
  removeOwnerHandler(id: string): void;
}

const Owners: React.FC<Props> = ({ ownerInfo, removeOwnerHandler }) => {
  if (ownerInfo?.length === 0) {
    return null;
  }

  return (
    <div>
      <SectionTitle>
        <OwnerIcon />
        <span>Owner</span>
      </SectionTitle>
      <OwnerList>
        {ownerInfo && ownerInfo.length > 0
          ? ownerInfo?.map((owner) => {
              return (
                <OwnerWrapper key={owner.uid}>
                  <OwnerPoint />
                  <Owner>{owner.displayName}</Owner>
                  <RemoveOwnerButton
                    onClick={() => {
                      removeOwnerHandler(owner.uid);
                    }}
                  />
                </OwnerWrapper>
              );
            })
          : null}
      </OwnerList>
    </div>
  );
};

export default Owners;
