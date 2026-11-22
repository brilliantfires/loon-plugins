/*
 * Narrow ad cleanup for the lite Tieba in-app plugin.
 *
 * Only /c/f/excellent/personalized is handled here. The surrounding rewrite
 * rejects the dedicated getFeedAd and adBid endpoints before their large
 * Protobuf bodies are downloaded.
 *
 * In PersonalizedDataRes:
 * - field 17 (live_answer) is an ad slot and is removed.
 * - field 9 (banner_list) is retained, except field 30 (goods_info) inside
 *   each repeated field 1 (app). Normal thread_list and unknown fields remain.
 */

(() => {
  const HANDLED_PATH = "/c/f/excellent/personalized";
  const REMOVE = Symbol("remove");

  function main() {
    if (typeof $request === "undefined" || typeof $response === "undefined")
      return {};

    const status = $response.status ?? $response.statusCode;
    if (
      status !== 200 ||
      !($response.body instanceof Uint8Array) ||
      !$response.body.length
    )
      return {};

    let path;
    try {
      path = new URL($request.url).pathname;
    } catch {
      return {};
    }
    if (path !== HANDLED_PATH) return {};

    try {
      const cleaned = rewritePersonalized($response.body);
      return cleaned && !bytesEqual(cleaned, $response.body)
        ? { body: cleaned }
        : {};
    } catch {
      return {};
    }
  }

  function rewritePersonalized(body) {
    return transformMessage(body, (field) => {
      if (field.number !== 2 || field.wireType !== 2) return null;

      const data = rewriteData(payload(body, field));
      return data.changed ? encodeMessage(2, data.body) : null;
    }).body;
  }

  function rewriteData(data) {
    return transformMessage(data, (field) => {
      if (field.number === 17 && field.wireType === 2) return REMOVE;
      if (field.number !== 9 || field.wireType !== 2) return null;

      const bannerList = transformMessage(
        payload(data, field),
        rewriteBannerList,
      );
      return bannerList.changed ? encodeMessage(9, bannerList.body) : null;
    });
  }

  function rewriteBannerList(bannerList) {
    return transformMessage(bannerList, (field) => {
      if (field.number !== 1 || field.wireType !== 2) return null;

      const app = transformMessage(payload(bannerList, field), rewriteApp);
      return app.changed ? encodeMessage(1, app.body) : null;
    });
  }

  function rewriteApp(app) {
    return transformMessage(app, (field) =>
      field.number === 30 && field.wireType === 2 ? REMOVE : null,
    );
  }

  function transformMessage(data, visitor) {
    const chunks = [];
    let changed = false;
    let offset = 0;

    while (offset < data.length) {
      const field = readField(data, offset);
      const replacement = visitor(field);
      if (replacement === REMOVE) {
        changed = true;
      } else if (replacement !== null) {
        changed = true;
        chunks.push(replacement);
      } else {
        chunks.push(data.subarray(field.start, field.end));
      }
      offset = field.end;
    }

    return {
      body: changed ? concat(chunks) : data,
      changed,
    };
  }

  function readField(data, start) {
    const key = readVarint(data, start);
    const number = Math.floor(key.value / 8);
    const wireType = key.value % 8;
    if (number < 1 || wireType === 3 || wireType === 4 || wireType > 5) {
      throw new Error("unsupported protobuf field");
    }

    let end = key.pos;
    let payloadStart = 0;
    let payloadEnd = 0;

    if (wireType === 0) {
      end = readVarint(data, end).pos;
    } else if (wireType === 1) {
      end += 8;
    } else if (wireType === 2) {
      const length = readVarint(data, end);
      payloadStart = length.pos;
      payloadEnd = payloadStart + length.value;
      end = payloadEnd;
    } else if (wireType === 5) {
      end += 4;
    }

    if (end > data.length) throw new Error("truncated protobuf field");
    return { number, wireType, start, end, payloadStart, payloadEnd };
  }

  function readVarint(data, start) {
    let value = 0;
    let scale = 1;
    let offset = start;

    for (let index = 0; index < 10; index++) {
      if (offset >= data.length) throw new Error("truncated protobuf varint");
      const byte = data[offset++];
      value += (byte & 0x7f) * scale;
      if (value > Number.MAX_SAFE_INTEGER) {
        throw new Error("protobuf varint is too large");
      }
      if ((byte & 0x80) === 0) return { value, pos: offset };
      scale *= 128;
    }

    throw new Error("protobuf varint is too long");
  }

  function payload(data, field) {
    return data.subarray(field.payloadStart, field.payloadEnd);
  }

  function encodeMessage(number, body) {
    return concat([encodeVarint(number * 8 + 2), encodeVarint(body.length), body]);
  }

  function encodeVarint(value) {
    const bytes = [];
    do {
      let byte = value % 128;
      value = Math.floor(value / 128);
      if (value > 0) byte |= 0x80;
      bytes.push(byte);
    } while (value > 0);
    return Uint8Array.from(bytes);
  }

  function concat(chunks) {
    const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
    const output = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      output.set(chunk, offset);
      offset += chunk.length;
    }
    return output;
  }

  function bytesEqual(left, right) {
    if (left.length !== right.length) return false;
    for (let index = 0; index < left.length; index++) {
      if (left[index] !== right[index]) return false;
    }
    return true;
  }

  let result = {};
  try {
    result = main();
  } catch {
    // Keep the original response when an unexpected runtime error occurs.
  }
  $done(result);
})();
