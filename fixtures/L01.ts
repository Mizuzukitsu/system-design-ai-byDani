// Build the two branches of the lesson contract from the same first three steps.
export const labels = ['Predict', 'Request A', 'Request B', 'Add profile', 'Compare', 'Check']
export const goals = [
  'Explain how training changes weights.',
  'Trace what each request sends.',
  'Tell a saved fact from a learned pattern.',
]
export const prediction = {
  question: 'Does the second chat have enough information to call you Jo?',
  choices: [
    {
      label: 'Yes, it’s the same model',
      feedback:
        'It feels like one conversation. Check whether the app sends your first message with the second request.',
    },
    {
      label: 'No, it needs the name again',
      feedback:
        'That’s right for these separate requests. Watch what happens when the app supplies the missing name.',
    },
  ],
}
export const promptA = 'Call me Jo.'
export const promptB = 'What’s my nickname?'
export const answerA = 'Okay, Jo!'
export const withName = 'It’s Jo.'
export const withoutName = 'I don’t know.'
export const profileFact = 'Nickname = Jo'

type Actor = 'a' | 'b' | 'model' | 'profile'
function event(actor: Actor, verb: string, target: Actor, payload: string) {
  return { actor, verb, target, payload }
}
function counts(requests: number, names: number) {
  return [
    { name: 'Requests', value: requests, unit: 'requests' },
    { name: 'Weight updates', value: 0, unit: 'updates' },
    { name: 'Names in B', value: names, unit: 'names' },
  ]
}
const sendB = event('b', 'asks', 'model', promptB)
const first = [
  {
    key: 'predict',
    status: 'Prediction',
    heading: 'Will it remember you?',
    explanation:
      'You tell a chat assistant “Call me Jo.” You open a new chat with the same model. The app sends only “What’s my nickname?”',
    transcript:
      'Both message trays are empty. Request A will say “Call me Jo.” Request B will ask “What’s my nickname?” Neither has run yet.',
    events: [event('a', 'previews', 'b', 'Two separate requests')],
    metrics: counts(0, 0),
  },
  {
    key: 'first',
    status: 'Mechanism',
    heading: 'One message goes in',
    explanation:
      'Follow the arrow from A. The text the app sends is the prompt. A large language model (LLM) uses learned numbers called weights to score possible next pieces of text. Here it replies “Okay, Jo!”',
    transcript:
      'A sends the prompt “Call me Jo.” A large language model (LLM) uses learned numbers called weights to score continuations. Training adjusts them using examples. Answering with them is inference. The model replies “Okay, Jo!” B is still empty.',
    events: [event('a', 'sends', 'model', promptA), event('model', 'replies', 'a', answerA)],
    metrics: counts(1, 0),
  },
  {
    key: 'second',
    status: 'Mechanism',
    heading: 'A fresh chat starts',
    explanation:
      'Follow B’s arrow. A stays on screen, but the app sends only “What’s my nickname?” With no name in this request, the model has no evidence for Jo. Here it replies “I don’t know.”',
    transcript:
      'A still shows “Call me Jo.” Only “What’s my nickname?” enters the model from B. It replies “I don’t know.” No name arrived with B.',
    events: [sendB, event('model', 'replies', 'b', withoutName)],
    metrics: counts(2, 0),
  },
]
export const checkQuestion =
  'You changed your nickname from Jo to Sam. A fresh chat still replies “It’s Jo.” What would you check first, and why?'
function variant(on: boolean) {
  const reply = on ? withName : withoutName
  const metrics = counts(2, Number(on))
  const result =
    'B asks “' +
    promptB +
    '” ' +
    (on ? 'The app includes “Nickname = Jo”.' : 'The app includes no name.') +
    ' The model replies “' +
    reply +
    '”'
  return {
    id: on ? 'on' : 'off',
    label: on ? 'With profile' : 'Without profile',
    steps: [
      ...first,
      {
        key: 'profile',
        status: 'Experiment',
        heading: 'Change one input',
        explanation: on
          ? 'Follow the arrow from the profile to B. The app copies “Nickname = Jo” into the prompt before sending it. That gives the same model evidence to answer “It’s Jo.”'
          : 'The app leaves out the saved name. B contains only your question again. The model has no evidence for “Jo”.',
        transcript: result + ' This replaces B in the example. A stays the same.',
        events: [
          ...(on ? [event('profile', 'adds', 'b', profileFact)] : []),
          sendB,
          event('model', 'replies', 'b', reply),
        ],
        metrics,
      },
      {
        key: 'compare',
        status: 'Result',
        heading: 'Same model, new input',
        explanation:
          'Both runs use the same learned numbers. Only one version of B includes the name. That gives the model evidence for its answer.',
        transcript:
          result +
          ' Without the profile, B has zero names. With it, B has one. Neither run updates the weights.',
        events: [event('b', 'compares', 'model', '0 or 1 name in B')],
        metrics,
      },
      {
        key: 'check',
        status: 'Quick check',
        heading: 'Why did Jo reappear?',
        explanation: checkQuestion,
        transcript:
          checkQuestion +
          ' You can see the reply. The outgoing request and model history are hidden.',
        events: [event('model', 'replies', 'b', withName)],
        metrics: [{ name: 'Replies shown', value: 1, unit: 'reply' }],
      },
    ],
  }
}
export const lesson = {
  id: 'L01',
  section: 'LLM',
  title: 'What does a model learn?',
  objective: 'Can a new chat use a nickname from another request? Trace what the app sends.',
  prerequisites: [],
  sources: ['LM', 'GEN'],
  scene: 'frozen-weights',
  assumptions: [
    'These are simulated replies. The app starts each request without chat history. Only the profile switch can add a name to B.',
    'Training happened earlier. The model stays fixed while it answers. The trays represent inputs, and the dots stand for learned connections.',
    'Counts describe one run of A and B. Flipping the switch replaces B. Replay only shows the same events again.',
  ],
  variants: [variant(true), variant(false)],
  check: {
    question: checkQuestion,
    answers: [
      {
        label: 'Retrain the model to erase Jo.',
        correct: false,
        feedback:
          'That assumes the name came from training. An old message or cached profile could supply Jo even to a newly trained model.',
      },
      {
        label: 'Inspect the prompt for a stale name.',
        correct: true,
        feedback:
          'The reply alone cannot prove a weight change. Compare the current profile with the exact input the app assembled. An old message, a stale profile or even a guess could explain Jo.',
      },
      {
        label: 'The reply proves the profile still says Jo.',
        correct: false,
        feedback:
          'An old name could come from chat history even after a successful profile edit. Compare the stored value with what actually reached the model.',
      },
    ],
  },
  interview: {
    prompt:
      'Jo wants to change or delete the nickname immediately. Should the app update a profile or train the model again?',
    expected:
      'Keep the preference in an editable profile. Check the current value for each new request. Training needs extra computation and deleting a record won’t undo a weight update. A stale copy can still supply an old name. Test deletion by counting fresh requests that include the removed name. If the user wants no storage, ask each time. Consider training for a shared writing style across many users.',
  },
}
export type Step = (typeof lesson.variants)[number]['steps'][number]
export const keys = lesson.variants[0].steps.map((s) => s.key)

export const guide = {
  query: 'profile',
  goalSteps: ['first', 'second', 'profile'],
  revisit: 'profile',
  retry: 'Revisit the profile',
  bridge:
    'You traced what the app sent. How does that exact text become numbers the model can use?',
  score: 'Explains the choice and where the name enters B.',
  notes: {
    title: 'What is a large language model?',
    paragraphs: [
      'A large language model (LLM) is a function that uses learned numbers to predict pieces of text. During training, the system compares predictions with examples and adjusts those numbers to reduce errors. During inference, the model uses its current numbers to score possible next pieces.',
      'Imagine a training example that ends with “Good morning, Jo.” If the model gave “morning” a low score after “Good”, training can adjust weights to make that continuation more likely. A chat request in this lesson skips that update.',
    ],
    references: ['Google · Large language models', 'Hugging Face · Text generation'],
  },
}

export const introductions: Record<string, string> = {
  first: 'The prompt is the text the app sends. The model replies using its learned numbers.',
  second: 'Check B’s input. A message on screen can be missing from a new request.',
  profile: 'Compare the input to B with and without the saved nickname.',
  compare: 'Count how many names reach B in each run. The same model answers both.',
  check: 'A new chat uses an old nickname. The request details are hidden.',
}

export const readings = {
  predict: {
    title: 'What counts as a separate request?',
    paragraphs: [
      'Imagine two browser tabs. The same person uses both, and both call the same service. Draw a box around each outgoing message. Which details are inside each box?',
      'Keep what you can see on the screen separate from what the service receives.',
    ],
  },
  first: {
    title: 'How did the model learn to predict?',
    paragraphs: [
      'Suppose a training example reads “Good morning”. The training system shows the model “Good” and checks the probability it gave “morning”. A low probability for the observed continuation gives a larger error.',
      'A training update nudges many weights to reduce that error across examples. During this chat the lock stays closed. Scoring a reply uses the current numbers.',
    ],
  },
  second: {
    title: 'What if the reply happened to be right?',
    paragraphs: [
      'A model might guess Jo. Try the identical question with a user who chose Sam. The input gives the model no way to tell these users apart.',
      'A single match cannot tell you where a personal detail came from. Check which facts entered the prompt.',
    ],
  },
  profile: {
    title: 'Does turning this off delete Jo?',
    paragraphs: [
      'The switch changes what the app sends. The saved row still exists. With the switch off, the profile arrow disappears and the count in B falls from one name to zero.',
      'To test deletion, check the stored record and the inputs assembled after deletion. Old chat history could still contain the name.',
    ],
  },
  compare: {
    title: 'Why are there still two requests?',
    paragraphs: [
      'Each row is a separate run of A followed by B. You replace the second request when you flip the switch. Replay shows the same run again.',
      'The model and question stay fixed. Only the extra fact changes. For an editable preference, update the profile and fetch its current value when needed.',
    ],
  },
  check: {
    title: 'Which facts can I take for granted?',
    paragraphs: [
      'You know what the person asked to change and what appeared on screen. List the evidence you would need to distinguish two explanations for that reply.',
    ],
  },
}
