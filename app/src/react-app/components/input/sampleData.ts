export const sampleLogData = {
  resourceLogs: [
    {
      resource: {
        attributes: [
          { key: 'service.name', value: { stringValue: 'test-service' } },
        ],
      },
      scopeLogs: [
        {
          scope: { name: 'test-scope' },
          logRecords: [
            {
              timeUnixNano: '1704067200000000000',
              severityNumber: 9,
              severityText: 'INFO',
              body: { stringValue: 'Test log message' },
              attributes: [{ key: 'user.id', value: { stringValue: '123' } }],
            },
          ],
        },
      ],
    },
  ],
};

export const sampleTraceData = {
  resourceSpans: [
    {
      resource: {
        attributes: [
          { key: 'service.name', value: { stringValue: 'test-service' } },
        ],
      },
      scopeSpans: [
        {
          scope: { name: 'test-scope' },
          spans: [
            {
              traceId: '0123456789abcdef0123456789abcdef',
              spanId: '0123456789abcdef',
              name: 'test-span',
              kind: 1,
              startTimeUnixNano: '1704067200000000000',
              endTimeUnixNano: '1704067200100000000',
              attributes: [
                { key: 'http.method', value: { stringValue: 'GET' } },
              ],
            },
          ],
        },
      ],
    },
  ],
};
