/** One server-sent event with its data (comment lines such as pings are skipped). */
export type ServerSentEvent = { event: string; data: string };

/**
 * Reads server-sent events from a fetch response body; resolves when the stream ends. Used
 * instead of EventSource, which can't send an Authorization header.
 */
export async function readServerSentEvents(body: NonNullable<Response["body"]>, onEvent: (event: ServerSentEvent) => void | Promise<void>): Promise<void> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    let end: number;
    while ((end = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = "message";
      let data = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event: ")) event = line.slice(7);
        else if (line.startsWith("data: ")) data += line.slice(6);
      }
      if (data) await onEvent({ event, data });
    }
  }
}
