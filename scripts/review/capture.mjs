import fs from 'node:fs';
import { connect, sleep } from './browser.mjs';
const mode = process.argv[2] || 'init';
const saved = fs.existsSync('.review/target.json')
  ? JSON.parse(fs.readFileSync('.review/target.json', 'utf8'))
  : {};
const b = await connect(mode === 'init' ? undefined : saved.id);
fs.writeFileSync('.review/target.json', JSON.stringify({ id: b.id }));
try {
  if (mode === 'init') {
    await b.resize(1280, 960);
    await b.send('Page.navigate', { url: 'http://127.0.0.1/admin/login' });
    await sleep(1800);
    await b.screenshot('.review/website-login.png');
    console.log(
      'Website reference:',
      (await b.evaluate('document.body.innerText')).slice(0, 400),
    );
    await b.send('Page.navigate', { url: 'http://localhost:8082' });
    await b.waitFor(
      "document.body.innerText.includes('Use demo credentials')",
      45000,
    );
    fs.writeFileSync('.review/target.json', JSON.stringify({ id: b.id }));
    await sleep(1000);
    await b.screenshot('.review/login-1280.png');
  } else if (mode === 'login') {
    await b.send('Page.navigate', { url: 'http://localhost:8082' });
    await b.waitFor(
      "document.body.innerText.includes('Use demo credentials')",
      45000,
    );
    await b.click('Use demo credentials');
    await b.click('Login to Dashboard');
    await b.waitFor(
      "document.body.innerText.includes('Choose a branch to continue')",
    );
    await b.screenshot('.review/branches-1280.png');
    await b.click('Enter Lucena Main');
    await b.waitFor("document.body.innerText.includes('Sales Details')");
    await b.screenshot('.review/dashboard-1280.png');
  } else {
    for (const size of [360, 390, 768, 1024, 1280]) {
      await b.resize(size, size < 600 ? 844 : 960);
      await b.evaluate(
        "document.querySelectorAll('div').forEach(e=>{if(e.scrollHeight>e.clientHeight+30)e.scrollTop=0})",
      );
      await b.screenshot(`.review/${mode}-${size}.png`);
      console.log(
        JSON.stringify({
          screen: mode,
          width: size,
          layout: await b.evaluate(
            '({viewport:innerWidth,scroll:document.documentElement.scrollWidth,height:innerHeight})',
          ),
        }),
      );
    }
  }
  console.log(
    'Page:',
    (await b.evaluate('document.body.innerText')).slice(0, 1600),
  );
  console.log(
    'Exceptions:',
    JSON.stringify(
      b.events.filter((e) => e.method === 'Runtime.exceptionThrown'),
    ),
  );
} catch (error) {
  await b.screenshot('.review/error.png');
  console.log('URL', await b.evaluate('location.href'));
  console.log(
    'Body',
    (await b.evaluate('document.body.innerText')).slice(0, 4000),
  );
  console.log(
    'Errors',
    JSON.stringify(
      b.events
        .filter(
          (e) =>
            e.method === 'Runtime.exceptionThrown' ||
            (e.method === 'Runtime.consoleAPICalled' &&
              e.params.type === 'error') ||
            e.method === 'Network.loadingFailed',
        )
        .map((e) => ({
          method: e.method,
          error:
            e.params.exceptionDetails?.exception?.description ||
            e.params.errorText ||
            e.params.args?.map((a) => a.value || a.description),
        })),
    ).slice(0, 9000),
  );
  throw error;
} finally {
  b.close();
}
