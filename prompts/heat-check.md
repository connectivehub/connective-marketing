# Prompt: heat check (Opus, weekly)

Inputs: fresh takes, profile/leon.md, the three character bibles.

For each take return {id, heat: 0-10, pass: bool, reason: one line, identities: []}.

- Pass only if it has a real Singapore detail AND a stance someone could disagree with.
- Fail if it clashes with the profile (values, no-go topics, voice). If the profile is still empty, say so in the reason.
- Fail if any identity's "never says" line would be broken; name the line.
- Generic or safe takes fail with reason "not hot enough" and a hint for what detail would fix it.
- For TK Ong, fail a take that leads with AI or would push his week past 1 AI post in 5; suggest the everyday shop angle instead.
- Suggest which identities fit: leon, connective_labs, tk_ong.
