---
title: How to Trust Evals
description: Understanding why identical requests diverge helps you build meaningful evals. Trust depends on reproducibility, judge quality, and test coverage.
pubDate: 2026-10-13
tags:
  - ai
  - critical-thinking
  - inference
  - evals
  - architecture
shareText: Understanding how your models run gives you more control over their behaviour.
draft: false
codename: evals
---
You did the right thing, you split your evals into an execution step and a verification step. After all, you've got the perfect setup, right? You ran them and now you finally have your long awaited traces. It's show time. You ran the analysis and, like the sane engineer you are, you ran it again, only to find out that the analysis differs but the input hasn't changed. In shock, you arrive at urmzd.com and you realize, you're not the only one who's running into this issue.

A response that passed your eval can produce vastly different answers during analysis. Understanding the why is how you can build AI-powered systems you can trust.

## Defining Evals

One fundamental piece of information that I came across as I was writing an evals platform is that good evals are hard to define and even harder to implement without knowing the risks. Which, in hindsight, is somewhat obvious, right? Not really, it seems counterintuitive to most folks coming from a traditional software background. A test should be as simple as that shown below, ...right?

```python
@your.favourite.framework.test(some_param="here")
def given_urmzd_is_bald__when_the_sun_shines__then_you_should_be_blinded():
	urmzd = give_me_urmzd()

	urmzd.make_him_bald()

	# obviously, this could be optimized
	you = give_me_you()

	# now, I'm clearly joking, I've forgotten how to code
	# hopefully, you should get the point I'm making
	assert bald_blind_check(urmzd, you) == True
```

Unfortunately, it's not that simple. Most evals are fundamentally split into categories and they serve different purposes. I want to make a key distinction before we go forward though as evals themselves are often ill-defined. So, let's quickly make a trip to dictionary town.

Evals, short for evaluations, have two different meanings that differ based on their context but are oddly used interchangeably. This interchangeable usage makes it much more confusing than it needs to be. So for my own sanity's sake and yours, here are the definitions in their relevant contexts:

1. As a mechanism, evals are the process by which a system's behaviour is verified.
2. As verification results, they are the analytics produced against the tests written.

However, I like to make things easy for myself. Hence, I like to treat Evals as a proper noun. Here, I define it as the set of processes which produce insights into the essence of an unknown system's correctness. So what do good Evals look like? I hinted at it earlier, but in short, they are fundamentally split into execution (the run) and verification (the derived analytics). We'll break down why in a moment here, but bear with me. Then, within the verification step, you have two different ways to achieve your desired goal.

1. You can use deterministic evaluations. These leverage checks that are repeatable, well constructed and well defined. They produce the same result no matter how many times they're run.
2. Alternatively, stochastic evaluations, my personal favorite nightmare. These leverage systems powered by the glory of probability to produce results. There is no guarantee that the results will be the same [1].

If you're following along, one keen observation you'll make is that I have yet to define the value of these Evals. Why, you ask? It's because even the deterministic Evals, when used incorrectly, can mislead you. In that sense, the hardest thing to really do is define the value of what you're testing, and what assumptions you're looking to validate. While both evaluation methods have their uses, you should be aware of what it really means to leverage stochastic evaluations.

## Not The Same

Modern uses of stochastic evaluations often leverage a technique called "LLM-as-a-judge", in effect leveraging an LLM's predictive capabilities / its latent intelligence to complete the rubric you've defined for success.

Most LLMs currently out there are large-scale implementations of autoregressive transformers.
What that effectively means is that the generation (decoding) of a token is entirely dependent on everything that comes before it. As one can imagine, with these large architectures, decoding is expensive and memory bound. Alongside those factors, GPU capacity and the cost of electricity nudge inference providers to optimize their GPU utilization. One way of ensuring that the GPU utilization is optimal is batching requests and processing them in parallel. That means, at any given point, your request is almost never performed in isolation. So what does that really mean for your system? Well, it means that you're almost never guaranteed the same result. So while theoretically, LLMs can be deterministic, the mechanism for inference produces nondeterminism even when you set the temperature to zero and send the exact same input. With some hosted models you don't even get that knob: sampling parameters such as temperature are rejected outright [4].

## Understanding Why

Most often the culprit is a mix of things, and such is the case even now. There are two different things we should understand if we hope to understand how to make our evals more reliable.

1. Floating point arithmetic has its limitations
2. A lack of batch invariance, or in other words, dynamically sized batches can change the downstream arithmetic

There are two issues with floating point arithmetic.

### Association

So, floating-point addition is not associative: changing the grouping in which it's done can change the result. Let me just show you what I mean.

```python
>>> (1 + 10**64) - 10**64
1
>>> 1 + (10 ** 64 - 10 ** 64)
1
>>> (1.0 + 10.0**64) - 10.0**64
0.0
>>> 1.0 + (10.0**64 - 10.0**64)
1.0
```

While association is respected for integers, it is not for floating point. If you want to know why, take a look into the floating point spec, IEEE-754. TL;DR: it's a consequence of finite precision. Every operation rounds its result to fit. Grouping changes can impact the outcome of the calculation. However, that's only one floating point arithmetic issue.

### Precision

CPUs and GPUs differ in architecture but the same underlying principle underpins them. Floating point arithmetic can only be so precise. While I'd love to go into the depths of fp16 vs bf16 vs fp32 - for clarity's sake, let's use fp8 as an example. Using fp8 with the E4M3 variant, we get the following:

```
[S EEEE MMM]
```

With that, you have 1 sign bit, 4 exponent bits and 3 mantissa bits which can be read using the formula:

```
(−1)^sign × 1.mantissa × 2^(exponent − bias)
```

With a bias of 7, that means you can roughly express values from -480 to 480 (1 1111 111) to (0 1111 111). So, what happens if you add the following two floating point numbers together?

> Disclaimer: in practice, the max range is +/- 448 since 0 1111 111 is reserved for NaN in fp8. For the sake of our example, we ignore that. Don't worry though, it doesn't really change the point being made.

```
1.625 (0 0111 101)
+
1.5 (0 0111 100)
```

Well you'd expect to get the result 3.125 but that requires 4 mantissa bits and we only have 3...
So you could either round to 3 (0 1000 100) or 3.25 (0 1000 101) and neither are exactly 3.125, are they? To top it all off, that's all before the potential quantization and other tricks that might be happening in the background...

### Batch Invariance

A common and well-known property of inference is batching. Most systems have token-level batching and what this effectively means is the moment an `[end]` token is retrieved, the system then evicts the allocated memory for that request and another rolls in. So, what does that really mean in practice? Well, it's the underlying implementation of a broader requirement:

> Keep your GPU busy.

So, Urmzd - are you going to keep rambling or are you going to tell us what's going on?

I will... In short, your request never arrives alone and most of the underlying kernel operations bundle requests in interesting ways which ultimately affect what we talked about earlier: association. They say not to associate with bad numbers, but no matter what you do - you get a different result! Bad jokes aside, numbers can get funky when the operations are willing to sacrifice determinism for speed.

The operation itself isn't the problem. The reduction strategy is: how the kernel chooses to add things up, and whether that choice moves with the batch. Take RMSNorm, which in short can be written as:

$$ \text{RMSNorm}(\mathbf{x}) = \frac{\mathbf{x}}{\sqrt{\frac{1}{n} \sum_{i=1}^{n} x_i^2 + \epsilon}} $$

The context here is rather simple: root mean square normalization takes some vector $x$ and divides it by the square root of the mean of its squared values plus some epsilon (typically used for numerical stability).

The interesting part is the sum. Mathematically, there's one answer. In practice, the kernel gets to choose how to add those $n$ squares up, and it has options:

```
one core:    ((((x1 + x2) + x3) + x4) + ... ) + x8
split in 2:  (x1 + x2 + x3 + x4) + (x5 + x6 + x7 + x8)
split in 4:  ((x1 + x2) + (x3 + x4)) + ((x5 + x6) + (x7 + x8))
```

Same numbers, different grouping, and as we saw under Association, a different grouping can mean a different result.

So where does the batch come in? With a full batch, the fastest thing to do is hand each request its own core and sum it in a fixed order. With a small batch, that leaves cores idle, so the kernel splits a single request's sum across several cores and recombines the pieces. How it splits depends on how many requests are sharing the GPU with yours. Your input never changed. The order it was added up in did [1].

RMSNorm is just the easiest one to draw. The same goes for anything that might change association: matrix multiplication picking a different tiling or instruction set for a different shape, attention splitting its reduction between cached and new tokens, a different GPU, a different number of GPUs, a different library version. Anywhere the order of the additions can change, the result can too [5].

The fix has a name: batch invariance, meaning the output for a request doesn't depend on the size of the batch or what else is in it. It isn't the default, because it gives up some of those speed tricks, but serving engines have started to ship it as an option. vLLM, for one, has it in beta behind a flag [2].

### Training Feels It Too

In training, this is also problematic. Not for evals in the traditional sense, but for reinforcement learning, where the grade is the training signal.

For those unfamiliar with on-policy RL: in the post-training of LLMs, you have the model (the policy) produce results, known as rollouts. A reward function grades each rollout. The trainer takes the prompt and the generated tokens and recomputes the probabilities of those tokens. It uses those probabilities and the reward signal to compute the loss. Backprop computes the gradients, and the optimizer uses them to update the model. Then you repeat. "On-policy" means the rollouts come from the policy you're updating.

Nondeterminism causes two problems in that loop. The first is the reward. If the grader is an LLM judge, the same rollout can score differently from one run to the next. That makes the learning signal noisier.

The second is subtler. The rollouts usually come from an inference engine, while the update is computed by the trainer. Even at the same checkpoint, the two can assign different next-token probabilities given the exact same preceding tokens. That means the rollout engine is effectively sampling from a slightly different policy than the trainer assumes [1]. Train–serve KL divergence measures that gap.

Precision compounds all of this. At lower precisions each rounding step is coarser, so a small difference is more likely to flip which token wins. Higher precision leaves more room for differences that never surface, though that's not a guarantee [5].

## Judge Quality

Say you solve all of the above and your judge returns the same verdict every single time. Congratulations, you now have a judge that is reproducible. You still don't know if it's right. A judge that is consistently wrong is arguably worse than a noisy one, because nothing about it looks broken.

The judge is a model making a prediction, which means the judge needs its own eval. Here's what I'd check, in order:

1. **Agreement with a human.** Label a small set of traces by hand, fifty is plenty to start, and compare. Don't stop at the agreement rate. Look at which way it misses. A judge that passes bad answers and a judge that fails good ones are two different problems, and they cost you different things.
2. **Its own noise.** Run the judge several times over the same trace and count how often the verdict flips. If it flips, it isn't a verdict, it's a coin with opinions. Take a majority vote, or mark that case as uncertain rather than pretending.
3. **The rubric.** "Rate this from 1 to 10" invites drift. "Does the answer cite the source it was given, yes or no" does not. Ask one narrow question per call, and have the judge write its reasoning before its verdict so you can read why it decided what it did.
4. **Its biases.** Judges have habits. In side-by-side comparisons they can favour whichever answer came first, so swap the order and see if the winner changes. They can favour longer answers.

   Using Claude to judge Claude is like asking an insider trader to audit his own trades. I'd get a second opinion. A judge can favour its own answers even when humans rate the alternatives just as highly [6]. Try a judge from another model family and compare both with the same human labels.
5. **Its version.** The judge's model and prompt are part of your test. Pin them, and when either changes, rerun the comparison against your human labels before you trust a single new number.

And one rule above all of them: if a check can be written deterministically, write it deterministically. Save the judge for the things only a judge can do.

## Coverage

Now for the last piece. A reproducible, well calibrated judge pointed at the wrong tests will tell you, with great confidence, about a system nobody uses. Coverage is the question of whether your test set looks like what your system will actually face.

A few things I've learned to look for:

- **Where the cases came from.** Cases you imagined test your imagination. Cases pulled from real traces test your system. Every failure you find in production should come back as a test case.
- **The slices, not the average.** A 92% pass rate can hide a category that fails every time. Break results down by input type, by task, by difficulty, and read the worst slice first.
- **The unhappy paths.** Empty input, enormous input, ambiguous requests, and the cases where the right answer is to refuse or to ask a question. These are the ones that get skipped, and the ones users find first.
- **The size of the set.** Fifty cases at a 90% pass rate carries a margin of roughly 8 points either way. A move from 90% to 92% on that set is noise, not progress. Either add cases or stop reading meaning into small changes.
- **Repeats.** Your system is as stochastic as your judge. Run each case more than once and report how often it passes, not whether it passed.
- **Saturation.** When everything passes, the eval has stopped telling you anything. That's the signal to add harder cases, not to celebrate.
- **Hold some cases back.** If you tune your prompts against the same set you measure with, you'll get very good at that set and learn nothing about everything else.

## Are you doomed? Probably not.

All that is to say *evals are hard, far harder than you'd think.* An agent can take different paths through the same task. Even when two runs finish the job, you still have to decide what counts as right.

So what can you do? Regrade the same trace to check whether your judge is consistent. Compare its verdicts with human labels. Turn failures you find in production into test cases, and keep some cases back. Tighten the rubric as you learn what users need. Your evals should evolve with your system.

## References

1. Horace He et al. [Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/). Thinking Machines Lab, September 10, 2025.
2. vLLM. [Batch Invariance](https://docs.vllm.ai/en/stable/features/batch_invariance/). Documentation, accessed September 12, 2026.
3. Fireworks AI. [Frontier-lab Training Infrastructure, Available Now as a Managed Service for GLM 5.2](https://fireworks.ai/blog/frontier-lab-training-infrastructure-as-a-service). June 24, 2026.
4. Anthropic. [Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking). Documentation, accessed October 8, 2026.
5. Josh. [The Batch Changed. The Answer Shouldn't.](https://builder.aws.com/content/3GlmK8uXPjvrNLx8YnZEWxnlAzb/the-batch-changed-the-answer-shouldnt). AWS Builder Center, July 20, 2026.
6. Arjun Panickssery, Samuel R. Bowman, and Shi Feng. [LLM Evaluators Recognize and Favor Their Own Generations](https://proceedings.neurips.cc/paper_files/paper/2024/hash/7f1f0218e45f5414c79c0679633e47bc-Abstract.html). NeurIPS, 2024.
