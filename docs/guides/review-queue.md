# 📋 Task queue

The queue is part of [AI Space](ai-space.md), rather than a separate review-only assistant. Use it for questions, reviews and generated file proposals.

<p align="center"><img src="../images/current/dashboard-jobs.png" alt="AI Space composer and task list; synthetic demonstration" width="900" /></p>


```mermaid
stateDiagram-v2
  [*] --> Prepared
  Prepared --> Waiting: Explicit authorization and quota gate
  Waiting --> Running: Conditions satisfied
  Running --> Completed: Response received
  Running --> Stopped: Cancel or time limit
  Prepared --> Prepared: Reorder pending task
  Completed --> Prepared: Prepare a follow-up
```


## Try a review safely

1. Open **AI Space**, select an available provider and choose **Review**.
2. Enter a title and a concrete request, such as “Find possible errors in the selected function and explain them. Do not change files.”
3. Enable sharing, choose a practice folder and select only the text files you want to send.
4. Set the time limit and minimum remaining quota. Preview the request, then prepare the task.
5. Confirm its execution in the native dialog. Preparing alone does not contact a model.
6. Read the response. Export Markdown if needed, or prepare a follow-up conversation.

## Controls

<div align="center">

| Control | Meaning |
|:---:|:---:|
| Preview | Shows the composed request before preparation. |
| Prepare task | Saves a local card without sending it. |
| Confirm / authorize | Approves a specific task or an explicitly selected batch. |
| Pause starts | Blocks later starts; does not replace cancellation of an active task. |
| Cancel | Stops the owned active client process; already consumed quota cannot be refunded. |
| Drag / Up / Down | Reorders pending work when no task is running. |
| Continue conversation | Prepares a new draft with bounded context; it does not send automatically. |
| Export Markdown / delete result | Exports or removes the local record; external client history is separate. |

</div>

Startup pauses execution and clears approvals. Minimum quota is a start condition, not a spending allowance. An observed-drop stop is approximate because refresh delays and other account activity affect it. See [time and quota](ai-space.md#time-and-quota-limits).
