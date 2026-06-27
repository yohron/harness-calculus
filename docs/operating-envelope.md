# Operating Envelope

Harness Calculus recommends one of five operating levels:

| Level | Name | Meaning |
| --- | --- | --- |
| 0 | Human Lead Required | Human leads the work; agents may draft narrow artifacts. |
| 1 | Agent Draft Only | Agent drafts a proposal or patch; human controls implementation. |
| 2 | Agent Implements + Human Reviews | Agent may implement inside clear scope; human reviews before merge. |
| 3 | Agent Implements + Tests + Opens PR | Agent implements, runs verification, and prepares a PR for review. |
| 4 | Full Harness + Human Checkpoint | Agent works through strict contract, gates, and explicit checkpoints. |

MVP intentionally avoids recommending autonomous merge. The design goal is
trustworthy delegation, not autonomy for its own sake.
