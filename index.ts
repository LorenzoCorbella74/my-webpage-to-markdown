#!/usr/bin/env node
// Use global process object directly instead of importing from "node:process"
import { extract } from "@extractus/article-extractor";
import TurndownService from "turndown";
import Mercury from "@postlight/parser";
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkStringify from "remark-stringify";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import { writeFile } from "node:fs/promises";
import puppeteer from "puppeteer";


// --- helpers ---
const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });

function buildFrontMatter({ title, author, date, image, source }: {
    title?: string,
    author?: string,
    date?: string,
    image?: string,
    source?: string
}) {
    return [
        "---",
        title ? `title: "${title.replace(/"/g, '\\"')}"` : null,
        author ? `author: "${author}"` : null,
        date ? `date: "${new Date(date).toISOString()}"` : null,
        image ? `cover: "${image}"` : null,
        source ? `source: "${source}"` : null,
        "---",
    ]
        .filter(Boolean)
        .join("\n");
}

// --- pipeline A: Extractus + Turndown ---
async function pipelineA(url: string) {
    const art = await extract(url);
    if (!art?.content) throw new Error("PipelineA: Nessun contenuto trovato");
    const mdBody = turndown.turndown(art.content);
    return `${buildFrontMatter({
        title: art.title,
        author: art.author,
        date: art.published,
        image: art.image,
        source: url,
    })}\n\n${mdBody}`;
}

// --- pipeline B: Mercury + rehype-remark ---
async function pipelineB(url: string) {
    const parsed = await Mercury.parse(url);
    if (!parsed?.content) throw new Error("PipelineB: Nessun contenuto trovato");
    const file = await unified()
        .use(rehypeParse, { fragment: true })
        .use(rehypeRemark)
        .use(remarkStringify, { fences: true, bullet: "-", rule: "-" })
        .process(parsed.content);

    return `${buildFrontMatter({
        title: parsed.title,
        author: parsed.author,
        date: parsed.date_published,
        source: url,
    })}\n\n${String(file)}`;
}

// --- pipeline C: Readability + Turndown ---
async function pipelineC(url: string) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Fetch error: ${res.status}`);
    const html = await res.text();

    // @mozilla/readability expects a DOM Document
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const art = reader.parse();
    if (!art?.content) throw new Error("PipelineC: Nessun contenuto trovato");
    const mdBody = turndown.turndown(art.content);

    return `${buildFrontMatter({
        title: art.title ?? undefined,
        source: url,
    })}\n\n${mdBody}`;
}

// --- pipeline D: Readability + Turndown + Puppeteer (per siti dinamici) ---
async function pipelineD(url: string) {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    // Configure the navigation timeout
    await page.goto(url, {
        waitUntil: 'load',
        // Remove the timeout
        timeout: 0
    }); // aspetta caricamento
    const html = await page.content();
    await browser.close();

    // @mozilla/readability expects a DOM Document
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const art = reader.parse();
    if (!art?.content) throw new Error("PipelineC: Nessun contenuto trovato");
    const mdBody = turndown.turndown(art.content);

    return `${buildFrontMatter({
        title: art.title ?? undefined,
        source: url,
    })}\n\n${mdBody}`;
}

// --- CLI entry ---
async function main() {
    const [, , url, pipeline = "A"] = process.argv;
    if (!url) {
        console.error("Uso: cli.mjs <url> [A|B|C]");
        process.exit(1);
    }
    try {
        let out;
        if (pipeline === "A") out = await pipelineA(url);
        else if (pipeline === "B") out = await pipelineB(url);
        else if (pipeline === "C") out = await pipelineC(url);
        else if (pipeline === "D") out = await pipelineD(url);
        else throw new Error("Pipeline non valida, usa A | B | C | D");
        const fname = `output-${pipeline}.md`;
        await writeFile(fname, out, "utf8");
        console.log(`✅ Salvato in ${fname}`);
    } catch (err) {
        console.error("Errore:", err.message);
        process.exit(1);
    }
}

main();
