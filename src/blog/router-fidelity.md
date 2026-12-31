---
title: How Close Is the Same Model to Itself?
description: Compare two deployments on the same prefix, work through KL divergence and separate numerical fidelity from task quality.
pubDate: 2026-12-20
tags: [tech, ai, inference]
draft: false
companionOf: untangling-a-router
---

Suppose I replace a kernel and my model starts giving me a different answer. I run the old implementation again. It gives me a third answer.

Which of the three was I supposed to use as my reference?

## What am I holding constant?

When I say I want inference to be close to what we had during training, what am I actually comparing? The weights I saved at the end of training are numerical parameters, not probabilities. I can run that checkpoint through a reference implementation, with dropout disabled and a specified precision, and observe the scores (logits) it produces for the next token. Applying softmax to those scores gives me a probability distribution. That's one possible reference. I could also use an existing inference deployment as my reference. Neither is automatically ground truth for what my users want.

Now I run the same prefix through a candidate inference stack. Perhaps I've changed the accelerator, quantized the weights or replaced a kernel. Even with the same checkpoint, the arithmetic may not be identical. Floating-point operations round their results, and changing the order in which I sum numbers can change the result. Those differences can propagate through the layers of the model.

## What can change in the arithmetic?

There are three things here that I'd distinguish. **Precision** concerns how numbers are represented and rounded (and the precision used for intermediate computations). **Numerical stability** concerns how sensitive the computation is to numerical errors, including whether rounding, overflow or underflow cause errors to grow unnecessarily. **Distributional divergence** concerns how different the resulting probability distributions actually are. Lower precision doesn't necessarily imply an unstable implementation, and higher precision doesn't guarantee identical outputs across stacks.

For example, when computing softmax, I can subtract the largest logit from every logit before exponentiating. Mathematically, the probabilities don't change, but numerically I reduce the risk of overflow. If my logits are 1000 and 999, I don't need to compute either $e^{1000}$ or $e^{999}$; I can compute $e^0$ and $e^{-1}$ instead. Both expressions describe the same distribution in exact arithmetic. This is one reason the implementation matters independently of the weights.

## How do I compare two distributions?

So how do I compare the distributions? One thing I could measure is the Kullback–Leibler (KL) divergence. In plain language, it measures how much additional information I'd need, on average, to encode tokens drawn from my reference distribution if I used the candidate distribution instead. It penalizes a candidate for assigning too little probability to outcomes the reference considers likely. It isn't a comparison of the weight values themselves, nor is it a symmetric distance.

**Assume:**

- $P$ is the next-token distribution from my reference deployment, and $Q$ is the distribution from my candidate deployment
- Both use the same prefix, the same token vocabulary and compatible settings, preferably with the full distributions before sampling filters or temperature adjustments
- There are only three possible tokens
- $P=(0.60,0.30,0.10)$ and $Q=(0.55,0.35,0.10)$

**Then**, using natural logarithms:

$$
\begin{aligned}
D_{\mathrm{KL}}(P\parallel Q)&=\sum_{v\in V}P(v)\ln\frac{P(v)}{Q(v)}\\
&=0.60\ln\frac{0.60}{0.55}\\
&\quad + 0.30\ln\frac{0.30}{0.35}\\
&\quad + 0.10\ln\frac{0.10}{0.10}\\
&\approx 0.00596\ \text{nats}
\end{aligned}
$$

**So** if I encoded the reference's tokens using the candidate's distribution, I'd need about 0.006 extra nats per token on this prefix.

These are illustrative distributions, not measurements of any model or accelerator. KL is nonnegative and directional; it is zero for identical distributions, and can be infinite if the candidate assigns zero probability to a token with positive reference probability. I'd want to measure it across representative prefixes, not just one convenient example. If I compare different tokenizers or only receive the top few log probabilities from an API, I can't simply plug those into the equation and claim I've measured full-vocabulary KL. I might not have the necessary information at all.

## Would I switch deployments?

In [the deployment comparison](/blog/untangling-a-router/#how-close-is-the-same-model-to-itself), the candidate takes longer to produce the first token and generates subsequent tokens faster. The divergence tells me neither of those things.

Suppose the two tokens most likely to come next are “approve” and “deny”. If they're almost tied, it might take very little to change which one wins. I'd want to know how often that happens on the requests I actually serve. That's a question for [my evals](/blog/untangling-a-router/#what-variation-am-i-actually-measuring).
