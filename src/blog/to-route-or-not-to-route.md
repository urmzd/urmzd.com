---
title: "To Route Or Not To Route? For That Is the Question"
description: "Define the use case and its evals first. Test whether model routing improves cost, latency, and correctness over the best fixed configuration."
pubDate: 2026-09-18
tags: ["tech", "ai", "agents", "architecture", "cost"]
shareText: "Can a router choose a better model for each request? Start with the work you need to solve and the evals that define success. Then measure whether selection beats the best fixed configuration, including its mistakes and overhead."
draft: true
codename: route
---

Your business does not need to solve AGI unless you’re in the handful set of companies that want to. Most often, It needs to solve the problems customers pay it to solve correctly, at a profitable price point fast. You make choices every day - where to go, what to buy, how to optimize and the same has begun for the growing choices of LLMs. Do you really need to select or work with a handful of models, do you want to think through selection, or do you just want it to work? In this blog— we will explore routing, where it works and where it doesn’t — and why almost every company has started to build a router. 


## Start

To start this off - all model routers out in the wild attempt to optimize for the following family of metrics:

1. First Order: cost/task completion
2. Second Order metrics — quality, and latency.
3. Third Order; Deviations of quality (such are verbosity), reasoning, etc…

And so forth. In short, the pitch by companies that sell a router is let us build a system which optimizes your specific interactions with LLMs to optimize for such metrics. So why do you need it? Let’s assume you didn’t have the ability to buy a subscription that subsidized your usage by almost 20 folds — would you continue to use AI in the same way? Unfortunately the truth for many companies that start to scale is that you do have to pay per token and that cost becomes exponential if you choose the absolute frontier for everything you do. Some may argue that they select the model on their own — but if you’re anything like me (we both know that’s a lie) — I just want to squeeze out every little bit of juice out, and since I’m not paying for it - I’ll mostly transition from frontier provider A to frontier provider B without paying a second thought. Now, is that the right move for me — maybe, is that so financially — absolutely not. 

One of the very interesting things about the open weight model industry is that each trains with slightly different corpora which ultimately means they specialize for different things; and parameters such as reasoning effort or fine tuning can provide unique advantages in different domain areas. You don’t always fly on the same plane or go to the same markets, even in the real world there is something distinctly important about routing. But is that really truth in the world of LLMs - are you secretly trading off something you otherwise wouldn’t notice?
