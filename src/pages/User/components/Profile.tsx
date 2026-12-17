import { PrimaryButton, TextField } from "../../../components/Controls";
import { FormEvent, useRef, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import AuthInput from "../../../components/input/AuthInput";
import styled from "styled-components";
import ReactLoading from "react-loading";

const Wrapper = styled.div`
  padding: clamp(20px, 5vw, 56px) 16px;
  display: grid;
  justify-items: center;
  gap: 16px;
`;

const Card = styled.div`
  width: min(440px, 100%);
  min-width: 0;
  padding: clamp(20px, 4vw, 32px);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: var(--shadow);
  button { min-height: 42px; }
`;

const Form = styled.form`
  display: grid;
  gap: 20px;
`;

const ImageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`;

const DefaultImage = styled.div`
  display: grid;
  place-items: center;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: var(--tint);
  color: var(--accent);
  font-size: 32px;
  font-weight: 650;
`;

const ProfileTextWrapper = styled.div`
  display: grid;
  gap: 6px;
  min-width: 0;
  input { width: 100%; font-family: var(--mono); }
  p { margin: 0; font-size: var(--text-small); line-height: 1.5; color: var(--muted); }
`;

const EditTitle = styled.h2`
  margin: 0;
  text-align: center;
  font-size: 22px;
  line-height: 28px;
  letter-spacing: -0.02em;
`;

const ProfileTitle = styled.div`
  font-size: var(--text-small);
  font-weight: 600;
  color: var(--muted);
`;

const ProfileText = styled.div`
  font-size: var(--text-title);
  line-height: 24px;
  font-weight: 500;
  overflow-wrap: anywhere;
`;

const EndEdit = styled.button`
  font-size: var(--text-body);
  color: var(--accent);
  font-weight: 600;
  background: transparent;
  border: none;
  cursor: pointer;
  &:hover { text-decoration: underline; }
`;

const ErrorMessageWrapper = styled.div`
  border: 1px solid var(--error);
  border-radius: 5px;
  color: var(--error);
  width: 100%;
  text-align: center;
  font-size: 16px;
  min-height: 40px;
  line-height: 20px;
  padding: 10px;
  background-color: var(--panel);
  margin-bottom: 5px;
  filter: brightness(110%);
`;

const MessageWrapper = styled.div`
  border: 1px solid var(--accent);
  border-radius: 5px;
  color: var(--accent);
  width: 100%;
  text-align: center;
  font-size: 16px;
  min-height: 40px;
  line-height: 20px;
  padding: 10px;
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
          <ProfileTitle>Name</ProfileTitle>
          <ProfileText>{currentUser && currentUser.displayName}</ProfileText>
        </ProfileTextWrapper>
        <ProfileTextWrapper>
          <ProfileTitle>Member ID</ProfileTitle>
          <TextField aria-label="Member ID" readOnly value={currentUser?.uid || ""} onFocus={event => event.target.select()} />
          <p>Share your Member ID with a workspace owner to join their workspace.</p>
        </ProfileTextWrapper>
        <ProfileTextWrapper>
          <ProfileTitle>Email</ProfileTitle>
          <ProfileText>{currentUser && currentUser.email}</ProfileText>
        </ProfileTextWrapper>
        <PrimaryButton
          disabled={isLoading}
          onClick={() => {
            setMessage("");
            setErrorMessage("");
            setIsEdit(true);
          }}
        >
          Edit Profile
        </PrimaryButton>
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
        <PrimaryButton>Update Profile</PrimaryButton>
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
