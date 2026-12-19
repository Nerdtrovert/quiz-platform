function createAnswerWriteQueue({ flush, delayMs = 50, maxBatchSize = 100 }) {
  let pending = [];
  let timer = null;
  let draining = null;

  function schedule() {
    if (timer || draining || pending.length === 0) return;
    timer = setTimeout(() => {
      timer = null;
      drain().catch(() => {});
    }, delayMs);
  }

  function drain() {
    if (draining) return draining;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }

    draining = (async () => {
      let firstError;
      while (pending.length > 0) {
        const batch = pending.splice(0, maxBatchSize);
        try {
          await flush(batch.map((entry) => entry.value));
          batch.forEach((entry) => entry.resolve());
        } catch (error) {
          firstError ||= error;
          batch.forEach((entry) => entry.reject(error));
        }
      }
      if (firstError) throw firstError;
    })().finally(() => {
      draining = null;
      schedule();
    });

    return draining;
  }

  return {
    enqueue(value) {
      const promise = new Promise((resolve, reject) => {
        pending.push({ value, resolve, reject });
      });

      if (pending.length >= maxBatchSize) {
        drain().catch(() => {});
      } else {
        schedule();
      }
      return promise;
    },
    flush: drain,
  };
}

module.exports = { createAnswerWriteQueue };
