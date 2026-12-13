# 📚 Quota Orb documentation

Understand the application, use its features and make focused changes. These pages describe the checked-in implementation; screenshots use synthetic data rather than personal accounts.


```mermaid
flowchart LR
  Start[Choose your goal] --> Use[Use the application]
  Start --> Build[Understand the source]
  Start --> Check[Check the evidence]
  Use --> Guides[Feature guides]
  Build --> Development[Architecture and code style]
  Check --> Report[Verification record]
```


## 🧭 Find your next step

<div align="center">

| Goal | Read |
|:---:|:---:|
| Connect accounts and understand quota | [Providers](guides/providers.md) · [Configuration](guides/configuration.md) |
| Ask, review and create files | [AI Space](guides/ai-space.md) · [Task queue](guides/review-queue.md) |
| Customize the widget | [Orb effects and profiles](guides/orb-personalization.md) · [Logo choices](guides/logo-variants.md) |
| Understand data access | [Privacy and security](guides/privacy-and-security.md) |
| Run, check and package the source | [Development](guides/development.md) · [Tools](guides/tools.md) |
| Study how it works | [Architecture](development/architecture.md) · [Contributing code](development/code-style.md) · [Logo generation](development/provider-logos.md) |
| See priorities and verified limits | [Roadmap](development/roadmap.md) · [Verification](reports/verification.md) |
| Browse current screenshots | [Image catalog](images/catalog.md) |

</div>

## 🖼️ Feature preview

<p align="center"><img src="images/current/dashboard-jobs.png" alt="AI Space with synthetic data" width="980" /></p>

## 🛠️ Keep these pages useful

- Keep public documentation in English, with screenshots and diagrams beside the steps they explain.
- Describe behavior without tying guide titles or image directories to a release number.
- Keep current screenshots under `images/current/`; exclude generated build artifacts and local diagnostic output from Git.
- Preserve required third-party license files beside the assets that use them. An empty documentation license folder is unnecessary.
- [Return to the project overview](../README.md).
