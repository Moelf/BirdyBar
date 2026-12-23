import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

test("built display, wheel and exit with mocked network", async () => {
  const dir = mkdtempSync(join(tmpdir(),"bar-test-"));
  const id = "io.github.moelf.birdybar";
  execFileSync("tar",["-xzf","dist/"+id+".tgz","-C",dir]);
  const main = join(dir,id,"scripts/main.js");
  let keyword;
  let center = "";
  let offline = false;
  let location = { mode:"auto" };
  let geoResponse = { latitude:"", longitude:"0" };
  let geoCalls = 0;
  let searchUrl;
  const feeds = [];
  let handle, detached = false;
  const screens = [];
  globalThis.listen = (_, fn) => {handle = fn; return () => { detached = true; };};
  globalThis.fetch = async (request, options) => {
    const url = String(request.url || request);
    if (url.includes("/api/version")) return Response.json({api_semver:"27.12.0",version:"27.12.0"});
    if (url.includes("/apps/settings")) return Response.json({version:1,values:{token:"test",center,keyword,location}});
    if (url.includes("/display/draw")) {
      screens.push((request.json ? await request.json() : JSON.parse(options.body)).elements);
      return Response.json({success:true});
    }
    if (url === "https://get.geojs.io/v1/ip/geo.json") {
      assert.equal(options, undefined, "The location lookup carries no eBird credentials");
      geoCalls++;
      return Response.json(geoResponse);
    }
    assert.match(url,/api.ebird.org/);
    searchUrl = new URL(url);
    const rare = url.includes("/notable?");
    if (offline) throw Error("Offline");
    feeds.push(rare);
    return Response.json((rare ? ["Merlin"] : ["Robin","Merlin","Great Horned Owl"]).map(comName=>({
      comName, lat:0.01, lng:0, locName:"Demo Park",obsDt:"2025-01-15"
    })));
  };
  await import(main);
  const tick = () => new Promise(resolve=>setTimeout(resolve,30));
  try {
    await tick();
    assert.equal(screens.at(-1)?.[0].text,"Location failed");
    assert.deepEqual(feeds,[]);
    assert.equal(geoCalls,1);
    center = "0,0";
    offline = true;
    handle({key:"ok",action:"short"});
    await tick();
    assert.equal(screens.at(-1)?.[0].text,"Check Wi-Fi");
    offline = false;
    handle({key:"ok",action:"short"});
    await tick();
    assert.equal(screens.at(-1)?.[0].text,"Merlin",JSON.stringify(screens));
    assert.deepEqual(feeds,[true,false]);
    assert.match(screens.at(-1)[1].text,/^RARE /);
    handle({key:"encoder",delta:1});
    await tick();
    assert.equal(screens.at(-1)[0].text,"Great Horned Owl");
    assert.equal(screens.at(-1)[0].width,72);
    assert.match(screens.at(-1)[1].text,/^MATCH /);
    keyword = "Robin";
    handle({key:"ok",action:"short"});
    await tick();
    assert.equal(screens.at(-1)[0].text,"Robin");
    keyword = "";
    handle({key:"ok",action:"short"});
    await tick();
    assert.deepEqual(feeds,[true,false,true,false,true]);
    assert.equal(screens.at(-1)[0].text,"Merlin");
    assert.equal(geoCalls,1,"Existing manual coordinates bypass auto detection");

    center = "";
    location = { mode:"fixed", lat:0.02, lon:0.01 };
    handle({key:"ok",action:"short"});
    await tick();
    assert.equal(geoCalls,1,"The selected city bypasses auto detection");
    assert.equal(searchUrl.searchParams.get("lat"),"0.02");
    assert.equal(searchUrl.searchParams.get("lng"),"0.01");

    location = { mode:"auto" };
    geoResponse = {latitude:"0.03",longitude:"0.02"};
    handle({key:"ok",action:"short"});
    await tick();
    assert.equal(geoCalls,2);
    assert.equal(searchUrl.searchParams.get("lat"),"0.03");
    assert.equal(searchUrl.searchParams.get("lng"),"0.02");

    handle({key:"ok",action:"short"});
    await tick();
    assert.equal(geoCalls,2,"The app reuses a recent automatic location");
  } finally {
    handle({key:"back",action:"short"});
    await tick();
    assert.ok(detached);
  }
});
