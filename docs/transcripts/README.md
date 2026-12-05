# Transcripts

*Last updated 12/04/2026.*

Verbatim call transcripts. **Evidence, not summary**: the source of truth for
who said what on a call. Distilled decisions and findings live elsewhere in
`docs/` and link *back* here; nothing in this folder is rewritten to be tidier.

The rules, all of them:

- One file per call, named `YYYY-MM-DD-<slug>.md`.
- Machine transcript, **lightly formatted only**: bold the speaker labels, drop
  the blank lines. Never change wording, never fix the transcriber's mistakes.
  A garbled line is data about what the transcriber heard. **Redaction is the one
  exception**, and it is the next rule.
- **Redact personal details on the way in**, before the first commit. A
  redaction added later does not remove the detail from the history. Names stay:
  they are what makes a transcript usable as evidence. Everything else that
  identifies a private individual is replaced with `[redacted]`: phone numbers,
  home and email addresses, account and licence numbers, dates of birth, health
  details, anything financial. `[redacted]` on its own is enough; a later reader
  infers from context what kind of thing went.
- Open each file with: a confidentiality note, the date, the attendees, and the
  source filename it was exported from.
- Keep the index below current. The "distilled into" column is the point of it:
  a transcript nothing links to is a transcript nobody will read again.
- **Private repos only.** If a repo might go public, transcripts of calls with
  people outside its readership do not belong in it.

Sourcing, on Arun's machines: Google Meet writes transcripts to Drive
(<https://drive.google.com/drive/u/0/folders/1X4u-cUThruR5FoSqkbaUmjMYeOZRBj1k>), and the `drive` skill
(`~/repos/arun/my-skills/drive`) exports them:
`drive find "Transcript" --limit 40`, then `drive cat <file-id> > raw.md`. Drive
names a call after its participants and start time, not its subject, so search
by attendee.

## Index

| Date | Call | Distilled into |
|---|---|---|
| | _No transcripts yet._ | |
