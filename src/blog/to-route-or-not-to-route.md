---
title: "To Route or Not to Route? For That Is the Question"
description: "Define the use case and its evals first. Test whether model routing improves cost, latency, and correctness over the best fixed configuration."
pubDate: 2026-09-18
tags: ["tech", "ai", "agents", "architecture", "cost"]
shareText: "Can a router choose a better model for each request? Start with the work you need to solve and the evals that define success. Then measure whether selection beats the best fixed configuration, including its mistakes and overhead."
heroImage: /images/route/cover.webp
draft: true
codename: route
---

![A yellow locomotive faces two routes to the same tunnel, one direct and one winding through the mountains.](/images/route/cover.webp)

Your business doesn’t need to solve AGI unless it’s one of the handful of companies that want to. Most of the time, it needs to solve the problems customers pay it to solve. It needs to do that correctly, quickly, and at a profit.

There’s one more critical point here. All companies are both customers and producers. As a customer, you want the best performance at the lowest possible price. As a seller? Well, that depends entirely on how ethical you want to be.

In most cases, a business’s first priority is to make as much profit as possible. One way to do that is to use routers to optimize the production and consumption of the almighty token.

Much like the founding fathers of modern-day AI, I, too, ponder whether all tokens are born equal or become equal.

You make choices every day. Where to go, what to buy, how long to spend pondering on the toilet. They’re difficult choices, clearly.

With so many models to choose from, do you really need to work with a handful of them? Do you want to think through model selection, or do you just want it to work?

In this post, we’ll explore where routing works, where it doesn’t, and why almost every company has started building a router.

## What are we optimizing for?

For one request, I care about three things. What did it cost? Did you get it right? How long did I wait?

![Cost, quality, and latency gauges above a reliability trace with one large spike.](/images/route/metrics.webp)

Now do it a million times. That’s where reliability comes in.

I don’t particularly care that you can solve my problem for a penny if every hundredth request costs me ten dollars. I don’t particularly care that your average response time is 500 ms if every twentieth customer has enough time to go make themselves a coffee.

And I certainly don’t care that you’ve managed to solve my problem once if I’m paying you to solve it a million times.

Then there’s the other half of reliability. How reliable is the system itself?

What happens when the endpoint hosting your router’s first choice is getting absolutely hammered? What if it has significantly lower throughput or more aggressive rate limits? Or, in what seems to be the new normal, a classifier that decides my perfectly legitimate request is a threat to humanity?

Well, that fucking sucks.

You might have accounted for some of these things. You’ve got retries, fallbacks, circuit breakers, and all the other wonderful things we’ve spent decades building distributed systems around.

Now let’s say my coding agent has spent an hour working on the same repo. Provider A has cached the first 80,000 tokens of the conversation. I type “run the tests” and A goes down.

Your router sends the request to provider B. Same model. Same prompt. Beautiful failover.

Except B doesn’t have A’s cache. It has to process all 80,000 tokens again before it gets to the three words I just typed.

![A locomotive switches tracks, leaving its cargo of documents behind.](/images/route/failover.webp)

Great. How much did those cost you? How long did I wait? And did you end up sending my request to the model you were trying to avoid paying for in the first place?

In other words, money, time, and, well, quality. It’s the same triangle that shows up everywhere. Good, fast, cheap. You often have to pick two.

Most routers claiming otherwise are full of shit. Mostly.

## Do you need a router?

The pitch from companies that sell routers boils down to “Let us optimize those metrics for you.”

Sounds great, right? Absolutely. It’s one fewer decision!

Do you need it, though?

I love Opus, I love Astra, and I love fast mode. I burn through tokens faster than the speed of light.

So I went back and priced out my Claude Code usage.

My [Claude Ultra subscription](https://claude.com/pricing) was \$200 a month. Between November 20 and December 18, 2026, I had 23 days of activity in my local logs. I counted each request once and priced the tokens at [Anthropic’s standard API rates](https://platform.claude.com/docs/en/about-claude/pricing), including cache reads and writes.

**Roughly \$9,600.**

Would I have used AI the same way if I’d had to pay that bill? Fuck no.

I can’t tell from those logs whether every request went through my subscription. And I certainly can’t tell you what it cost Anthropic to serve them.

<details>
<summary class="cursor-pointer font-semibold">What would it actually cost to serve me?</summary>

At [Nebius’s December 20, 2026 rental rate](https://nebius.com/prices), 16 B300s generating 2,000 tokens per second together would cost about \$1,458 for my output alone. Double the GPUs *and* the throughput and the bill stays the same.

<!-- embed:gpu-cost -->

</details>

I checked [Anthropic’s SEC filing](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm?output=1), too. For the first nine months of 2026, subscriptions accounted for 21% of revenue. Usage-based pricing accounted for the other 79%. Good luck figuring out how much money they made or lost on me from those two numbers.

Here’s where routing gets interesting. If I’m within my subscription allowance, asking Opus to take another crack at a bug doesn’t change my bill. If I’m paying per token, it does.

But if the cheaper model takes three attempts and Opus gets it right the first time, which one was cheaper?

## What are you trading off?

One interesting thing about open-weight models is that their developers train them on slightly different corpora. As a result, the models can generalize in different directions. That’s before we even get into post-training.

And I don’t have to switch models to change the trade-off. I can turn up the reasoning effort on a model that supports it. If that gets me the same improvement, what exactly did the router buy me?

You don’t always fly on the same plane or go to the same markets. Routing matters in the real world. But is that also true in the world of LLMs? Are you quietly trading away something you’d otherwise never notice?

Someone recently brought up a wonderful little metric called `pass@k`. It tells you the probability that at least one of *k* attempts will succeed.

Great. Now what happens when I want all *k* of them to succeed?

There’s a metric for that, too. It’s called `pass^k`.

But let’s take this a step further. What happens when all *k* attempts succeed and I still don’t like the result?

Let’s assume I have a router that chooses among 16 models, each with its own little quirks, preferences, and tendencies. One loves abstractions. Another loves writing documentation for things that didn’t need documentation. A third decides that the best way to solve my problem is to introduce yet another dependency into my already bloated codebase.

Congratulations, all 16 of them passed.

Now let them loose on the same codebase for six months.

What the fuck does my codebase look like?

![Engineers build separate sections of railway that fail to line up.](/images/route/consistency.webp)

There’s an interesting distinction here between the ability to *consistently complete a task* and the ability to *complete a task consistently*. Depending on what you’re building, that distinction might matter a hell of a lot more than the additional 3% you squeezed out of your benchmark.

There’s another interesting little problem here. Say you stick with a single model behind a single endpoint. You use the exact same inputs and set the temperature to zero. What if I told you that you could still get vastly different answers?

You may have very little control over batch invariance, changes in quantization, or changes in the underlying inference infrastructure.

Now throw another 15 models into the mix.

This brings me back to something I touched on in [How to Trust Evals](https://urmzd.com/blog/how-to-trust-evals/). When optimizing for one metric, make sure you understand what’s happening to the others.

## Who controls the router?

Whenever someone tells me they’ve built a router, I have a follow-up question.

What the fuck are you routing?

Take my three words from earlier. “Run the tests.”

| Layer | Who decides what? |
| --- | --- |
| Application | Does my app run a command, call one agent, or put a team of agents to work? |
| Harness | Which instructions, tools, context, and permissions does each agent get? |
| Model | Which model do I call, and how much reasoning effort do I give it? |
| Provider | Who serves that model if my first choice goes down? |
| Infrastructure | Which region and replica get my request? |
| Inference | Which cached work can the engine reuse? Which requests does it batch together? |

Some of those decisions I made six months ago when I wrote the damn thing. Others happen every time I hit Enter. A few happen long after the request has left my hands.

### How many models did I use?

Say I give one agent a shell, another permission to edit files, and a third read-only access to the diff. An orchestrator decides which of them to call.

“Run the tests” goes straight to the first agent. “Fix the failing tests” might send the failure to the second agent and its patch to the third.

The orchestrator and all three agents use the exact same model.

I’ve built a router. I haven’t picked between two models once.

Now suppose I swap out the model behind the second agent and it fixes twice as many bugs. Great. Did I pick a better model, or does my harness happen to suit it better? Give both models a different way to edit files and run the same eval again. Does the winner change?

And here’s my chicken-and-egg problem. Which model do I trust to decide whether a request needs a more capable model? If I need the expensive one to figure that out, how much work have I already paid it to do?

For “run the tests,” I could’ve just run the fucking tests.

### Meanwhile, someone’s routing my router

Remember those 80,000 tokens? Say one replica has already processed that exact prefix. Its key-value (KV) cache holds the work we’d like to reuse. There are 20 requests ahead of mine. Another replica is sitting idle with a cold cache.

Do I wait in line or pay to process those tokens again?

Even if I pick the model and the provider, I might never see either queue. And if I switch to a model with different weights, I generally can’t take the first model’s KV cache with me. Same completion, different computation.

I might care about getting one test result back before I lose my train of thought. My provider might care about how many tokens it can serve everyone per second. Both of us can make perfectly reasonable routing decisions and still piss each other off.

### So where’s the moat?

Am I suggesting you say “Fuck routing,” host your own shit, and configure it however you want?

I mean, that would be nice. I don’t own 16 B300s, I don’t want my house to look like a data center, and I certainly can’t afford to buy Anthropic or OpenAI. Even if I owned every GPU in my stack, the second I called somebody else’s API, I’d be handing some of those decisions right back.

But say you and I have access to the same models. I know which patches passed CI. You also know which ones your engineers rewrote, which ones they reverted, and why.

Six months from now, whose router would you rather use?

That’s where I think a business can build a moat. You can turn those outcomes into evals and use them to change where the next request goes.

You can do that in your own environment, even if your provider retains none of your prompts. So when a vendor promises zero data retention (ZDR), my question is simple. How does your router find out that we reverted the patch on Friday?

And if I’m going to build that feedback loop myself, how much is it worth?

## How much is a perfect router worth?

Before we get to the money, what choices does your router actually have?

![Tracks branch toward a private engine shed and a commercial depot.](/images/route/hosting.webp)

**Which models can you use?** Open-weight models, closed-weight models, or both?

**Where does inference run, and who keeps it running?**

| Model | On your infrastructure | On a provider’s infrastructure |
| --- | --- | --- |
| Open-weight | You serve the weights yourself. | You call a provider’s hosted endpoint. |
| Closed-weight | You run a private deployment if the vendor permits it. | You call the vendor’s API or a partner’s endpoint. |

If you’re big enough, you might get a model vendor to negotiate that private deployment. Good luck getting it through the self-serve checkout.

And “hosted” and “managed” answer different questions. A vendor can manage inference in your cloud account. You can also rent someone else’s GPUs and manage inference yourself. When the endpoint falls over at 3 a.m., whose phone rings?

**What counts as a pass?** Do your evals catch the six-month codebase problem, or did all 16 models pass again?

**Given all of that, if I gave you a perfect router tomorrow, how much would you actually save?**

Let’s make my life ridiculously easy. I get to see the answers before I pick the model. You only pay for the one I pick. I have to pick one for every request, even when both answers suck.

Say you’ve got 1,000 requests. The cheap model costs a penny per request. The expensive one costs ten cents. Both meet your latency target. You need 950 correct answers.

You run both models on the same requests and get these made-up results.

| Who got it right? | Requests | My pick | Cost |
| --- | ---: | --- | ---: |
| Both models | 800 | Cheap | \$8.00 |
| Only the expensive model | 150 | Expensive | \$15.00 |
| Neither model | 50 | Cheap | \$0.50 |

Why am I paying for 50 wrong answers? Because you told me I had to pick a model. You didn’t say I had to pay ten cents to be wrong.

The cheap model alone costs \$10 and misses your target. The expensive one costs \$100 and gets you 950 correct answers. My perfect router gets you the same 950 for **\$23.50**.

![For 950 correct answers in 1,000 requests, the perfect router costs \$23.50 versus \$100, saving \$76.50 before overhead.](/images/route/cost.svg)

That leaves you **\$76.50 per 1,000 requests** to play with. And I cheated.

Here’s the part I’d want to know before buying a router. Can you spot those 150 requests *before* you see the answers? Miss even one and you’re below 950. Send an extra request to the expensive model and you’ve spent another nine cents.

### Can you run it?

Now I care about your hardware, your engineers, and your telemetry. Can you handle peak traffic? Can you tell which provider has the prompt cached? What does a retry do to your bill and your customer’s wait time?

Say the orchestrator costs five cents per request. Across 1,000 requests, you’ve spent \$50 deciding how to spend \$23.50. Even if it picks perfectly, you’ve got \$26.50 left in savings before retries, fallbacks, or extra agent calls.

Run the same workload through the best fixed configuration that meets your targets. Then give your router a shot. Count every call, time the whole task, and check whether the fix stuck.

How much of that \$76.50 did you get to keep?

## To route or not to route?

Your router isn’t perfect. Neither is the router it’s routing to. And neither is the one behind that.

So how much time are you willing to spend optimizing a system you only partially control?

Maybe 20% of your routing decisions get you 80% of the wins. Great. What’s the remaining 20% going to cost you?

Another engineer? Another classifier? Another hundred milliseconds? Another six months of writing evals?

At some point, you’re going to have to decide what you’re willing to sacrifice.

Run your evals. Establish your baseline. Find your Pareto frontier.

And remember, **the cost of optimization is itself something you need to optimize.**
