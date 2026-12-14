import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { LoginRoute } from "../../components/route/PrivateRoute";

import {
  Wrapper, Card, CardTitle, Form, SubmitButton, StyledLink, Text, ErrorMessageWrapper,
  InputWrapper, StyledInput,
} from "../../components/input/AuthStyles";

const emailPattern = /^\w+((-\w+)|(\.\w+))*@[A-Za-z0-9]+((\.|-)[A-Za-z0-9]+)*\.[A-Za-z]+$/;
const signupError = "Failed to create an account.";

function passwordValidation(password: string) {
  if (!password) return "Password can not be empty.";
  if (!/^[A-Za-z0-9]+$/.test(password)) return "Password only allow a-z, A-Z and numbers.";
  if (password.length < 6 || password.length > 20) return "Minimum 6 characters in length, Maximum 20 characters.";
  return "";
}

const Signup = () => {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [passwordConfirm, setPasswordConfirm] = useState<string>("");
  const { signup } = useAuth();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showValidation, setShowValidation] = useState(false);
  const [submissionFailed, setSubmissionFailed] = useState(false);
  const [rejectedEmail, setRejectedEmail] = useState<string>();
  const nameError = name ? "" : "Name can not be empty.";
  const emailError = !email ? "Email can not be empty." : emailPattern.test(email) ? "" : "Invalid email format.";
  const passwordError = passwordValidation(password);
  const passwordConfirmError = !passwordConfirm
    ? "Password confirm can not be empty."
    : password === passwordConfirm ? "" : "Passwords didn't match.";
  const displayedEmailError = rejectedEmail === email ? "Invalid email" : emailError;

  const submitHandler = async () => {
    if (isLoading) return;
    setShowValidation(true);
    setRejectedEmail(undefined);
    if (nameError || emailError || passwordError || passwordConfirmError) {
      setSubmissionFailed(true);
      return;
    }

    setSubmissionFailed(false);
    setIsLoading(true);
    try {
      await signup(email, password, name);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "auth/invalid-email") {
        setRejectedEmail(email);
      }
      setSubmissionFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LoginRoute>
      <Wrapper>
        <Card>
          <CardTitle>Signup</CardTitle>
          {submissionFailed ? (
            <ErrorMessageWrapper>{signupError}</ErrorMessageWrapper>
          ) : (
            <div>Create your free GoalKit account.</div>
          )}
          <Form>
            <InputWrapper>
              <span>Name</span>
              <StyledInput
                type="text"
                required
                autoComplete="off"
                $isValid={!showValidation || !nameError}
                onChange={(e) => {
                  setName(e.target.value.trim());
                }}
              />
              {showValidation && nameError && (
                <ErrorMessageWrapper>{nameError}</ErrorMessageWrapper>
              )}
            </InputWrapper>
            <InputWrapper>
              <span>Email</span>
              <StyledInput
                type="email"
                required
                autoComplete="off"
                $isValid={!showValidation || !displayedEmailError}
                onChange={(e) => {
                  setEmail(e.target.value.trim());
                  setRejectedEmail(undefined);
                }}
              />
              {showValidation && displayedEmailError && (
                <ErrorMessageWrapper>{displayedEmailError}</ErrorMessageWrapper>
              )}
            </InputWrapper>
            <InputWrapper>
              <span>Password</span>
              <StyledInput
                type="password"
                required
                autoComplete="off"
                $isValid={!showValidation || !passwordError}
                onChange={(e) => {
                  setPassword(e.target.value);
                }}
              />
              {showValidation && passwordError && (
                <ErrorMessageWrapper>{passwordError}</ErrorMessageWrapper>
              )}
            </InputWrapper>
            <InputWrapper>
              <span>Password Confirm</span>
              <StyledInput
                type="password"
                required
                autoComplete="off"
                $isValid={!showValidation || !passwordConfirmError}
                onChange={(e) => {
                  setPasswordConfirm(e.target.value);
                }}
              />
              {showValidation && passwordConfirmError && (
                <ErrorMessageWrapper>
                  {passwordConfirmError}
                </ErrorMessageWrapper>
              )}
            </InputWrapper>
            <SubmitButton
              type="button"
              disabled={isLoading}
              onClick={submitHandler}
            >
              Signup
            </SubmitButton>
          </Form>
          <Text>
            {"Already have an account? "}
            <StyledLink to="/login">
              Login
            </StyledLink>
          </Text>
        </Card>
      </Wrapper>
    </LoginRoute>
  );
};

export default Signup;
