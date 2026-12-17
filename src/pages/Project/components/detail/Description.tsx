import { SectionTitle } from "./SectionTitle";
import { ActionButton, PrimaryButton, TextBox } from "../../../../components/Controls";
import { FormEvent, useRef, useState } from "react";
import styled from "styled-components";
import { showAlert } from "../../../../utils/showAlert";
import { CardIcon, IconButton } from "../../../../components/CardIcon";

const Form = styled.form`
  display: flex;
  flex-direction: column;
`;

const DescriptionText = styled.div<{
  backgroundColor: string;
  isEdit: boolean;
}>`
  background: ${props => props.backgroundColor};
  padding: ${props => props.backgroundColor === "inherit" ? "0" : "12px"};
  border-radius: 8px;
  display: ${props => props.isEdit ? "none" : "block"};
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  cursor: text;
  line-height: 1.65;
`;

const EditBlockWrapper = styled.div<{ isEdit: boolean }>`
  display: ${props => props.isEdit ? "flex" : "none"};
  flex-direction: column;
  gap: 12px;
`;

const TextArea = styled(TextBox)`
  resize: vertical;
  line-height: 1.6;
`;

const ButtonWrapper = styled.div`
  display: flex;
  gap: 8px;
`;

interface Props {
  text: string;
  onSubmit(text: string): void;
}

const Description: React.FC<Props> = ({ text, onSubmit }) => {
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [isEdit, setIsEdit] = useState(false);

  const submitHandler = (event: FormEvent) => {
    event.preventDefault();
    if (
      !descriptionRef.current ||
      descriptionRef.current?.value.trim() === text
    ) {
      setIsEdit(false);
      return;
    }
    const newDescription = descriptionRef.current.value.trim();
    if (newDescription.length > 500) {
      showAlert(
        "Invalid card name",
        "Card name must not contain over 500 characters.",
        "warning"
      );
      return;
    }

    onSubmit(newDescription);
    setIsEdit(false);
  };

  return (
    <div>
      <Form onSubmit={submitHandler}>
        <SectionTitle>
          <CardIcon name="description" />
          <label htmlFor="description">Description</label>
          {!isEdit && <IconButton style={{ marginLeft: "auto" }} type="button" aria-label="Edit description"
            onClick={() => { setIsEdit(true); requestAnimationFrame(() => descriptionRef.current?.focus()); }}>
            <CardIcon name="edit" />
          </IconButton>}
        </SectionTitle>
        {text ? (
          <DescriptionText
            backgroundColor="inherit"
            isEdit={isEdit}
            onClick={() => {
              setIsEdit(true);
            }}
          >
            {text}
          </DescriptionText>
        ) : (
          <DescriptionText
            backgroundColor="var(--panel)"
            isEdit={isEdit}
            onClick={() => {
              setIsEdit(true);
            }}
          >
            Click to add description
          </DescriptionText>
        )}
        <EditBlockWrapper isEdit={isEdit}>
          <TextArea
            id="description"
            name="description"
            defaultValue={text}
            placeholder="Type to add description"
            rows={4}
            ref={descriptionRef}
          />
          <ButtonWrapper>
            <PrimaryButton>Save</PrimaryButton>
            <ActionButton
              type="button"
              onClick={() => {
                setIsEdit(false);
              }}
            >
              Cancel
            </ActionButton>
          </ButtonWrapper>
        </EditBlockWrapper>
      </Form>
    </div>
  );
};

export default Description;
