import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import tools from "../src/generated/tools.json";
import gallery from "../src/content/prompts.json";
import { levelOf, type Prompt } from "../src/pages/Prompts";

const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
afterEach(() => vi.unstubAllGlobals());

describe("ePaperclip install section", () => {
  it("tells people how to install it on the page, not by sending them to GitHub", async () => {
    at("/epaperclip");
    const main = screen.getByRole("main");
    const install = main.querySelector("#install") as HTMLElement;
    expect(install).not.toBeNull();
    expect(within(install).getByRole("heading", { level: 2, name: /Get ePaperclip running/ })).toBeInTheDocument();
    for (const t of ["apt (recommended)", "npm", "One command", "Add a worker machine"]) expect(within(install).getByRole("tab", { name: t })).toBeInTheDocument();
    expect(install.textContent).toContain("apt install epaperclip");
    expect(install.textContent).toContain("2DC0 0D1A 1A87 1018 F797 E7CE F565 5E1B 9FA7 5813"); // the key fingerprint, to check before trusting the repository
    expect(install.textContent).toContain("epaperclip status");
    expect(within(install).getByText("What you need")).toBeInTheDocument();
    await userEvent.click(within(install).getByRole("tab", { name: "npm" }));
    expect(install.textContent).toContain("npx epaperclip install");
    expect(within(install).getByRole("link", { name: "full install guide" })).toHaveAttribute("href", expect.stringMatching(/\/docs\/install-epaperclip$/));
  });
  it("the page's buttons go to the install section and the docs, never to GitHub guides", () => {
    at("/epaperclip");
    const main = screen.getByRole("main");
    expect(within(main).getAllByRole("link", { name: /Install ePaperclip/ })[0]).toHaveAttribute("href", expect.stringMatching(/#install$/));
    expect(within(main).getByRole("link", { name: /Read the install guide/ })).toHaveAttribute("href", expect.stringMatching(/\/docs\/install-epaperclip$/));
    for (const a of within(main).getAllByRole("link")) expect(a.getAttribute("href") ?? "").not.toMatch(/github\.com\/OpenSourcx\/papercliped-engine\/(blob|$)/);
  });
});

describe("sign in", () => {
  it("the header links to the central account host on desktop and in the phone menu", async () => {
    at("/");
    const banner = screen.getByRole("banner");
    const link = within(banner).getByRole("link", { name: "Sign in" });
    expect(link).toHaveAttribute("href", "https://auth.papercliped.co/");
    expect(link.className).toContain("md:inline-flex"); // hidden only below md, where the menu button takes over
    await userEvent.click(within(banner).getByRole("button", { name: "Open menu" }));
    const inMenu = within(document.getElementById("mobile-nav")!).getByRole("link", { name: "Sign in" });
    expect(inMenu).toHaveAttribute("href", "https://auth.papercliped.co/");
  });
});

describe("V2 landing", () => {
  it("keeps the product-focused headline and a working ePaperclip CTA", () => {
    at("/");
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1 }).textContent).toMatch(/The power.*of the Pin\./);
    expect(main.textContent).toContain("Use your homelab to the fullest.");
    expect(within(main).getAllByRole("link", { name: /Use ePaperclip/ })[0]).toHaveAttribute("href", "/epaperclip");
  });
  it("explains the whole product family instead of just the MCP bridge", () => {
    at("/");
    const main = screen.getByRole("main");
    for (const name of ["ePaperclip", "Pin", "Papercliped", "Connect"]) {
      expect(within(main).getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
    expect(main.textContent).toContain("release-candidate software");
  });
  it("Pin's demo offers real interactions without passing them off as live host changes", async () => {
    at("/");
    const main = screen.getByRole("main");
    const tabs = within(main).getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(main.textContent).toContain("Interactive demo");
    await userEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(main.textContent).toContain("coding workspace");
    await userEvent.click(within(main).getByRole("button", { name: /agent mode/i }));
    expect(main.textContent).toContain("does not execute anything");
    await userEvent.click(within(main).getByRole("button", { name: "Ask Pin another example" }));
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
  });
});

describe("V2 product routes", () => {
  for (const [path, heading] of [
    ["/epaperclip", "Use your homelab to the fullest."],
    ["/pin", "The power of the Pin."],
    ["/papercliped", "The AI app you love. The agents you run."],
    ["/connect", "Your homelab. Wherever life takes you."],
  ]) {
    it(`renders ${path}`, () => {
      at(path);
      expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    });
  }
  it("keeps the MCP permission playground available on the Papercliped page", async () => {
    at("/papercliped");
    const main = screen.getByRole("main");
    const read = tools.filter((t) => t.scope === "paperclip:read").length;
    expect(main.textContent).toContain("tools available at this level");
    expect(main.textContent).toContain(`${read} of ${tools.length}`);
    await userEvent.click(within(main).getByRole("radio", { name: /Full control/ }));
    expect(main.textContent).toContain(`${tools.length} of ${tools.length}`);
  });
  it("sends people to the install section and the docs site for installation (not to GitHub)", () => {
    at("/epaperclip");
    expect(screen.getAllByRole("link", { name: /Install ePaperclip/ })[0]).toHaveAttribute("href", expect.stringMatching(/#install$/));
    expect(screen.getByRole("main").textContent).toContain("Version 1.0 is published as a signed package");
  });
  it("describes dual-approval sign-in without claiming a live login", () => {
    at("/connect");
    expect(screen.getByRole("heading", { name: /One account. Two approvals./ })).toBeInTheDocument();
    expect(screen.getByRole("main").textContent).toContain("not yet offered as a finished public service");
  });
});

describe("changelog page", () => {
  it("lists releases with dates and filters by kind", async () => {
    at("/changelog");
    expect(screen.getByRole("heading", { level: 1, name: "Changelog" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "v2.0.0" })).toBeInTheDocument();
    expect(screen.getAllByText("October 6, 2026").length).toBeGreaterThan(0);
    expect(screen.getByText("October 5, 2026")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Fixed" }));
    expect(screen.queryAllByText("New").filter((n) => n.tagName === "SPAN").length).toBe(0);
  });
});

describe("prompt gallery", () => {
  it("every prompt uses real tools, belongs to a category, and has a unique title", () => {
    const names = new Set(tools.map((t) => t.name));
    const cats = new Set(gallery.categories.map((c) => c.id));
    for (const p of gallery.prompts as Prompt[]) {
      expect(cats.has(p.category), p.title).toBe(true);
      expect(p.tools.length, p.title).toBeGreaterThan(0);
      for (const t of p.tools) expect(names.has(t), `${p.title} → ${t}`).toBe(true);
    }
    expect(new Set(gallery.prompts.map((p) => p.title)).size).toBe(gallery.prompts.length);
    for (const c of gallery.categories) expect(gallery.prompts.some((p) => p.category === c.id), c.id).toBe(true);
  });
  it("a prompt needs Full control only when one of its tools changes something", () => {
    expect(levelOf({ category: "x", title: "x", prompt: "x", tools: ["paperclip_report_costs"] })).toBe("Read only");
    expect(levelOf({ category: "x", title: "x", prompt: "x", tools: ["paperclip_list_agents", "paperclip_pause_agent"] })).toBe("Full control");
  });
  it("filters by category, level and search, and copies a prompt", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    at("/prompts");
    expect(screen.getByRole("heading", { level: 1, name: "Prompt gallery" })).toBeInTheDocument();
    expect(screen.getByText(`${gallery.prompts.length} prompts`)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Approvals" }));
    expect(screen.getByRole("heading", { level: 2, name: "Approvals" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "Reports" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Read only" }));
    expect(screen.getByText("1 prompt")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "All" }));
    await userEvent.click(screen.getByRole("button", { name: "Any level" }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Search prompts" }), "stand-up");
    expect(screen.getByText("1 prompt")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Copy prompt: Daily stand-up" }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Run a stand-up"));
    vi.unstubAllGlobals();
  });
});

describe("community page", () => {
  it("shows coming-soon instead of invented links, and builds a pre-filled GitHub issue", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    at("/community");
    expect(screen.getAllByText("Coming soon").length).toBeGreaterThanOrEqual(3); // Discussions, Discord, X, Forum unset
    const field = screen.getByLabelText("Your idea, in one line");
    await userEvent.type(field, "Cost per project");
    await userEvent.click(screen.getByRole("button", { name: "Continue on GitHub" }));
    const url = new URL(assign.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe("https://github.com/OpenSourcx/papercliped/issues/new");
    expect(url.searchParams.get("title")).toBe("Idea: Cost per project");
    expect(url.searchParams.get("labels")).toBe("enhancement");
  });
});

describe("brand and legal", () => {
  it("brand page offers the downloads", () => {
    at("/brand");
    const main = screen.getByRole("main");
    for (const f of ["mascot-light.svg", "mascot-dark.svg", "wordmark-light.png", "wordmark-dark.png"]) expect(within(main).getAllByRole("link").some((a) => a.getAttribute("href") === `/brand/${f}`)).toBe(true);
    // Every download link points at a file that's really in public/ (the icon pack is built by scripts/icon-pack.mjs).
    const hrefs = within(main).getAllByRole("link").map((a) => a.getAttribute("href") ?? "").filter((h) => h.startsWith("/brand/"));
    expect(hrefs).toContain("/brand/papercliped-icons.zip");
    for (const h of hrefs) expect(existsSync(resolve(process.cwd(), `public${h}`)), h).toBe(true);
  });
  it("the icons, favicon and web manifest the page head links to exist", () => {
    const head = readFileSync(resolve(process.cwd(), "index.html"), "utf8");
    for (const m of head.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*href="([^"]+)"/g)) expect(existsSync(resolve(process.cwd(), `public${m[1]}`)), m[1]).toBe(true);
    const manifest = JSON.parse(readFileSync(resolve(process.cwd(), "public/site.webmanifest"), "utf8")) as { icons: { src: string }[] };
    for (const i of manifest.icons) expect(existsSync(resolve(process.cwd(), `public${i.src}`)), i.src).toBe(true);
  });
  it("privacy and terms render with the placeholders filled", () => {
    const { unmount } = at("/privacy");
    const main = screen.getByRole("main");
    expect(main.textContent).toContain("support@papercliped.co");
    expect(main.textContent).toContain("https://papercliped.co");
    expect(main.textContent).not.toContain("{{");
    expect(main.textContent).toContain("Google Sign-In information");
    expect(main.textContent).toContain("Stripe");
    expect(main.textContent).toContain("2026-11-07");
    unmount();
    at("/terms");
    expect(screen.getByRole("main").textContent).not.toContain("{{");
    expect(screen.getByRole("main").textContent).toContain("Paid plans and billing");
    expect(screen.getByRole("main").textContent).toContain("Papercliped Connect");
  });
});

