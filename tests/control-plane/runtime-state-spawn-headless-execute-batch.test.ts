import { describe, expect, it, vi } from "vitest";

import {
  type HeadlessExecutionInput,
  type HeadlessExecutionResult
} from "../../src/adapters/types.js";
import { RuntimeError } from "../../src/core/errors.js";
import {
  executeExecutionSessionSpawnHeadlessBatch,
  type ExecutionSessionSpawnRequest
} from "../../src/control-plane/internal.js";

describe("control-plane runtime-state spawn-headless-execute-batch helpers", () => {
  it("should fail loudly when the top-level spawn-headless-execute batch input is malformed", async () => {
    await expect(
      executeExecutionSessionSpawnHeadlessBatch(undefined as never)
    ).rejects.toThrow(/spawn headless execute batch input must be an object/i);

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: undefined as never,
        invokeSpawn: async () => undefined,
        executeHeadless: async () => createHeadlessExecutionResult()
      })
    ).rejects.toThrow(/requires items to be an array/i);

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [],
        invokeSpawn: undefined as never,
        executeHeadless: async () => createHeadlessExecutionResult()
      })
    ).rejects.toThrow(/requires invokeSpawn to be a function/i);

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [],
        invokeSpawn: async () => undefined,
        executeHeadless: undefined as never
      })
    ).rejects.toThrow(/requires executeHeadless to be a function/i);

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [null] as never,
        invokeSpawn: async () => undefined,
        executeHeadless: async () => createHeadlessExecutionResult()
      })
    ).rejects.toThrow(
      "Execution session spawn headless execute batch requires items entries to be objects."
    );
  });

  it("should reject inherited items wrappers", async () => {
    const inheritedInput = Object.create({
      items: [],
      invokeSpawn: async () => undefined,
      executeHeadless: async () => createHeadlessExecutionResult()
    });

    await expect(
      executeExecutionSessionSpawnHeadlessBatch(inheritedInput as never)
    ).rejects.toThrow(
      "Execution session spawn headless execute batch requires items to be an array."
    );
  });

  it("should return an empty batch result without invoking spawn or headless execution", async () => {
    const invokeSpawn = vi.fn(async () => undefined);
    const executeHeadless = vi.fn(async () =>
      createHeadlessExecutionResult({
        observation: {
          runCompleted: true,
          errorEventCount: 0
        }
      })
    );

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [],
        invokeSpawn,
        executeHeadless
      })
    ).resolves.toEqual({
      results: []
    });
    expect(invokeSpawn).not.toHaveBeenCalled();
    expect(executeHeadless).not.toHaveBeenCalled();
  });

  it("should reject malformed later batch entries before any spawn or execution side effect happens", async () => {
    const invokeSpawn = vi.fn(async () => undefined);
    const executeHeadless = vi.fn(async () => createHeadlessExecutionResult());

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [
          {
            childAttemptId: "att_child_1",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_1",
              parentSessionId: "thr_parent_1"
            }),
            execution: {
              prompt: "child one"
            }
          },
          null as never
        ],
        invokeSpawn,
        executeHeadless
      })
    ).rejects.toThrow(
      "Execution session spawn headless execute batch requires items entries to be objects."
    );
    expect(invokeSpawn).not.toHaveBeenCalled();
    expect(executeHeadless).not.toHaveBeenCalled();
  });

  it("should reject sparse batch holes before any spawn or execution side effect happens", async () => {
    const invokeSpawn = vi.fn(async () => undefined);
    const executeHeadless = vi.fn(async () => createHeadlessExecutionResult());
    const items = new Array<{
      childAttemptId: string;
      request: ExecutionSessionSpawnRequest;
      execution: {
        prompt: string;
      };
    }>(2);

    items[0] = {
      childAttemptId: "att_child_1",
      request: createSpawnRequest({
        parentAttemptId: "att_parent_1",
        parentSessionId: "thr_parent_1"
      }),
      execution: {
        prompt: "child one"
      }
    };

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items,
        invokeSpawn,
        executeHeadless
      })
    ).rejects.toThrow(
      "Execution session spawn headless execute batch requires items entries to be objects."
    );
    expect(invokeSpawn).not.toHaveBeenCalled();
    expect(executeHeadless).not.toHaveBeenCalled();
  });

  it("should reject inherited batch indexes before any spawn or execution side effect happens", async () => {
    const invokeSpawn = vi.fn(async () => undefined);
    const executeHeadless = vi.fn(async () => createHeadlessExecutionResult());
    const prototype = {
      1: {
        childAttemptId: "att_child_proto",
        request: createSpawnRequest({
          parentAttemptId: "att_parent_proto",
          parentSessionId: "thr_parent_proto"
        }),
        execution: {
          prompt: "proto child"
        }
      }
    };
    const items = Object.setPrototypeOf(
      [
        {
          childAttemptId: "att_child_1",
          request: createSpawnRequest({
            parentAttemptId: "att_parent_1",
            parentSessionId: "thr_parent_1"
          }),
          execution: {
            prompt: "child one"
          }
        }
      ],
      prototype
    );
    items.length = 2;

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: items as never,
        invokeSpawn,
        executeHeadless
      })
    ).rejects.toThrow(
      "Execution session spawn headless execute batch requires items entries to be objects."
    );
    expect(invokeSpawn).not.toHaveBeenCalled();
    expect(executeHeadless).not.toHaveBeenCalled();
  });

  it("should preserve input order while composing headless execute results", async () => {
    const invokedSessionIds: string[] = [];
    const invokedAttemptIds: string[] = [];

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [
          {
            childAttemptId: "att_child_1",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_1",
              parentSessionId: "thr_parent_1",
              sourceKind: "fork"
            }),
            execution: {
              prompt: "child one"
            }
          },
          {
            childAttemptId: "att_child_2",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_2",
              parentSessionId: "thr_parent_2",
              sourceKind: "delegated",
              inheritedGuardrails: {
                maxChildren: 2,
                maxDepth: 3
              }
            }),
            execution: {
              prompt: "child two"
            }
          }
        ],
        invokeSpawn: async (request: ExecutionSessionSpawnRequest) => {
          invokedSessionIds.push(request.parentSessionId);
        },
        executeHeadless: async (input: HeadlessExecutionInput) => {
          const attemptId = input.attempt?.attemptId;

          if (attemptId === undefined) {
            throw new Error("missing attempt");
          }

          invokedAttemptIds.push(attemptId);

          return createHeadlessExecutionResult({
            observation: {
              threadId: `thr_${attemptId}`,
              runCompleted: true,
              errorEventCount: 0
            }
          });
        }
      })
    ).resolves.toEqual({
      results: [
        {
          headlessApply: {
            apply: {
              consume: {
                request: createSpawnRequest({
                  parentAttemptId: "att_parent_1",
                  parentSessionId: "thr_parent_1",
                  sourceKind: "fork"
                }),
                invoked: true
              },
              effects: {
                lineage: {
                  attemptId: "att_child_1",
                  parentAttemptId: "att_parent_1",
                  sourceKind: "fork"
                },
                requestedEvent: {
                  attemptId: "att_parent_1",
                  runtime: "codex-cli",
                  sessionId: "thr_parent_1",
                  lifecycleEventKind: "spawn_requested"
                },
                recordedEvent: {
                  attemptId: "att_parent_1",
                  runtime: "codex-cli",
                  sessionId: "thr_parent_1",
                  lifecycleEventKind: "spawn_recorded"
                }
              }
            },
            headlessInput: {
              prompt: "child one",
              attempt: {
                attemptId: "att_child_1",
                parentAttemptId: "att_parent_1",
                sourceKind: "fork"
              }
            }
          },
          executionResult: createHeadlessExecutionResult({
            observation: {
              threadId: "thr_att_child_1",
              runCompleted: true,
              errorEventCount: 0
            }
          })
        },
        {
          headlessApply: {
            apply: {
              consume: {
                request: createSpawnRequest({
                  parentAttemptId: "att_parent_2",
                  parentSessionId: "thr_parent_2",
                  sourceKind: "delegated",
                  inheritedGuardrails: {
                    maxChildren: 2,
                    maxDepth: 3
                  }
                }),
                invoked: true
              },
              effects: {
                lineage: {
                  attemptId: "att_child_2",
                  parentAttemptId: "att_parent_2",
                  sourceKind: "delegated",
                  guardrails: {
                    maxChildren: 2,
                    maxDepth: 3
                  }
                },
                requestedEvent: {
                  attemptId: "att_parent_2",
                  runtime: "codex-cli",
                  sessionId: "thr_parent_2",
                  lifecycleEventKind: "spawn_requested"
                },
                recordedEvent: {
                  attemptId: "att_parent_2",
                  runtime: "codex-cli",
                  sessionId: "thr_parent_2",
                  lifecycleEventKind: "spawn_recorded"
                }
              }
            },
            headlessInput: {
              prompt: "child two",
              attempt: {
                attemptId: "att_child_2",
                parentAttemptId: "att_parent_2",
                sourceKind: "delegated",
                guardrails: {
                  maxChildren: 2,
                  maxDepth: 3
                }
              }
            }
          },
          executionResult: createHeadlessExecutionResult({
            observation: {
              threadId: "thr_att_child_2",
              runCompleted: true,
              errorEventCount: 0
            }
          })
        }
      ]
    });
    expect(invokedSessionIds).toEqual(["thr_parent_1", "thr_parent_2"]);
    expect(invokedAttemptIds).toEqual(["att_child_1", "att_child_2"]);
  });

  it("should snapshot invokeSpawn and executeHeadless once for the whole batch", async () => {
    let invokeSpawnReads = 0;
    let executeHeadlessReads = 0;

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [
          {
            childAttemptId: "att_child_snapshot",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_snapshot",
              parentSessionId: "thr_parent_snapshot"
            }),
            execution: {
              prompt: "snapshot child"
            }
          }
        ],
        get invokeSpawn() {
          invokeSpawnReads += 1;

          if (invokeSpawnReads > 1) {
            throw new Error("invokeSpawn getter read twice");
          }

          return async () => undefined;
        },
        get executeHeadless() {
          executeHeadlessReads += 1;

          if (executeHeadlessReads > 1) {
            throw new Error("executeHeadless getter read twice");
          }

          return async () => createHeadlessExecutionResult();
        }
      } as never)
    ).resolves.toBeDefined();
    expect(invokeSpawnReads).toBe(1);
    expect(executeHeadlessReads).toBe(1);
  });

  it("should fail fast on the first invoker error", async () => {
    const expectedError = new Error("spawn failed");
    const invokedSessionIds: string[] = [];
    const executeHeadless = vi.fn(async () =>
      createHeadlessExecutionResult({
        observation: {
          runCompleted: true,
          errorEventCount: 0
        }
      })
    );

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [
          {
            childAttemptId: "att_child_1",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_1",
              parentSessionId: "thr_parent_1"
            }),
            execution: {
              prompt: "child one"
            }
          },
          {
            childAttemptId: "att_child_2",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_2",
              parentSessionId: "thr_parent_2"
            }),
            execution: {
              prompt: "child two"
            }
          }
        ],
        invokeSpawn: async (request: ExecutionSessionSpawnRequest) => {
          invokedSessionIds.push(request.parentSessionId);

          if (request.parentSessionId === "thr_parent_2") {
            throw expectedError;
          }
        },
        executeHeadless
      })
    ).rejects.toThrow(expectedError);
    expect(invokedSessionIds).toEqual(["thr_parent_1", "thr_parent_2"]);
    expect(executeHeadless).toHaveBeenCalledTimes(1);
  });

  it("should fail fast on the first headless execution error", async () => {
    const expectedError = new Error("execute failed");
    const invokedSessionIds: string[] = [];
    const invokedAttemptIds: string[] = [];

    const error = await executeExecutionSessionSpawnHeadlessBatch({
      items: [
        {
          childAttemptId: "att_child_1",
          request: createSpawnRequest({
            parentAttemptId: "att_parent_1",
            parentSessionId: "thr_parent_1"
          }),
          execution: {
            prompt: "child one"
          }
        },
        {
          childAttemptId: "att_child_2",
          request: createSpawnRequest({
            parentAttemptId: "att_parent_2",
            parentSessionId: "thr_parent_2"
          }),
          execution: {
            prompt: "child two"
          }
        },
        {
          childAttemptId: "att_child_3",
          request: createSpawnRequest({
            parentAttemptId: "att_parent_3",
            parentSessionId: "thr_parent_3"
          }),
          execution: {
            prompt: "child three"
          }
        }
      ],
      invokeSpawn: async (request: ExecutionSessionSpawnRequest) => {
        invokedSessionIds.push(request.parentSessionId);
      },
      executeHeadless: async (input: HeadlessExecutionInput) => {
        const attemptId = input.attempt?.attemptId;

        if (attemptId === undefined) {
          throw new Error("missing attempt");
        }

        invokedAttemptIds.push(attemptId);

        if (attemptId === "att_child_2") {
          throw expectedError;
        }

        return createHeadlessExecutionResult({
          observation: {
            runCompleted: true,
            errorEventCount: 0
          }
        });
      }
    }).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(RuntimeError);
    expect((error as RuntimeError).message).toBe(
      "Headless child execution failed after spawn was recorded."
    );
    expect((error as RuntimeError).causeValue).toMatchObject({
      cause: expectedError,
      headlessApply: {
        apply: {
          consume: {
            request: {
              parentAttemptId: "att_parent_2",
              parentRuntime: "codex-cli",
              parentSessionId: "thr_parent_2"
            },
            invoked: true
          }
        }
      }
    });
    expect(invokedSessionIds).toEqual(["thr_parent_1", "thr_parent_2"]);
    expect(invokedAttemptIds).toEqual(["att_child_1", "att_child_2"]);
  });

  it("should stop before invokeSpawn for the failing item when execution-seed bridge preflight fails", async () => {
    const invokedSessionIds: string[] = [];
    const invokedAttemptIds: string[] = [];

    await expect(
      executeExecutionSessionSpawnHeadlessBatch({
        items: [
          {
            childAttemptId: "att_child_1",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_1",
              parentSessionId: "thr_parent_1"
            }),
            execution: {
              prompt: "child one"
            }
          },
          {
            childAttemptId: "att_child_2",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_2",
              parentSessionId: "thr_parent_2"
            }),
            get execution(): never {
              throw new Error("bridge failed");
            }
          },
          {
            childAttemptId: "att_child_3",
            request: createSpawnRequest({
              parentAttemptId: "att_parent_3",
              parentSessionId: "thr_parent_3"
            }),
            execution: {
              prompt: "child three"
            }
          }
        ] as const,
        invokeSpawn: async (request: ExecutionSessionSpawnRequest) => {
          invokedSessionIds.push(request.parentSessionId);
        },
        executeHeadless: async (input: HeadlessExecutionInput) => {
          const attemptId = input.attempt?.attemptId;

          if (attemptId === undefined) {
            throw new Error("missing attempt");
          }

          invokedAttemptIds.push(attemptId);

          return createHeadlessExecutionResult({
            observation: {
              threadId: `thr_${attemptId}`,
              runCompleted: true,
              errorEventCount: 0
            }
          });
        }
      })
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Execution session spawn headless apply requires execution to be an object."
    });
    expect(invokedSessionIds).toEqual(["thr_parent_1"]);
    expect(invokedAttemptIds).toEqual(["att_child_1"]);
  });

  it("should keep the batch result minimal and leave inputs untouched", async () => {
    const items = [
      {
        childAttemptId: "att_child_1",
        request: createSpawnRequest({
          parentAttemptId: "att_parent_1",
          parentSessionId: "thr_parent_1"
        }),
        execution: {
          prompt: "child one",
          cwd: "/tmp/child-one"
        }
      },
      {
        childAttemptId: "att_child_2",
        request: createSpawnRequest({
          parentAttemptId: "att_parent_2",
          parentSessionId: "thr_parent_2",
          sourceKind: "delegated",
          inheritedGuardrails: {
            maxChildren: 2,
            maxDepth: 3
          }
        }),
        execution: {
          prompt: "child two",
          timeoutMs: 9_000
        }
      }
    ];
    const itemsSnapshot = JSON.parse(JSON.stringify(items));
    const result = (await executeExecutionSessionSpawnHeadlessBatch({
      items,
      invokeSpawn: async () => undefined,
      executeHeadless: async () =>
        createHeadlessExecutionResult({
        observation: {
          runCompleted: true,
          errorEventCount: 0
        }
        })
    })) as unknown as Record<string, unknown>;

    expect(result).not.toHaveProperty("headlessApply");
    expect(result).not.toHaveProperty("executionResult");
    expect(result).not.toHaveProperty("execution");
    expect(result).not.toHaveProperty("result");
    expect(result).not.toHaveProperty("summary");
    expect(result).not.toHaveProperty("count");
    expect(result).not.toHaveProperty("error");
    expect(result).not.toHaveProperty("errors");
    expect(result).not.toHaveProperty("record");
    expect(result).not.toHaveProperty("records");
    expect(result).not.toHaveProperty("spawnHeadlessRecord");
    expect(result).not.toHaveProperty("spawnHeadlessRecordBatch");
    expect(result).not.toHaveProperty("stdout");
    expect(result).not.toHaveProperty("stderr");
    expect(result).not.toHaveProperty("exitCode");
    expect(result).not.toHaveProperty("events");
    expect(items).toEqual(itemsSnapshot);
  });
});

function createSpawnRequest(
  overrides: Partial<ExecutionSessionSpawnRequest> = {}
): ExecutionSessionSpawnRequest {
  return {
    parentAttemptId: "att_parent",
    parentRuntime: "codex-cli",
    parentSessionId: "thr_parent",
    sourceKind: "fork",
    ...overrides
  };
}

function createHeadlessExecutionResult(
  overrides: Partial<HeadlessExecutionResult> = {}
): HeadlessExecutionResult {
  return {
    command: {
      runtime: "codex-cli",
      executable: "codex",
      args: ["exec", "--json", "Reply with exactly: ok"],
      metadata: {
        executionMode: "headless_event_stream",
        machineReadable: true,
        promptIncluded: true,
        resumeRequested: false,
        safetyIntent: "workspace_write_with_approval"
      }
    },
    events: [],
    exitCode: 0,
    observation: {
      runCompleted: true,
      errorEventCount: 0
    },
    stderr: "",
    stdout: "",
    ...overrides
  };
}
