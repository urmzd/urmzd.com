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
Everyone is talking about routing, often referring solely to model routing. But do they really understand what it means to host and serve a model, and then build a layer on top of it?

Routing isn't just one layer pointing to a different AI. That *might* have been the case in a deterministic world. But with the advancements in model infrastructure and the various architectures that exist, routing has become a misleading word that disguises the complexity of the world underneath. People are riding the LLM Titanic, assuming that the routing iceberg is simple -- and it is, but only on the surface.

## What are we routing?

Let's start with definitions.

1. **Task**: what you'd like to accomplish.
2. **Inference Request**: a call to a model in the process of accomplishing it.
3. **Token**: a unit the model processes or generates, and often the unit you're billed for.
4. **LLM**: a model, usually built on transformers, that takes a sequence of tokens and produces a probability distribution over what the next token might be. The software running it selects a token according to a decoding strategy, adds it to the sequence and repeats the process.
5. **Provider**: a company that makes that computation available to you. You can pick a particular version of Claude, for example, and still have a choice between accessing it directly through Anthropic or through Amazon Bedrock.
6. **Gateway**: an entry point to one or more providers.
7. **Routing**: the decision about where to send the work. You can make that decision in your application, delegate it to a gateway or split it between the two.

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

Follow Model X back up Figure 1. I can keep the model fixed and change providers. Follow provider A down and I can keep the provider fixed and change models. If I change both at once and my latency improves, which decision am I going to give credit to?

Actually, go back to *Model X on A* for a second. If I sent my request there yesterday and I send it there again today, what exactly have I held constant?

As far as my diagram is concerned, everything. Provider A could've changed how they quantize the weights, flipped a flag in the inference engine, updated a kernel or moved me to a different accelerator. I haven't had to redraw a single box.

They don't even have to deploy anything. Suppose you and I happen to make our requests at the same time. The scheduler batches them together. I'd expect your request to have some bearing on how long I wait. Would I expect it to have any bearing on **which answer I get**?

On one deployment, changing the batch size can change the order in which the kernel adds up a series of numbers. Small differences in rounding can tip a close call between two tokens, even if I always pick the most likely one. On another deployment, the provider may have done the work to make that computation [batch invariant](/blog/how-to-trust-evals/#batch-invariance).

How much would I pay for that? Well, what am I using it for?

### What does the provider actually give me?

Suppose Model X on A and Model X on B give me roughly the same quality of result. Is there anything left to optimize?

Quite a bit. One provider might have a particularly good implementation of prefix caching. The other might have to recompute most of my context on every request. Even within a provider, the scheduler might send my next request to a worker that doesn't have the relevant KV cache. Can it transfer that cache across GPUs or between workers cheaply enough to make doing so worthwhile? Or is it faster to recompute it?

The KV cache stores intermediate attention keys and values so the engine can avoid recomputing them. Reusing a compatible cached prefix can reduce the amount of prefill work required before generation begins. As Figure 2 shows, a hit need not be local.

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

In one worked example, a local cache hit cuts the time to first token by 63%. The whole answer only arrives about 7% sooner.

<aside id="router-cache" class="guide-dive" tabindex="-1">
  <a href="/blog/router-cache/">Work through the cache example</a>
</aside>

This is why I don't think of a provider as just a price attached to a model. I'm buying a particular implementation of inference, with its own set of tradeoffs. Much of that implementation is obscured from me, and it can evolve without my changing a single line in my application.

### How close is the same model to itself?

Suppose I have the same model weights running on two different accelerators. Even if I'm using the same inference engine, I might be using different kernels, numerical precision, reduction orders or parallelism strategies.

I can compare the next-token distributions of the two deployments, but that's only a start. A small difference at one generation step can change the subsequent context, and an average can obscure a particularly important failure. I'd still want task-level evals and repeated runs.

<aside id="router-fidelity" class="guide-dive" tabindex="-1">
  <a href="/blog/router-fidelity/">Compare the two deployments step by step</a>
</aside>

## What are we optimizing for?

I'd start by separating the billing unit from the outcome. What I want to know is the **cost per useful task** at a given quality threshold and within an acceptable amount of time.

**Assume:**

- I spend \$100 attempting 100 tasks, and 80 meet those requirements
- $c_i$ is the total cost of attempting task $i$
- $u_i$ is one when task $i$ meets my completion, quality and latency requirements, and zero otherwise

**Then:**

$$
C_{\text{useful}}=\frac{\sum_{i=1}^{N}c_i}{\sum_{i=1}^{N}u_i}=\frac{100}{80}=\$1.25
$$

**So** I spent \$1.25 per useful result. The money I spent on the other 20 didn't magically make its way back into my account.

I also need to know which 20 failed. If they're the only 20 requests I made in French, that average is doing a particularly good job of hiding where I have a problem.

Some requirements eliminate a route entirely. If the result has to be consumed by another system and the endpoint can't produce the required format, I don't particularly care how cheap it is.

## Who makes the choices?

Let's put the agent back into the application.

1. **Agent**: the part of the system that chooses what to do next, including whether to delegate to another agent.
2. **Harness**: the software that runs the agent. It controls which tools are available, executes permitted actions and assembles the context for the next inference request.
3. **Orchestrator**: an agent that assigns work to several specialists and collects their results. It's also called a supervisor.
4. **Specialist**: an agent that takes on part of the work, and can hand it directly to another agent. It's also called a subagent.

An orchestrator with specialists is just one of many agent patterns. A single agent can do the whole thing, or several can coordinate through a shared message board. Whether those agents share a model is a separate decision.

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

*Figure 3 — The agent execution loop. Each inference request can traverse Figure 1 again; tools, delegation and validation alter subsequent context.*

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

The part I find particularly interesting is that the information needed to make a decision often lives somewhere else.

My gateway might know more than I ever will about a provider's performance over the last five minutes. My application knows that the last five requests were attempts to complete the same task. Does the gateway?

## What does the next model inherit?

Remember how the probability of the next token depends on the preceding sequence? In an agent, some of that sequence may have been written by a completely different model.

Consider the difference between handing a second agent these two statements.

> The customer is ineligible for a refund.

> I couldn't find the customer's purchase date.

Suppose the second statement is what we observed and the first is what the previous agent concluded. Which one made it into the summary?

In a typical handoff, the receiving model gets messages that are formatted and tokenized for it. It doesn't inherit the previous model's probabilities. It does inherit whatever assumptions the harness chose to pass along.

There's some interesting work on this in [The Handoff Tax](https://arxiv.org/abs/2608.24358). In the coding tasks the authors studied, passing less history helped when moving from a weaker model to a stronger one. In the other direction, removing the stronger model's history hurt performance.

If I've evaluated A and I've evaluated B, how much do I actually know about A handing its work to B?

## Who teaches the router about my model?

Suppose you and I have access to the exact same models, at the exact same price, with the exact same infrastructure. You have six months' worth of data on which models perform well on which tasks, under what conditions and where they fail. I have access to Artificial Analysis.

Who do you think is going to have a better time routing?

Your ability to route effectively can be a fairly significant moat. Now take that a step further. What happens when a new model is released? How quickly can you identify where it fits into your existing workloads, if at all?

What if I fine-tuned it myself? Where would a general-purpose routing model have learned what I changed last Thursday?

There's a distinction here between recognizing the **kind of task** and knowing **who's good at it**. A router might correctly identify a request as a refund dispute and have no idea which of my fine-tuned models was trained on the current policy.

### The chicken-and-egg problem

Suppose I have six months' worth of successful requests to model A. How much evidence do I have that A would have performed better than B on those requests?

If I never tried B, very little.

A new route needs evidence before I'm comfortable giving it traffic. The policy I've put in place to protect my users is doing a wonderful job of denying it the opportunity to produce that evidence.

I can replay historical requests against B. That costs me inference and tells me how B handles yesterday's workload. I can run B alongside A on live inputs without acting on B's output. Now I have two answers, but I only know how the user reacted to one of them. I can send B a small share of eligible traffic. Now I'm asking some of my users to live with the uncertainty.

## What does it cost to route?

We've talked about what a router might save us. What does making the decision itself cost?

A lookup in a table is relatively cheap. Calling another model to classify my request, gathering provider telemetry or waiting for a routing service to respond isn't necessarily free. And the more interesting cost might come after the decision has been made.

Suppose an agent has been working with Model X on provider A for the last ten inference requests. A good portion of its context is already cached. Provider B is now offering a lower price per token. Do I switch?

Unless the two endpoints share a compatible cache or have a mechanism for transferring it, I shouldn't assume that the KV state follows me. I may have to prefill the context again. Depending on the pricing scheme, I may also lose cached-input discounts.

### The cost of leaving and coming back

Suppose I start with model A, switch to model B, then model C, and eventually make my way back to model A some 24 hours later.

Depending on the provider's caching mechanism, I might still be able to reuse a previously computed prefix. Alternatively, I might have to pay to compute it all over again.

![Leaving and coming back](/images/route/router-figures/cache-lifetime.svg)

*Figure 4 — Leaving and coming back. Hypothetical retention windows and routing trajectory. Shading indicates nominal eligibility, not guaranteed residency; the return to A is at hour 23.*

Let's make the billing implications a little more tangible.

**Assume** a hypothetical provider and one request:

- $p_{\text{in}}$ is \$2 per million uncached input tokens
- $p_{\text{cache}}$ is \$0.20 per million cached input tokens
- $p_{\text{out}}$ is \$8 per million output tokens
- $n=10{,}000$ input tokens, of which $h=8{,}000$ are eligible cached tokens
- $m=500$ output tokens
- No cache-write charges for now

**Then** the cost is:

$$
C=\frac{(n-h)p_{\text{in}}+hp_{\text{cache}}+mp_{\text{out}}}{10^6}
$$

On a hit and on a miss, that gives me:

$$
\begin{aligned}
C_{\text{hit}} &= \frac{2{,}000\times 2 + 8{,}000\times 0.20 + 500\times 8}{10^6} \\
&= \$0.0096 \\[4pt]
C_{\text{miss}} &= \frac{10{,}000\times 2 + 500\times 8}{10^6} \\
&= \$0.024
\end{aligned}
$$

**So** the same request costs 2.5 times as much when it misses the cache.

But I don't necessarily know whether I'll hit. Figure 4 is a reminder that the history of each route matters. The cheapest provider for my next request isn't necessarily the cheapest provider across the lifecycle of my task.

And that's just caching.

### Beyond the computational reset

The computational reset is only part of the cost. After a handoff, the next model may need to rediscover something, reinterpret an earlier decision or correct an assumption it inherited. Sometimes that handoff is precisely what I want. Sometimes I've paid to make the task harder.

**Assume** these illustrative costs for the remaining work on a task. They aren't provider benchmarks.

| Remaining cost | Stay | Switch |
| --- | ---: | ---: |
| Inference at the selected endpoint | \$0.20 | \$0.12 |
| Additional routing work | \$0.00 | \$0.01 |
| Lost cache discounts / additional prefill charges | \$0.00 | \$0.05 |
| Expected additional recovery work | \$0.00 | \$0.04 |
| Total | \$0.20 | \$0.22 |

![The cost of switching](/images/route/router-figures/switch-cost.svg)

*Figure 5 — The cost of switching. Illustrative waterfall based on the preceding table. Gross savings are outweighed by incremental costs.*

**Then** the gross saving is $${0.20-0.12 = \$0.08}$$, and the extra costs are $${0.01+0.05+0.04 = \$0.10}$$.

**So** the net saving is negative two cents. I've found a route with 40% cheaper inference and somehow made the remaining task more expensive.

I'd want the router to switch only when the expected remaining savings exceed the incremental switching costs and any margin I require for uncertainty, while still satisfying quality and latency constraints.

If my router reassesses the choice on every request, what stops it from switching back and forth as prices, queue lengths or its own predictions change? I might use a minimum improvement threshold (a form of routing hysteresis), keep a route for a phase of the task or only reconsider it when a requirement stops being met.

How much routing is actually helping me, and how much am I doing simply because I can?

## The hidden cost

I have absolutely no interest in building out integrations with every single model provider, maintaining them, accounting for rate limits, handling fallbacks and doing all the other wonderful things that come with managing distributed systems. I've done it enough times to know better.

I'd happily pay someone to do that for me.

What I'm significantly more interested in is how you've come to the conclusion that model A is better suited for my particular task than model B. Moreover, how do you know whether you've made the right decision?

You might know what I paid, how long the request took and whether the provider responded successfully. Do you know whether I accepted the result? Whether I had to correct it? Whether somebody reversed the decision three days later?

### What am I giving up by delegating the decision?

A policy that works well across a million requests might be suboptimal for the ten thousand requests that matter to my business. Conversely, I might spend six months optimizing those ten thousand requests and miss something you'd already learned from the other 990,000.

There's an opportunity cost in both directions. If I hand you the decision, am I giving up the ability to develop a better policy for my own workload? If I keep it, am I giving up access to useful information and expertise that would be prohibitively expensive to develop myself? Could I retain the task-level decision while letting you make the operational one?

I don't have to own every part of the system to own a particular decision. I might want to own the evals and the routing policy, but delegate their execution.

What do I want to own, and how do I want to own it?

## Your evals aren't infinite

Consider a parser looking for a delimiter that marks the end of a model's reasoning. It receives `</think>` in one chunk today. Tomorrow it receives `</thi` and `nk>` in two separate chunks.

Same text. A parser that checks each chunk independently can miss the second case entirely.

I can replay the fully assembled response against my verifier a million times and never catch that bug. I threw away the very thing I needed to reproduce it.

In [How to Trust Evals](/blog/how-to-trust-evals/), I separated execution from verification. For a router, I'd also separate three questions that are particularly easy to conflate.

1. **Does the choice change?** Repeat the same request with the same available routes, policy and recorded provider conditions. Count how often each route is selected.
2. **Does the outcome change?** Hold the route fixed and repeat the task. Measure the spread in quality, cost and end-to-end latency.
3. **Did the choice help?** Run the same set of tasks through the router and the best fixed configuration you can find. Compare the outcomes task by task, including retries, fallbacks and failures.

Every run costs me money. If a difference of one percentage point would make me switch providers, I'd want to know whether my estimate is precise enough to distinguish a difference that small. If it wouldn't change my decision either way, what am I paying to find out?

I might send a fallback provider 0.1% of my traffic. How often should I test that integration?

Preferably before it gets 100%.

### What variation am I actually measuring?

Suppose my router passes 80% of my tests. That could be two routes that each pass 80%, or one that passes 90% and another that passes 70%.

Or suppose my verifier systematically rewards verbose answers even when my users prefer concise ones. I could have a very consistent score and still be measuring the wrong thing.

<aside id="router-variation" class="guide-dive" tabindex="-1">
  <a href="/blog/router-variation/">Work through the variance calculation</a>
</aside>

## Are we getting any better?

What would cause you to reconsider a routing decision you made six months ago?

A model gets updated. A provider changes its inference engine. Your customers start asking for things they weren't asking for six months ago. Your reviewers start noticing a failure your original evals never accounted for.

If your system is evolving over time, your evals need to evolve with it. There's a catch. If I change both at the same time, how do I know which one caused my score to move?

Suppose these are the results. The numbers are illustrative.

| Routing policy | Original suite | Expanded suite |
| --- | ---: | ---: |
| Previous | 90% | 78% |
| Candidate | 94% | 86% |

![Compare like with like](/images/route/router-figures/eval-matrix.svg)

*Figure 6 — Compare like with like. Illustrative scores from the preceding table. Compare vertically to isolate policy changes; diagonal comparisons confound policy and suite changes.*

If all I'd recorded was last month's 90% and this month's 86%, I'd be sitting here trying to figure out why we'd regressed four percentage points.

Reading down the right column of Figure 6, on the same expanded suite, we've improved by eight. Now I'd like to know which cases we started passing, which previously passing cases we broke and what it cost us to get there.

I'd run the best fixed configuration through the same exercise. Otherwise, I've established that my router is better than my previous router. I still haven't established that I need one.

### Is the experience worth coming back to?

Let's go back to that eight percentage point improvement. Suppose one of the cases we broke is the one I use every morning.

For the last six months, I've been asking my personal agent what's changed since yesterday. Somewhere along the way, I stopped saying *since yesterday*. I'd just ask, “What did I miss?”

On Monday, you route that request to a model that gives me a beautifully written summary of everything I've got going on. Now I'm sitting here trying to remember which of these things I already knew.

If you'd shown me that answer six months ago, I might've been impressed. On Monday, I'm annoyed.

We spend quite a bit of time talking about how quickly these models improve. How quickly do you expect me to change the way I work? In the time it took you to roll out a new routing policy, how many assumptions have I made about what I can leave unsaid?

I'd go back to the people who used to ask that question every morning. How often do they have to remind the agent what they meant? A month later, are they still asking?

## How much routing do you want to do?

Suppose you and I never switch models. How much routing are we still doing?

Enough that we could use the same model, pay the same price per token and give our users two entirely different experiences.

Routing isn't just a single choice between models. It's a choice of data infrastructure, where the underlying components change what's delivered to you. The scheduler, the cache, the kernels and the hardware all have a say in what comes back.

For every decision I'm considering handing off, I'd want to know what the other party can see that I can't, what I know that they don't and how we'll find out when the decision stops working.

If you can do a better job of picking a provider, I'll happily pay you for it. If you can do a better job of picking a model for my workload, I'll pay you for that too.

But I don't necessarily want to optimize every decision at every layer. Some decisions are better left to the people who have the information and expertise to make them. Others are sufficiently specific to my application that I'd be reluctant to hand them off. And some aren't worth making dynamically at all.

I'd start with a configuration that works, identify where it falls short and ask which additional decision could actually improve it.

I started by saying that routing is only simple on the surface. Hopefully, by now, you have a better appreciation of just how many variables are involved in completing any given task. What matters is the kind of service you're trying to provide to the people using your product.

**The question is no longer which model. It's which system reliably produces the data I need to deliver my users an experience worth coming back to.**
