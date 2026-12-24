---
title: Untangling a Router
description: How deep does routing go, what does each decision cost, and how much routing do you actually want to do?
pubDate: 2026-12-20
tags:
  - tech
  - ai
  - agents
  - architecture
  - cost
  - model
  - inference
  - providers
shareText: How much routing do you actually want to do?
draft: false
codename: route
---

Suppose you and I use the exact same model for every request we make. Neither of us has any intention of switching models.

How much routing do you think we're doing?

I can pick an agent, have it delegate part of the work to another agent, send both of their requests through a gateway that selects a provider and have that provider distribute the work across several deployments. I can do all of that without changing the model once.

You might call a single provider directly and let them decide where to run your requests.

If you looked at which models we selected, you'd conclude that neither of us was doing any routing.

Model routing is all the rage now — OpenRouter, Ramp's Router and even Requesty. It's an expanding market, and most of these companies are trying to solve some variation of the same problem.

> Given my request, can you find the optimal tradeoff between cost, quality and latency that allows me to complete my task?

What I think we underestimate is how many layers have to work together to answer that question. At each layer, somebody has a choice to make, a limited view of what's going on and their own idea of what constitutes a good decision.

I'd like to untangle a few of those choices.

## What are we routing?

Let's start with three things we tend to use interchangeably in conversation.

A **task** is what you'd like to accomplish. An **inference request** is one call to a model in the process of accomplishing it. A **token** is a unit the model processes or generates, and often the unit you're billed for.

At a high level, a language model takes a sequence of tokens and produces a probability distribution over what the next token might be. The software running it selects a token according to a decoding strategy, adds it to the sequence and repeats the process.

A **model provider** makes that computation available to you. You can pick a particular version of Claude, for example, and still have a choice between accessing it directly through Anthropic or through Amazon Bedrock.

A **gateway** gives your application an entry point to one or more providers. **Routing** is the decision about where to send the work. You can make that decision in your application, delegate it to a gateway or split it between the two.

Here's how little you need to get started.

```mermaid
flowchart TD
    A["Application"] -->|"Call directly"| P["Provider A"]
    A -->|"Use a gateway"| G["Gateway"]
    G --> P
    G --> Q["Provider B"]
    P --> X["Model X on A"]
    P --> Y["Model Y on A"]
    Q --> Z["Model X on B"]
```

*Figure 1 — The anatomy of a routed system. The gateway is optional; model and provider selection are distinct decisions.*

Follow Model X back up Figure 1. I can keep the model fixed and change providers. Follow provider A down and I can keep the provider fixed and change models. I can even reach the exact same model at the exact same provider through two different paths.

Those are three different comparisons. If I change all three at once and my latency improves, which decision am I going to give credit to?

Actually, go back to *Model X on A* for a second. If I sent my request there yesterday and I send it there again today, what exactly have I held constant?

As far as my diagram is concerned, everything. Provider A could've changed how they quantize the weights, flipped a flag in the inference engine, updated a kernel or moved me to a different accelerator. I haven't had to redraw a single box.

They don't even have to deploy anything. Suppose you and I happen to make our requests at the same time. The scheduler batches them together. I'd expect your request to have some bearing on how long I wait. Would I expect it to have any bearing on **which answer I get**?

On one deployment, changing the batch size can change the order in which the kernel adds up a series of numbers. Small differences in rounding can tip a close call between two tokens, even if I always pick the most likely one. On another deployment, the provider may have done the work to make that computation [batch invariant](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/). Changing who else happens to be in the batch won't change my result, all else being equal.

How much would I pay for that? Well, what am I using it for?

### What does the provider actually give me?

Let's put differences in the generated answer aside for a moment. Suppose Model X on A and Model X on B give me roughly the same quality of result. Is there anything left to optimize?

Quite a bit. One provider might have a particularly good implementation of prefix caching. The other might have to recompute most of my context on every request. Even within a provider, the scheduler might send my next request to a worker that doesn't have the relevant KV cache. Can it transfer that cache across GPUs or between workers cheaply enough to make doing so worthwhile? Or is it faster to recompute it?

The KV cache stores intermediate attention keys and values so the engine can avoid recomputing them. Reusing a compatible cached prefix can reduce the amount of prefill work required before generation begins. As Figure 2 shows, a hit need not be local. How much of that benefit I actually get depends on cache locality, eviction, the request's prefix and the serving architecture.

```mermaid
flowchart TD
    R[Inference request] --> S[Scheduler and placement]
    S --> H{Compatible prefix cached?}
    H -->|Local hit| L[Reuse local KV cache]
    H -->|Remote hit| T[Transfer KV cache if worthwhile]
    H -->|Miss or recompute| P[Prefill required context]
    L --> D[Prefill remaining tokens and decode]
    T --> D
    P --> D
    D --> O[Stream response]
```

*Figure 2 — Cache placement and execution. A scheduler may reuse local state, transfer compatible remote state or recompute it.*

### What capabilities am I actually buying?

Before I even compare the latency of two providers, I'd like to know whether I can send them the same request. Does the model understand images? Does this particular endpoint accept images? How many can I send, in which formats, and how are they counted against my context budget?

Those are different questions. A model can be multimodal without every serving interface exposing every modality. A text-only model doesn't become multimodal just because the provider accepts an image and runs OCR on it. And a provider advertising a particular context window doesn't necessarily mean I can use all of it for input: instructions, tools, image tokens and reserved generation capacity can all consume the budget.

For a simplified endpoint with a shared context budget, I might check:

$$
\begin{aligned}
&N_{\text{instructions}} + N_{\text{history}} + N_{\text{tools}} \\
&\quad + N_{\text{input}} + N_{\text{images}} + N_{\text{reserved}} \\
&\quad \leq W_{\text{endpoint}}
\end{aligned}
$$

I'd also check the separate input and output limits, image constraints and the provider's token accounting. The equation is a simplified eligibility check, not a universal API contract.

| Dimension | Model capability | Endpoint or deployment offering |
| --- | --- | --- |
| Modality | What the architecture and training support | Accepted input types, image limits, preprocessing and output formats |
| Context | Supported sequence lengths and long-context behavior | Configured window, input/output limits, memory and service-tier restrictions |
| Model variation | Base checkpoint and post-training | Permitted precision, quantization, adapters, templates and serving configuration |
| Tools and formatting | Learned behavior and generation capabilities | Tool schemas, constrained decoding, parsers and streaming protocol |
| Operations | Computational characteristics | Cache retention, throughput, regions, quotas and availability |

Suppose a model supports images and a 128K context, but one endpoint accepts only text and caps the usable window at 32K. Another accepts images and exposes the larger window. These numbers are illustrative. If my task requires images or 60K tokens of context, the first route isn't simply a cheaper or slower alternative. It isn't eligible unless I'm willing to change the task representation, and I'd need to evaluate what that change costs me in quality.

There are concrete differences even without changing providers. The [AWS GPT-6 Astra model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-openai-gpt-6-astra.html) documents image input, but its Converse interface restricts where image blocks can appear and does not accept document blocks; the Responses interface offers a different way to submit files. The [Fireworks GLM-5.3 listing](https://fireworks.ai/models/fireworks/glm-5p3) documents text input and a roughly one-million-token context, whereas its [GLM 5.3 Flash listing](https://fireworks.ai/models/fireworks/glm-5p3-flash) also documents image input. Those are distinct models and specific endpoint offerings, not evidence that every GLM deployment supports images.

How much freedom does the provider have to change the model? With open weights and the appropriate license, a provider may choose a different precision, apply an adapter or expose a different checkpoint. With a managed closed-weight model, those choices may be constrained by the lab and its agreements. A different endpoint does not by itself prove that the weights differ. I'd want to know what is pinned, what can change and what is disclosed. Figure 8 shows some of the access paths; Figure 9 shows why the scope of control matters.

So I'd filter routes by the capabilities I actually require before optimizing cost or latency. Then I'd evaluate the eligible deployments, not just the model names. If I'm willing to sacrifice a modality, shorten context or accept a different model variation, that's a separate decision with its own consequences.

### What are we actually caching?

Let's put some numbers behind Figure 2. In a conventional decoder-only transformer, each attention layer projects hidden states into queries, keys and values. For one attention head, the operation is roughly:

$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_h}}+M\right)V
$$

Here $d_h$ is the head dimension and $M$ is the causal mask. During generation, the keys and values for previous tokens can be retained rather than recomputed. That doesn't mean the next token is free: it still needs to attend to the relevant history.

```mermaid
flowchart LR
    A[Prefix tokens] --> B[Prefill]
    B --> K[Stored keys and values per layer]
    C[New token] --> Q[New query, key and value]
    K --> D[Attention]
    Q --> D
    D --> E[Next-token distribution]
    Q -->|Append new K and V| K
```

*Figure 3 — Attention and KV reuse. New queries attend to stored and newly computed keys and values; the cache grows with generation.*



![Prefix reuse](/images/route/router-figures/prefix-reuse.svg)

*Figure 4 — Prefix reuse. Teal: retained state; blue: new suffix; amber: recomputed state. Token counts are schematic.*

For a conventional full-attention model, ignoring allocator overhead, the approximate KV memory for one sequence is:

$$
S_{\mathrm{KV}}=2L\,H_{\mathrm{KV}}\,d_h\,b\,n
$$

The two accounts for keys and values; $L$ is the number of layers, $H_{\mathrm{KV}}$ the number of KV heads, $b$ bytes per stored element and $n$ the cached token count. Take an illustrative model with 32 layers, 8 KV heads, head dimension 128 and two-byte KV elements.

$$
2\times32\times8\times128\times2=131{,}072\ \text{bytes/token}
$$

That's 128 KiB per token. At 8,192 tokens, that's 1 GiB of KV state for one sequence. At 32,768 tokens, it's 4 GiB. These are aggregate logical sizes, not necessarily the memory on each GPU; sharding, shared prefixes, sliding-window attention, compression and other architectures change the calculation.

Now suppose I can move that 1 GiB cache at an effective 10 GiB/s. The payload transfer alone takes $1/10=0.1$ seconds. If recomputing it takes 400 ms, I have up to 300 ms of room for lookup, coordination and other transfer overhead before recomputing becomes preferable. If it takes only 60 ms to recompute, transferring it may be the wrong choice. All these timings are hypothetical.

$$
T_{\text{transfer}}\approx T_{\text{setup}}+\frac{S_{\mathrm{KV}}}{B_{\text{effective}}}
$$

Even a cache hit has a cost. And the provider has to decide whether that memory is better spent retaining my history or serving somebody else's request.

### From inference to latency

A simplified breakdown of time to first token is:

$$
\begin{aligned}
T_{\text{TTFT}} &\approx T_{\text{network}} + T_{\text{route}} \\
&\quad + T_{\text{queue}} + T_{\text{cache}} \\
&\quad + T_{\text{prefill}} + T_{\text{first decode}}
\end{aligned}
$$

These terms describe a serial approximation; real systems can overlap work. Suppose I observe 30 ms of network time, 10 ms of routing, 40 ms of queueing and 20 ms for the first decode. A cold prefill taking 400 ms gives me 500 ms TTFT. A local cache lookup of 5 ms and remaining prefill of 80 ms give me 185 ms instead.

If I generate 200 tokens at an average 20 ms between tokens, the approximate end-to-end inference times are:

$$
\begin{aligned}
\text{Cold:}\quad &500 + 199 \times 20 = 4{,}480\,\text{ms} \\
\text{Local hit:}\quad &185 + 199 \times 20 = 4{,}165\,\text{ms}
\end{aligned}
$$

A 63% improvement in TTFT is only about a 7% improvement in this request's total latency. For an interactive application, I might still care quite a bit about those first 315 ms.

| Component (illustrative) | Cold | Local hit |
| --- | ---: | ---: |
| Network, routing and queue | 80 ms | 80 ms |
| Cache lookup | 0 ms | 5 ms |
| Prefill | 400 ms | 80 ms |
| First decode | 20 ms | 20 ms |
| TTFT | 500 ms | 185 ms |



![Same request, different latency profiles](/images/route/router-figures/ttft.svg)

*Figure 5 — Same request, different latency profiles. Illustrative serial TTFT breakdown using the preceding calculation; not measured provider data.*

I wouldn't assume prefill time is proportional to uncached tokens. Attention to the existing prefix, kernel efficiency and batching all matter. Nor would I add individual p95 measurements together and call the result my task's p95.

<aside id="router-cache" class="guide-dive" tabindex="-1">
  <a href="/blog/router-cache/">Work through the cache example on its own</a>
</aside>

Now think about how those decisions manifest themselves in the metrics we care about.

| Serving decision | What I might observe |
| --- | --- |
| Cache placement, reuse and transfer | Time to first token (TTFT), prefill compute and potentially billed input cost |
| Scheduling and batching | Queueing delay, throughput, tail latency and, without batch invariance, potentially different outputs |
| Quantization, kernels and accelerator | Memory usage, generation speed and potentially output quality |
| Parallelism and prefill/decode placement | Communication overhead, capacity, TTFT and time between generated tokens |
| Admission control and capacity management | Availability, rejection rates and latency under load |

These aren't independent knobs. Increasing throughput might come at the expense of inter-token latency. Reserving memory for more cached prefixes might reduce the capacity available for active requests. Moving a cache might save compute while introducing network overhead. A configuration that's excellent for short, independent requests might be a poor fit for a long-running agent.

Even purely quantitatively, what am I comparing? The time to first token? The time between tokens? The time until my task is complete? The p95 of each under my actual workload? A provider can improve one without improving the others. And a reduction in the provider's compute cost doesn't necessarily translate into a reduction in my bill.

This is why I don't think of a provider as just a price attached to a model. I'm buying a particular implementation of inference, with its own set of tradeoffs. Much of that implementation is obscured from me, and it can evolve without my changing a single line in my application.

## What are we optimizing for?

I'd start by separating the billing unit from the outcome. What I want to know is the **cost per useful task** at a given quality threshold and within an acceptable amount of time.

Suppose I spend \$100 attempting 100 tasks and 80 meet those requirements. I spent \$1.25 per useful result. The money I spent on the other 20 didn't magically make its way back into my account.

Written out, if $c_i$ is the total cost of attempting task $i$ and $u_i$ is one when it meets my completion, quality and latency requirements and zero otherwise:

$$
C_{\text{useful}}=\frac{\sum_{i=1}^{N}c_i}{\sum_{i=1}^{N}u_i}=\frac{100}{80}=\$1.25
$$

If nothing meets those requirements, I don't have a finite cost per useful result. And this is a measurement of the policy on a workload, not an intrinsic property of a model.

I also need to know which 20 failed. If they're the only 20 requests I made in French, that average is doing a particularly good job of hiding where I have a problem.

Notice how I said *quality* and not *completeness*. You and I can agree that two answers are correct and still disagree on whether either of them is any good. If I ask for a recommendation and you give me a comprehensive list of options, how much of the work have you left for me to do?

Some requirements eliminate a route entirely. If the result has to be consumed by another system and the endpoint can't produce the required format, I don't particularly care how cheap it is. Other requirements leave room for judgment. How much longer am I willing to wait for a more thorough answer?

I'd establish those distinctions before assigning weights to anything. Otherwise, I might inadvertently decide that a sufficiently cheap answer can make up for being unusable.

## Who makes the choices?

Let's put the agent back into the application.

An agent might choose what to do next, including whether to delegate to another agent. The *harness* is the software that runs it. It controls which tools are available, executes permitted actions and assembles the context for the next inference request.

An orchestrator can assign work to several specialists and collect their results. A specialist can hand work directly to another agent. You can also have a single agent do the whole thing. Whether those agents share a model is a separate decision.

```mermaid
flowchart TD
    T["Task"] --> A["Active agent and harness"]
    A --> C["Assemble context and tools"]
    C --> I["Inference request"]
    I --> H["Interpret the response"]
    H -->|"Call a tool"| E["Execute and record result"]
    E --> C
    H -->|"Delegate or return to orchestrator"| A
    H -->|"Propose an answer"| V["Check the result"]
    V -->|"Needs more work"| C
    V -->|"Accepted"| F["Complete task"]
```

*Figure 6 — The agent execution loop. Each inference request can traverse Figure 1 again; tools, delegation and validation alter subsequent context.*

That box labelled *Inference request* can contain the entire architecture in Figure 1. Every time we go around the loop, we may go through it again.

Now consider what each participant can reasonably be expected to know.

| Layer | Choice | Information available at that layer |
| --- | --- | --- |
| Application | Which workflow or agent should own the task? | User intent, permissions, budget and acceptance criteria |
| Agent and harness | What should happen next, and what context should travel with the request? | Prior actions, tool results and remaining work |
| Model selection | Which model, adapter and settings should we use? | Supported capabilities, task description and past evaluations |
| Gateway | Which eligible endpoint should serve the request? | Configured policies, prices, recent errors and observed latency |
| Provider | Where should the request run? | Deployment health, capacity and regional constraints |
| Inference engine | When and how should the work execute? | Queued requests, available memory and reusable computation |

These are responsibilities. You don't need six services to implement them. You might own several of them, delegate others and have absolutely no visibility into the rest.

The part I find particularly interesting is that the information needed to make a decision often lives somewhere else.

My gateway might know more than I ever will about a provider's performance over the last five minutes. My application knows that the last five requests were attempts to complete the same task. Does the gateway?

## Reliability and availability

I'm splitting these up even though they're sometimes used interchangeably.

**Availability** speaks to whether I can get a response from an eligible provider when I need one. **Reliability**, as I'm using it here, speaks to how consistently the system produces an acceptable result for a given family of tasks.

Suppose my gateway picks provider B over A. B passed its last health check. My request times out, the gateway falls back to A and I get a successful response.

Wonderful. How much of my latency budget did I spend finding out that B couldn't serve my request? And if my harness was already retrying, how many requests did we just pay for?

There's a more subtle question here. What makes A an eligible fallback?

Even if both providers serve the same model version, I still need to know whether I can express the same request through both APIs and consume the result in the same way. Amazon Bedrock, for instance, offers a [common interface across models](https://docs.aws.amazon.com/bedrock/latest/userguide/model-parameters-anthropic-claude-messages.html) as well as [interfaces for Claude](https://platform.claude.com/docs/en/build-with-claude/claude-on-amazon-bedrock).

If you've ever tried to support several model families through a single API, you've probably had to decide what to do with a parameter that only some of them support. Reject the request? Ignore the parameter? Expose a provider-specific option? Eliminate incompatible routes?

[OpenRouter lets you require parameter support](https://openrouter.ai/docs/guides/routing/provider-selection). The number of providers listed next to a model and the number I can actually fail over to may be two very different numbers.

Even within a model family, the controls evolve. I used to expect to be able to set `temperature` on just about everything I called. Some newer models restrict sampling parameters and expose reasoning effort. How would you translate a temperature of 0.2 into a reasoning effort of *high*?

You wouldn't. They control different things.

## What does the next model inherit?

Remember how the probability of the next token depends on the preceding sequence? In an agent, some of that sequence may have been written by a completely different model.

Consider the difference between handing a second agent these two statements.

> The customer is ineligible for a refund.

> I couldn't find the customer's purchase date.

Suppose the second statement is what we observed and the first is what the previous agent concluded. Which one made it into the summary?

In a typical handoff, the receiving model gets messages that are formatted and tokenized for it. It doesn't inherit the previous model's probabilities. It does inherit whatever assumptions the harness chose to pass along.

I can keep the receiving model fixed and give it the entire conversation, a summary, the original evidence or a clean context with access to the current state of the work. I'd be very surprised if those four configurations behaved identically.

There's some interesting work on this in [The Handoff Tax](https://arxiv.org/abs/2608.24358). In the coding tasks the authors studied, passing less history helped when moving from a weaker model to a stronger one. In the other direction, removing the stronger model's history hurt performance.

If I've evaluated A and I've evaluated B, how much do I actually know about A handing its work to B?

## Who teaches the router about my model?

Suppose you and I have access to the exact same models, at the exact same price, with the exact same infrastructure. You have six months' worth of data on which models perform well on which tasks, under what conditions and where they fail. I have access to Artificial Analysis.

Who do you think is going to have a better time routing?

Your ability to route effectively can be a fairly significant moat. Now take that a step further. What happens when a new model is released? How quickly can you identify where it fits into your existing workloads, if at all?

What if I fine-tuned it myself?

With [low-rank adaptation, or LoRA](https://arxiv.org/abs/2106.09685), I can train a relatively small set of updates while leaving the base model's weights alone. I can have several adapters for the same base model, each trained on a different subset of my workload.

Knowing how the base model performs gives you somewhere to start. Where would a general-purpose routing model have learned what I changed last Thursday?

There's a distinction here between recognizing the **kind of task** and knowing **who's good at it**. A router might correctly identify a request as a refund dispute and have no idea which of my adapters was trained on the current policy. A verifier might be just as uninformed. Asking a second model to agree with the first doesn't establish that either has seen the policy.

Depending on how I've built the router, I might update a rule, change its prompt, give it examples, [profile the new candidate on representative requests](https://arxiv.org/abs/2502.08773) or fine-tune the routing model itself.

Each option changes what I have to evaluate. In Figure 7, even three choices at each level give me $3^3=27$ theoretical combinations before compatibility constraints.

![The expanding decision space](/images/route/router-figures/decision-space.svg)

*Figure 7 — The expanding decision space. Illustrative model, provider and configuration combinations; not every branch is feasible.*



### Where does the uncertainty come in?

If the caller supplies a task type and I look it up in a table, the same key and table give me the same route. If I ask a model to infer the task type, I'm now making a prediction. If I sample its answer, I may also get a different route the next time I ask.

A learned router can be deterministic. It can also be wrong every single time.

I'd separate three questions that are particularly easy to conflate.

1. **Does the choice change?** Repeat the same request with the same available routes, policy and recorded provider conditions. Count how often each route is selected.
2. **Does the outcome change?** Hold the route fixed and repeat the task. Measure the spread in quality, cost and end-to-end latency.
3. **Did the choice help?** Run the same set of tasks through the router and the best fixed configuration you can find. Compare the outcomes task by task, including retries, fallbacks and failures.

If the router picks three different routes and all three meet my requirements, I may be perfectly happy. If it always picks the same route across my entire workload, I'd quite like to know what I'm paying it for.

### The chicken-and-egg problem

Suppose I have six months' worth of successful requests to model A. How much evidence do I have that A would have performed better than B on those requests?

If I never tried B, very little.

A new route needs evidence before I'm comfortable giving it traffic. The policy I've put in place to protect my users is doing a wonderful job of denying it the opportunity to produce that evidence.

I can replay historical requests against B. That costs me inference and tells me how B handles yesterday's workload. I can run B alongside A on live inputs without acting on B's output. Now I have two answers, but I only know how the user reacted to one of them. I can send B a small share of eligible traffic. Now I'm asking some of my users to live with the uncertainty.

There are sacrifices involved in each choice. How much am I willing to spend to learn something? How much uncertainty am I willing to pass on to someone else? The answer depends a great deal on the consequences of getting it wrong.

## How much control do you actually have?

Going back to Figure 1, we've identified several layers at which decisions are being made. Identifying a decision doesn't necessarily mean you're capable of making it.

Suppose I'm using a closed-weight model. I might have control over the instructions, the context and some of the parameters exposed through an API. Some providers even offer managed fine-tuning for particular closed-weight models. But I don't necessarily get to inspect the weights, choose the quantization or change the inference engine.

Now suppose I'm using an open-weight model. Subject to its license and the available tooling, I can download the weights, fine-tune them, train LoRA adapters, quantize them differently or serve them through another inference engine. But do I know how it was trained? Do I have the training data, intermediate checkpoints, reward functions or the decisions that went into post-training? Having the weights and understanding the model are two very different things. Open weights aren't necessarily open source.

And this changes the variety of routes available to me. A closed-weight model might be available through several managed providers without giving me the option of hosting it myself. An open-weight release can introduce more labs, more serving providers and more deployment configurations into the mix. Neither guarantees that every provider supports every model or every capability.

![Representative model access paths across Anthropic, OpenAI, Amazon and Z.ai](/images/route/router-figures/company-stacks.svg)

*Figure 8 — Representative model access paths. Selected documented relationships, not an exhaustive market map or a guarantee of equivalent features, regions, availability or performance. Logos identify organizations, not endorsements.*

In Figure 8, each path is an alternative way to access a particular model, not a chain of providers. I checked the exact model listings on December 23, 2026:

| Model | Access path | Primary documentation |
| --- | --- | --- |
| Claude Sonnet 4.6 | Claude API (active legacy model) | [Anthropic model specifications](https://platform.claude.com/docs/en/models/sonnet-4-6/overview) |
| Claude Sonnet 4.6 | Amazon Bedrock runtime | [Anthropic model specifications](https://platform.claude.com/docs/en/models/sonnet-4-6/overview) |
| GPT-6 Astra | OpenAI API | [OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-6-astra) |
| GPT-6 Astra | Amazon Bedrock | [AWS model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-openai-gpt-6-astra.html) |
| Amazon Ergo | Amazon Bedrock managed inference | [AWS launch announcement](https://aws.amazon.com/ru/about-aws/whats-new/2026/11/amazon-ergo-open-weight-foundation-model-amazon-bedrock/) |
| Amazon Ergo | Self-host with vLLM, using the published BF16 checkpoint | [Amazon model card and serving instructions](https://huggingface.co/Amazon-FMR/Ergo-bf16) |
| Amazon Ergo | Self-host with SGLang, using the published BF16 checkpoint | [Amazon model card and serving instructions](https://huggingface.co/Amazon-FMR/Ergo-bf16) |
| GLM-5.3 | Fireworks serverless API | [Fireworks exact model listing](https://fireworks.ai/models/fireworks/glm-5p3) |
| GLM-5.3 | Fireworks on-demand deployment | [Fireworks exact model listing](https://fireworks.ai/models/fireworks/glm-5p3) |

Amazon Ergo is a particularly interesting example. I can use Amazon's managed service or take its published weights and run them through vLLM or SGLang on suitable hardware, subject to the Amazon Ergo license. That doesn't mean Bedrock uses either of those engines, nor that the managed endpoint runs the same precision as my deployment. And with GLM-5.3, whose [weights Z.ai publishes](https://huggingface.co/zai-org/GLM-5.3), I can choose between two documented serving arrangements at the same provider. The choices don't stop at the model or even the provider. These are documented alternatives, not live endpoint tests or guarantees of account access.

Let's take this further. I could train my own model. I could build my own inference engine, develop my own kernels and even design my own accelerator. At each layer I'm acquiring more control over certain aspects of the system and taking on responsibilities I previously delegated to someone else.

![Progressive control and its tradeoffs](/images/route/router-figures/control-spectrum.svg)

*Figure 9 — The depth of control. Illustrative ownership choices, not a mandatory progression or quantitative ranking. Each adds different responsibilities and leaves other dependencies outside the owner's control.*

| What I choose to own | What I can potentially change | What I might give up |
| --- | --- | --- |
| Application and routing policy | Context, agents, selection and fallbacks | Integration simplicity |
| Open-weight deployment | Model versions, precision, adapters | Managed operations and easy upgrades |
| Model training | Architecture, data, objectives | Capital, time and access to other labs' improvements |
| Inference stack | Scheduling, caching, kernels | Portability and maintenance simplicity |
| Accelerator design | Compute, memory and interconnect | Hardware flexibility, capital and time |

These aren't mutually exclusive choices. I can train my own adapter and let someone else serve it. I can build an inference engine without training a model. I can design a chip and still rely on a foundry, memory suppliers, compilers and a power grid. Even complete verticalization in the sense of Figure 9 doesn't mean I control every dependency or can predict every outcome.

### Open at which layer?

I think we tend to use the word *open* to describe several different things. Do I have access to the weights? What does the license actually permit me to do with them? Can I inspect and modify the software that's serving them? These are separate questions. Downloadable weights don't necessarily come with an unrestricted license, and an open-source inference engine doesn't make the model it serves open source.

Suppose I've picked an open-weight model. I haven't necessarily picked an inference engine, let alone a provider. I could run it through an open-source engine such as [vLLM](https://github.com/vllm-project/vllm) or [SGLang](https://github.com/sgl-project/sglang), assuming the particular architecture and configuration are supported. I could use a managed provider running an open-source engine, potentially with private modifications, or one running a proprietary serving implementation. I could also build an engine myself and choose not to publish it. The weights haven't suddenly become closed just because the serving implementation is.

And who operates that engine? I could operate it myself on rented accelerators, run it on hardware I own or delegate the operations to a managed inference provider. If I'm delegating, do I actually get to choose the engine, the precision, the scheduler or the accelerator? Perhaps I get to choose some of them. Perhaps the provider has made those choices for me. Even if the engine is open source, I don't necessarily have access to the configuration or modifications running in production.

![Branching choices for a single open-weight model](/images/route/router-figures/serving-branches.svg)

*Figure 10 — One model, many serving paths. Illustrative conditional choices, not a provider catalog. The license gates permissible uses; engine access, operations and endpoint configuration are separate dimensions. Not every combination is supported or available.*

Figure 10 is another way to look at Figure 7. Rather than treating every dimension as independent, I'm interested in what choices become available after I've made a particular decision. If I choose a managed endpoint, the provider might restrict the engines and hardware I can use. If I choose to operate the engine myself, the model's architecture, license and the hardware I can get my hands on might restrict my choices instead.

Let's say there are two eligible engines, $E_1$ and $E_2$. The first has three eligible operational arrangements, the second has two. Suppose those five arrangements expose respectively 2, 1, 3, 1 and 2 eligible configurations. I have $2+1+3+1+2=9$ candidate paths, not a Cartesian product of every option I've ever heard of. More generally, if $O(e)$ is the set of eligible operational arrangements for engine $e$, and $C(e,o)$ is the set of compatible configurations for that arrangement, the number of paths for this model is

$$
N=\sum_{e\in E}\sum_{o\in O(e)} |C(e,o)|.
$$

These numbers are illustrative. The point isn't to enumerate all nine paths in production. It's to understand what I'm excluding and why. A path that doesn't expose image input or the context length I require isn't a candidate, irrespective of its price. A path that gives me the control I want but requires a team to maintain it might not be worth pursuing either.

I don't necessarily want the most open implementation, the most providers or the largest number of configurations. I want to pick the branches that make sense for the experience I'm trying to provide. And once I've picked them, I still need to establish whether they're actually any good.

### How close is the same model to itself?

Let's take one of the branches in Figure 10 and split it again. Suppose I have the same model weights running on two different accelerators. Even if I'm using the same inference engine, I might be using different kernels, numerical precision, reduction orders or parallelism strategies. I might also have two deployments on the very same type of accelerator with different scheduling and batching configurations.

How do I establish that I'm getting roughly the same model behaviour? And what does *roughly* mean here?

When I say I want inference to be close to what we had during training, what am I actually comparing? The weights I saved at the end of training are numerical parameters, not probabilities. I can run that checkpoint through a reference implementation, with dropout disabled and a specified precision, and observe the scores (logits) it produces for the next token. Applying softmax to those scores gives me a probability distribution. That's one possible reference. I could also use an existing inference deployment as my reference. Neither is automatically ground truth for what my users want.

Now I run the same prefix through a candidate inference stack. Perhaps I've changed the accelerator, quantized the weights or replaced a kernel. Even with the same checkpoint, the arithmetic may not be identical. Floating-point operations round their results, and changing the order in which I sum numbers can change the result. Those differences can propagate through the layers of the model.

There are three things here that I'd distinguish. **Precision** concerns how numbers are represented and rounded (and the precision used for intermediate computations). **Numerical stability** concerns how sensitive the computation is to numerical errors, including whether rounding, overflow or underflow cause errors to grow unnecessarily. **Distributional divergence** concerns how different the resulting probability distributions actually are. Lower precision doesn't necessarily imply an unstable implementation, and higher precision doesn't guarantee identical outputs across stacks.

For example, when computing softmax, I can subtract the largest logit from every logit before exponentiating. Mathematically, the probabilities don't change, but numerically I reduce the risk of overflow. If my logits are 1000 and 999, I don't need to compute either $e^{1000}$ or $e^{999}$; I can compute $e^0$ and $e^{-1}$ instead. Both expressions describe the same distribution in exact arithmetic. This is one reason the implementation matters independently of the weights.

So how do I compare the distributions? One thing I could measure is the Kullback–Leibler (KL) divergence. In plain language, it measures how much additional information I'd need, on average, to encode tokens drawn from my reference distribution if I used the candidate distribution instead. It penalizes a candidate for assigning too little probability to outcomes the reference considers likely. It isn't a comparison of the weight values themselves, nor is it a symmetric distance.

Suppose $P$ is the next-token distribution from my reference deployment and $Q$ is the distribution from my candidate deployment. I'd evaluate both on the same prefix, with the same token vocabulary and compatible settings, preferably using the full distributions before sampling filters or temperature adjustments. Then

$$
D_{\mathrm{KL}}(P\parallel Q)=\sum_{v\in V}P(v)\ln\frac{P(v)}{Q(v)}.
$$

For example, suppose there are only three possible tokens. The reference assigns them probabilities $(0.60,0.30,0.10)$, and the candidate assigns them $(0.55,0.35,0.10)$. Using natural logarithms:

$$
\begin{aligned}
D_{\mathrm{KL}}(P\parallel Q)&=0.60\ln\frac{0.60}{0.55}\\
&\quad + 0.30\ln\frac{0.30}{0.35}\\
&\quad + 0.10\ln\frac{0.10}{0.10}\\
&\approx 0.00596\ \text{nats}.
\end{aligned}
$$

These are illustrative distributions, not measurements of any model or accelerator. KL is nonnegative and directional; it is zero for identical distributions, and can be infinite if the candidate assigns zero probability to a token with positive reference probability. I'd want to measure it across representative prefixes, not just one convenient example. If I compare different tokenizers or only receive the top few log probabilities from an API, I can't simply plug those into the equation and claim I've measured full-vocabulary KL. I might not have the necessary information at all.

And suppose I've managed to minimize that divergence. Have I established that my tasks are getting completed at the same quality? Not necessarily. A small difference at one generation step can change the subsequent context, and an average can obscure a particularly important failure. Even identical next-token distributions don't guarantee identical sampled outputs. I'd still want task-level evals and repeated runs.

![Comparing distribution fidelity and serving performance across deployments](/images/route/router-figures/deployment-divergence.svg)

*Figure 11 — One model, different deployments. Illustrative next-token distributions and independent latency measurements. P and Q are next-token probability distributions for the same prefix, not the weights themselves. The same weights do not imply identical numerical behaviour, and similar distributions do not imply identical serving performance.*

<aside id="router-fidelity" class="guide-dive" tabindex="-1">
  <a href="/blog/router-fidelity/">Compare the two deployments step by step</a>
</aside>

Now look at the other half of Figure 11. Even if I manage to make the distributions effectively indistinguishable for my workload, one deployment might have a much better TTFT and the other might decode faster. One might sustain more concurrent requests or have better cache locality. Those are separate measurements, and the right choice depends on what I'm trying to accomplish.

I haven't assumed which hardware any particular provider runs. I'd ask what deployment choices they expose, what fidelity they test against a reference, and what performance they can demonstrate under the workload I care about. If I can't inspect the distributions, I can still compare observable task outcomes, formatting, reliability and latency; I just shouldn't call that a KL measurement.

The more branches I introduce, the more variation I potentially have to account for. If I keep nine eligible deployments from the example above and run 100 tasks five times on each, that's $9\times100\times5=4{,}500$ task executions before I even consider handoffs or changes over time. I don't necessarily need to test every combination equally, but I do need to decide which ones I'm willing to support and what evidence I require from them.

Perhaps I'm happy to give up a little throughput for a more predictable experience. Perhaps I'm willing to tolerate some measured numerical divergence for substantially better latency, provided my task evals hold up. Or perhaps I give up several otherwise attractive deployment options because I can't establish that they're suitable. There's a cost to limiting my choices, and there's a cost to keeping them.

If I've optimized an accelerator for a particular architecture, how easily can I accommodate a fundamentally different one? If I've fine-tuned a model for a particular workload, how much generality have I retained? I've acquired control over one dimension while potentially limiting my flexibility in another.

I'd distinguish what I can inspect, what I can modify, what I can observe, what I can predict and how easily I can change direction. They're not the same thing. I might have excellent telemetry from a provider without owning its stack, or own the weights without knowing why the model behaves the way it does.

So how much variety do I actually need? If I only need a handful of capabilities, perhaps I don't need to support every model. If I need to control cache placement, perhaps I should own that part of the stack or find a provider that exposes it. And if somebody else can do a better job of managing the accelerator than I can, why would I want to take that on?

What am I unwilling to give up, and what am I happy to delegate? That's a more useful question than whether I should own everything. And it brings us back to what it actually costs to make all those decisions.

## What does it cost to route?

We've talked about what a router might save us. What does making the decision itself cost?

A lookup in a table is relatively cheap. Calling another model to classify my request, gathering provider telemetry or waiting for a routing service to respond isn't necessarily free. And the more interesting cost might come after the decision has been made.

Suppose an agent has been working with Model X on provider A for the last ten inference requests. A good portion of its context is already cached. Provider B is now offering a lower price per token. Do I switch?

Unless the two endpoints share a compatible cache or have a mechanism for transferring it, I shouldn't assume that the KV state follows me. I may have to prefill the context again. Depending on the pricing scheme, I may also lose cached-input discounts. Switching models generally requires recomputing the context for the receiving model; the previous model's KV cache isn't generally interchangeable with its own.

### The cost of leaving and coming back

Even when we talk about caching, there's a lot more to consider than whether a provider supports it.

How long does the cache live? Is its lifetime extended when I reuse it? Is it retained on a particular accelerator? Can the provider efficiently transfer it elsewhere? What happens under memory pressure?

Suppose I start with model A, switch to model B, then model C, and eventually make my way back to model A some 24 hours later.

Depending on the provider's caching mechanism, I might still be able to reuse a previously computed prefix. Alternatively, I might have to pay to compute it all over again. A provider with a nominal 24-hour retention window might still evict the cache earlier, while another might retain it for a shorter period or extend its lifetime on reuse.

Now suppose I'm not even switching models, but switching between providers serving the same model. Unless those providers share compatible cache infrastructure, I'm potentially introducing that same cost. Leaving a provider doesn't necessarily invalidate its cache, but I shouldn't assume it'll still be there when I come back.

And even within a single conversation, I might have several distinct prefixes, each with different reuse patterns and expiration times. Changing a system prompt or tool definition can also change how much of a prefix I can reuse.



![Leaving and coming back](/images/route/router-figures/cache-lifetime.svg)

*Figure 12 — Leaving and coming back. Hypothetical retention windows and routing trajectory. Shading indicates nominal eligibility, not guaranteed residency; the return to A is at hour 23.*

Let's make the billing implications a little more tangible. Assume a hypothetical provider charges \$2 per million uncached input tokens, \$0.20 per million cached input tokens and \$8 per million output tokens. Ignore cache-write charges for now.

$$
C=\frac{(n-h)p_{\text{in}}+hp_{\text{cache}}+mp_{\text{out}}}{10^6}
$$

For 10,000 input tokens, 8,000 eligible cached tokens and 500 output tokens, the costs are:

$$
\begin{aligned}
C_{\text{hit}} &= \frac{2{,}000\times 2 + 8{,}000\times 0.20 + 500\times 8}{10^6} \\
&= \$0.0096 \\[4pt]
C_{\text{miss}} &= \frac{10{,}000\times 2 + 500\times 8}{10^6} \\
&= \$0.024
\end{aligned}
$$

```mermaid
flowchart LR
    A[10,000 input tokens] --> B[8,000 cached prefix]
    A --> C[2,000 uncached suffix]
    B --> D[Cached input charge: 0.0016 USD]
    C --> E[Uncached input charge: 0.004 USD]
    F[500 output tokens] --> G[Output charge: 0.004 USD]
    D --> H[Total: 0.0096 USD]
    E --> H
    G --> H
```

*Figure 13 — Anatomy of the cached-input bill. Illustrative charges for one request, excluding cache writes.*

But I don't necessarily know whether I'll hit. Figure 12 is a reminder that the history of each route matters. Let $q(t)$ be the probability that the compatible prefix is reusable after a gap of $t$ hours, including retention, eviction and placement. My expected bill under this simplified pricing model is:

$$
E[C(t)]=q(t)C_{\text{hit}}+(1-q(t))C_{\text{miss}}
$$

| Hypothetical route | Hit probability after 23 hours | Expected bill |
| --- | ---: | ---: |
| A | 80% | \$0.01248 |
| B | 0% | \$0.02400 |

For A, that's $${0.8\times0.0096+0.2\times0.024 = \$0.01248}$$. B might have a shorter retention window. Neither probability is a measured provider guarantee. If A expires at 24 hours, its advantage may disappear at the next request. If reuse refreshes the expiry, the trajectory changes again. A different prefix may have a different history altogether.

The actual pricing can include cache writes, storage or different discount rules. Physical KV reuse and billed cached tokens aren't necessarily the same thing.

How does the router account for that?

The cheapest provider for my next request isn't necessarily the cheapest provider across the lifecycle of my task. To make that determination, I'd need some understanding of my previous requests, the current state of the cache, the provider's retention policies and, potentially, what I'm likely to do next. I might not have access to all of that information.

We've gone from optimizing a request to optimizing a sequence of requests over time.

And that's just caching.

### Beyond the computational reset

The computational reset is only part of the cost. As we discussed earlier, a model handoff can change the trajectory of the task. The next model may need to rediscover something, reinterpret an earlier decision or correct an assumption it inherited. A harness may need to translate the context and tool definitions. Sometimes that handoff is precisely what I want. Sometimes I've paid to make the task harder.

```mermaid
flowchart TD
    S[Current task state and route] --> R{Stay or switch?}
    R -->|Stay| A[Continue with existing route]
    R -->|Switch| B[Select eligible destination]
    B --> C[Rebuild or reuse compatible context and cache]
    C --> D[Adapt request and continue task]
    A --> V[Measure useful outcome]
    D --> V
    V --> F[Compare total cost, latency and quality]
```

*Figure 14 — The stay-or-switch decision. The relevant comparison is the remaining task, not just the next inference call.*

Here's an illustrative comparison for the remaining work on a task. These aren't provider benchmarks.

| Remaining cost | Stay | Switch |
| --- | ---: | ---: |
| Inference at the selected endpoint | \$0.20 | \$0.12 |
| Additional routing work | \$0.00 | \$0.01 |
| Lost cache discounts / additional prefill charges | \$0.00 | \$0.05 |
| Expected additional recovery work | \$0.00 | \$0.04 |
| Total | \$0.20 | \$0.22 |



![The cost of switching](/images/route/router-figures/switch-cost.svg)

*Figure 15 — The cost of switching. Illustrative waterfall based on the preceding table. Gross savings are outweighed by incremental costs.*

I've found a route with 40% cheaper inference and somehow made the remaining task more expensive. That doesn't even account for whether the extra time spent switching is acceptable. Conversely, a switch to a more expensive model might save me several subsequent attempts.

In Figure 15, the gross saving is $${0.20-0.12 = \$0.08}$$. The extra costs are $${0.01+0.05+0.04 = \$0.10}$$. The net saving is negative two cents. I'd want the router to switch only when the expected remaining savings exceed the incremental switching costs and any margin I require for uncertainty, while still satisfying quality and latency constraints.

$$
E[C_{\text{stay}}-C_{\text{destination}}]>E[C_{\text{switch}}]+\delta
$$

Here $C_{\text{destination}}$ excludes the incremental switching costs, and $\delta$ is my chosen margin. The expected recovery cost could itself be estimated as a probability of additional work times its conditional average cost. If a handoff adds a 20% chance of needing another \$0.20 of work, that's \$0.04 in expectation. I'd need evidence to justify that probability, though.

If my router reassesses the choice on every request, what stops it from switching back and forth as prices, queue lengths or its own predictions change? I'd want the policy to account for the current route, cache state where observable, the stage of the task and the expected benefit of moving. I might use a minimum improvement threshold (a form of routing hysteresis), keep a route for a phase of the task or only reconsider it when a requirement stops being met. None of those rules is universally right; an unavailable provider is a pretty good reason to abandon an otherwise sensible rule.

I'd evaluate the policy at the task level, including the number of switches, cold versus warm cache behaviour, cache retention across realistic gaps between requests, retries, handoffs and the eventual outcome. The baseline isn't just another router. It could be a fixed model and provider, or a simple policy that only switches on failure.

How much routing is actually helping me, and how much am I doing simply because I can?

## The hidden cost

I have absolutely no interest in building out integrations with every single model provider, maintaining them, accounting for rate limits, handling fallbacks and doing all the other wonderful things that come with managing distributed systems. I've done it enough times to know better.

I'd happily pay someone to do that for me.

What I'm significantly more interested in is how you've come to the conclusion that model A is better suited for my particular task than model B. Moreover, how do you know whether you've made the right decision?

You might know what I paid, how long the request took and whether the provider responded successfully. Do you know whether I accepted the result? Whether I had to correct it? Whether somebody reversed the decision three days later?

### What am I giving up by delegating the decision?

Now suppose I've requested zero data retention (ZDR). What exactly have I asked you not to retain? The contents of my prompts and responses? The operational metadata associated with those requests? What happens at the downstream provider when you make a request on my behalf?

Those are different questions. You might be able to measure the distribution of input and output lengths, the frequency of tool calls, the latency of a particular route or how often it fails without retaining the text of my requests. You might not collect any of that, or you might only use it to operate the service rather than improve your routing policy. I'd want to know which of those things you're actually doing. Even metadata can reveal something about my business, particularly when it can be associated with a customer or a particular workload.

I'd also want to understand what the agreement covers, which parties it applies to, what exceptions exist and what recourse I have if it isn't honoured. But even if I'm perfectly happy with the contractual arrangement, I haven't answered the question of whether I want you making the decision in the first place.

Suppose you're routing a much broader variety of traffic than I am. You might have enough information about traffic shapes across different workloads to anticipate a capacity problem that I'd never see coming. That's a fairly compelling reason to delegate provider selection. But suppose you use those same observations to decide which model is good enough for my particular task. How much do they tell you about the quality of the result I actually wanted?

A policy that works well across a million requests might be suboptimal for the ten thousand requests that matter to my business. Conversely, I might spend six months optimizing those ten thousand requests and miss something you'd already learned from the other 990,000. Neither follows simply from who owns the router.

There's an opportunity cost in both directions. If I hand you the decision, am I giving up the ability to develop a better policy for my own workload? If I keep it, am I giving up access to useful information and expertise that would be prohibitively expensive to develop myself? Could I retain the task-level decision while letting you make the operational one?

Every router can approach these questions differently. One might use explicit rules I configure. Another might learn from aggregate traffic patterns. Another might let me supply task-level feedback or keep a policy isolated to my application. These are possible designs, not assumptions about what any particular router collects or how it learns.

We could agree on a way for me to report outcomes without handing over the contents of the request. Who's building that feedback loop? Who's defining success? How much of the intelligence I'm paying a premium for am I supplying? And if I decide to move elsewhere, can I take the policy, the evaluation history or the knowledge we've accumulated with me?

Going back to the branches in Figure 10, I don't have to own every part of the system to own a particular decision. I might want to own the evals and the routing policy, but delegate their execution. I might be happy to delegate the policy too, provided I can constrain it, evaluate it and override it when I need to.

What do I want to own, and how do I want to own it?

I'd have to evaluate my application regardless. The additional expense comes from the number of paths I'm agreeing to support and how frequently they change. I might send a fallback provider 0.1% of my traffic. How often should I test that integration?

Preferably before it gets 100%.

## Your evals aren't infinite

Consider a parser looking for a delimiter that marks the end of a model's reasoning. It receives `</think>` in one chunk today. Tomorrow it receives `</thi` and `nk>` in two separate chunks.

Same text. A parser that checks each chunk independently can miss the second case entirely.

I can replay the fully assembled response against my verifier a million times and never catch that bug. I threw away the very thing I needed to reproduce it.

In [How to Trust Evals](/blog/how-to-trust-evals/), I separated execution from verification. Did my parser catch the delimiter? Would my verifier notice if it didn't? And did I ever give the parser a split delimiter in the first place?

I'd add a test that splits the delimiter at every boundary. I'd also keep an end-to-end test that checks what the user actually receives. One helps me pinpoint this particular defect. The other can catch an entirely different way of breaking the same behaviour.

Now consider all the possible combinations of agents, handoffs, models, adapters, configurations, providers and verifiers. Plenty of them are incompatible. Plenty more aren't worth testing. I'd start with the paths we use most often, the ones we're counting on when something goes down and the ones where being wrong is particularly expensive.

Suppose I care about getting the same decision every time I submit the same application. How often does that decision change during the busiest hour of the day? I could run a thousand different applications through the system once each and still have no idea.

I'd take a few of those applications, particularly the ones where the decision was close, and submit each of them repeatedly under different loads. That might be enough to find a problem. To tell you how often it affects my customers, I'd have to sample the mix of applications and traffic they actually see.

Every one of those runs costs me money. If a difference of one percentage point would make me switch providers, I'd want to know whether my estimate is precise enough to distinguish a difference that small. If it wouldn't change my decision either way, what am I paying to find out?

For a sense of scale, suppose I observe 90% success over 100 independent, representative trials. A rough standard error for the observed success rate is:

$$
\mathrm{SE}=\sqrt{\frac{\hat p(1-\hat p)}{n}}=\sqrt{\frac{0.9\times0.1}{100}}=0.03
$$

A rough normal-approximation 95% interval is therefore $90\% \pm 5.9$ percentage points. With 1,000 trials at the same observed rate, the margin falls to about 1.9 points. At an illustrative five cents per trial, I've gone from \$5 to \$50 for one configuration. That's before comparing candidates, paying reviewers or repeating the exercise under different load and cache conditions. For real comparisons I'd prefer paired tasks, suitable confidence intervals and methods that account for correlated repetitions; these numbers are just an intuition for the cost of precision.

### What variation am I actually measuring?

There's a benefit to owning more of the stack that I haven't really touched on. If I control the model, the serving implementation and the evaluation environment, I might be able to run my evals vertically, instrument the individual layers and change one thing at a time. That can make comparisons more straightforward. It doesn't mean my model becomes deterministic or that my evals are necessarily any good.

Now go back to the branches in Figure 10 and the deployments in Figure 11. Introduce another company, another serving implementation or another configuration, and I have another set of conditions to account for. Perhaps the new path is actually more consistent than my existing one. Perhaps it works particularly well for a family of tasks that the other doesn't. I don't know that simply from the fact that I've introduced more variety.

Let's say $Y$ is a measured outcome, such as a task's pass or fail result, and $R$ is the route actually taken. For a specified workload and routing policy, the law of total variance gives us:

$$
\begin{aligned}
\operatorname{Var}(Y) &= \mathbb{E}[\operatorname{Var}(Y\mid R)] \\
&\quad + \operatorname{Var}(\mathbb{E}[Y\mid R])
\end{aligned}
$$

The first term describes variation within routes; the second describes variation between their conditional means. Neither tells me, on its own, whether the experience is any good. And if the router sends harder tasks to one provider than another, those conditional means reflect the task mix as well as the routes. They aren't a causal comparison of providers.

Suppose I run two routes on the same representative mix of tasks, with equal probability of selecting either route. One passes 90% and the other 70%. For a binary pass indicator, the within-route and between-route variances are:

$$
\begin{aligned}
\text{Within} &= \frac{0.9\times0.1+0.7\times0.3}{2} = 0.15 \\[6pt]
\text{Between} &= \frac{(0.9-0.8)^2+(0.7-0.8)^2}{2} = 0.01
\end{aligned}
$$

The total is $0.16$, consistent with an overall pass rate of 80% and variance $0.8\times0.2$. These are illustrative population rates, not measured estimates.

![Within-route and between-route variation](/images/route/router-figures/eval-variation.svg)

*Figure 16 — Where does the variation come from? Illustrative equal-weight mixture of two routes evaluated on the same task distribution. The variance decomposition describes a binary outcome, not a measure of semantic equivalence or systematic bias.*

<aside id="router-variation" class="guide-dive" tabindex="-1">
  <a href="/blog/router-variation/">Work through the variance calculation</a>
</aside>

There's also bias. Suppose my verifier systematically rewards verbose answers even when my users prefer concise ones. I could have a very consistent score and still be measuring the wrong thing. Or suppose I estimate the quality of my production system using a suite that disproportionately represents easy tasks. My estimate may be systematically off relative to the production workload. The direction and magnitude of that error depend on the task mix, the verifier and the system I'm evaluating; I shouldn't assume that adding providers makes it better or worse.

I'd want to separate those questions. Repeat the same tasks on each eligible route to understand repeatability. Compare routes on matched tasks and representative serving conditions. Look at results by task family, and weight them according to the workload I actually care about. Check the verifier against independent human judgments or task-specific ground truth where I can. And report uncertainty in the estimates, not just the spread of the observed outcomes.

I could give up some of that variety and make my evaluation problem more manageable. I could also keep it because the additional paths provide better availability, specialization or economics. If I delegate the work, I'd want to know which comparisons the provider can make on my behalf and which ones still require my own understanding of the task.

And then there's time.

## Are we getting any better?

A rule of thumb is often a perfectly reasonable place to start. I might prefer a particular airline because I've had better luck with its seats. If the airline changes the aircraft on my route, I'd put more stock in a recent review of the new cabin than in my last dozen flights.

What would cause you to reconsider a routing decision you made six months ago?

A model gets updated. A provider changes its inference engine. Your customers start asking for things they weren't asking for six months ago. Your reviewers start noticing a failure your original evals never accounted for.

If your system is evolving over time, your evals need to evolve with it. There's a catch. If I change both at the same time, how do I know which one caused my score to move?

```mermaid
flowchart TD
    P["Previous system"] --> O["Original suite"]
    P --> N["Expanded suite"]
    C["Candidate system"] --> O
    C --> N
    O --> B["Compare on established tasks"]
    N --> D["Check newly discovered failures"]
    B --> R["Review gains, regressions and cost"]
    D --> R
    R --> M["Monitor actual outcomes"]
    M -->|"Add reproducible cases"| N
```

*Figure 17 — Continuous evaluation. Compare fixed and expanded suites, then feed reproducible production failures back into evaluation.*

Suppose these are the results. The numbers are illustrative.

| Routing policy | Original suite | Expanded suite |
| --- | ---: | ---: |
| Previous | 90% | 78% |
| Candidate | 94% | 86% |



![Compare like with like](/images/route/router-figures/eval-matrix.svg)

*Figure 18 — Compare like with like. Illustrative scores from the preceding table. Compare vertically to isolate policy changes; diagonal comparisons confound policy and suite changes.*

If all I'd recorded was last month's 90% and this month's 86%, I'd be sitting here trying to figure out why we'd regressed four percentage points.

Reading down the right column of Figure 18, on the same expanded suite, we've improved by eight. Now I'd like to know which cases we started passing, which previously passing cases we broke and what it cost us to get there.

I'd run the best fixed configuration through the same exercise. Otherwise, I've established that my router is better than my previous router. I still haven't established that I need one.

That comparison takes some work. I need to record which route actually served the request, which version of the policy picked it, what was handed off and which verifier graded the result. If the judge changes, I'd like to grade the same outputs with both judges. If a provider retires an endpoint, I may be able to regrade the outputs I've retained. I can't claim to have rerun that system.

### Is the experience worth coming back to?

Let's go back to that eight percentage point improvement. Suppose one of the cases we broke is the one I use every morning.

For the last six months, I've been asking my personal agent what's changed since yesterday. Somewhere along the way, I stopped saying *since yesterday*. I'd just ask, “What did I miss?”

On Monday, you route that request to a model that gives me a beautifully written summary of everything I've got going on. Now I'm sitting here trying to remember which of these things I already knew.

If you'd shown me that answer six months ago, I might've been impressed. On Monday, I'm annoyed.

We spend quite a bit of time talking about how quickly these models improve. How quickly do you expect me to change the way I work? In the time it took you to roll out a new routing policy, how many assumptions have I made about what I can leave unsaid?

Suppose I reply, “I know about all of that. What changed?” There's a new eval for you. Keep enough of the history to establish what I'd already seen. Now try the same request with a meeting that's moved, one that's been cancelled and one where absolutely nothing's changed.

That's where I'd use synthetic data. I can generate a few hundred variations fairly cheaply. Somebody still has to check that the history supports the expected answer. And if I want to know how often I've annoyed a real person, counting the cases I just made up won't tell me.

I can make a small change to my routing policy, keep it if it scores better and repeat the exercise. That's hill climbing. If the agent running those experiments improves its own method for finding and testing the next change, we're getting into *recursive self-improvement*.

Either way, I'd go back to the people who used to ask that question every morning. How often do they have to remind the agent what they meant? A month later, are they still asking?

## Where does judgment come into it?

Suppose I ask you to clean up a paragraph in this blog.

You fix the grammar, improve the transitions and use a few words I'd have to look up. The paragraph's twice as long. You score better on every one of the criteria I gave my judge.

I put my paragraph back.

If you'd asked me which version sounded more like me, I could've told you. Did it occur to either of us to ask? And how many of you would still be reading if I'd let you do that to every paragraph?

Now suppose two agents make the exact same edit and I keep it. One sends me a message when it's done. The other sends me five.

Did I want to see the other four?

Well, if one of them said, “I think you meant to say the opposite here. Did you?”, I'd be quite happy you asked. If all four were progress updates, I'd wonder how much longer it would've taken me to fix the paragraph myself.

I can hand both paragraphs to a judge and ask which one reads better. How's it going to tell me whether the interruption was worth it if all I give it is the finished piece?

Somewhere in all of this, somebody has to make a judgment call about what good looks like. Sometimes it's a gut feeling informed by six months of working on the problem. Write it down. Find a few examples where it holds up and a few where it doesn't. Decide what evidence would change your mind.

Giving that preference a weight of 0.3 in a scoring function doesn't make it any less of a judgment call.

## How much routing do you want to do?

I'd go back to the first question. If you and I never switch models, how much routing are we doing?

Enough that we could use the same model, pay the same price per token and give our users two entirely different experiences.

For every decision I'm considering handing off, I'd want to know what the other party can see that I can't, what I know that they don't and how we'll find out when the decision stops working.

Take batch invariance. Provider A might have engineers who can tell me which kernel changed, reproduce the discrepancy and fix it before I've even figured out how to reproduce it myself. That's a pretty good reason to let them handle it.

So when I'm comparing A and B, I'd ask a few more questions. Which deployments give me that guarantee? Will you tell me before you change one? Can I run my evals against the new one while the old one's still available? If I show you two different decisions, can you trace both requests and help me figure out what happened?

I can see the price per token on your website. I'd quite like to know the answers to those questions before I find myself needing the help.

If you can do a better job of picking a provider, I'll happily pay you for it. If you can do a better job of picking a model for my workload, I'll pay you for that too.

But I don't necessarily want to optimize every decision at every layer. Some decisions are better left to the people who have the information and expertise to make them. Others are sufficiently specific to my application that I'd be reluctant to hand them off. And some aren't worth making dynamically at all.

I'd start with a configuration that works, identify where it falls short and ask which additional decision could actually improve it. I'd account for the cost of making that decision, the cost of changing my mind and the cost of continuing to establish that it works as the system evolves.

I started by asking how much routing you think we're doing, even when we never change models. Hopefully, by now, you have a better appreciation of just how many variables are involved in completing any given task. There are more decisions you could make, more things you could optimize and more things you could own. But I'd argue that none of those are particularly interesting in isolation. What matters is the kind of service you're trying to provide to the people using your product.

**Given all these variables, what tradeoffs are you willing to make to deliver the experience you want for your end users?**
