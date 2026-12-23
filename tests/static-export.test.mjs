import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { locales, localePath } from "../src/lib/i18n.ts";
import { routes } from "../src/content/nav.ts";
import worker from "../worker/index.js";

const origin = "https://bitcoinpurity.org";
const pageUrl = (path) => `${origin}${path.replace(/\/?$/, "/")}`;
const sitemap = readFileSync(
  new URL("../out/sitemap.xml", import.meta.url),
  "utf8",
);

test("Contact shows Discord server and BBS links on every localized homepage and footer", () => {
  for (const locale of locales) {
    for (const route of routes) {
      const path = localePath(route, locale).replace(/\/$/, "");
      const html = readFileSync(
        new URL(`../out${path}/index.html`, import.meta.url),
        "utf8",
      ).replace(/<script[\s\S]*?<\/script>/g, "");
      const sections = [html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0]];
      if (route === "/") {
        sections.push(html.match(/<div id="contact"[\s\S]*?<\/section>/)?.[0]);
      }
      for (const section of sections) {
        assert.ok(section, `${path}: Contact section`);
        for (const href of [
          "https://discord.gg/yjyz9JcZT",
          "https://bbs.bitcoinpurity.org/",
        ]) {
          assert.ok(section.includes(`href="${href}"`), `${path}: ${href}`);
        }
        assert.ok(section.includes("Discord server"), `${path}: Discord label`);
      }
    }
  }
});

test("all languages show v1.3.1 as the latest stable release and use its download and source tag", () => {
  for (const [locale, stable, latest] of [
    ["en", "stable release", "Latest release"],
    ["zh-CN", "正式版", "最新版本"],
    ["zh-TW", "正式版", "最新版本"],
  ]) {
    for (const route of routes) {
      const path = localePath(route, locale).replace(/\/$/, "");
      const html = readFileSync(
        new URL(`../out${path}/index.html`, import.meta.url),
        "utf8",
      );
      const text = html.replace(/<script[\s\S]*?<\/script>/g, "");
      assert.ok(
        !/v?1\.0\.0rc\d+/.test(html),
        `${path}: obsolete release candidate`,
      );
      if (["/", "/run", "/miners", "/developers", "/faq"].includes(route)) {
        assert.ok(text.includes("v1.3.1"), path);
        assert.ok(text.toLowerCase().includes(stable), path);
        assert.ok(
          !/\(release candidate\)|（候选发布版）|（候選發布版）/.test(text),
          `${path}: release candidate label`,
        );
      }
      if (["/", "/run", "/miners"].includes(route)) {
        assert.ok(text.includes(latest), path);
        assert.ok(
          text.includes('href="https://github.com/saltduck/bitcoinpurity/releases/tag/v1.3.1"'),
          path,
        );
        assert.ok(
          text.includes('href="https://github.com/saltduck/bitcoinpurity/tree/v1.3.1"'),
          path,
        );
      }
      if (route === "/run") {
        assert.ok(text.includes("git checkout v1.3.1"), path);
      }
      assert.ok(
        !/https:\/\/github\.com\/saltduck\/bitcoinpurity\/(?:releases\/tag|tree)\/v1\.(?:0\.[0-2]|1\.[0-2]|2\.[01]|3\.0)\b|git checkout v1\.(?:0\.[0-2]|1\.[0-2]|2\.[01]|3\.0)\b|\/Purity:1\.(?:0\.[0-2]|1\.[0-2]|2\.[01]|3\.0)\//.test(text),
        `${path}: obsolete release link, command or node identifier`,
      );
      if (route === "/faq") {
        assert.ok(text.includes("/Satoshi:29.4/Purity:1.3.1/"), path);
      }
    }
  }
});

test("each homepage highlights SV2 and links to its localized miner setup guide", () => {
  for (const [locale, title, boundary] of [
    ["en", "Built-in Stratum V2 Gateway", "A Mining endpoint alone is not enough"],
    ["zh-CN", "内置 Stratum V2 网关", "仅有 Mining 端点无法使用"],
    ["zh-TW", "內建 Stratum V2 閘道", "只有 Mining 端點無法使用"],
  ]) {
    const root = localePath("/", locale).replace(/\/$/, "");
    const home = readFileSync(new URL(`../out${root}/index.html`, import.meta.url), "utf8")
      .replace(/<script[\s\S]*?<\/script>/g, "");
    const hero = home.match(/<section\b[\s\S]*?<\/section>/)?.[0];
    assert.ok(hero?.includes(title), `${locale}: release highlight`);
    assert.ok(hero.includes(`href="${localePath("/miners/#stratum-v2", locale)}"`), locale);

    const miners = readFileSync(new URL(`../out${root}/miners/index.html`, import.meta.url), "utf8");
    const guide = miners.match(/<section\b[^>]*id="stratum-v2"[\s\S]*?<\/section>/)?.[0];
    assert.ok(guide, `${locale}: SV2 guide`);
    const introduced = locale === "en" ? "New in v1.2.0" : "v1.2.0 新增";
    assert.ok(hero.replace(/<!--[\s\S]*?-->/g, "").includes(introduced), `${locale}: SV2 introduction version`);
    assert.ok(guide.replace(/<!--[\s\S]*?-->/g, "").includes(introduced), `${locale}: SV2 introduction version`);
    for (const term of [
      title, boundary, "Full-Template", "BUILD_SV2=ON", "regtest", "Signet", "datum=0", "sv2=1",
      "sv2pool=", "sv2jds=", "sv2poolkey=", "sv2jdskey=", "sv2identity=", "sv2auth=1",
      "stratum+tcp://192.168.1.10:23334", "farm.worker01", "bitcoin-cli getsv2info", "accepted_shares",
      'href="https://github.com/saltduck/bitcoinpurity/blob/v1.3.1/doc/sv2-mining.md"',
    ]) {
      assert.ok(guide.includes(term), `${locale}: ${term}`);
    }
  }
});

test("PurityWallet mobile and desktop precede alternative wallets in every language", () => {
  for (const [locale, recommended, alternatives, mobile, desktop] of [
    [
      "en",
      "Recommended wallets",
      "Alternative wallets",
      "Mobile alternative",
      "Desktop alternative",
    ],
    ["zh-CN", "推荐钱包", "备选钱包", "移动端备选", "桌面端备选"],
    ["zh-TW", "推薦錢包", "備選錢包", "行動端備選", "桌面端備選"],
  ]) {
    const path = localePath("/users", locale);
    const html = readFileSync(
      new URL(`../out${path}/index.html`, import.meta.url),
      "utf8",
    ).replace(/<script[\s\S]*?<\/script>/g, "");
    const wallet = html.match(/<section id="wallet"[\s\S]*?<\/section>/)?.[0];
    assert.ok(wallet?.includes(recommended), `${path}: primary wallet section`);
    for (const repo of ["PurityWallet", "PurityWalletPC"]) {
      const url = `https://github.com/PurityWallet/${repo}`;
      assert.ok(wallet.includes(`href="${url}"`), `${path}: ${repo} source`);
      assert.ok(
        wallet.includes(`href="${url}/releases"`),
        `${path}: ${repo} downloads`,
      );
    }
    assert.ok(wallet.includes("Android"), `${path}: mobile platform`);
    assert.ok(
      !wallet.includes("BlueWallet") && !wallet.includes("Sparrow"),
      `${path}: primary recommendations`,
    );
    const fallback = html.match(/<section id="alternative-wallets"[\s\S]*?<\/section>/)?.[0];
    assert.ok(fallback?.includes(alternatives), `${path}: alternative section`);
    assert.ok(
      fallback.includes(mobile) && fallback.includes(desktop),
      `${path}: alternative roles`,
    );
    assert.ok(
      fallback.includes("BlueWallet") && fallback.includes("Sparrow Wallet 2.5.3"),
      path,
    );
    assert.ok(
      html.indexOf(wallet) < html.indexOf(fallback),
      `${path}: recommendation order`,
    );
    assert.ok(
      !html.includes("github.com/BitcoinPurity/PurityWallet"),
      `${path}: old organization`,
    );
    assert.ok(!html.includes("/releases/tag/1.0.0"), `${path}: stale wallet version`);
    const homePath = localePath("/", locale).replace(/\/$/, "");
    const home = readFileSync(
      new URL(`../out${homePath}/index.html`, import.meta.url),
      "utf8",
    ).replace(/<script[\s\S]*?<\/script>/g, "");
    const entry = home.match(/<div class="border border-line p-6 sm:p-8">(?:(?!<\/div>)[\s\S])*PurityWallet[\s\S]*?<\/div>/)?.[0];
    assert.ok(entry?.includes("Android"), `${locale}: homepage recommendations`);
    assert.ok(
      entry.includes(`href="${localePath("/users/#wallet", locale)}"`),
      `${locale}: wallet anchor`,
    );
  }
});

test("parking applies the three-block threshold to protected history in every language", () => {
  for (const locale of locales) {
    for (const route of ["/", "/safety", "/roadmap", "/faq"]) {
      const path = localePath(route, locale).replace(/\/$/, "");
      const text = readFileSync(
        new URL(`../out${path}/index.html`, import.meta.url),
        "utf8",
      )
        .replace(/<script[\s\S]*?<\/script>/g, "")
        .replace(/<!--[\s\S]*?-->|<[^>]*>/g, "")
        .replaceAll("&gt;", ">");
      assert.ok(
        !/six.block|six blocks|六[个個区區]|(?:REORG DEPTH|重组深度|重組深度) > 6|(?:deeper than|depth greater than|回退超过|回退超過|深度大于|深度大於|重组超过|重組超過|重组：|重組：)\s*6/.test(text),
        `${path}: obsolete parking threshold`,
      );
      if (route === "/" || route === "/safety") {
        assert.ok(/(?:REORG DEPTH|重组深度|重組深度) > 3/.test(text), path);
        assert.ok(/(?:more than 3 protected blocks|回退超过\s*3\s*个受保护区块|回退超過\s*3\s*個受保護區塊)/.test(text), path);
        assert.ok(/(?:Only blocks connected after catch-up are protected|仅保护追赶结束后接入的区块|僅保護追趕結束後接入的區塊)/.test(text), path);
      }
      if (route === "/roadmap") {
        assert.ok(/(?:depth greater than|深度大于|深度大於)\s*3/.test(text), path);
      }
      if (route === "/faq") {
        assert.ok(/three-block parking|三区块暂存|三區塊暫存/.test(text), path);
      }
    }
  }
});

test("all 33 static pages have localized content, metadata and working Worker asset aliases", async () => {
  for (const locale of locales) {
    for (const route of routes) {
      const path = localePath(route, locale);
      const dir = path.replace(/\/$/, "") || "";
      const html = readFileSync(
        new URL(`../out${dir}/index.html`, import.meta.url),
        "utf8",
      );
      assert.ok(html.includes(`<html lang="${locale}"`), path);
      assert.ok(html.includes(`rel="canonical" href="${pageUrl(path)}"`), path);
      for (const alternate of locales) {
        assert.ok(
          html.includes(
            `hrefLang="${alternate}" href="${pageUrl(localePath(route, alternate))}"`,
          ),
          `${path}: ${alternate}`,
        );
      }
      assert.ok(
        html.includes(`hrefLang="x-default" href="${pageUrl(route)}"`),
        path,
      );
      assert.ok(sitemap.includes(`<loc>${pageUrl(path)}</loc>`), path);
      const text = html.replace(/<script[\s\S]*?<\/script>/g, "");
      assert.ok(
        text.includes(
          locale === "en"
            ? "Run a Node"
            : locale === "zh-CN"
              ? "运行节点"
              : "執行節點",
        ),
        path,
      );
      if (locale !== "en") {
        assert.ok(
          /[\u3400-\u9fff]/.test(text.match(/<title>(.*?)<\/title>/s)[1]),
          `${path}: title`,
        );
        assert.ok(
          /[\u3400-\u9fff]/.test(
            text.match(/name="description" content="([^"]+)"/)[1],
          ),
          `${path}: description`,
        );
      }
      for (const match of text.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
        const href = match[1];
        if (href.startsWith("/") && !href.startsWith("//")) {
          assert.equal(href, localePath(href, locale), `${path}: ${href}`);
        }
      }
      assert.ok(html.includes("/copy.js?v="), path);
      for (const suffix of ["", "/"]) {
        let assetPath;
        const response = await worker.fetch(
          new Request(`${origin}${path.replace(/\/$/, "")}${suffix}`),
          {
            ASSETS: {
              fetch: async (request) => {
                assetPath = new URL(request.url).pathname;
                return new Response(
                  readFileSync(new URL(`../out${assetPath}`, import.meta.url)),
                  { headers: { "content-type": "text/html" } },
                );
              },
            },
          },
        );
        assert.equal(response.status, 200, `${path}: ${assetPath}`);
        assert.equal(await response.text(), html, path);
      }
    }
  }
  assert.equal((sitemap.match(/<loc>/g) ?? []).length, 33);
});

test("Chinese wallet, mining and safety pages preserve compatibility boundaries and raw commands", () => {
  for (const locale of ["zh-CN", "zh-TW"]) {
    const wallet = readFileSync(
      new URL(`../out/${locale}/users/index.html`, import.meta.url),
      "utf8",
    );
    assert.ok(wallet.includes("Sparrow Wallet 2.5.3"));
    assert.ok(wallet.includes("electrum.bitcoinpurity.org:50002:s"));
    assert.ok(wallet.includes("https://github.com/PurityWallet/PurityWalletPC/releases"));
    const miners = readFileSync(
      new URL(`../out/${locale}/miners/index.html`, import.meta.url),
      "utf8",
    );
    assert.ok(miners.includes("smartpool-a.bitcoinpurity.org:3333"));
    assert.ok(miners.includes("23334"));
    const safety = readFileSync(
      new URL(`../out/${locale}/safety/index.html`, import.meta.url),
      "utf8",
    );
    assert.ok(
      safety.includes(
        locale === "zh-CN" ? "双花冻结尚未实现" : "雙花凍結尚未實現",
      ),
    );
  }
});

test("mobile navigation is included in static HTML for each language", () => {
  for (const [locale, label] of [
    ["en", "Mobile"],
    ["zh-CN", "移动端导航"],
    ["zh-TW", "移動端導航"],
  ]) {
    const path = localePath("/", locale).replace(/\/$/, "");
    const html = readFileSync(
      new URL(`../out${path}/index.html`, import.meta.url),
      "utf8",
    );
    assert.ok(html.includes(`aria-label="${label}"`), locale);
  }
});

test("each developers page links to the Purity Signet faucet and shows its URL", () => {
  const url = "https://signet-faucet.bitcoinpurity.org/";
  for (const locale of locales) {
    const path = localePath("/developers", locale).replace(/\/$/, "");
    const html = readFileSync(new URL(`../out${path}/index.html`, import.meta.url), "utf8");
    assert.ok(html.includes(`href="${url}"`), path);
    assert.ok(html.includes(`>${url}<`), path);
  }
});
