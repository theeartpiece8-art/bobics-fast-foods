import { useState } from "react";

export default function MembershipPanel({
  offers,
  member,
  onSignUp,
  onSignIn,
  onSignOut
}) {
  const [signUpForm, setSignUpForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [signInForm, setSignInForm] = useState({
    email: "",
    password: ""
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSignUp(event) {
    event.preventDefault();
    try {
      const result = await onSignUp(signUpForm);
      setError("");
      setMessage(`Welcome ${result.member.name}. Your membership perks are now unlocked.`);
      setSignUpForm({ name: "", email: "", password: "" });
    } catch (signupError) {
      setError(signupError.message);
    }
  }

  async function handleSignIn(event) {
    event.preventDefault();
    try {
      const result = await onSignIn(signInForm);
      setError("");
      setMessage(`Welcome back ${result.member.name}.`);
      setSignInForm({ email: "", password: "" });
    } catch (signinError) {
      setError(signinError.message);
    }
  }

  return (
    <section className="membership-panel">
      <div className="membership-panel__intro">
        <p className="section-label">Membership</p>
        <h2>Join the Flavour Club</h2>
        <p className="field-note">
          Create an account to unlock members-only promotions, preview drops, and
          loyalty pricing.
        </p>
      </div>

      {member ? (
        <div className="membership-dashboard">
          <div className="membership-card">
            <p className="section-label">Signed in</p>
            <h3>{member.name}</h3>
            <p className="field-note">
              {member.email} / {member.tier}
            </p>
            <button type="button" onClick={onSignOut}>
              Sign out
            </button>
          </div>

          <div className="membership-offers">
            {offers.map((offer) => (
              <article className="membership-offer" key={offer.id}>
                <span className="status-pill">{offer.badge}</span>
                <h3>{offer.title}</h3>
                <p>{offer.description}</p>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="membership-auth">
          <form className="form-panel membership-form" onSubmit={handleSignUp}>
            <div>
              <p className="section-label">Create account</p>
              <h3>Sign up</h3>
            </div>
            <input
              placeholder="Full name"
              value={signUpForm.name}
              onChange={(event) =>
                setSignUpForm((current) => ({ ...current, name: event.target.value }))
              }
              required
            />
            <input
              type="email"
              placeholder="Email address"
              value={signUpForm.email}
              onChange={(event) =>
                setSignUpForm((current) => ({ ...current, email: event.target.value }))
              }
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={signUpForm.password}
              onChange={(event) =>
                setSignUpForm((current) => ({ ...current, password: event.target.value }))
              }
              required
            />
            <button type="submit">Create membership</button>
          </form>

          <form className="form-panel membership-form" onSubmit={handleSignIn}>
            <div>
              <p className="section-label">Returning member</p>
              <h3>Sign in</h3>
            </div>
            <input
              type="email"
              placeholder="Email address"
              value={signInForm.email}
              onChange={(event) =>
                setSignInForm((current) => ({ ...current, email: event.target.value }))
              }
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={signInForm.password}
              onChange={(event) =>
                setSignInForm((current) => ({
                  ...current,
                  password: event.target.value
                }))
              }
              required
            />
            <button type="submit">Sign in</button>
          </form>
        </div>
      )}

      {message ? <p className="field-note">{message}</p> : null}
      {error ? <p className="field-note">{error}</p> : null}
    </section>
  );
}
