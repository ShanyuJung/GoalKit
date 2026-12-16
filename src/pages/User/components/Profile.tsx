import { TextField } from "../../../components/Controls";
import { FormEvent, useRef, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import AuthInput from "../../../components/input/AuthInput";
import styled from "styled-components";
import ReactLoading from "react-loading";

const Wrapper = styled.div`
  padding: 50px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
`;

const Card = styled.div`
  width: min(450px, 100%);
  background: var(--surface);
  padding: 20px;
  border: 1px var(--line) solid;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 5px;

  @media (max-width: 500px) {
    width: 90%;
  }
`;

const Form = styled.form`
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
`;

const SubmitButton = styled.button`
  width: 80%;
  font-size: 20px;
  color: var(--on-accent);
  border: none;
  background-color: var(--accent);
  border: none;
  margin: 20px;
  border-radius: 5px;
  padding: 8px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    filter: brightness(110%);
  }

  @media (max-width: 500px) {
    font-size: 16px;
  }
`;

const ImageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`;

const DefaultImage = styled.div`
  width: 150px;
  height: 150px;
  font-size: 48px;
  color: var(--on-accent);
  border-radius: 50%;
  background-color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
`;

const ProfileTextWrapper = styled.div`
  display: flex;
  width: 80%;
  align-items: flex-end;
  min-height: 35px;
  overflow: hidden;

  @media (max-width: 500px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

const EditTitle = styled.div`
  color: var(--ink);
  font-size: 30px;
  font-weight: 600;
  margin-bottom: 5px;

  @media (max-width: 500px) {
    font-size: 24px;
  }
`;

const ProfileTitle = styled.div`
  width: 18%;
  font-size: 18px;
  margin-right: 5px;
  flex-shrink: 0;
  color: var(--ink);
  line-height: 27px;

  @media (max-width: 500px) {
    font-size: 16px;
  }
`;

const ProfileText = styled.div`
  font-size: 24px;
  color: var(--ink);
  line-height: 30px;
  font-weight: 600;
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  @media (max-width: 500px) {
    font-size: 18px;
    padding-left: 30px;
  }
`;

const EndEdit = styled.div`
  font-size: 16px;
  margin: 10px;
  cursor: pointer;
  color: var(--accent);
  font-weight: 600;

  &:hover {
    color: var(--ink);
    text-decoration: underline 2px;
    opacity: 0.7;
  }
`;

const ErrorMessageWrapper = styled.div`
  border: 1px solid var(--error);
  border-radius: 5px;
  color: var(--error);
  width: 80%;
  text-align: center;
  font-size: 16px;
  min-height: 40px;
  line-height: 40px;
  background-color: var(--panel);
  margin-bottom: 5px;
  filter: brightness(110%);
`;

const MessageWrapper = styled.div`
  border: 1px solid var(--accent);
  border-radius: 5px;
  color: var(--accent);
  width: 80%;
  text-align: center;
  font-size: 16px;
  min-height: 40px;
  line-height: 40px;
  background-color: var(--tint);
  margin-bottom: 5px;
  filter: brightness(110%);
`;

const Loading = styled(ReactLoading)`
  margin: auto;
`;

const Profile = () => {
  const [isEdit, setIsEdit] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const { currentUser, updateUserDisplayName } = useAuth();

  const onSubmitHandler = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage("");
    setMessage("");
    if (!nameRef.current?.value.trim()) {
      setErrorMessage("Can not enter empty name.");
      return;
    }

    if (
      currentUser &&
      nameRef.current.value.trim() === currentUser.displayName
    ) {
      setErrorMessage("New name is same to previous one.");
      return;
    }

    const newName = nameRef.current.value.trim();
    setMessage("");
    setErrorMessage("");
    setIsLoading(true);
    try {
      await updateUserDisplayName(newName);
      setMessage("Update user name succeed.");
      setTimeout(() => {
        setMessage("");
      }, 3000);
    } catch {
      setErrorMessage("Fail to update user name.");
    }
    setIsLoading(false);
  };

  const renderProfileCard = () => {
    return (
      <>
        <ImageWrapper>
          {isLoading && (
            <DefaultImage>
              <Loading />
            </DefaultImage>
          )}
          {!isLoading && <DefaultImage>{currentUser?.displayName.charAt(0) || "?"}</DefaultImage>}

        </ImageWrapper>
        <ProfileTextWrapper>
          <ProfileTitle>Name:</ProfileTitle>
          <ProfileText>{currentUser && currentUser.displayName}</ProfileText>
        </ProfileTextWrapper>
        <ProfileTextWrapper>
          <ProfileTitle>Member ID:</ProfileTitle>
          <TextField aria-label="Member ID" readOnly value={currentUser?.uid || ""} onFocus={event => event.target.select()} />
        </ProfileTextWrapper>
        <p>Share your Member ID with a workspace owner to join their workspace.</p>
        <ProfileTextWrapper>
          <ProfileTitle>Email:</ProfileTitle>
          <ProfileText>{currentUser && currentUser.email}</ProfileText>
        </ProfileTextWrapper>
        <SubmitButton
          disabled={isLoading}
          onClick={() => {
            setMessage("");
            setErrorMessage("");
            setIsEdit(true);
          }}
        >
          Edit Profile
        </SubmitButton>
      </>
    );
  };

  const renderEditBoard = () => {
    return (
      <Form onSubmit={onSubmitHandler}>
        <AuthInput
          labelText="Name"
          maxLength={80}
          type="text"
          defaultValue={currentUser ? currentUser.displayName : ""}
          ref={nameRef}
        />
        <SubmitButton>Update Profile</SubmitButton>
      </Form>
    );
  };

  return (
    <Wrapper>
      <Card>
        <EditTitle>Update Profile</EditTitle>
        {message === "" ? null : <MessageWrapper>{message}</MessageWrapper>}
        {errorMessage === "" ? null : (
          <ErrorMessageWrapper>{errorMessage}</ErrorMessageWrapper>
        )}
        {isEdit ? renderEditBoard() : renderProfileCard()}
      </Card>
      {isEdit ? (
        <EndEdit
          onClick={() => {
            if (isLoading) return;
            setMessage("");
            setErrorMessage("");
            setIsEdit(false);
          }}
        >
          Back to Dashboard
        </EndEdit>
      ) : null}
    </Wrapper>
  );
};

export default Profile;
