import assert from "node:assert/strict";
import test from "node:test";
import { rebrandEditorCopy } from "./product-copy.mjs";

test("brands editor labels and translations while preserving protocol identities", () => {
  const source =
    'const locale={"pen.dev.key":{value:"Open pen.dev"},defaultMessage:"ComfyUI is loading"};const runtime={provider:"pen.dev",id:"hermes",url:"https://api.pen.dev",name:"pen.dev Pro"};localStorage.setItem("n8n-browserId","id");';
  const result = rebrandEditorCopy(source);
  assert.match(result, /value:"Open KronOS Canvas"/);
  assert.match(result, /defaultMessage:"KronRender is loading"/);
  assert.match(result, /name:"KronOS Canvas Pro"/);
  assert.match(result, /"pen\.dev\.key"/);
  assert.match(result, /provider:"pen\.dev"/);
  assert.match(result, /id:"hermes"/);
  assert.match(result, /https:\/\/api\.pen\.dev/);
  assert.match(result, /setItem\("n8n-browserId"/);
});
