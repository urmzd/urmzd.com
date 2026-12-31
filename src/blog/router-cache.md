---
title: What Are We Actually Caching?
description: Follow a prefix through attention, KV memory, transfer and the time it takes to get an answer.
pubDate: 2026-12-20
tags: [tech, ai, inference]
draft: false
companionOf: untangling-a-router
---

Suppose I've just sent you 8,192 tokens. You process them, answer my question and I ask you to elaborate. How much of the work you just did can you reuse?

The worker that processed my first request might still have the keys and values it computed. That's the key-value (KV) cache. If I send the follow-up to a different worker, I have another question. Is it cheaper to move the work or do it again?

## What can I reuse?

Let's put some numbers behind [the three ways a provider can handle my prefix](/blog/untangling-a-router/#what-does-the-provider-actually-give-me). In a conventional decoder-only transformer, each attention layer projects hidden states into queries, keys and values. For one attention head, the operation is roughly:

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

*Figure 1 — Attention and KV reuse. New queries attend to stored and newly computed keys and values; the cache grows with generation.*

![Prefix reuse](/images/route/router-figures/prefix-reuse.svg)

*Figure 2 — Prefix reuse. Teal: retained state; blue: new suffix; amber: recomputed state. Token counts are schematic.*

## How much memory does that take?

Let's work out the KV memory for one sequence, using an illustrative model.

**Assume:**

- Conventional full attention, ignoring allocator overhead
- $L=32$ layers
- $H_{\mathrm{KV}}=8$ KV heads
- $d_h=128$, the head dimension
- $b=2$ bytes per stored element
- $n$ cached tokens

**Then** the approximate KV memory is:

$$
S_{\mathrm{KV}}=2L\,H_{\mathrm{KV}}\,d_h\,b\,n
$$

The 2 accounts for keys and values. For each token, that's:

$$
2\times32\times8\times128\times2=131{,}072\ \text{bytes/token}
$$

**So** each token takes 128 KiB. At 8,192 tokens, that's 1 GiB of KV state for one sequence. At 32,768 tokens, it's 4 GiB.

These are aggregate logical sizes, not necessarily the memory on each GPU; sharding, shared prefixes, sliding-window attention, compression and other architectures change the calculation.

## Should I move it or recompute it?

Now suppose I can move that cache instead of recomputing it. All these timings are hypothetical.

**Assume:**

- $S_{\mathrm{KV}}=1$ GiB of cache to move
- $B_{\text{effective}}=10$ GiB/s
- $T_{\text{setup}}$ covers lookup, coordination and other transfer overhead

**Then:**

$$
\begin{aligned}
T_{\text{transfer}}&\approx T_{\text{setup}}+\frac{S_{\mathrm{KV}}}{B_{\text{effective}}} \\
&= T_{\text{setup}}+0.1\ \text{s}
\end{aligned}
$$

**So** the answer depends on how long recomputing takes:

- If it takes 400 ms, I have up to 300 ms of room for setup before recomputing becomes preferable.
- If it takes only 60 ms, transferring may be the wrong choice.

Even a cache hit has a cost. And the provider has to decide whether that memory is better spent retaining my history or serving somebody else's request.

## From inference to latency

A simplified breakdown of time to first token (TTFT) is:

$$
\begin{aligned}
T_{\text{TTFT}} &\approx T_{\text{network}} + T_{\text{route}} \\
&\quad + T_{\text{queue}} + T_{\text{cache}} \\
&\quad + T_{\text{prefill}} + T_{\text{first decode}}
\end{aligned}
$$

These terms describe a serial approximation; real systems can overlap work. Let's compare a cold request with a local cache hit.

**Assume** these times:

| Component (illustrative) | Cold | Local hit |
| --- | ---: | ---: |
| Network, routing and queue | 80 ms | 80 ms |
| Cache lookup | 0 ms | 5 ms |
| Prefill | 400 ms | 80 ms |
| First decode | 20 ms | 20 ms |
| TTFT | 500 ms | 185 ms |

The first row is 30 ms of network time, 10 ms of routing and 40 ms of queueing. That gives me the first token. How long am I waiting for the rest if I generate 200 tokens, at an average 20 ms between tokens?

**Then** the approximate end-to-end inference times are:

$$
\begin{aligned}
\text{Cold:}\quad &500 + 199 \times 20 = 4{,}480\,\text{ms} \\
\text{Local hit:}\quad &185 + 199 \times 20 = 4{,}165\,\text{ms}
\end{aligned}
$$

**So** a 63% improvement in TTFT is only about a 7% improvement in this request's total latency. For an interactive application, I might still care quite a bit about those first 315 ms.

![Same request, different latency profiles](/images/route/router-figures/ttft.svg)

*Figure 3 — Same request, different latency profiles. Illustrative serial TTFT breakdown using the preceding calculation; not measured provider data.*

I wouldn't assume prefill time is proportional to uncached tokens. Attention to the existing prefix, kernel efficiency and batching all matter. Nor would I add individual p95 measurements together and call the result my task's p95.

## What else changes these numbers?

Now think about how the provider's other decisions show up in the metrics I care about.

| Serving decision | What I might observe |
| --- | --- |
| Cache placement, reuse and transfer | Time to first token (TTFT), prefill compute and potentially billed input cost |
| Scheduling and batching | Queueing delay, throughput, tail latency and, without batch invariance, potentially different outputs |
| Quantization, kernels and accelerator | Memory usage, generation speed and potentially output quality |
| Parallelism and prefill/decode placement | Communication overhead, capacity, TTFT and time between generated tokens |
| Admission control and capacity management | Availability, rejection rates and latency under load |

These aren't independent knobs. Increasing throughput might come at the expense of inter-token latency. Reserving memory for more cached prefixes might reduce the capacity available for active requests. Moving a cache might save compute while introducing network overhead. A configuration that's excellent for short, independent requests might be a poor fit for a long-running agent.

Even purely quantitatively, what am I comparing? The time to first token? The time between tokens? The time until my task is complete? The p95 of each under my actual workload? A provider can improve one without improving the others. And a reduction in the provider's compute cost doesn't necessarily translate into a reduction in my bill.

If all I'm doing is comparing cache hit rates, I still don't know which provider to pick. I'd want to know [what happens to my bill when I come back](/blog/untangling-a-router/#the-cost-of-leaving-and-coming-back), too.
