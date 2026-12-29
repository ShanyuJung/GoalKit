import { useState, type FormEvent } from "react";
import { useAuth } from "../../contexts/AuthContext";
import AuthPage from "../../components/input/AuthPage";
import AuthInput from "../../components/input/AuthInput";
import { Form, SubmitButton, StyledLink, Text, ErrorMessageWrapper } from "../../components/input/AuthStyles";

const emailPattern = /^\w+((-\w+)|(\.\w+))*@[A-Za-z0-9]+((\.|-)[A-Za-z0-9]+)*\.[A-Za-z]+$/;
const passwordHint = "Use 6–20 letters (A–Z, a–z) or numbers.";

export default function Signup() {
  const { signup } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const confirm = String(data.get("confirm"));
    const invalid: Record<string, string> = {};
    if (!name) invalid.name = "Enter a name.";
    if (!emailPattern.test(email)) invalid.email = "Enter a valid email address.";
    if (!/^[A-Za-z0-9]{6,20}$/.test(password)) invalid.password = passwordHint;
    if (!confirm || password !== confirm) invalid.confirm = "Enter the same password again.";
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setLoading(true);
    try {
      await signup(email, password, name);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "auth/invalid-email") {
        setErrors({ email: "Invalid email" });
        form.querySelector<HTMLInputElement>("[name=email]")?.focus();
      } else {
        setErrors({ form: "Could not create your account. Check your details and try again." });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage title="Signup" intro="Create your free GoalKit account.">
      <Form onSubmit={submit} noValidate aria-busy={loading} onChange={event => {
        if (!(event.target instanceof HTMLInputElement)) return;
        const field = event.target.name;
        setErrors(previous => ({ ...previous, [field]: "", form: "" }));
      }}>
        <AuthInput labelText="Name" type="text" name="name" autoComplete="name" maxLength={80}
          readOnly={loading} error={errors.name} />
        <AuthInput labelText="Email" type="email" name="email" autoComplete="email"
          readOnly={loading} error={errors.email} />
        <AuthInput labelText="Password" type="password" name="password" autoComplete="new-password"
          readOnly={loading} hint={passwordHint} error={errors.password} />
        <AuthInput labelText="Confirm password" type="password" name="confirm" autoComplete="new-password"
          readOnly={loading} error={errors.confirm} />
        {errors.form && <ErrorMessageWrapper>{errors.form}</ErrorMessageWrapper>}
        <SubmitButton aria-disabled={loading}>{loading ? "Creating account…" : "Signup"}</SubmitButton>
      </Form>
      <Text>Already have an account? <StyledLink to="/login">Login</StyledLink></Text>
    </AuthPage>
  );
}
