import { useRef, useState, type FormEvent } from "react";
import { useAuth } from "../../contexts/AuthContext";
import AuthPage from "../../components/input/AuthPage";
import AuthInput from "../../components/input/AuthInput";
import { Form, SubmitButton, StyledLink, Text } from "../../components/input/AuthStyles";

export default function Login() {
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await login(emailRef.current!.value.trim(), passwordRef.current!.value);
    } catch {
      setError("Could not log in. Check your email and password, then try again.");
      passwordRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage title="Login" intro="Sign in to open your workspaces.">
      <Form onSubmit={submit} onChange={() => setError("")} aria-busy={loading}>
        <AuthInput labelText="Email" type="email" autoComplete="username" ref={emailRef}
          readOnly={loading} defaultValue="demo@email.com" />
        <AuthInput labelText="Password" type="password" autoComplete="current-password" ref={passwordRef}
          readOnly={loading} defaultValue="qqqqqq" error={error} />
        <SubmitButton aria-disabled={loading}>{loading ? "Logging in…" : "Login"}</SubmitButton>
      </Form>
      <StyledLink to="/forgot-password">Forgot your password?</StyledLink>
      <Text>New to GoalKit? <StyledLink to="/signup">Signup</StyledLink></Text>
    </AuthPage>
  );
}
