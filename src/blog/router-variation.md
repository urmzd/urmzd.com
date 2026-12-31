---
title: What Variation Am I Actually Measuring?
description: Separate uncertainty in a pass rate from variation within and between routes, then check what the verifier rewards.
pubDate: 2026-12-20
tags: [tech, ai, evals]
draft: false
companionOf: untangling-a-router
---

A router passes 80% of my tests. Does each route pass 80%? Does one pass everything and another fail every time? How many tests did I run?

Those questions have different answers, even when the number on my dashboard doesn't change.

## How precisely did I measure the pass rate?

Let's get a sense of scale.

**Assume:**

- $n=100$ independent, representative trials
- $\hat p=0.9$, the success rate I observe
- An illustrative five cents per trial

**Then** a rough standard error for the observed success rate is:

$$
\mathrm{SE}=\sqrt{\frac{\hat p(1-\hat p)}{n}}=\sqrt{\frac{0.9\times0.1}{100}}=0.03
$$

A rough normal-approximation 95% interval is $90\% \pm 5.9$ percentage points.

**So** a tighter estimate costs me. With 1,000 trials at the same observed rate, the margin falls to about 1.9 points, and I've gone from \$5 to \$50 for one configuration. That's before comparing candidates, paying reviewers or repeating the exercise under different load and cache conditions. For real comparisons I'd prefer paired tasks, suitable confidence intervals and methods that account for correlated repetitions; these numbers are just an intuition for the cost of precision.

## Where does the variation come from?

Let's say $Y$ is a measured outcome, such as a task's pass or fail result, and $R$ is the route actually taken. For a specified workload and routing policy, the law of total variance gives us:

$$
\begin{aligned}
\operatorname{Var}(Y) &= \mathbb{E}[\operatorname{Var}(Y\mid R)] \\
&\quad + \operatorname{Var}(\mathbb{E}[Y\mid R])
\end{aligned}
$$

The two terms describe different kinds of variation.

1. **First Term**: variation within routes.
2. **Second Term**: variation between the routes' conditional means.

Neither tells me, on its own, whether the experience is any good. And if the router sends harder tasks to one provider than another, those conditional means reflect the task mix as well as the routes. They aren't a causal comparison of providers.

## What does an 80% pass rate hide?

**Assume:**

- Two routes run the same representative mix of tasks
- I'm equally likely to select either route
- One passes 90% of the tasks and the other passes 70%
- Each result is a binary pass or fail

**Then** the within-route and between-route variances are:

$$
\begin{aligned}
\text{Within} &= \frac{0.9\times0.1+0.7\times0.3}{2} = 0.15 \\[6pt]
\text{Between} &= \frac{(0.9-0.8)^2+(0.7-0.8)^2}{2} = 0.01
\end{aligned}
$$

**So** the total is $0.16$, consistent with an overall pass rate of 80% and variance $0.8\times0.2$. These are illustrative population rates, not measured estimates.

![Within-route and between-route variation](/images/route/router-figures/eval-variation.svg)

*Figure 1 — Where does the variation come from? Illustrative equal-weight mixture of two routes evaluated on the same task distribution. The variance decomposition describes a binary outcome, not a measure of semantic equivalence or systematic bias.*

There's also bias. Suppose my verifier systematically rewards verbose answers even when my users prefer concise ones. I could have a very consistent score and still be measuring the wrong thing. Or suppose I estimate the quality of my production system using a suite that disproportionately represents easy tasks. My estimate may be systematically off relative to the production workload. The direction and magnitude of that error depend on the task mix, the verifier and the system I'm evaluating; I shouldn't assume that adding providers makes it better or worse.

## What should I repeat?

If I send every easy task to A and every difficult one to B, I can get different pass rates even if the two routes behave identically on each task. I'd run both on the same tasks before crediting the difference to the router.

Then I'd hold the output fixed and ask the verifier to grade it again. If the verdict changes, what exactly did I learn about the route? That's the distinction between execution and verification in [How to Trust Evals](/blog/how-to-trust-evals/#judge-quality).

I can reduce the uncertainty in my estimate by running more trials. I can't fix a biased verifier that way.
