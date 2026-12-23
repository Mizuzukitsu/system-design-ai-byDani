import type { LessonId } from '../src/lessons.ts'

export type Problem = {
  question: string
  answers: { label: string; correct: boolean; feedback: string }[]
}
function option(label: string, feedback: string, correct = false) {
  return { label, feedback, correct }
}

// A second independent example for each mechanism. No diagram or prior solution is needed.
export const fresh: Record<LessonId, Problem> = {
  L01: {
    question:
      'A support bot uses the correct plan name only when the app includes the subscription row. Same model, same question. Which evidence explains the difference?',
    answers: [
      option(
        'The new request contains the missing fact.',
        'Compare the two prompts. The app supplies the plan name in one of them. A correct answer alone would tell you less.',
        true,
      ),
      option(
        'Reading the row retrained the model.',
        'Supplying text changes what the model can use during inference. A training update would require separate evidence.',
      ),
      option(
        'The model must have direct database access.',
        'The app can fetch a row and send its text. A response containing the name cannot prove the model queried a database.',
      ),
    ],
  },
  L02: {
    question:
      'A tokenizer takes the longest match. Its entries are “log”, “in”, “login” and “ login” with a leading space. How many tokens for “login login”?',
    answers: [
      option(
        '4, because each word splits in two.',
        'The longer entry “login” is available at the start.',
      ),
      option(
        '3, because the space stands alone.',
        'There is no standalone space entry. Check the start of the final entry.',
      ),
      option(
        '2, because both longer entries match.',
        '“login” consumes the first five letters. “ login” consumes the blank and the second word.',
        true,
      ),
    ],
  },
  L03: {
    question:
      'In “reset password” and “share password”, “password” has ID 23 at position 2. A head takes half of each token’s value. The first value changes from [6, 0] to [0, 6]. The second stays [2, 2]. What changes?',
    answers: [
      option(
        'The embedding for ID 23 changes.',
        'The same ID still selects the same starting row in this fixed model.',
      ),
      option(
        'The head’s result changes from [4, 1] to [1, 4].',
        'Add each pair of corresponding entries and divide by two. The earlier word changes what flows into position 2, even with identical shares.',
        true,
      ),
      option(
        'The result stays fixed because both shares are 50%.',
        'The shares stay fixed, but the values being mixed differ.',
      ),
    ],
  },
  L04: {
    question:
      'A service assigns “open” 70% and “closed” 30%, in that order. The draw is 0.81. Which label wins under each rule?',
    answers: [
      option(
        'Sample closed, greedy open.',
        '0.81 is in the second range. Greedy takes the larger score. Neither rule verifies the actual store hours.',
        true,
      ),
      option('Both open.', 'A high probability leaves room for the second token to win a draw.'),
      option('Both closed.', 'Only the sampling rule uses the draw.'),
    ],
  },
  L05: {
    question:
      'A ticket summary ends with a period and the connection closes. The service can retrieve the saved result by request ID. What should the app do first?',
    answers: [
      option(
        'Mark it complete because the sentence reads well.',
        'A period could end the first of several sentences.',
      ),
      option(
        'Submit the same prompt again immediately.',
        'A retry creates new work and does not establish the status of the first request.',
      ),
      option(
        'Keep the preview and check the original ID.',
        'Only the service can confirm how the original work ended. Fetch its final status and saved result before declaring success.',
        true,
      ),
    ],
  },
  L06: {
    question:
      'An app displays the first token at 0.5 s. The reply has 6 tokens in total. After the first, the app displays 10 tokens/s at even intervals. When does the last appear?',
    answers: [
      option('1.1 s', 'That counts six gaps. The first token was already visible at 0.5 s.'),
      option('1.0 s', 'Five gaps take 5 ÷ 10 = 0.5 s. Add the initial 0.5 s to get 1.0 s.', true),
      option(
        '0.5 s',
        'That only measures the first wait. The five remaining tokens need time too.',
      ),
    ],
  },
  L07: {
    question:
      'Two models each handle 100 tickets. A costs €3 for 75 correct replies. B costs €3.60 for 96 correct. Both meet a 75% minimum and pass the time and privacy checks. Which has lower cost per correct answer?',
    answers: [
      option(
        'B, because each success costs €0.0375.',
        '€3.60 ÷ 96 = €0.0375. A costs €3 ÷ 75 = €0.04. Failures still contribute to each bill.',
        true,
      ),
      option(
        'A, because its bill is smaller.',
        'The smaller bill covers fewer useful answers. Compare spend divided by successes.',
      ),
      option(
        'They tie because both processed 100.',
        'That counts attempts. Their success counts differ.',
      ),
    ],
  },
  C01: {
    question:
      'A delivery app sends “Where is my parcel?” and a tool description that says “Find parcel by order number.” The warehouse stores a delivery date. No lookup has run. What can this turn support?',
    answers: [
      option(
        'Quote the date because the warehouse saved it.',
        'The warehouse record never entered the request. Identify the step that would supply it.',
      ),
      option(
        'Ask for the order number so a lookup can be proposed.',
        'The description tells the model which input the lookup needs. The app must still check access and supply a result before the assistant can cite a delivery date.',
        true,
      ),
      option(
        'Report that the lookup failed because there is no date.',
        'A missing result does not establish a failure. The app has not run the tool.',
      ),
    ],
  },
}

export const exercises = [
  {
    title: 'A slower support assistant',
    prompt:
      'The app loads twice as much ticket history. Users see a blank screen for longer. Each answer still contains 21 tokens. A teammate wants to cap replies at 10 tokens. What would you measure first? Why might that fix fail?',
    worked: [
      'Trace one request. The app selects the customer’s current facts. The tokenizer maps the formatted prompt to IDs. The model looks up embeddings, mixes clues from allowed positions and scores next tokens. A decoding rule chooses a token and the server repeats the process. The app displays text as it arrives.',
      'Time the queue, prompt processing (prefill), first generated token, first visible text and last visible text separately. Compare similar tickets under the same load. Extra history can add prefill work. Removing irrelevant history could make the same 21-token answer start sooner. A busy queue or a buffer can delay display too.',
      'A shorter output cap can remove later decoding steps while leaving the first wait unchanged. Check usefulness before cutting text. Compare models on the same tickets, including the cost of errors, p95 completion time and privacy limits.',
    ],
    criteria: [
      'I traced the request from stored facts to the screen.',
      'I separated queue, prefill, generation and delivery.',
      'I explained a trade-off and a measurement that could change my diagnosis.',
    ],
  },
  {
    title: 'The first token is ready',
    prompt:
      'The same tickets now use the same prompts and model. The server still produces the first token at 0.8 s, but the app waits for two tokens before rendering anything. The second follows 50 ms later. What changed? Would a faster model solve it?',
    worked: [
      'The first token is still ready at 0.8 s. If delivery and rendering otherwise take no time, the reader sees both tokens at 0.8 s + 0.05 s = 0.85 s. The extra wait is a display policy.',
      'Compare generation, receipt and first paint timestamps. Try rendering the first piece immediately before changing models. More frequent updates can add overhead. Verify the complete reply still meets time, cost and quality targets.',
    ],
    criteria: [
      'I calculated the new visible start.',
      'I distinguished generation from delivery and rendering.',
      'I proposed a controlled test and a trade-off.',
    ],
  },
]
