import { useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import AuthInput from "../../components/input/AuthInput";
import { LoginRoute } from "../../components/route/PrivateRoute";

import {
  Wrapper, Card, CardTitle, Form, SubmitButton, StyledLink, Text, ErrorMessageWrapper,
} from "../../components/input/AuthStyles";

const Login = () => {
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const submitHandler = async (event: React.SyntheticEvent) => {
    event.preventDefault();
    if (isLoading) return;

    const email = emailRef.current?.value || "";
    const password = passwordRef.current?.value || "";

    try {
      setErrorMessage("");
      setIsLoading(true);
      await login(email, password);
    } catch {
      setErrorMessage("Unable to log in.");
    }
    setIsLoading(false);
  };

  return (
    <LoginRoute>
      <Wrapper>
        <Card>
          <CardTitle>Login</CardTitle>
          {errorMessage === "" ? (
            <div>
              Log in to your GoalKit workspace.
            </div>
          ) : (
            <ErrorMessageWrapper>{errorMessage}</ErrorMessageWrapper>
          )}
          <Form onSubmit={submitHandler}>
            <AuthInput
              labelText="Email"
              type="email"
              ref={emailRef}
              defaultValue="demo@email.com"
            />
            <AuthInput
              labelText="Password"
              type="password"
              ref={passwordRef}
              defaultValue="qqqqqq"
            />
            <SubmitButton disabled={isLoading}>Login</SubmitButton>
          </Form>
          <StyledLink to="/forgot-password">Forgot your password?</StyledLink>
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

export default Login;
