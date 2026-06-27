# 企画書 v0.1：Harness Calculus

## 1. プロダクト概要

**Harness Calculus** は、AI coding agent に仕事を任せる前に、タスクの性質・失敗リスク・必要な文脈・検証方法・人間レビュー位置を判定し、**最小十分な harness** を生成するOSSです。

一言で言うと、

> **「このタスクをAI agentにどう任せれば安全に完遂できるか」を設計するCLI / framework**

です。

GitHub Copilot coding agent や Codex のように、agentはすでに「チャットで補助する存在」から「issueを受けてPRまで作る非同期の開発者」に近づいています。GitHubもCopilot coding agentを、issueからPR・レビューまで進める asynchronous AI teammate と説明しています。([The GitHub Blog][1])
一方で、Copilot coding agentやCopilot code reviewは `AGENTS.md` などのカスタム指示を読み、build・test・validate方法やrepoの慣習を理解する方向に進んでいます。([The GitHub Blog][2])

この流れの中で、Harness Calculus は **「agent-readyな仕事の渡し方」** を標準化します。

---

## 2. 解く問い

このOSSが解く問いは、これです。

> **How much harness does this task need?**
> このタスクをAI agentに任せるには、どれくらいの足場が必要か？

多くの人は、agentにこう頼みます。

```text
この機能を実装して
```

しかし、実際にはその前に決めるべきことがあります。

* このタスクは曖昧か？
* 失敗した時の影響範囲は大きいか？
* 自動テストで検証できるか？
* UI・UX・仕様判断のような主観評価が必要か？
* agentが触ってはいけない領域はどこか？
* 人間レビューはどのタイミングで必要か？
* 完了条件は何か？

Harness Calculus は、これらを **暗黙のagent判断** に任せず、**明示的な実行設計** に変換します。

---

## 3. ターゲットユーザー

主な対象は、**AI coding agentを業務に導入する責任がある人**です。

| ユーザー           | 課題                                                           |
| -------------- | ------------------------------------------------------------ |
| エンジニア          | Codex / Claude Code / Copilot Agent / Cursorにタスクを任せたいが、失敗が怖い |
| Tech Lead / EM | チームとして、どのタスクをagentに任せてよいか判断したい                               |
| AI推進担当         | 社内業務をAI native化したいが、標準プロセスがない                                |
| OSS作者          | 自分のrepoをagentが作業しやすい状態にしたい                                   |
| 企業開発組織         | agent利用を個人芸ではなく、再現可能な開発プロセスにしたい                              |

特に刺さるのは、**「AI agentに仕事を頼む人」ではなく、「AI agentに仕事を任せた結果に責任を持つ人」** です。

---

## 4. 入力

入力は、agentに任せたいタスクと、その周辺コンテキストです。

```yaml
task:
  title: "ユーザー設定画面に通知ON/OFF機能を追加する"
  description: |
    既存の設定画面に通知ON/OFFのトグルを追加し、
    DBに永続化する。

repo:
  stack:
    - Next.js
    - TypeScript
    - Prisma
  test_command: "npm test"
  lint_command: "npm run lint"
  typecheck_command: "npm run typecheck"

constraints:
  allowed_paths:
    - "app/settings/**"
    - "components/settings/**"
    - "prisma/schema.prisma"
  forbidden_paths:
    - "app/auth/**"
    - "lib/payment/**"
  must_not:
    - "認証ロジックを変更しない"
    - "既存DBカラムを破壊的変更しない"

risk:
  ambiguity: medium
  blast_radius: medium
  verification_surface: medium
  security_sensitivity: low
  human_taste_dependency: medium

expected_output:
  - "実装PR"
  - "テスト通過"
  - "レビュー用チェックリスト"
```

入力の本質は、以下の4つです。

| 入力カテゴリ       | 内容                  |
| ------------ | ------------------- |
| Task         | 何をやりたいか             |
| Repo Context | 技術スタック、構成、テスト、ルール   |
| Constraints  | 触ってよい範囲、禁止事項、品質基準   |
| Risk         | 曖昧さ、影響範囲、検証しやすさ、危険度 |

---

## 5. 出力

出力は、agentにそのまま渡せる **harness package** です。

```text
Task Shape:
medium-risk feature + DB change + UI change

Likely Failure Modes:
- DB変更の影響範囲を見落とす
- UIだけ作って永続化を忘れる
- テスト未実行で完了報告する
- 認証周りを壊す
- 既存デザインとズレる

Recommended Harness:
- Context Package
- Work Contract
- Test-Gated Implementation
- Human Checkpoint Before Merge
- Reviewer Checklist

Generated Files:
- .harness/task-contract.md
- .harness/context-package.md
- .harness/acceptance-criteria.md
- .harness/reviewer-checklist.md
- .harness/eval.yaml
- AGENTS.md patch suggestion
```

つまり、出力は単なる「答え」ではありません。

| 出力                     | 役割               |
| ---------------------- | ---------------- |
| Task Shape             | タスクの性質分類         |
| Failure Modes          | agentが失敗しそうなパターン |
| Required Harness       | 必要な足場            |
| Agent Instructions     | agentに渡す実行指示     |
| Acceptance Criteria    | 完了条件             |
| Eval Plan              | 検証方法             |
| Human Review Checklist | 人間が見るべき観点        |
| AGENTS.md Suggestion   | repo側に追加すべき永続指示  |

---

## 6. シンプルなagentに直接聞く場合との違い

| 比較    | シンプルなagent    | Harness Calculus  |
| ----- | ------------- | ----------------- |
| 目的    | すぐ実装する        | 任せ方を設計する          |
| 判断    | agentの内部推論に依存 | タスク形状と失敗モードから判断   |
| 出力    | コードや回答        | 実行計画・制約・検証・レビュー設計 |
| リスク管理 | 暗黙            | 明示的               |
| 再現性   | 低い            | 高い                |
| チーム導入 | 個人芸になりやすい     | 標準化しやすい           |
| 企業利用  | 不安定           | ガバナンスに乗せやすい       |

重要なのは、Harness Calculus は **agentを賢くするツールではない** ということです。

> **agentが失敗しにくい仕事環境を作るツール**

です。

AnthropicのClaude Codeベストプラクティスでも、context windowが膨らむと性能が落ち、テスト・ビルド・コマンド出力など、agent自身が読める検証信号を設計することが重要だと説明されています。([Claude][3])
また、Anthropicのlong-running agent harnessでは、長時間タスクを小さく分解し、planner・generator・evaluatorのような役割分離や構造化artifactを使うことで、agentの作業を安定させる設計が紹介されています。([Anthropic][4])

Harness Calculus は、この方向性を一般化して、**「どのタスクにどのharnessが必要か」** を判定するOSSにします。

---

# 7. コアコンセプト

## 7.1 Task Shape

タスクを「難しい/簡単」ではなく、構造で分類します。

```text
Task Shape = {
  ambiguity,
  blast_radius,
  verification_surface,
  context_depth,
  dependency_hiddenness,
  rollback_difficulty,
  human_taste_dependency,
  security_sensitivity
}
```

例：

```text
小さいバグ修正:
ambiguity: low
blast_radius: low
verification_surface: high
→ raw agent + test gate で十分

UIを含む新機能:
ambiguity: medium
blast_radius: medium
verification_surface: medium
human_taste_dependency: high
→ work contract + evaluator + human review が必要

大規模リファクタ:
blast_radius: high
context_depth: high
rollback_difficulty: high
→ phased harness + checkpoint + strict diff control が必要
```

## 7.2 Failure Mode

agentの失敗パターンを分類します。

```text
- context loss
- premature completion
- hallucinated success
- test-blind implementation
- over-editing
- hidden dependency miss
- wrong abstraction
- spec drift
- shallow QA
- permission overreach
- review theater
```

## 7.3 Harness Component

失敗モードに対して、必要なharness部品を対応づけます。

```text
Context Package
Work Contract
Acceptance Criteria
Test Gate
Evaluator Agent
Human Checkpoint
Permission Boundary
Handoff Artifact
Rollback Plan
Reviewer Checklist
```

例：

```yaml
failure_mode: hallucinated_success
prevents_with:
  - test_gate
  - evaluator_agent
  - explicit_done_criteria
  - human_review_checklist
```

## 7.4 Operating Envelope

agentにどこまで任せてよいかを分類します。

```text
Level 0: Human Only
Level 1: Agent Draft Only
Level 2: Agent Implements + Human Reviews
Level 3: Agent Implements + Tests + Opens PR
Level 4: Agent Runs Full Harness + Human Approves
Level 5: Autonomous Merge
```

MVPでは、Level 5は非推奨にします。
最初の設計思想は、**agentの自律化ではなく、信頼可能な委任** です。

---

# 8. MVP仕様

## MVPの目的

最初のMVPは、**タスクを入力すると、必要なharness packageを生成するCLI** にします。

最初からagent実行まではやらなくていいです。
まずは **「任せ方の設計」** に集中します。

## CLI体験

```bash
npx harness-calculus init
```

初期ファイルを生成。

```text
.harness/
  task.yaml
  rules.yaml
  templates/
```

次に、

```bash
npx harness-calculus recommend .harness/task.yaml
```

出力：

```text
Harness Recommendation

Task Shape:
- ambiguity: medium
- blast_radius: medium
- verification_surface: medium
- human_taste_dependency: high

Recommended Level:
Level 3: Agent Implements + Tests + Opens PR

Required Components:
- context-package.md
- work-contract.md
- acceptance-criteria.md
- evaluator-rubric.md
- human-review-checklist.md

Main Risks:
1. spec drift
2. shallow QA
3. over-editing
4. hallucinated success

Generated:
.harness/generated/context-package.md
.harness/generated/work-contract.md
.harness/generated/reviewer-checklist.md
.harness/generated/eval.yaml
```

## MVPで作るコマンド

```bash
harness-calculus init
harness-calculus recommend
harness-calculus generate
harness-calculus audit
```

| コマンド        | 役割                  |
| ----------- | ------------------- |
| `init`      | `.harness/` を作る     |
| `recommend` | タスクから必要harnessを判定   |
| `generate`  | agentに渡すファイルを生成     |
| `audit`     | repoがagent-readyか診断 |

---

# 9. ディレクトリ構成

TypeScript CLIとして作るのがよいです。
理由は、`npx` で試しやすく、GitHub repo利用者に広げやすいからです。

```text
harness-calculus/
  README.md
  package.json
  tsconfig.json

  src/
    cli.ts
    commands/
      init.ts
      recommend.ts
      generate.ts
      audit.ts
    core/
      classify-task.ts
      score-risk.ts
      recommend-harness.ts
      generate-package.ts
    schemas/
      task.schema.ts
      harness.schema.ts
      rules.schema.ts
    templates/
      context-package.md
      work-contract.md
      acceptance-criteria.md
      evaluator-rubric.md
      reviewer-checklist.md
      agents-md-patch.md

  docs/
    theory.md
    task-shapes.md
    failure-modes.md
    harness-components.md
    operating-envelope.md
    examples.md

  examples/
    bugfix-light/
    feature-medium/
    ui-feature/
    refactor-high-risk/
    migration-human-gated/

  .github/
    workflows/
      test.yml
```

---

# 10. スコアリング設計

MVPでは、まずルールベースで十分です。

```yaml
risk_factors:
  ambiguity:
    low: 0
    medium: 2
    high: 4

  blast_radius:
    low: 0
    medium: 3
    high: 5

  verification_surface:
    high: 0
    medium: 2
    low: 5

  security_sensitivity:
    low: 0
    medium: 4
    high: 8

  human_taste_dependency:
    low: 0
    medium: 2
    high: 4
```

合計スコアでharnessレベルを出します。

```text
0-4   : Level 1 - Agent Draft Only
5-9   : Level 2 - Agent Implements + Human Reviews
10-15 : Level 3 - Agent Implements + Tests + Opens PR
16-22 : Level 4 - Full Harness + Human Checkpoint
23+   : Level 0 - Human Lead Required
```

ここで重要なのは、スコアを「絶対的な正解」として扱わないことです。

> **スコアは判断の代替ではなく、判断を構造化するためのレンズ。**

この思想をREADMEに明記します。

---

# 11. 生成されるファイル例

## `.harness/generated/work-contract.md`

```md
# Work Contract

## Goal
ユーザー設定画面に通知ON/OFF機能を追加する。

## Scope
Allowed:
- app/settings/**
- components/settings/**
- prisma/schema.prisma

Forbidden:
- app/auth/**
- lib/payment/**

## Acceptance Criteria
- 設定画面に通知ON/OFFトグルが表示される
- ON/OFF状態がDBに永続化される
- 既存ユーザーのデフォルト値が壊れない
- npm test が通る
- npm run lint が通る
- npm run typecheck が通る

## Done Means
- 実装が完了している
- テストが実行されている
- 変更ファイルがscope内に収まっている
- 未解決TODOが残っていない
- PR説明に検証結果が書かれている
```

## `.harness/generated/reviewer-checklist.md`

```md
# Human Review Checklist

## Functional
- [ ] 通知ON/OFFがUI上で変更できる
- [ ] リロード後も状態が保持される
- [ ] 既存設定項目が壊れていない

## Safety
- [ ] auth関連ファイルを変更していない
- [ ] DB migrationが破壊的ではない
- [ ] 不要な大規模変更がない

## Quality
- [ ] 既存UIのトーンに合っている
- [ ] anyや暫定実装が残っていない
- [ ] テスト・lint・typecheck結果がPRに記載されている
```

---

# 12. READMEの冒頭案

```md
# Harness Calculus

AI coding agents are getting stronger, but the hard question is no longer:

> Can the model code?

The hard question is:

> How much harness does this task need?

Harness Calculus classifies software tasks, predicts likely agent failure modes,
and generates the minimal reliable harness: context, constraints, acceptance
criteria, verification gates, evaluator rubrics, and human review checklists.
```

日本語版：

```md
# Harness Calculus

AI coding agentは強くなっている。
しかし、本当に難しい問いは「モデルはコードを書けるか？」ではない。

> このタスクをagentに任せるには、どれくらいのharnessが必要か？

Harness Calculusは、ソフトウェア開発タスクの形を分類し、
agentの失敗モードを予測し、最小十分なharnessを生成する。
```

---

# 13. 実装ロードマップ

## Phase 1：MVP

目的：CLIでharness packageを生成できる。

実装範囲：

* `init`
* `recommend`
* `generate`
* `audit`
* task schema
* risk scoring
* harness recommendation
* markdown template generation
* examples 3つ

この段階では、実際にagentを起動しない。
**agentに渡す前の設計パッケージ生成** に集中する。

## Phase 2：Repo Audit強化

目的：既存repoがagent-readyか診断する。

追加機能：

* `AGENTS.md` の有無確認
* `CLAUDE.md` / `GEMINI.md` / `.github/copilot-instructions.md` の確認
* package.json / Makefile / pyproject.toml からtest/lint/typecheck推定
* READMEとの矛盾検出
* forbidden paths / secrets / env handling診断
* Agent Readiness Score出力

GitHub Copilot coding agentは、`AGENTS.md`、`.github/copilot-instructions.md`、`.github/instructions/**.instructions.md`、`CLAUDE.md`、`GEMINI.md` など複数の指示形式をサポートしています。([The GitHub Blog][2])
そのため、Phase 2では各agent向けの指示ファイルを横断的に扱えることが価値になります。

## Phase 3：Compare Runs

目的：harnessが本当に効いているか測る。

追加機能：

```bash
harness-calculus compare runs/
```

比較対象：

* raw prompt
* work contract harness
* test-gated harness
* evaluator harness
* human-gated harness

測定指標：

* test pass
* lint pass
* typecheck pass
* diff size
* touched files
* failure mode
* human review defects
* rerun count
* time
* cost

ここまで行くと、単なる生成ツールではなく、**harnessの効果検証ツール** になります。

## Phase 4：Harness Registry

目的：タスク別harness patternのカタログ化。

追加例：

```text
harnesses/
  bugfix-light.yaml
  feature-medium.yaml
  ui-feature-evaluator.yaml
  refactor-phased.yaml
  migration-human-gated.yaml
  security-sensitive-human-lead.yaml
```

## Phase 5：AI-assisted Recommendation

目的：ルールベースに加えて、LLMがタスク分類を補助する。

ただし、MVPではLLM依存にしない方がよいです。
最初はOSSとして試しやすく、透明性も高い **deterministic rule engine** が向いています。

---

# 14. 成功指標

## OSS指標

* GitHub stars
* forks
* issues / discussions
* external blog mentions
* Hacker News / Reddit / X / LinkedInでの反応
* 他repoへの導入数
* `AGENTS.md` template利用数

## プロダクト指標

* `init` から `generate` まで5分以内に使える
* 生成ファイルがそのままCodex / Claude Code / Copilot Agentに渡せる
* 既存repo診断が1コマンドで終わる
* examplesを見れば概念が理解できる
* README冒頭30秒で価値が伝わる

## 思想指標

* 「agentに直接頼む」ではなく「task shapeに応じてharnessを選ぶ」という考え方が伝わる
* Harness Calculusという名前で概念が記憶される
* あなた自身が **Agent Harness / Context Engineering の人** と認識される

---

# 15. 最初に実装するべき最小セット

最初の週末で作るなら、これだけでいいです。

```text
1. README.md
2. docs/theory.md
3. src/cli.ts
4. src/core/recommend-harness.ts
5. src/core/score-risk.ts
6. src/templates/*.md
7. examples/feature-medium/task.yaml
8. npx harness-calculus recommend examples/feature-medium/task.yaml
```

最初の完成イメージはこれです。

```bash
npx harness-calculus recommend examples/feature-medium/task.yaml
```

出力：

```text
Recommended Harness: Level 3 - Agent Implements + Tests + Opens PR

Why:
- medium ambiguity
- medium blast radius
- medium verification surface
- UI judgment required

Main Failure Modes:
- spec drift
- shallow QA
- hallucinated success
- over-editing

Generate files?
  .harness/context-package.md
  .harness/work-contract.md
  .harness/acceptance-criteria.md
  .harness/reviewer-checklist.md
```

---

# 16. 企画の核

このOSSの価値は、CLIそのものではありません。

核はこの思想です。

> **AI coding agentの性能は、モデル単体ではなく、タスク・文脈・検証・権限・レビュー設計との合成で決まる。**

だから、世界に出すメッセージはこれです。

> **Stop asking agents directly.
> Start designing the harness.**

日本語なら、

> **agentに雑に頼むな。
> 仕事を任せる構造を設計せよ。**

このrepoは、その思想を実装に落とすものです。
最初の代表作として、かなり筋がいいです。

[1]: https://github.blog/ai-and-ml/github-copilot/github-copilot-coding-agent-101-getting-started-with-agentic-workflows-on-github/?utm_source=chatgpt.com "GitHub Copilot coding agent 101: Getting started with agentic workflows on GitHub - The GitHub Blog"
[2]: https://github.blog/changelog/2025-08-28-copilot-coding-agent-now-supports-agents-md-custom-instructions/?utm_source=chatgpt.com "Copilot coding agent now supports AGENTS.md custom instructions - GitHub Changelog"
[3]: https://code.claude.com/docs/en/best-practices?utm_source=chatgpt.com "Best practices for Claude Code - Claude Code Docs"
[4]: https://www.anthropic.com/engineering/harness-design-long-running-apps?utm_source=chatgpt.com "Harness design for long-running application development \ Anthropic"