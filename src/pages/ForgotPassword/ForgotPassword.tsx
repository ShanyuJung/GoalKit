import { useRef, useState, type FormEvent } from "react";
import { useAuth } from "../../contexts/AuthContext";
import AuthPage from "../../components/input/AuthPage";
import AuthInput from "../../components/input/AuthInput";
import { Form, SubmitButton, StyledLink, Text } from "../../components/input/AuthStyles";

export default function ForgotPassword() {
  const emailRef = useRef<HTMLInputElement>(null);
  const { resetPassword } = useAuth();
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const loading = status === "loading";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setStatus("loading");
    try {
      await resetPassword(emailRef.current!.value.trim());
      setStatus("sent");
    } catch {
      setStatus("error");
      emailRef.current?.focus();
    }
  };

  return (
    <AuthPage title="Reset password" intro="Enter your email to receive a reset link.">
      <Form onSubmit={submit} aria-busy={loading}>
        <AuthInput labelText="Email" type="email" autoComplete="email" ref={emailRef}
          readOnly={loading} onChange={() => setStatus("idle")}
          error={status === "error" ? "Could not send the link. Check your email and try again." : ""} />
        {status === "sent" && <div role="status">Check your inbox and spam folder for a reset link.</div>}
        <SubmitButton aria-disabled={loading}>{loading ? "Sending…" : "Send reset email"}</SubmitButton>
      </Form>
      <StyledLink to="/login">Back to Login</StyledLink>
      <Text>New to GoalKit? <StyledLink to="/signup">Signup</StyledLink></Text>
    </AuthPage>
  );
}
