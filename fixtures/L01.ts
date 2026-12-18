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
      'The model sees “Call me Jo.” It uses learned numbers called weights to score possible next pieces of text. One possible reply is “Okay, Jo!”',
    transcript:
      'A sends “Call me Jo.” The model replies “Okay, Jo!” using its existing weights. B is still empty.',
    events: [event('a', 'sends', 'model', promptA), event('model', 'replies', 'a', answerA)],
    metrics: counts(1, 0),
  },
  {
    key: 'second',
    status: 'Mechanism',
    heading: 'A fresh chat starts',
    explanation:
      'The app sends only “What’s my nickname?” in B. The model has no clue which name you chose. Our example reply is “I don’t know.”',
    transcript:
      'A still shows “Call me Jo.” Only “What’s my nickname?” enters the model from B. It replies “I don’t know.” No name arrived with B.',
    events: [sendB, event('model', 'replies', 'b', withoutName)],
    metrics: counts(2, 0),
  },
]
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
          ? 'This time the app has saved Jo in your profile. It copies that fact into B alongside your question. The model can now answer “It’s Jo.”'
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
        heading: 'What does “Jo” prove?',
        explanation:
          'Imagine that the second chat gets your name right. What can you conclude from the reply alone?',
        transcript: result + ' Consider another run in which the reply is “Jo”.',
        events: [event('b', 'reviews', 'model', reply)],
        metrics,
      },
    ],
  }
}
export const lesson = {
  id: 'L01',
  section: 'LLM',
  title: 'What does a model learn?',
  objective: 'Follow a nickname through two chats with the same language model.',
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
    question: 'Does a correct answer in B prove the weights changed?',
    answers: [
      {
        label: 'Yes, the model learned my name.',
        correct: false,
        feedback:
          'Recognition feels like learning, but B can include a saved name. Compare the inputs before assuming a training update.',
      },
      {
        label: 'No, I’d inspect the input to B.',
        correct: true,
        feedback:
          'A saved profile or a repeated message can supply Jo. Even a lucky guess can be right. Look at what the app sent to B.',
      },
      {
        label: 'No, it proves the app saved Jo.',
        correct: false,
        feedback:
          'A profile would explain the reply, but so could a repeated prompt or a guess. Check B for the source of the name.',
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
  bridge: 'Next in L02, see how the text in each message becomes numbers the model can process.',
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
