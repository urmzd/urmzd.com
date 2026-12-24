// Public portfolio copy. These are page introductions, separate from the blog collection.
export interface Guide {
  name: string;
  lead: string;
  paragraphs: string[];
  links?: [label: string, href: string][];
}

const guides: Record<string, Guide> = {
  oag: {
    name: 'OAG',
    lead: 'You add an event to an API. How many clients have to learn what it looks like?',
    paragraphs: [
      'OAG generates TypeScript clients, React hooks and FastAPI server code from an OpenAPI specification. It resolves references in the specification before handing the pieces to a set of templates.',
      'Consider an event whose type can only be “message”. If the generated client accepts any string, the program has lost information that was already in the contract. OAG carries that single value through to the generated types. It also treats a stream of events differently from a single response.',
      'Compare the client and server generated from the same operation. The contract should line up even when the client reads an asynchronous sequence and the server writes a streaming response.',
    ],
    links: [['Generation examples', 'https://github.com/urmzd/oag#examples']],
  },
  'open-artifact-protocol': {
    name: 'Open Artifact Protocol',
    lead: 'Why generate an entire document again to change a single paragraph?',
    paragraphs: [
      'Open Artifact Protocol explored a way for a language model to refer to part of a stored document and send a small edit. A Go engine applies the operation to the artifact. A target ID gives the model a place to point.',
      'There are two different savings you might expect. The model could write fewer tokens. It might also need to read fewer tokens. The archived evaluation compared edits with full regeneration, but the editing workflow still supplied the full artifact as input.',
      'That last detail changes what you can conclude. A short response demonstrates very little about the context required to choose the right paragraph. Read the experiment alongside the limitations before interpreting the numbers.',
    ],
    links: [
      [
        'Experiment design',
        'https://github.com/urmzd/open-artifact-protocol/blob/main/assets/evals/experiments/EXPERIMENT.md',
      ],
      [
        'Evaluation limits',
        'https://github.com/urmzd/open-artifact-protocol#evaluation-limitations',
      ],
    ],
  },
  openlearn: {
    name: 'Openlearn',
    lead: 'You followed every line of a worked solution. Could you still solve the problem if I changed one assumption?',
    paragraphs: [
      'Openlearn is a collection of free technical books and exercises. A chapter starts from the assumptions behind an idea, works through a small example and gives you a way to check your reasoning against a complete solution.',
      'Take a language model. You can read about attention in isolation, then follow a request through the cache and the inference engine. A decision that looked like a detail in the mathematics becomes a memory or latency constraint when you have to serve the model.',
      'Try stopping just before a worked answer. Write down the step you expect next and why. A disagreement there is often more interesting than getting a different number at the end.',
    ],
    links: [['Timed practice project', '/projects/whiteboardy']],
  },
  orchagent: {
    name: 'Orchagent',
    lead: 'An agent starts a long task, writes a file and loses its connection. Which part of the system should recover?',
    paragraphs: [
      'Orchagent brought three Go libraries together. The durable package tracked work across interruptions. The sandbox governed access to a workspace. The flow package carried events between agents and connectors.',
      'A task can survive a restart and still need permission to open a file. A client can reconnect and still need to know which messages it missed. Separating these questions lets you reason about the failure one piece at a time.',
      'The repository is archived. Its migration table records which packages moved and which connectors stayed behind. Follow the original libraries below if you want to see why their boundaries mattered.',
    ],
    links: [
      ['Workflow recovery', '/projects/anchor'],
      ['Workspaces', '/projects/playscape'],
      ['Event delivery', '/projects/fiber'],
    ],
  },
  playscape: {
    name: 'Playscape',
    lead: 'Two agents share a workspace. Should they automatically be able to change the same files?',
    paragraphs: [
      'Suppose one agent prepares a patch and a second one reviews it. Both need to see the change. Only the first needs to write it. Giving each agent a completely separate copy introduces another problem: keeping the review in sync.',
      'Playscape explored this tradeoff with sandboxed tools, a shared workspace and an access policy. The workspace gives the participants a common place to work. The policy determines which operations each participant can request.',
      'The archived migration guide follows the components into the sandbox package in Orchagent. Notice where the runner lives relative to the access checks. Executing a command and deciding whether it may run are separate responsibilities.',
    ],
    links: [['Orchestration overview', '/projects/orchagent']],
  },
  sr: {
    name: 'sr',
    lead: 'You published a package, then the release job failed. What should happen when you run it again?',
    paragraphs: [
      'A release changes several things. The version in a manifest moves forward, the changelog gets a new entry, a tag appears and a package becomes available to someone else. Those changes don’t all happen at once.',
      'sr reads conventional commits to propose a version. You can inspect the plan, prepare the manifests and changelog, then run the release. The publishing steps check their registries for an existing version before attempting to publish it.',
      'Read the example configuration with a partial failure in mind. At each step, ask what evidence the next run could use to tell that the work had already happened.',
    ],
    links: [['Release examples', 'https://github.com/urmzd/sr#examples']],
  },
  streamsafe: {
    name: 'Streamsafe',
    lead: 'How early can you tell that two stages of a pipeline don’t fit together?',
    paragraphs: [
      'Start with a source of integers, a stage that doubles each value and a sink that prints the result. The output type of each stage determines what can consume it. Change one stage to emit text and the next stage has to account for that change.',
      'Streamsafe represents those connections in Rust’s type system. The compiler can reject an incompatible connection before Tokio starts moving data through the pipeline. The media feature applies the same pattern to audio and video.',
      'There’s a useful limit here. A camera can still stop sending frames. A file can still fail to open. Type checking removes one class of errors and leaves the operational ones for you to handle.',
    ],
    links: [
      ['Custom pipeline stages', 'https://github.com/urmzd/streamsafe#implementing-custom-nodes'],
    ],
  },
  'urmzd.com': {
    name: 'urmzd.com',
    lead: 'You’re looking at the project through the project itself. Where did the information on this page come from?',
    paragraphs: [
      'The repository knows when the code last changed, which language it uses and whether it’s archived. It knows very little about why you might want to read it. A useful portfolio needs both kinds of information.',
      'Astro builds pages from writing and public GitHub metadata. The project list can follow changes in those repositories. The introduction you’re reading is written separately. React handles the parts you interact with, such as filtering the list.',
      'Follow the welcome post for the story behind the site. For the implementation, compare the source of the project list with the data loader that supplies its entries.',
    ],
    links: [
      [
        'GitHub data loader',
        'https://github.com/urmzd/urmzd.com/blob/main/src/lib/github-loader.ts',
      ],
      ['Project list', '/projects'],
    ],
  },
  vitrum: {
    name: 'Vitrum',
    lead: 'If you could read every hidden state of a language model, would there be anything interesting to see?',
    paragraphs: [
      'Vitrum explored architectures whose hidden dimension matches the size of the vocabulary. That lets you inspect a register as a distribution over words. An opaque baseline gives you something to compare it with.',
      'The useful test was whether the readable variants could recover a value associated with a key earlier in the context. Two variants described in the repository, v8_lowrank_vv and v9_linattn, performed at chance on that task.',
      'That result puts a limit on the interpretation. A state may be easy to read because the model never learned the behavior you hoped to examine. Check the task result first, then look at the trace.',
    ],
    links: [['Experiment results', 'https://github.com/urmzd/vitrum#results']],
  },
  vultus: {
    name: 'Vultus',
    lead: 'A tool asks for approval. How much of that interaction should change when it moves from the web to Slack?',
    paragraphs: [
      'The person making the decision needs to know what the agent wants to do and what the choices mean. A web application and a Slack thread have different ways to show them.',
      'Vultus separated a shared model for agent interfaces from the components that present it. The archive describes a web renderer, a Slack renderer and a fixture bench for inspecting the same interaction in different places. GitHub Markdown brought another set of constraints.',
      'A useful comparison is to follow one message across those surfaces. Which details can move or disappear without changing the decision a reader is being asked to make?',
    ],
  },
  whiteboardy: {
    name: 'Whiteboardy',
    lead: 'How do you practice a system design interview when you already know the solution?',
    paragraphs: [
      'Whiteboardy gave you a time limit, a problem and a coach. You could sketch a system as named components and connections or work through a coding exercise. Partway through, a requirement could change.',
      'The board stored a graph. That gave the coach access to the structure of your answer as you built it. The grading rubric stayed hidden until the debrief, so you had to decide for yourself which tradeoffs deserved time.',
      'The archive explains why the work moved into Openlearn. A practice session needs material to draw from. A chapter needs a way to test what you can still do after you close the book.',
    ],
    links: [
      ['Openlearn', '/projects/openlearn'],
      ['Known gaps', 'https://github.com/urmzd/whiteboardy#known-gaps'],
    ],
  },
  'zigbee-skill': {
    name: 'Zigbee Skill',
    lead: 'When you ask an agent to dim a lamp, what counts as a successful answer?',
    paragraphs: [
      'The request has to identify a device, translate “dim” into a setting and send the right command. A reply saying “done” tells you very little about the light in the room.',
      'This project connected agent tools to a Zigbee adapter over a serial protocol. It exposed device management through an API and a command-line interface. The examples include setting a lamp’s brightness and reading its state back.',
      'Compare those two operations. The first expresses what you wanted. The second reports what the device believes happened. Even that leaves a final question for the person in the room: is the light comfortable now?',
    ],
    links: [['Device commands', 'https://github.com/urmzd/zigbee-skill#cli']],
  },
  zoro: {
    name: 'Zoro',
    lead: 'A search result answers today’s question. What would help you pick up the investigation next week?',
    paragraphs: [
      'Zoro was a local research agent with tools for web search, file search and reading documents. It also kept a knowledge graph. You could add a relationship, inspect its neighbors and visualize how the pieces fit together.',
      'Imagine comparing two libraries that depend on the same component. A search can find the documentation for each one. Recording the shared dependency gives you another way back into the problem when that component changes.',
      'The archive traces the research tools into a larger agent toolkit. The interesting design choice survives the move. Retrieving a document and deciding which relationships to preserve are different parts of the work.',
    ],
  },
  gymnasia: {
    name: 'Gymnasia',
    lead: 'How much of a simulation do you need to draw if the only thing watching it is another program?',
    paragraphs: [
      'Gymnasia implements classic control environments in Rust. In MountainCar, for example, a policy observes the car’s position and velocity, chooses an action and gets a new observation and a reward.',
      'That loop can run without opening a window. Rendering is an optional feature, which means you can train a policy without graphics and still watch an episode when the behavior surprises you.',
      'The wrappers are worth a closer look. A time limit changes when an episode ends. Normalizing observations changes what the policy sees. Both can affect an experiment even if you never touch the policy itself.',
    ],
    links: [['Environment examples', 'https://github.com/urmzd/gymnasia#examples']],
  },
  'humagen-cli': {
    name: 'Humagen CLI',
    lead: 'An agent needs permission to run a command. Where would you expect that question to show up?',
    paragraphs: [
      'If you started the task in a terminal, it’s useful to see the question there, alongside the work that led to it. Humagen CLI brings a workspace session into that terminal. You can follow the main agent and its subagents, answer questions, review approvals and resume the session later.',
      'The same client can talk to a local server or a hosted workspace. That distinction matters when you move from trying an agent on your laptop to using one your team already runs.',
      'Compare an interactive session with the JSON output used by a script. A person needs to understand the next decision. Another program needs a result it can reliably read.',
    ],
    links: [
      ['Command guide', 'https://github.com/urmzd/humagen-cli/blob/main/cmd/humagen/README.md'],
      [
        'Sample review team',
        'https://github.com/urmzd/humagen-cli/blob/main/examples/agents/review.humagen.yml',
      ],
      ['Humagen overview', '/projects/humagen'],
    ],
  },
  'humagen-sdk': {
    name: 'Humagen SDK',
    lead: 'If an agent gives you the wrong answer, can you tell whether it asked the wrong question or called the wrong tool?',
    paragraphs: [
      'Humagen SDK lets you build an agent in Go and give it typed functions to call. You can inspect the arguments it supplied, the value the function returned and the answer it eventually gave you.',
      'The offline example is a good place to start. The tool returns fixture data, so you know what information was available. That gives you something concrete to check before you bring a model provider or an external service into the picture.',
      'Once the pieces work together, keep the example as an evaluation. If you change models, you can ask whether the same task still leads to the right tool call and the right answer.',
    ],
    links: [
      ['Offline example', 'https://docs.withhumagen.com/sdk/#run-the-example'],
      ['Examples', 'https://github.com/urmzd/humagen-sdk#examples'],
    ],
  },
  incipit: {
    name: 'Incipit',
    lead: 'You update a job title in your résumé. How many copies do you have to fix?',
    paragraphs: [
      'A PDF might go to a recruiter, an HTML version might live on your website, and someone else might ask for a Word document. The facts are the same. The layouts have different constraints.',
      'Incipit reads résumé data from JSON or Markdown and renders it through templates. You can choose an HTML or LaTeX route to PDF, or produce an editable document. The dry run lets you inspect how the tool understood the input before you look at a layout.',
      'Try the same experience section in two templates. It becomes much easier to tell whether an awkward page break needs a shorter sentence or a different design.',
    ],
    links: [['Output examples', 'https://github.com/urmzd/incipit#output-examples']],
  },
  inkmap: {
    name: 'Inkmap',
    lead: 'A design fits the space in one photograph of your arm. Will it still fit when you turn your wrist?',
    paragraphs: [
      'Inkmap takes several views of the same arm. You mark points on the photographs, and the tool unwraps each view onto a flat map. It stitches the views together and projects the result back onto a three-dimensional model.',
      'Existing tattoos become a rough guide to the space a new piece might occupy. Look at a seam between two photographs. If the same line appears twice, the placement of the reference points deserves another look.',
      'The synthetic example lets you try the process without personal photos. The offline viewer gives you and an artist something to discuss. Final placement still belongs on the actual arm.',
    ],
    links: [
      ['Mapping examples', 'https://github.com/urmzd/inkmap#examples'],
      ['Limits', 'https://github.com/urmzd/inkmap#limits'],
    ],
  },
  jamalong: {
    name: 'Jamalong',
    lead: 'If three people add a song at the same time, whose phone decides what plays next?',
    paragraphs: [
      'Jamalong gives a listening room one queue. A guest can join from a link or a QR code and add a track from Spotify, SoundCloud or YouTube. The server puts the changes in order so everyone sees the same list.',
      'Choosing the next track and playing it are separate jobs. One device can act as the speaker for the room. Several listeners can also play along on their own devices. Each uses the provider’s player with its own account.',
      'Try following the host and guest views in the demo. A shared queue can settle the order immediately. Getting two independent players to the same point in a track is a different problem.',
    ],
    links: [['Room controls', 'https://github.com/urmzd/jamalong#usage']],
  },
  languide: {
    name: 'Languide',
    lead: 'You know how to ask where the station is. How much of that sentence can you reuse to find a pharmacy?',
    paragraphs: [
      'Languide organizes language guides around phrases with parts you can replace. In Spanish, keep “¿Dónde está…?” and change the place. You get a new question while practicing the part of the sentence that stays the same.',
      'The useful unit changes with the language. In Russian, a slot may require a particular case. In Japanese, pronunciation can be the first obstacle. The Tajik and Persian material lets you compare a phrase across scripts.',
      'Pick a pattern you expect to use today. Try three substitutions, then put the guide away and make a fourth. That last attempt tells you which part you actually learned.',
    ],
    links: [['Language guides', 'https://github.com/urmzd/languide#languages']],
  },
  'lazyspeak.nvim': {
    name: 'lazyspeak.nvim',
    lead: 'When you say “rename this function,” how do you know which function the editor heard you name?',
    paragraphs: [
      'This Neovim plugin connects a local speech recognizer to a coding agent through the Agent Client Protocol. A sidebar shows the transcript, the agent’s response, its tool calls and requests for permission.',
      'There are two opportunities for a mistake. The recognizer might transcribe the name incorrectly. The agent might read a correct transcript and choose the wrong symbol. Seeing the intermediate text helps you work out which one happened.',
      'The configuration makes another boundary visible. Speech recognition runs locally. Where the resulting instruction goes depends on the coding agent you connect.',
    ],
    links: [['Editor configuration', 'https://github.com/urmzd/lazyspeak.nvim#configuration']],
  },
  'lightning-kfold': {
    name: 'lightning-kfold',
    lead: 'Would you still pick the same model if a different set of examples had landed in validation?',
    paragraphs: [
      'With a small dataset, moving a few examples can change the apparent ranking of two models. Stratified K-fold cross-validation rotates the validation subset while keeping the class proportions roughly comparable across folds.',
      'This PyTorch Lightning library puts the split in a data module and the repeated training in a trainer. Each fold produces a checkpoint. The ensemble can load those checkpoints and average their output scores, or logits, before choosing a label.',
      'Look at the two roles of the checkpoints. Comparing their scores shows how sensitive training was to the split. Combining their predictions gives you a new model to evaluate on separate test data.',
    ],
    links: [['Training example', 'https://github.com/urmzd/lightning-kfold#usage']],
  },
  mnemonist: {
    name: 'Mnemonist',
    lead: 'You remember deciding against a dependency six months ago. Do you remember the words you used to explain why?',
    paragraphs: [
      'An exact search works beautifully when you remember the package name. It gets harder when you remember only the tradeoff. Mnemonist explored that gap with a local memory store and semantic search for agents.',
      'The command-line examples separate recording a thought, consolidating stored material and recalling it later. That separation gives you a place to ask whether a passing observation should become part of the context for future work.',
      'The archive makes a useful suggestion. Try a plain text file and a keyword search first. Keep the queries that fail. Those are the examples that can tell you whether maintaining an embedding index is worth the trouble.',
    ],
    links: [['Retrieval benchmarks', 'https://github.com/urmzd/mnemonist#benchmarks']],
  },
  'md-classifier': {
    name: 'MD Classifier',
    lead: 'How can a model recognize every migraine in a test and still be wrong almost half the time it says “migraine”?',
    paragraphs: [
      'For a course project, we wrote symptom descriptions and asked two classifiers to choose among depression, migraine and tetanus. Each test had five examples per label.',
      'Read Figure 4.6 down the migraine column. FastText predicted migraine nine times. Five were migraine descriptions and four were tetanus descriptions. That gives us 5/9 precision, about 56%. Now read across the migraine row. It found all five, giving us 5/5 recall.',
      'The one-hot model also found all five migraine descriptions. It correctly labeled four of the five tetanus descriptions (Figure 4.3).',
      'We changed more than the encoding. One-hot used 750 generated samples per label. FastText used sentences from the corpus. Even the tests differed. In the twelfth example, the FastText notebook adds a stiff jaw to a description of stiffness.',
      'We can’t attribute the difference to encoding alone. These small classroom tests also tell us nothing about reliability with patients.',
    ],
    links: [
      [
        'One-hot notebook',
        'https://github.com/urmzd/md-classifier/blob/97fa4eb4/src/one-hot-encoding.ipynb',
      ],
      [
        'FastText notebook',
        'https://github.com/urmzd/md-classifier/blob/97fa4eb4/src/fast-text.ipynb',
      ],
    ],
  },
  'lepus-classifier': {
    name: 'Lepus Classifier',
    lead: 'Is the network learning the shape of an ear, or the field behind it?',
    paragraphs: [
      'We collected 85 photographs for this machine learning course project. There were 46 eastern cottontails and 39 European hares. Each photograph showed one animal, but the backgrounds and poses varied. We checked for duplicates, converted the images to grayscale and standardized their size.',
      'The final convolutional network reached 73% accuracy on the validation set and 47% on the test set. Those numbers sit next to each other in Table 11 of the report. If you only saw the validation result, you’d come away with a very different impression.',
      'The gap tells us very little about which features the network used. One experiment worth trying would hold the animal fixed and change the background. That would test a specific suspicion we had when collecting the images.',
    ],
  },
  anchor: {
    name: 'Anchor',
    lead: 'A worker finishes a step and crashes before it can acknowledge it. What should the next worker do?',
    paragraphs: [
      'Anchor was a Go library for keeping workflow progress outside the worker. A ledger records the run, a queue assigns work for a limited time, and a checkpoint gives the next worker somewhere to resume.',
      'The interesting case is when the first worker comes back. Its lease may have expired while another worker took over. Fencing gives the system a way to reject stale writes. A checkpoint alone can’t tell you who still has permission to write.',
      'The archive includes a migration table. Follow the ledger and worker into the durable package in Orchagent to see which responsibilities moved together.',
    ],
    links: [['Orchagent', '/projects/orchagent']],
  },
  anycontext: {
    name: 'AnyContext',
    lead: 'You spent an afternoon teaching one coding agent how to work in a repository. What follows you when you switch tools?',
    paragraphs: [
      'A project instruction, a skill and a conversation solve different problems. The instruction explains a convention. The skill describes a process. The conversation records where you stopped. AnyContext lets you inspect and manage those resources across coding tools.',
      'Start with one skill. Discover the existing copy, choose which tools should use it and inspect the links. When the skill changes, sync reconciles the destinations you selected. A checksum helps distinguish an unchanged copy from one you edited separately.',
      'For a different problem, try resuming a session in another tool. Sharing a procedure and handing off a particular piece of work are separate decisions.',
    ],
    links: [
      ['Session handoff', 'https://github.com/urmzd/anycontext#resume-a-session-in-another-tool'],
    ],
  },
  anyshot: {
    name: 'Anyshot',
    lead: 'How much work should it take to replace a screenshot after you rename a button?',
    paragraphs: [
      'You need the same window size, the same screen and the same point in the interaction. Otherwise, the reader has to work out which differences came from the product and which came from the capture.',
      'Anyshot puts those choices in a configuration file. It can capture a web app, a terminal or a screen and produce a still image or a GIF. The terminal path can render the program’s output directly, including its colors.',
      'Try describing one short interaction in anyshot.toml. Change the interface and run the same capture again. That second run is where writing down the first one starts to pay off.',
    ],
    links: [['Capture modes', 'https://github.com/urmzd/anyshot#capture-modes']],
  },
  'barter-trader': {
    name: 'Barter Trader',
    lead: 'I have a bike I no longer ride. You have a guitar you no longer play. What would it take for us to trade?',
    paragraphs: [
      'In this Android group project, a provider posts an item with a photograph. A receiver browses the listings and proposes a trade. The provider can review the offer, accept it or turn it down.',
      'A price gives two buyers a common way to compare offers. With barter, the owner has to decide whether a particular exchange makes sense. That puts the offer itself at the center of the app.',
      'Follow a trade from the screen into the view model and the storage layer. The repository includes a local Firebase emulator setup for exploring those boundaries.',
    ],
    links: [['App architecture', 'https://github.com/urmzd/barter-trader#architecture']],
  },
  broadcast: {
    name: 'Broadcast',
    lead: 'You’ve written an essay. Which part of it belongs in a feed?',
    paragraphs: [
      'A short LinkedIn post has to give someone a reason to open the original. A long-form article has to carry the argument on its own. Even with the same source material, those are different editing jobs.',
      'Broadcast took a blog post and prepared platform-specific versions, including X and LinkedIn article drafts. A command-line tool and an MCP server shared the same publishing code. Each destination handled its own format and delivery.',
      'The useful distinction in the archive is between preparing a draft and sharing a post. Compare the commands before assuming that every destination stops at a preview.',
    ],
    links: [['Command reference', 'https://github.com/urmzd/broadcast#commands']],
  },
  'chess-cli': {
    name: 'Chess CLI',
    lead: 'How do you let a chess engine try a move without changing the board in front of you?',
    paragraphs: [
      'Chess CLI is a Python chess game that runs in the terminal. You can move with the keyboard or mouse, inspect legal moves and play against a computer opponent.',
      'The board state is immutable. Trying a move produces another state, so the search can explore several replies from the same position. Minimax considers what the opponent might do next. Alpha-beta pruning lets it stop exploring a branch once that branch can’t affect the choice.',
      'Try the same position at two search depths. Watch which move changes, then trace the extra reply the deeper search had room to consider.',
    ],
    links: [['Game architecture', 'https://github.com/urmzd/chess-cli#architecture']],
  },
  dotfiles: {
    name: 'Dotfiles',
    lead: 'Which parts of a development environment should survive a change of machine?',
    paragraphs: [
      'A shell alias is text you can copy. A package might have a different name on Linux. A project may need a particular language version even when the rest of the machine has moved on.',
      'This repository pulls those decisions together in a Rust CLI. Homebrew and apt handle packages. Language-specific tools manage runtimes. The repository also holds configuration for the shell, editor, terminal and coding agents.',
      'The most revealing command is the diff. Compare what is already on the machine with what the configuration describes. A new laptop and one you’ve used for years deserve different levels of scrutiny.',
    ],
    links: [['Command guide', 'https://github.com/urmzd/dotfiles#usage']],
  },
  fiber: {
    name: 'Fiber',
    lead: 'Should an agent need to know whether a question came from a chat window or a connector?',
    paragraphs: [
      'Fiber organized agent communication around events. A connector handled the details of the outside system. A channel carried those events, and the agent could work with a common representation of the conversation.',
      'Consider a reply that arrives in pieces. The interface wants to show progress immediately. A worker recovering after a restart needs to know which turn those pieces belonged to. Those two readers care about different properties of the same exchange.',
      'The archived module’s migration table traces the event types and durable turn into Orchagent. Look for the distinction between delivering an event and retaining enough information to resume.',
    ],
    links: [['Orchagent', '/projects/orchagent']],
  },
  'flappy-bird': {
    name: 'Flappy Bird',
    lead: 'What exactly changes between two frames of a game?',
    paragraphs: [
      'This archived JavaFX project uses a familiar one-button game to explore that question. The player controls a bird, gravity keeps acting on it, and the gaps between obstacles move past.',
      'Think through one frame. An input arrives. The bird’s position changes. A collision may end the run. With immutable state, you can compare the situation before and after the update without asking the renderer to reconstruct what happened.',
      'There’s a second, practical lesson in the build. Each desktop package includes its Java runtime, so the person playing the game doesn’t need the development environment used to make it.',
    ],
    links: [['Build and design notes', 'https://github.com/urmzd/flappy-bird/blob/main/SETUP.md']],
  },
  fsrc: {
    name: 'fsrc',
    lead: 'Which copy of a code example do you trust: the one your tests run or the one your readers see?',
    paragraphs: [
      'A small change to an API can leave a perfectly plausible example in the documentation. Both files still look fine. Only one of them has been exercised.',
      'fsrc reads a source file and inserts it between a pair of comment markers in another file. The surrounding explanation stays where you wrote it. The same mechanism can insert raw text into a configuration file or put an example inside a Markdown code fence.',
      'Pick a short example that already runs in your project. Change one line, regenerate the document and inspect the diff. You can see exactly which part of the page depends on that example.',
    ],
    links: [['Marker syntax', 'https://github.com/urmzd/fsrc#syntax']],
  },
  humagen: {
    name: 'Humagen',
    lead: 'Suppose two agents review the same pull request. What should they know about each other’s work?',
    paragraphs: [
      'One agent spots a bug. A second agent needs to check whether the test actually catches it. If you have to copy the first answer into another chat and explain the repository again, you’re doing the coordination.',
      'Humagen gives people and agents a shared project. You can bring a question in through Slack, the web console or GitHub. The project holds the knowledge and rules. Each agent can use a different model, and the run records which tools it called.',
      'The distinction I’d pay attention to is who gets to do what. Reading the discussion and changing a file are separate decisions. Start with the sample GitHub review. It uses fixture findings, so you can inspect what a reviewer would receive before connecting a repository.',
    ],
    links: [
      [
        'Sample review',
        'https://github.com/urmzd/humagen/blob/main/examples/github-review/preview.md',
      ],
      [
        'Project controls',
        'https://github.com/urmzd/humagen/blob/main/docs/architecture/overview.md#status',
      ],
    ],
  },
  'rlgp-thesis': {
    name: 'Reinforced Linear Genetic Programming',
    lead: 'If a program can learn how to balance a pole, why do I still have to tell it which output means “push left”?',
    paragraphs: [
      'That was the question behind my honours thesis. Linear genetic programming evolves short programs that write numbers into registers. To turn those numbers into actions, you need a rule. I compared a fixed rule with one learned through Q-learning. I called the second approach Reinforced Linear Genetic Programming, or RLGP.',
      'Both approaches balanced the pole in the reported experiments. On MountainCar, a car needs to build momentum to reach a flag. Only the fixed rule met the thesis criterion. It had the higher average best score on both tasks. On MountainCar, the learned rule had the higher median at the last generation.',
      'What did the learned rule actually learn? The original code used the index of the best action where it needed the action’s value. It also skipped the final learning update. Later fixes addressed both. We’d have to repeat the experiments to measure their effect.',
      'I built Linear GP, a Rust framework, to run these experiments. The framework and the thesis have separate GitHub repositories.',
    ],
    links: [
      ['Linear GP software', '/projects/linear-gp'],
      ['Framework on GitHub', 'https://github.com/urmzd/linear-gp'],
      [
        'Original learning loop',
        'https://github.com/urmzd/linear-gp/blob/a2e2dbb616f788d7cca6658b3b9983bb7912da02/src/extensions/q_learning.rs#L119-L210',
      ],
      [
        'Q-learning fix',
        'https://github.com/urmzd/linear-gp/commit/89726b22becf22d8aa923067d9a8159edf8d5c79',
      ],
      ['Dalhousie copy', 'https://web.cs.dal.ca/~mheywood/Thesis/UMukhammadnaim.pdf'],
      ['Release PDF', 'https://github.com/urmzd/rlgp-thesis/releases/latest/download/thesis.pdf'],
    ],
  },
  'linear-gp': {
    name: 'Linear GP',
    lead: 'What happens if a program gets the highest possible score because it stopped working?',
    paragraphs: [
      'Linear GP grew out of the experiments for my RLGP honours thesis. I built the framework in Rust. It evolves short programs, runs them in an environment and uses their scores to decide which ones survive.',
      'Take CartPole. Keeping the pole upright for 500 steps earns 500 points. In the honours code, both methods also assigned 500 when a trial returned a nonfinite score. A failed program could look perfect.',
      'The honours code divided by two. A later migration switched the divisor to a register that could start at zero. The fix restored division by two and changed the fallback score to zero. The patch shows how this affected the later software. It doesn’t establish how often the fallback affected the thesis experiments.',
      'Read the patch alongside the experiment configuration. Before interpreting a high score, check which paths through the evaluator can produce it.',
    ],
    links: [
      ['Honours thesis postmortem', '/research/rlgp-thesis'],
      [
        'Original scoring rules',
        'https://github.com/urmzd/linear-gp/blob/a2e2dbb616f788d7cca6658b3b9983bb7912da02/src/core/config.rs#L86-L114',
      ],
      [
        'Original trial scoring',
        'https://github.com/urmzd/linear-gp/blob/a2e2dbb616f788d7cca6658b3b9983bb7912da02/src/core/engines/core_engine.rs#L174-L191',
      ],
      [
        'Scoring fix and reproduction',
        'https://github.com/urmzd/linear-gp/commit/630df8bfb8d1ee3d7c71fd2041e8112a8558b5a6',
      ],
      ['Thesis source', 'https://github.com/urmzd/rlgp-thesis'],
    ],
  },
};

export function guideFor(id: string): Guide | undefined {
  return Object.hasOwn(guides, id) ? guides[id] : undefined;
}
