import fs from 'node:fs';
import path from 'node:path';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function connect(targetId) {
  const targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  const target =
    targets.find((t) => t.id === targetId) ||
    (await (
      await fetch('http://127.0.0.1:9222/json/new?about:blank', {
        method: 'PUT',
      })
    ).json());
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (e) => {
    const message = JSON.parse(e.data);
    if (message.id) {
      const entry = pending.get(message.id);
      if (entry) {
        pending.delete(message.id);
        message.error
          ? entry.reject(new Error(JSON.stringify(message.error)))
          : entry.resolve(message.result);
      }
    } else events.push(message);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const next = ++id;
      pending.set(next, { resolve, reject });
      ws.send(JSON.stringify({ id: next, method, params }));
    });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails)
      throw new Error(
        result.exceptionDetails.exception?.description ||
          JSON.stringify(result.exceptionDetails),
      );
    return result.result.value;
  };
  const waitFor = async (expression, timeout = 25000) => {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (await evaluate(expression)) return;
      await sleep(200);
    }
    throw new Error(
      `Timed out: ${expression}\n${(await evaluate('document.body.innerText')).slice(-1800)}`,
    );
  };
  const click = async (label) => {
    const expression = `(() => {const dialogs=[...document.querySelectorAll('[aria-modal="true"]')].filter(e=>e.getBoundingClientRect().height>0);const root=dialogs.at(-1)||document;const nodes = [...root.querySelectorAll('[role="button"],button,[role="checkbox"]')].filter(e=>!e.closest('[aria-hidden="true"]'));const el = nodes.find(e => e.getAttribute('aria-label') === ${JSON.stringify(label)} && e.getBoundingClientRect().height > 0) || nodes.find(e => e.textContent.trim() === ${JSON.stringify(label)} && e.getBoundingClientRect().height > 0);if (!el) throw new Error('Button not found: '+${JSON.stringify(label)});el.scrollIntoView({block:'center'});el.click();return true;})()`;
    return evaluate(expression);
  };
  const fill = async (label, value) =>
    evaluate(
      `(() => {const el=[...document.querySelectorAll('input,textarea')].find(e=>(e.getAttribute('aria-label')===${JSON.stringify(label)} || e.placeholder===${JSON.stringify(label)}) && e.getBoundingClientRect().height>0);if(!el)throw new Error('Input not found: '+${JSON.stringify(label)});el.scrollIntoView({block:'center'});const setter=Object.getOwnPropertyDescriptor(el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set;setter.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`,
    );
  const resize = async (width, height = 960) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(400);
  };
  const screenshot = async (filename) => {
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, Buffer.from(data, 'base64'));
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  return {
    id: target.id,
    send,
    evaluate,
    waitFor,
    click,
    fill,
    resize,
    screenshot,
    events,
    close: () => ws.close(),
  };
}
