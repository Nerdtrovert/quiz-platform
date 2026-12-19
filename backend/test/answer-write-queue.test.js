const assert = require("node:assert/strict");
const test = require("node:test");
const { createAnswerWriteQueue } = require("../utils/answer-write-queue");

test("coalesces concurrent answer writes into one batch", async () => {
  const batches = [];
  const queue = createAnswerWriteQueue({
    delayMs: 1000,
    flush: async (entries) => batches.push(entries),
  });

  const writes = Array.from({ length: 60 }, (_, index) =>
    queue.enqueue({ participantId: index + 1 }),
  );

  await queue.flush();
  await Promise.all(writes);

  assert.equal(batches.length, 1);
  assert.equal(batches[0].length, 60);
  assert.deepEqual(
    batches[0].map((entry) => entry.participantId),
    Array.from({ length: 60 }, (_, index) => index + 1),
  );
});

test("continues draining later answers after a batch fails", async () => {
  let attempts = 0;
  const queue = createAnswerWriteQueue({
    delayMs: 1000,
    flush: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("database unavailable");
    },
  });

  const failed = queue.enqueue("first");
  await assert.rejects(queue.flush(), /database unavailable/);
  await assert.rejects(failed, /database unavailable/);

  const succeeded = queue.enqueue("second");
  await queue.flush();
  await succeeded;
  assert.equal(attempts, 2);
});
