import { useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import AuthInput from "../../components/input/AuthInput";
import { LoginRoute } from "../../components/route/PrivateRoute";

import {
  Wrapper, Card, CardTitle, Form, SubmitButton, StyledLink, Text, ErrorMessageWrapper,
} from "../../components/input/AuthStyles";

const ForgotPassword = () => {
  const emailRef = useRef<HTMLInputElement>(null);
  const { resetPassword } = useAuth();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [message, setMessage] = useState<string>("");

  const submitHandler = async (event: React.SyntheticEvent) => {
    event.preventDefault();
    if (isLoading) return;

    const email = emailRef.current?.value || "";

    try {
      setErrorMessage("");
      setMessage("");
      setIsLoading(true);
      await resetPassword(email);
      setMessage("Please, check your inbox for password reset letter.");
    } catch {
      setErrorMessage("Failed to reset password.");
    }
    setIsLoading(false);
  };

  return (
    <LoginRoute>
      <Wrapper>
        <Card>
          <CardTitle>Reset password</CardTitle>
          {message || errorMessage ? null : (
            <div>Enter your email to receive a reset link.</div>
          )}
          {message !== "" && <div role="status">{message}</div>}
          {errorMessage !== "" && (
            <ErrorMessageWrapper>{errorMessage}</ErrorMessageWrapper>
          )}
          <Form onSubmit={submitHandler}>
            <AuthInput labelText="Email" type="email" ref={emailRef} />
            <SubmitButton disabled={isLoading}>Send reset email</SubmitButton>
          </Form>
          <StyledLink to="/login">
            Back to Login
          </StyledLink>
          <Text>
            {"Don't have an account? "}
            <StyledLink to="/signup">
              Signup
            </StyledLink>
          </Text>
        </Card>
      </Wrapper>
    </LoginRoute>
  );
};

export default ForgotPassword;
